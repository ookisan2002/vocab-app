import { create } from 'zustand';
import { DEFAULT_VOCAB } from '../data/defaultVocab';
import { getNextInterval } from '../utils/srs';
import {
  getStoredApiKey,
  saveApiKey,
  loadStoredChatHistory,
  saveStoredChatHistory,
  loadStoredChatSessions,
  saveStoredChatSessions,
  formatSessionTitle,
  getActiveConfig,
  setActiveConfig,
} from '../services/geminiService';

const LOCAL_KEY = 'vocab_progress_local';
const CUSTOM_WORDS_KEY = 'vocab_custom_words';
const LOCAL_EDITED_WORDS_KEY = 'vocab_edited_words';
const LOCAL_DELETED_WORDS_KEY = 'vocab_deleted_word_ids';
const EXAM_SETTINGS_KEY = 'vocab_exam_settings';
const EXAM_HISTORY_KEY = 'vocab_exam_history';
const UI_THEME_KEY = 'vocab_ui_theme';

export function loadStoredUiTheme() {
  try {
    if (typeof localStorage === 'undefined') return 'light';
    return localStorage.getItem(UI_THEME_KEY) === 'dark' ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}

function persistAndApplyUiTheme(theme) {
  const next = theme === 'dark' ? 'dark' : 'light';
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(UI_THEME_KEY, next);
    }
  } catch {
    // Ignore storage errors in restricted or test environments
  }
  if (typeof document !== 'undefined' && document.documentElement) {
    document.documentElement.setAttribute('data-theme', next);
    document.documentElement.style.colorScheme = next;
  }
  return next;
}

const ALLOWED_EXAM_TYPES = ['fill_blank', 'typed_recall', 'translate'];

export const DEFAULT_EXAM_SETTINGS = {
  wordCount: 10,
  selectionMode: 'random', // 'random' | 'due_or_oldest' | 'manual'
  topicFilter: 'all',
  enabledTypes: ['fill_blank', 'typed_recall', 'translate'],
  activeRecallHideTarget: true,
  timerMode: 'none', // 'none' | 'countdown'
  manualWordIds: [],
};

/**
 * Normalize exam settings so only supported types ('fill_blank', 'typed_recall', 'translate') are retained.
 */
export function sanitizeExamSettings(settings) {
  const merged = {
    ...DEFAULT_EXAM_SETTINGS,
    ...(settings && typeof settings === 'object' ? settings : {}),
  };
  const rawTypes = Array.isArray(merged.enabledTypes) ? merged.enabledTypes : [];
  const filteredTypes = Array.from(new Set(rawTypes.filter((t) => ALLOWED_EXAM_TYPES.includes(t))));
  return {
    ...merged,
    enabledTypes: filteredTypes.length > 0 ? filteredTypes : [...DEFAULT_EXAM_SETTINGS.enabledTypes],
    activeRecallHideTarget:
      typeof merged.activeRecallHideTarget === 'boolean' ? merged.activeRecallHideTarget : true,
  };
}

export function loadStoredExamHistory() {
  try {
    const saved = localStorage.getItem(EXAM_HISTORY_KEY);
    const parsed = saved ? JSON.parse(saved) : [];
    return Array.isArray(parsed) ? parsed.slice(0, 30) : [];
  } catch (e) {
    console.error('Failed to load exam history:', e);
    return [];
  }
}

export function saveStoredExamHistory(history) {
  try {
    const list = Array.isArray(history) ? history.slice(0, 30) : [];
    localStorage.setItem(EXAM_HISTORY_KEY, JSON.stringify(list));
  } catch (e) {
    console.error('Failed to save exam history:', e);
  }
}

function loadStoredExamSettings() {
  try {
    const saved = localStorage.getItem(EXAM_SETTINGS_KEY);
    return saved ? sanitizeExamSettings(JSON.parse(saved)) : sanitizeExamSettings(DEFAULT_EXAM_SETTINGS);
  } catch {
    return sanitizeExamSettings(DEFAULT_EXAM_SETTINGS);
  }
}

