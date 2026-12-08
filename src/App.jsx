import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { Button, Flex, Spin, Typography, Result, Card, Tag } from 'antd';
import {
  SlidersOutlined,
  TrophyOutlined,
  RobotOutlined,
} from '@ant-design/icons';
import { useStore } from './store/useStore';
import { useAuth } from './hooks/useAuth';
import { useLearningEngine } from './hooks/useLearningEngine';
import { hasActiveOverlayLock } from './utils/overlayScrollLock';
import Header from './components/Header';
import Dashboard from './components/Dashboard';
import FilterBar from './components/FilterBar';
import LearnCard from './components/LearnCard';
import QuizCard from './components/QuizCard';
import VocabListModal from './components/VocabListModal';
import AddWordModal from './components/AddWordModal';
import EditWordModal from './components/EditWordModal';
import HistoryBar from './components/HistoryBar';
import AiTutorModal from './components/AiTutorModal';
import ExamPage from './components/Exam/ExamPage';
import './App.css';

const { Text } = Typography;

export default function App() {
  const { loading, syncStatus, signInWithGoogle, signOutUser } = useAuth();
  const checkSrsReview = useStore(s => s.checkSrsReview);
  const markLearning = useStore(s => s.markLearning);
  const markMastered = useStore(s => s.markMastered);
  const handleQuizAnswer = useStore(s => s.handleQuizAnswer);
  const resetProgress = useStore(s => s.resetProgress);
  const getAllWords = useStore(s => s.getAllWords);
  const customWords = useStore(s => s.customWords);
  const editedWords = useStore(s => s.editedWords);
  const deletedWordIds = useStore(s => s.deletedWordIds);
  const showMeaningFirst = useStore(s => s.showMeaningFirst);

  const { getNextCard, filteredWords } = useLearningEngine();

  // Navigation tab: 'learn' | 'exam'
  const [viewMode, setViewMode] = useState('learn');

  // Current card state
  const [currentCard, setCurrentCard] = useState(null);
  const [_cardsSinceLastQuiz, setCardsSinceLastQuiz] = useState(0);
  const [_pinnedWordId, setPinnedWordId] = useState(null);
  const [isTransitioning, setIsTransitioning] = useState(false);

  const cardsSinceLastQuizRef = useRef(0);
  const pinnedWordIdRef = useRef(null);

  // Modals
  const [showList, setShowList] = useState(false);
  const [showAdd, setShowAdd] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [editingWord, setEditingWord] = useState(null);
  const [showAiTutor, setShowAiTutor] = useState(false);

  const totalWords = useMemo(() => {
    void customWords;
    void editedWords;
    void deletedWordIds;
    return getAllWords();
  }, [getAllWords, customWords, editedWords, deletedWordIds]);

  // SRS background check every 3 seconds
  useEffect(() => {
    const t = setInterval(() => {
      checkSrsReview();
    }, 3000);
    return () => clearInterval(t);
  }, [checkSrsReview]);

  // Get next card
  const advance = useCallback((afterQuiz = false) => {
    checkSrsReview();
    setIsTransitioning(true);
    setTimeout(() => {
      const newCount = afterQuiz ? 0 : cardsSinceLastQuizRef.current + 1;
      cardsSinceLastQuizRef.current = newCount;
      setCardsSinceLastQuiz(newCount);

      const pinned = pinnedWordIdRef.current;
      pinnedWordIdRef.current = null;
      setPinnedWordId(null);

      const card = getNextCard(newCount, pinned);
      setCurrentCard(card);
      setIsTransitioning(false);
    }, 300);
  }, [getNextCard, checkSrsReview]);

  // Initial load
  useEffect(() => {
    if (!loading) {
      const card = getNextCard(0, null);
      setCurrentCard(card);
    }
  }, [loading, getNextCard]);

  // Keyboard shortcuts
  useEffect(() => {
    const handleKey = (e) => {
      if (viewMode !== 'learn') return;
      if (hasActiveOverlayLock()) return;
      if (showAiTutor || showList || showAdd || Boolean(editingWord)) return;
      const target = e.target;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }

      if (['1', '2', '3', '4'].includes(e.key) && currentCard?.type === 'quiz') {
        const idx = parseInt(e.key, 10) - 1;
        const opts = currentCard.question?.options;
        if (opts && opts[idx]) {
          document.querySelectorAll('.quiz-option')[idx]?.click();
        }
        return;
      }

      if (e.key === ' ') {
        const flipFrontBtn = document.querySelector('.flip-card-inner:not(.is-flipped) .btn-flip-front');
        const nextQuizBtn = document.querySelector('.btn-quiz-next');
        if (flipFrontBtn) {
          e.preventDefault();
          flipFrontBtn.click();
        } else if (nextQuizBtn) {
          e.preventDefault();
          nextQuizBtn.click();
        }
        return;
      }

      if (e.key === 'Enter') {
        const nextQuizBtn = document.querySelector('.btn-quiz-next');
        const understoodBtn = document.querySelector('.flip-card-inner.is-flipped .btn-understood');
        const flipFrontBtn = document.querySelector('.flip-card-inner:not(.is-flipped) .btn-flip-front');
        if (nextQuizBtn) {
          nextQuizBtn.click();
        } else if (understoodBtn) {
          understoodBtn.click();
        } else if (flipFrontBtn) {
          flipFrontBtn.click();
        }
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [currentCard, viewMode, showAiTutor, showList, showAdd, editingWord]);

  // Handlers
  const handleUnderstood = () => {
    if (!currentCard) return;
    markLearning(currentCard.word.id);
    advance(false);
  };

  const handleMastered = () => {
    if (!currentCard) return;
    markMastered(currentCard.word.id);
    advance(false);
  };

  const handleQuizAnswered = (correct) => {
    if (!currentCard) return;
    handleQuizAnswer(currentCard.word.id, correct);
  };

  const handleNextQuiz = () => {
    advance(true);
  };

  const handleStudyFromList = useCallback((wordId) => {
    if (!wordId) return;
    pinnedWordIdRef.current = wordId;
    setPinnedWordId(wordId);
    setViewMode('learn');
    setTimeout(() => {
      const card = getNextCard(0, wordId);
      setCurrentCard(card);
      pinnedWordIdRef.current = null;
      setPinnedWordId(null);
    }, 100);
  }, [getNextCard]);

  const handleStudyWord = (word) => {
    if (!word?.id) return;
    handleStudyFromList(word.id);
  };

  const handleWordSaved = (updatedFields) => {
    if (currentCard?.word?.id && editingWord && currentCard.word.id === editingWord.id) {
      setCurrentCard(prev => {
        if (!prev || !prev.word || prev.word.id !== editingWord.id) return prev;
        return {
          ...prev,
          word: { ...prev.word, ...updatedFields },
        };
      });
    }
  };

  const handleResetProgress = () => {
    resetProgress();
    cardsSinceLastQuizRef.current = 0;
    setCardsSinceLastQuiz(0);
    pinnedWordIdRef.current = null;
    setPinnedWordId(null);
    const card = getNextCard(0, null);
    setCurrentCard(card);
  };

  // If the word currently shown on card is deleted, advance immediately
  useEffect(() => {
    if (currentCard?.word?.id && deletedWordIds?.includes(currentCard.word.id)) {
      advance(false);
    }
  }, [deletedWordIds, currentCard, advance]);

  const handleAddClose = (firstWord) => {
    setShowAdd(false);
    if (firstWord) {
      handleStudyWord(firstWord);
    }
  };

  const modePill = (() => {
    if (currentCard?.type === 'learn') {
      return {
        label: 'Thẻ ghi nhớ',
        color: 'var(--learn-accent)',
        bg: 'var(--learn-tint)',
        border: 'var(--learn-border)',
      };
    }
    if (currentCard?.type === 'quiz') {
      return {
        label: 'Kiểm tra nhanh',
        color: 'var(--quiz-accent)',
        bg: 'var(--quiz-tint)',
        border: 'var(--quiz-border)',
      };
    }
    return {
      label: 'Hoàn thành',
      color: 'var(--success)',
      bg: 'var(--success-tint)',
      border: 'var(--success-border)',
    };
  })();

  if (loading) {
    return (
      <Flex vertical align="center" justify="center" style={{ minHeight: '100vh', gap: 16 }}>
        <Spin size="large" />
        <Typography.Text type="secondary">Đang tải dữ liệu...</Typography.Text>
      </Flex>
    );
  }

  return (
    <div className="studio-shell">
      <Header
        onSignIn={signInWithGoogle}
        onSignOut={signOutUser}
        syncStatus={syncStatus}
        activeTab={viewMode}
        onTabChange={setViewMode}
        onOpenList={() => setShowList(true)}
        onOpenAdd={() => setShowAdd(true)}
        onOpenTutor={() => setShowAiTutor(true)}
        totalWordsCount={totalWords.length}
        hasActiveWord={Boolean(currentCard?.word)}
      />

      <main className="studio-workspace">
        {viewMode === 'exam' ? (
          <ExamPage onBackToStudy={() => setViewMode('learn')} />
        ) : (
          <div className="studio-bento-grid">
            {/* Center Learning Stage */}
            <div className="studio-center-col">
              <div className="stage-toolbar">
                <Flex align="center" gap={10} wrap="wrap">
                  <Text
                    strong
                    style={{
                      fontFamily: 'var(--font-display)',
                      fontSize: '1.1rem',
                      letterSpacing: '-0.015em',
                      color: 'var(--text-primary)',
                    }}
                  >
                    Phòng học chủ động
                  </Text>
                  <Tag
                    style={{
                      margin: 0,
                      borderRadius: 'var(--radius-pill)',
                      fontSize: '0.74rem',
                      fontWeight: 600,
                      background: modePill.bg,
                      borderColor: modePill.border,
                      color: modePill.color,
                    }}
                  >
                    {modePill.label}
                  </Tag>
                </Flex>

                <Button
                  icon={<SlidersOutlined />}
                  type={showSettings ? 'primary' : 'default'}
                  onClick={() => setShowSettings(v => !v)}
                  style={{ borderRadius: 'var(--radius-md)' }}
                >
                  Bộ lọc ({filteredWords.length}/{totalWords.length})
                </Button>
              </div>

              {showSettings && <FilterBar onResetProgress={handleResetProgress} />}

              <div
                className={`card-area ${isTransitioning ? 'fade-out' : 'fade-in'}`}
              >
                {currentCard === null && (
                  <Card
                    className="all-done-card"
                    styles={{ body: { padding: '36px 28px' } }}
                  >
                    <Result
                      icon={<TrophyOutlined style={{ color: 'var(--success)', fontSize: '2.75rem' }} />}
                      title={
                        <span style={{ color: 'var(--text-primary)', fontSize: '1.5rem', fontWeight: 700 }}>
                          Xuất sắc!
                        </span>
                      }
                      subTitle={
                        <Flex vertical gap={4}>
                          <Typography.Text type="secondary" style={{ fontSize: '0.95rem' }}>
                            {filteredWords.length === 0
                              ? 'Chủ đề này chưa có từ vựng nào.'
                              : 'Bạn đã hoàn thành tất cả từ vựng trong chủ đề này.'}
                          </Typography.Text>
                          <Typography.Text type="secondary" style={{ fontSize: '0.85rem' }}>
                            Hệ thống sẽ tự động đưa từ về ôn lại theo lịch SRS.
                          </Typography.Text>
                        </Flex>
                      }
                    />
                  </Card>
                )}

                {currentCard?.type === 'learn' && (
                  <LearnCard
                    key={`${currentCard.word.id}-${showMeaningFirst}`}
                    word={currentCard.word}
                    onUnderstood={handleUnderstood}
                    onMastered={handleMastered}
                    onEditWord={(w) => setEditingWord(w)}
                  />
                )}

                {currentCard?.type === 'quiz' && (
                  <QuizCard
                    key={currentCard.word.id}
                    question={currentCard.question}
                    word={currentCard.word}
                    onAnswer={handleQuizAnswered}
                    onNext={handleNextQuiz}
                  />
                )}

                <Text
                  style={{
                    fontFamily: 'var(--font-mono)',
                    fontSize: '0.72rem',
                    color: 'var(--text-muted)',
                    textAlign: 'center',
                    display: 'block',
                  }}
                >
                  [Space] Lật thẻ · [Enter] Tiếp theo · [1-4] Chọn đáp án
                </Text>
              </div>
            </div>

            {/* Right Telemetry & Bento Column */}
            <aside className="studio-right-col">
              <Dashboard />

              <section className="bento-tutor-cta" aria-label="Trợ lý AI TOEIC">
                <Text
                  strong
                  style={{
                    fontFamily: 'var(--font-display)',
                    fontSize: '0.875rem',
                    color: 'var(--text-primary)',
                  }}
                >
                  Trợ lý AI TOEIC
                </Text>
                {currentCard?.type === 'quiz' ? (
                  <Text style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                    Đang làm bài kiểm tra chủ đề <strong>{currentCard.word.topic}</strong>. AI sẵn sàng giải thích ngữ cảnh &amp; collocations sau khi bạn trả lời.
                  </Text>
                ) : currentCard?.word && showMeaningFirst ? (
                  <Flex vertical gap={2}>
                    <Text strong style={{ fontSize: '0.88rem', color: 'var(--text-primary)' }}>
                      {currentCard.word.vi}
                    </Text>
                    <Text style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                      Chủ đề: {currentCard.word.topic} · Lật thẻ rồi hỏi AI mở rộng câu TOEIC.
                    </Text>
                  </Flex>
                ) : currentCard?.word ? (
                  <Flex vertical gap={2}>
                    <span className="study-headword" style={{ fontSize: '1.25rem' }}>
                      {currentCard.word.word}
                    </span>
                    <Text style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                      {currentCard.word.vi}
                    </Text>
                  </Flex>
                ) : (
                  <Text style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                    Giải thích ngữ cảnh TOEIC, collocations và đặt câu ví dụ tức thì.
                  </Text>
                )}
                <Button
                  type="primary"
                  block
                  icon={<RobotOutlined />}
                  onClick={() => setShowAiTutor(true)}
                  style={{ borderRadius: 'var(--radius-md)', fontWeight: 600 }}
                >
                  {currentCard?.word ? 'Hỏi AI về từ này' : 'Mở AI Vocab Tutor'}
                </Button>
              </section>

              <HistoryBar
                onSelectWord={(wordText) => {
                  const found = getAllWords().find(w => w.word === wordText);
                  if (found) handleStudyFromList(found.id);
                }}
              />
            </aside>
          </div>
        )}
      </main>

      {showList && (
        <VocabListModal
          onClose={() => setShowList(false)}
          onStudyWord={handleStudyWord}
          onEditWord={(w) => setEditingWord(w)}
        />
      )}

      {showAdd && <AddWordModal onClose={handleAddClose} />}

      <EditWordModal
        word={editingWord}
        isOpen={!!editingWord}
        onClose={() => setEditingWord(null)}
        onSaved={handleWordSaved}
      />

      <AiTutorModal
        currentWord={currentCard?.word}
        open={showAiTutor}
        onClose={() => setShowAiTutor(false)}
      />
    </div>
  );
}