function saveStoredExamSettings(settings) {
  try {
    localStorage.setItem(EXAM_SETTINGS_KEY, JSON.stringify(settings));
  } catch (e) {
    console.error('Failed to save exam settings:', e);
  }
}

function loadLocalProgress() {
  try {
    return JSON.parse(localStorage.getItem(LOCAL_KEY) || '{}');
  } catch { return {}; }
}

function loadCustomWords() {
  try {
    return JSON.parse(localStorage.getItem(CUSTOM_WORDS_KEY) || '[]');
  } catch { return []; }
}

function loadLocalEditedWords() {
  try {
    return JSON.parse(localStorage.getItem(LOCAL_EDITED_WORDS_KEY) || '{}');
  } catch { return {}; }
}

function loadLocalDeletedWordIds() {
  try {
    return JSON.parse(localStorage.getItem(LOCAL_DELETED_WORDS_KEY) || '[]');
  } catch { return []; }
}

function saveLocalProgress(progress) {
  localStorage.setItem(LOCAL_KEY, JSON.stringify(progress));
}

function saveCustomWords(words) {
  localStorage.setItem(CUSTOM_WORDS_KEY, JSON.stringify(words));
}

function saveLocalEditedWords(editedWords) {
  localStorage.setItem(LOCAL_EDITED_WORDS_KEY, JSON.stringify(editedWords));
}

function saveLocalDeletedWordIds(deletedWordIds) {
  localStorage.setItem(LOCAL_DELETED_WORDS_KEY, JSON.stringify(deletedWordIds));
}

// Initial word state
function initWordState() {
  return {
    status: 'unseen', // 'unseen' | 'learning' | 'mastered' | 'tested'
    correctStreak: 0, // 0, 1, or 2 (needs 2 for mastered)
    srsStage: 0,
    reviewCount: 0, // completed 2-check quiz cycles
    cycleChecks: 0, // 0 or 1: checks completed in current cycle
    wrongCount: 0,
    weakScore: 0,
    lastReviewedAt: null,
    nextReviewAt: null,
  };
}

const initialSessions = loadStoredChatSessions();

export const useStore = create((set, get) => ({
  // ─── Auth ───────────────────────────────────────────
  user: null,
  setUser: (user) => set({ user }),

  // ─── UI Theme ───────────────────────────────────────
  uiTheme: loadStoredUiTheme(),
  setUiTheme: (theme) => {
    const next = persistAndApplyUiTheme(theme);
    set({ uiTheme: next });
  },
  toggleUiTheme: () => {
    const next = get().uiTheme === 'dark' ? 'light' : 'dark';
    persistAndApplyUiTheme(next);
    set({ uiTheme: next });
  },

  // ─── Vocabulary ─────────────────────────────────────
  customWords: loadCustomWords(),
  editedWords: loadLocalEditedWords(),
  deletedWordIds: loadLocalDeletedWordIds(),
  progress: loadLocalProgress(), // { wordId: { status, correctStreak, srsStage, reviewCount, cycleChecks, lastReviewedAt, nextReviewAt } }
  lastQuizzedWordId: null,

  // ─── AI Tutor & Gemini ──────────────────────────────
  geminiApiKey: getStoredApiKey(),
  geminiModelConfig: getActiveConfig(),
  chatSessions: initialSessions,
  activeSessionId: initialSessions.length > 0 ? initialSessions[0].id : null,
  aiChatHistory: initialSessions.length > 0 ? (initialSessions[0].messages || []) : loadStoredChatHistory(),

  setGeminiModelConfig: (config) => {
    if (config?.model) {
      setActiveConfig(config.model, config.apiVersion || 'v1');
    }
    set({ geminiModelConfig: config });
    const { firestoreSave, progress, customWords, geminiApiKey, aiChatHistory, user, editedWords, deletedWordIds, chatSessions } = get();
    if (user && firestoreSave) {
      firestoreSave(progress, customWords, geminiApiKey, aiChatHistory, config, editedWords, deletedWordIds, chatSessions);
    }
  },

  setGeminiApiKey: (key) => {
    const cleanKey = (key || '').trim();
    saveApiKey(cleanKey);
    set({ geminiApiKey: cleanKey });
    const { firestoreSave, progress, customWords, aiChatHistory, geminiModelConfig, user, editedWords, deletedWordIds, chatSessions } = get();
    if (user && firestoreSave) {
      firestoreSave(progress, customWords, cleanKey, aiChatHistory, geminiModelConfig, editedWords, deletedWordIds, chatSessions);
    }
  },

  setChatSessions: (sessions) => {
    const list = Array.isArray(sessions) ? sessions : [];
    saveStoredChatSessions(list);
    let nextActiveId = get().activeSessionId;
    if (nextActiveId && !list.some(s => s.id === nextActiveId)) {
      nextActiveId = list.length > 0 ? list[0].id : null;
    } else if (!nextActiveId && list.length > 0) {
      nextActiveId = list[0].id;
    }
    const activeSession = list.find(s => s.id === nextActiveId);
    const activeMessages = activeSession ? activeSession.messages : [];
    set({
      chatSessions: list,
      activeSessionId: nextActiveId,
      aiChatHistory: activeMessages,
    });
    const { firestoreSave, progress, customWords, geminiApiKey, geminiModelConfig, editedWords, deletedWordIds } = get();
    if (firestoreSave) {
      firestoreSave(
        progress,
        customWords,
        geminiApiKey,
        activeMessages,
        geminiModelConfig,
        editedWords,
        deletedWordIds,
        list
      );
    }
  },

  setActiveSessionId: (id) => {
    const { chatSessions } = get();
    const session = chatSessions.find(s => s.id === id);
    const messages = session ? session.messages : [];
    set({
      activeSessionId: id,
      aiChatHistory: messages,
    });
  },

  createChatSession: (initialMessage, customTitle) => {
    const newId = `session_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const sessionTitle = (customTitle || '').trim() || formatSessionTitle(new Date());
    const messages = initialMessage ? [initialMessage] : [];
    const newSession = {
      id: newId,
      title: sessionTitle,
      createdAt: Date.now(),
      updatedAt: Date.now(),
      messages,
    };
    set(state => {
      const updatedSessions = [newSession, ...(state.chatSessions || [])];
      saveStoredChatSessions(updatedSessions);
      if (state.firestoreSave) {
        state.firestoreSave(
          state.progress,
          state.customWords,
          state.geminiApiKey,
          messages,
          state.geminiModelConfig,
          state.editedWords,
          state.deletedWordIds,
          updatedSessions
        );
      }
      return {
        chatSessions: updatedSessions,
        activeSessionId: newId,
        aiChatHistory: messages,
      };
    });
    return newSession;
  },

  deleteChatSession: (id) => {
    set(state => {
      const filtered = (state.chatSessions || []).filter(s => s.id !== id);
      saveStoredChatSessions(filtered);
      let nextActiveId = state.activeSessionId;
      if (state.activeSessionId === id) {
        nextActiveId = filtered.length > 0 ? filtered[0].id : null;
      }
      const nextSession = filtered.find(s => s.id === nextActiveId);
      const nextMessages = nextSession ? nextSession.messages : [];
      if (state.firestoreSave) {
        state.firestoreSave(
          state.progress,
          state.customWords,
          state.geminiApiKey,
          nextMessages,
          state.geminiModelConfig,
          state.editedWords,
          state.deletedWordIds,
          filtered
        );
      }
      return {
        chatSessions: filtered,
        activeSessionId: nextActiveId,
        aiChatHistory: nextMessages,
      };
    });
  },

  updateActiveSessionMessages: (messagesOrUpdater) => {
    set(state => {
      const activeId = state.activeSessionId;
      if (!activeId) return {};
      const currentSession = (state.chatSessions || []).find(s => s.id === activeId);
      const currentMessages = currentSession?.messages || [];
      const newMessages = typeof messagesOrUpdater === 'function'
        ? messagesOrUpdater(currentMessages)
        : messagesOrUpdater;
      const trimmed = Array.isArray(newMessages) ? newMessages.slice(-50) : [];
      const updatedSessions = (state.chatSessions || []).map(s => {
        if (s.id === activeId) {
          return {
            ...s,
            messages: trimmed,
            updatedAt: Date.now(),
          };
        }
        return s;
      });
      saveStoredChatSessions(updatedSessions);
      if (state.firestoreSave) {
        state.firestoreSave(
          state.progress,
          state.customWords,
          state.geminiApiKey,
          trimmed,
          state.geminiModelConfig,
          state.editedWords,
          state.deletedWordIds,
          updatedSessions
        );
      }
      return {
        chatSessions: updatedSessions,
        aiChatHistory: trimmed,
      };
    });
  },

  setAiChatHistory: (messages) => {
    const trimmed = Array.isArray(messages) ? messages.slice(-50) : [];
    saveStoredChatHistory(trimmed);
    const { activeSessionId } = get();
    if (activeSessionId) {
      get().updateActiveSessionMessages(trimmed);
    } else {
      set({ aiChatHistory: trimmed });
    }
  },

  getAllWords: () => {
    const { customWords, editedWords, deletedWordIds } = get();
    const deletedSet = new Set(deletedWordIds || []);

    const processedDefaults = DEFAULT_VOCAB
      .filter(w => !deletedSet.has(w.id))
      .map(w => (editedWords[w.id] ? { ...w, ...editedWords[w.id] } : w));

    const processedCustom = customWords
      .filter(w => !deletedSet.has(w.id))
      .map(w => (editedWords[w.id] ? { ...w, ...editedWords[w.id] } : w));

    return [...processedDefaults, ...processedCustom];
  },

  getWordState: (id) => {
    const { progress } = get();
    return progress[id] || initWordState();
  },

  // ─── Settings ───────────────────────────────────────
  srsMode: 'standard',
  setSrsMode: (mode) => set({ srsMode: mode }),

  interleaveMode: 'balanced',
  setInterleaveMode: (mode) => set({ interleaveMode: mode }),

  showMeaningFirst: true, // true = auto-show meaning | false = flip card
  setShowMeaningFirst: (v) => set({ showMeaningFirst: v }),

  topicFilter: 'all',
  setTopicFilter: (t) => set({ topicFilter: t }),

  // ─── Exam Settings (TOEIC & Work Arena) ──────────────
  examSettings: loadStoredExamSettings(),
  setExamSettings: (settingsOrUpdater) => {
    set(state => {
      const rawSettings = typeof settingsOrUpdater === 'function'
        ? settingsOrUpdater(state.examSettings)
        : { ...state.examSettings, ...settingsOrUpdater };
      const newSettings = sanitizeExamSettings(rawSettings);
      saveStoredExamSettings(newSettings);
      if (state.firestoreSave) {
        state.firestoreSave(
          state.progress,
          state.customWords,
          state.geminiApiKey,
          state.aiChatHistory,
          state.geminiModelConfig,
          state.editedWords,
          state.deletedWordIds,
          state.chatSessions,
          newSettings,
          state.examHistory
        );
      }
      return { examSettings: newSettings };
    });
  },

  // ─── Exam History (AI Exam Feedback History) ─────────
  examHistory: loadStoredExamHistory(),

  saveExamHistoryRecord: (record) => {
    if (!record || !record.id) return;
    set(state => {
      const current = state.examHistory || [];
      const trimmed = [record, ...current.filter(r => r.id !== record.id)].slice(0, 30);
      saveStoredExamHistory(trimmed);
      if (state.firestoreSave) {
        state.firestoreSave(
          state.progress,
          state.customWords,
          state.geminiApiKey,
          state.aiChatHistory,
          state.geminiModelConfig,
          state.editedWords,
          state.deletedWordIds,
          state.chatSessions,
          state.examSettings,
          trimmed
        );
      }
      return { examHistory: trimmed };
    });
  },

  deleteExamHistoryRecord: (recordId) => {
    set(state => {
      const current = state.examHistory || [];
      const trimmed = current.filter(r => r.id !== recordId).slice(0, 30);
      saveStoredExamHistory(trimmed);
      if (state.firestoreSave) {
        state.firestoreSave(
          state.progress,
          state.customWords,
          state.geminiApiKey,
          state.aiChatHistory,
          state.geminiModelConfig,
          state.editedWords,
          state.deletedWordIds,
          state.chatSessions,
          state.examSettings,
          trimmed
        );
      }
      return { examHistory: trimmed };
    });
  },

  // ─── Firestore sync handler (set by App.jsx) ─────────
  firestoreSave: null,
  setFirestoreSave: (fn) => set({ firestoreSave: fn }),

  // ─── History log ────────────────────────────────────
  history: [],
  addHistory: (entry) => set(state => ({
    history: [entry, ...state.history].slice(0, 6),
  })),

  // ─── Stats ──────────────────────────────────────────
  sessionCorrect: 0,
  sessionTotal: 0,
  addQuizResult: (correct) => set(state => ({
    sessionCorrect: state.sessionCorrect + (correct ? 1 : 0),
    sessionTotal: state.sessionTotal + 1,
  })),

  // ─── Core progress actions ───────────────────────────
  updateWordState: (id, updates) => {
    set(state => {
      const newProgress = {
        ...state.progress,
        [id]: { ...(state.progress[id] || initWordState()), ...updates },
      };
      saveLocalProgress(newProgress);
      // Trigger Firestore save if logged in
      if (state.firestoreSave) {
        state.firestoreSave(
          newProgress,
          state.customWords,
          state.geminiApiKey,
          state.aiChatHistory,
          state.geminiModelConfig,
          state.editedWords,
          state.deletedWordIds,
          state.chatSessions
        );
      }
      return { progress: newProgress };
    });
  },

  markSeen: (id) => {
    const { getWordState, updateWordState, addHistory, getAllWords } = get();
    const ws = getWordState(id);
    const word = getAllWords().find(w => w.id === id);
    if (ws.status === 'unseen') {
      updateWordState(id, { status: 'learning', lastReviewedAt: Date.now() });
      addHistory({ type: 'seen', word: word?.word || id, time: Date.now() });
    }
  },

  markLearning: (id) => {
    const { getWordState, updateWordState, addHistory, getAllWords } = get();
    const ws = getWordState(id);
    const word = getAllWords().find(w => w.id === id);
    if (ws.status !== 'mastered') {
      updateWordState(id, {
        status: 'learning',
        correctStreak: 0,
        lastReviewedAt: Date.now(),
      });
      addHistory({ type: 'seen', word: word?.word || id, time: Date.now() });
    }
  },

  markMastered: (id, extraUpdates = {}) => {
    const { getWordState, updateWordState, srsMode, addHistory, getAllWords } = get();
    const ws = getWordState(id);
    const word = getAllWords().find(w => w.id === id);
    const newStage = Math.min((ws.srsStage || 0) + 1, 5);
    const interval = getNextInterval(newStage, srsMode);
    updateWordState(id, {
      status: 'mastered',
      correctStreak: 2,
      srsStage: newStage,
      lastReviewedAt: Date.now(),
      nextReviewAt: Date.now() + interval,
      ...extraUpdates,
    });
    addHistory({
      type: 'mastered',
      word: word?.word || id,
      time: Date.now(),
      ...(extraUpdates.reviewCount !== undefined ? { reviewCount: extraUpdates.reviewCount } : {}),
    });
  },

  handleQuizAnswer: (wordId, correct) => {
    const { getWordState, updateWordState, markMastered, addHistory, getAllWords, addQuizResult } = get();
    const ws = getWordState(wordId);
    const word = getAllWords().find(w => w.id === wordId);
    set({ lastQuizzedWordId: wordId });
    addQuizResult(correct);

    if (correct) {
      const newStreak = (ws.correctStreak || 0) + 1;
      const nextCycle = (ws.cycleChecks || 0) + 1;
      const completedPair = nextCycle >= 2;
      const nextReviewCount = (ws.reviewCount || 0) + (completedPair ? 1 : 0);
      const finalCycleChecks = completedPair ? 0 : nextCycle;

      const nextWeakScore = Math.max((ws.weakScore || 0) - 1, 0);
      const currentWrongCount = ws.wrongCount || 0;

      if (newStreak >= 2) {
        markMastered(wordId, {
          reviewCount: nextReviewCount,
          cycleChecks: finalCycleChecks,
          weakScore: nextWeakScore,
          wrongCount: currentWrongCount,
        });
      } else {
        updateWordState(wordId, {
          correctStreak: newStreak,
          reviewCount: nextReviewCount,
          cycleChecks: finalCycleChecks,
          weakScore: nextWeakScore,
          wrongCount: currentWrongCount,
          lastReviewedAt: Date.now(),
        });
        addHistory({ type: 'correct', streak: newStreak, word: word?.word || wordId, time: Date.now() });
      }
    } else {
      // Wrong: reset streak and cycleChecks, keep reviewCount, maybe demote SRS
      const newStage = Math.max((ws.srsStage || 0) - 1, 0);
      updateWordState(wordId, {
        correctStreak: 0,
        cycleChecks: 0,
        reviewCount: ws.reviewCount || 0,
        wrongCount: (ws.wrongCount || 0) + 1,
        weakScore: Math.min((ws.weakScore || 0) + 2, 6),
        srsStage: newStage,
        lastReviewedAt: Date.now(),
        status: 'learning',
        nextReviewAt: null,
      });
      addHistory({ type: 'wrong', word: word?.word || wordId, time: Date.now() });
    }
  },

  // SRS check: move mastered/tested words back to learning if due
  checkSrsReview: () => {
    const { progress, updateWordState } = get();
    const now = Date.now();
    Object.entries(progress).forEach(([id, ws]) => {
      if ((ws.status === 'mastered' || ws.status === 'tested') && ws.nextReviewAt && ws.nextReviewAt <= now) {
        updateWordState(id, {
          status: 'learning',
          correctStreak: 1, // only needs 1 more correct
        });
      }
    });
  },

  // ─── Exam Arena actions ──────────────────────────────
  recordExamResults: (results) => {
    if (!Array.isArray(results) || results.length === 0) return;
    set(state => {
      const newProgress = { ...state.progress };
      const now = Date.now();
      const allWords = state.getAllWords();
      const newHistory = [...(state.history || [])];

      results.forEach(res => {
        const { wordId, isPass, score } = res;
        const currentWs = newProgress[wordId] || initWordState();
        const wordObj = allWords.find(w => w.id === wordId);

        if (isPass) {
          newProgress[wordId] = {
            ...currentWs,
            status: 'tested',
            nextReviewAt: now + 14 * 24 * 60 * 60 * 1000, // 14 days
            srsStage: (currentWs.srsStage || 0) + 1,
            weakScore: Math.max((currentWs.weakScore || 0) - 2, 0),
            wrongCount: currentWs.wrongCount || 0,
            lastReviewedAt: now,
          };
          newHistory.unshift({
            type: 'tested_pass',
            word: wordObj?.word || wordId,
            score: score !== undefined ? score : 10,
            time: now,
          });
        } else {
          newProgress[wordId] = {
            ...currentWs,
            status: 'learning',
            correctStreak: 0,
            srsStage: 0,
            wrongCount: (currentWs.wrongCount || 0) + 1,
            weakScore: Math.min((currentWs.weakScore || 0) + 2, 6),
            nextReviewAt: now,
            lastReviewedAt: now,
          };
          newHistory.unshift({
            type: 'tested_fail',
            word: wordObj?.word || wordId,
            score: score !== undefined ? score : 0,
            time: now,
          });
        }
      });

      saveLocalProgress(newProgress);
      if (state.firestoreSave) {
        state.firestoreSave(
          newProgress,
          state.customWords,
          state.geminiApiKey,
          state.aiChatHistory,
          state.geminiModelConfig,
          state.editedWords,
          state.deletedWordIds,
          state.chatSessions,
          state.examSettings
        );
      }

      return {
        progress: newProgress,
        history: newHistory.slice(0, 10),
      };
    });
  },

  // ─── Custom words & Word Modifications ───────────────
  addCustomWords: (words) => {
    set(state => {
      const newCustom = [...state.customWords, ...words];
      saveCustomWords(newCustom);
      if (state.firestoreSave) {
        state.firestoreSave(
          state.progress,
          newCustom,
          state.geminiApiKey,
          state.aiChatHistory,
          state.geminiModelConfig,
          state.editedWords,
          state.deletedWordIds,
          state.chatSessions
        );
      }
      return { customWords: newCustom };
    });
  },

  updateWord: (id, updatedFields) => {
    set(state => {
      const currentEdited = state.editedWords || {};
      const newEdited = {
        ...currentEdited,
        [id]: { ...(currentEdited[id] || {}), ...updatedFields },
      };
      saveLocalEditedWords(newEdited);

      // If it is in customWords, update customWords directly
      let newCustom = state.customWords;
      if (state.customWords.some(w => w.id === id)) {
        newCustom = state.customWords.map(w => (w.id === id ? { ...w, ...updatedFields } : w));
        saveCustomWords(newCustom);
      }

      if (state.firestoreSave) {
        state.firestoreSave(
          state.progress,
          newCustom,
          state.geminiApiKey,
          state.aiChatHistory,
          state.geminiModelConfig,
          newEdited,
          state.deletedWordIds,
          state.chatSessions
        );
      }

      return {
        editedWords: newEdited,
        customWords: newCustom,
      };
    });
  },

  deleteWord: (id) => {
    set(state => {
      const currentDeleted = state.deletedWordIds || [];
      const newDeleted = currentDeleted.includes(id) ? currentDeleted : [...currentDeleted, id];
      saveLocalDeletedWordIds(newDeleted);

      const newCustom = (state.customWords || []).filter(w => w.id !== id);
      saveCustomWords(newCustom);

      const newProgress = { ...state.progress };
      delete newProgress[id];
      saveLocalProgress(newProgress);

      const newEdited = { ...(state.editedWords || {}) };
      delete newEdited[id];
      saveLocalEditedWords(newEdited);

      if (state.firestoreSave) {
        state.firestoreSave(
          newProgress,
          newCustom,
          state.geminiApiKey,
          state.aiChatHistory,
          state.geminiModelConfig,
          newEdited,
          newDeleted,
          state.chatSessions
        );
      }

      return {
        deletedWordIds: newDeleted,
        customWords: newCustom,
        progress: newProgress,
        editedWords: newEdited,
      };
    });
  },

  deleteCustomWord: (id) => {
    get().deleteWord(id);
  },

  restoreAllDefaults: () => {
    set(state => {
      const defaultIds = new Set(DEFAULT_VOCAB.map(w => w.id));
      const newDeleted = (state.deletedWordIds || []).filter(id => !defaultIds.has(id));
      const newEdited = { ...(state.editedWords || {}) };
      defaultIds.forEach(id => {
        delete newEdited[id];
      });

      saveLocalDeletedWordIds(newDeleted);
      saveLocalEditedWords(newEdited);

      if (state.firestoreSave) {
        state.firestoreSave(
          state.progress,
          state.customWords,
          state.geminiApiKey,
          state.aiChatHistory,
          state.geminiModelConfig,
          newEdited,
          newDeleted,
          state.chatSessions
        );
      }

      return {
        deletedWordIds: newDeleted,
        editedWords: newEdited,
      };
    });
  },

  resetProgress: () => {
    set(state => {
      const newProgress = {};
      saveLocalProgress(newProgress);
      if (state.firestoreSave) {
        state.firestoreSave(
          newProgress,
          state.customWords,
          state.geminiApiKey,
          state.aiChatHistory,
          state.geminiModelConfig,
          state.editedWords,
          state.deletedWordIds,
          state.chatSessions
        );
      }
      return {
        progress: newProgress,
        lastQuizzedWordId: null,
        sessionCorrect: 0,
        sessionTotal: 0,
        history: [],
      };
    });
  },

  loadFromFirestore: (data) => {
    if (!data) return;
    const {
      progress,
      customWords,
      geminiApiKey,
      aiChatHistory,
      aiChatSessions,
      geminiModelConfig,
      editedWords,
      deletedWordIds,
      examSettings,
      examHistory,
    } = data;
    if (examSettings && typeof examSettings === 'object') {
      const mergedSettings = sanitizeExamSettings(examSettings);
      saveStoredExamSettings(mergedSettings);
    }
    if (Array.isArray(examHistory)) {
      const trimmedHistory = examHistory.slice(0, 30);
      saveStoredExamHistory(trimmedHistory);
    }
    if (progress) {
      saveLocalProgress(progress);
    }
    if (customWords) {
      saveCustomWords(customWords);
    }
    if (editedWords && typeof editedWords === 'object') {
      saveLocalEditedWords(editedWords);
    }
    if (Array.isArray(deletedWordIds)) {
      saveLocalDeletedWordIds(deletedWordIds);
    }
    const updates = {
      progress: progress || {},
      customWords: customWords || [],
    };
    if (editedWords && typeof editedWords === 'object') {
      updates.editedWords = editedWords;
    }
    if (Array.isArray(deletedWordIds)) {
      updates.deletedWordIds = deletedWordIds;
    }
    if (examSettings && typeof examSettings === 'object') {
      updates.examSettings = sanitizeExamSettings(examSettings);
    }
    if (Array.isArray(examHistory)) {
      updates.examHistory = examHistory.slice(0, 30);
    }
    if (typeof geminiApiKey === 'string' && geminiApiKey.trim()) {
      saveApiKey(geminiApiKey.trim());
      updates.geminiApiKey = geminiApiKey.trim();
    }
    if (geminiModelConfig?.model) {
      setActiveConfig(geminiModelConfig.model, geminiModelConfig.apiVersion || 'v1');
      updates.geminiModelConfig = geminiModelConfig;
    }

    if (Array.isArray(aiChatSessions) && aiChatSessions.length > 0) {
      saveStoredChatSessions(aiChatSessions);
      updates.chatSessions = aiChatSessions;
      const currentActive = get().activeSessionId;
      if (!currentActive || !aiChatSessions.some(s => s.id === currentActive)) {
        updates.activeSessionId = aiChatSessions[0].id;
      }
      const activeSession = aiChatSessions.find(s => s.id === (updates.activeSessionId || currentActive)) || aiChatSessions[0];
      updates.aiChatHistory = activeSession?.messages || [];
      saveStoredChatHistory(updates.aiChatHistory);
    } else if (Array.isArray(aiChatHistory) && aiChatHistory.length > 0) {
      saveStoredChatHistory(aiChatHistory);
      updates.aiChatHistory = aiChatHistory;
      if (!get().chatSessions || get().chatSessions.length === 0) {
        const fallbackSession = {
          id: `session_${Date.now()}_legacy`,
          title: formatSessionTitle(new Date()),
          createdAt: Date.now(),
          updatedAt: Date.now(),
          messages: aiChatHistory.slice(-50),
        };
        saveStoredChatSessions([fallbackSession]);
        updates.chatSessions = [fallbackSession];
        updates.activeSessionId = fallbackSession.id;
      }
    }

    set(updates);
  },

  // ─── Google Sheets import ─────────────────────────────
  sheetsUrl: localStorage.getItem('vocab_sheets_url') || '',
  setSheetsUrl: (url) => {
    localStorage.setItem('vocab_sheets_url', url);
    set({ sheetsUrl: url });
  },
}));
