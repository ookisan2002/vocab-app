import { useState } from 'react';
import { Flex, Spin, Typography, Segmented, Space, message } from 'antd';
import { FormOutlined, HistoryOutlined } from '@ant-design/icons';
import { useStore } from '../../store/useStore';
import {
  generateExamQuestions,
  gradeExamTranslations,
  gradeFallbackExamTranslations,
  evaluateTypedRecallAnswer,
} from '../../services/geminiService';
import { estimateToeicLevel, filterExamTypes } from './examHelpers';
import ExamSetup from './ExamSetup';
import ExamRoom from './ExamRoom';
import ExamResult from './ExamResult';
import ExamHistoryList from './ExamHistoryList';
import ExamHistoryDetail from './ExamHistoryDetail';

const { Title, Text } = Typography;

export default function ExamPage({ onBackToStudy }) {
  const geminiApiKey = useStore(s => s.geminiApiKey);
  const examSettings = useStore(s => s.examSettings);
  const recordExamResults = useStore(s => s.recordExamResults);
  const examHistory = useStore(s => s.examHistory || []);
  const saveExamHistoryRecord = useStore(s => s.saveExamHistoryRecord);
  const getAllWords = useStore(s => s.getAllWords);

  const [phase, setPhase] = useState('setup'); // 'setup' | 'generating' | 'taking' | 'evaluating' | 'results'
  const [activeTab, setActiveTab] = useState('setup'); // 'setup' | 'history'
  const [selectedHistoryRecord, setSelectedHistoryRecord] = useState(null);
  const [latestSavedRecord, setLatestSavedRecord] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [results, setResults] = useState([]);

  // Phase 1 -> Phase 2: Generate Questions
  const handleStartExam = async (selectedWords, enabledTypes) => {
    setPhase('generating');
    try {
      const validTypes = filterExamTypes(enabledTypes);
      const generated = await generateExamQuestions(geminiApiKey, selectedWords, validTypes);
      if (!Array.isArray(generated) || generated.length === 0) {
        throw new Error('Không thể khởi tạo đề thi.');
      }
      setQuestions(generated);
      setPhase('taking');
    } catch (err) {
      console.error('Lỗi sinh đề thi:', err);
      message.error(err.message || 'Lỗi khi tạo đề thi. Đang quay lại trang cài đặt.');
      setPhase('setup');
    }
  };

  // Phase 2 -> Phase 3: Submit & AI Grading
  const handleSubmitExam = async (userAnswers, hintLevels = {}) => {
    setPhase('evaluating');
    try {
      // 1. Separate translation questions for AI batch grading
      const translationQuestions = questions.filter(q => q.type === 'translate');
      let gradedTranslations = [];

      if (translationQuestions.length > 0) {
        const submissions = translationQuestions.map(q => ({
          id: q.id,
          wordId: q.wordId,
          targetWord: q.targetWord,
          viPrompt: q.viPrompt,
          studentTranslation: userAnswers[q.id] || '',
          suggestedSentence: q.suggestedSentence || '',
        }));

        gradedTranslations = await gradeExamTranslations(geminiApiKey, submissions);
      }

      // 2. Assemble results for all question types
      const finalResults = questions.map(q => {
        const usedHintLevel = hintLevels[q.id] || 0;

        if (q.type === 'translate') {
          const graded = gradedTranslations.find(g => g.id === q.id) || gradeFallbackExamTranslations([{
            id: q.id,
            targetWord: q.targetWord,
            studentTranslation: userAnswers[q.id] || '',
            suggestedSentence: q.suggestedSentence || '',
          }])[0];

          return {
            questionId: q.id,
            wordId: q.wordId,
            targetWord: q.targetWord,
            type: q.type,
            prompt: q.viPrompt,
            userAnswer: userAnswers[q.id] || '',
            correctAnswer: q.suggestedSentence,
            score: graded.score,
            isPass: graded.isPass,
            feedback: graded.feedback,
            grammarNotes: graded.grammarNotes,
            betterAlternative: graded.betterAlternative,
            collocationNote: q.collocationNote || graded?.collocationNote,
            mistakeTag: graded?.mistakeTag,
            usedHintLevel,
          };
        }

        if (q.type === 'typed_recall') {
          const rawInput = userAnswers[q.id] || '';
          const evaluated = evaluateTypedRecallAnswer(
            rawInput,
            q.targetWord,
            q.acceptedAnswers || [],
            usedHintLevel
          );

          return {
            questionId: q.id,
            wordId: q.wordId,
            targetWord: q.targetWord,
            type: q.type,
            prompt: q.prompt,
            userAnswer: rawInput.trim() || '(Chưa nhập)',
            correctAnswer: q.targetWord,
            score: evaluated.score,
            isPass: evaluated.isPass,
            feedback: evaluated.feedback,
            explanation: q.explanation,
            collocationNote: q.collocationNote,
            mistakeTag: evaluated.mistakeTag,
            usedHintLevel,
            betterAlternative: q.prompt ? q.prompt.replace(/_{3,}/, q.targetWord) : q.targetWord,
          };
        }

        // fill_blank
        const ans = userAnswers[q.id];
        const isPass = Boolean(ans && ans.toLowerCase() === (q.correctOption || '').toLowerCase());

        return {
          questionId: q.id,
          wordId: q.wordId,
          targetWord: q.targetWord,
          type: q.type,
          prompt: q.prompt,
          userAnswer: ans || '(Chưa chọn)',
          correctAnswer: q.correctOption,
          score: isPass ? 10 : 0,
          isPass,
          feedback: isPass
            ? `Chính xác! Lựa chọn từ "${q.correctOption}" hoàn toàn chuẩn xác.`
            : `Chưa chính xác. Đáp án đúng cho câu này là "${q.correctOption}".`,
          explanation: q.explanation,
          collocationNote: q.collocationNote,
          mistakeTag: undefined,
          usedHintLevel,
          betterAlternative: q.prompt ? q.prompt.replace(/_{3,}/, q.correctOption) : q.correctOption,
        };
      });

      // 3. Persist results in Store & SRS progression
      recordExamResults(finalResults);
      setResults(finalResults);

      // 4. Build ExamHistoryRecord (4-part closed feedback structure)
      const allWords = getAllWords();
      const totalQuestions = finalResults.length;
      const passCount = finalResults.filter(r => r.isPass).length;
      const failCount = totalQuestions - passCount;
      const accuracy = totalQuestions > 0 ? Math.round((passCount / totalQuestions) * 100) : 0;

      const estimatedBand = estimateToeicLevel(accuracy).label;

      const now = Date.now();
      const pad = (n) => String(n).padStart(2, '0');
      const d = new Date(now);
      const formattedDate = `${pad(d.getHours())}:${pad(d.getMinutes())} - ${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;

      const TYPE_NAME_MAP = {
        fill_blank: 'Chọn cụm & ngữ cảnh TOEIC',
        typed_recall: 'Tự gõ điền từ',
        translate: 'Viết câu tình huống công sở',
      };

      const feedbackItems = finalResults.map(r => {
        const wordObj = allWords.find(w => w.id === r.wordId || (w.word && r.targetWord && w.word.toLowerCase() === r.targetWord.toLowerCase()));
        const typeName = TYPE_NAME_MAP[r.type] || 'Kiểm tra từ vựng';

        const aiFeedbackText = [r.feedback, r.grammarNotes, r.explanation].filter(Boolean).join(' ')
          || (r.isPass ? 'Câu trả lời chuẩn xác theo ngữ cảnh.' : 'Cần ôn luyện thêm ngữ pháp và cách dùng từ.');

        return {
          wordId: r.wordId || '',
          targetWord: r.targetWord || wordObj?.word || '',
          wordVi: wordObj?.vi || '',
          type: r.type,
          typeName,
          contextPrompt: r.prompt || '',
          userAnswer: r.userAnswer || '',
          isPass: r.isPass,
          score: r.score !== undefined ? r.score : (r.isPass ? 10 : 0),
          aiFeedback: aiFeedbackText,
          betterAlternative: r.betterAlternative || r.correctAnswer || '',
          mistakeTag: r.mistakeTag || '',
          collocationNote: r.collocationNote || '',
          usedHintLevel: r.usedHintLevel || 0,
        };
      });

      const newHistoryRecord = {
        id: `exam_${now}_${Math.random().toString(36).substring(2, 7)}`,
        title: `Bài thi ${totalQuestions} từ - ${formattedDate}`,
        timestamp: now,
        formattedDate,
        topic: examSettings.topicFilter || 'all',
        totalQuestions,
        passCount,
        failCount,
        accuracy,
        estimatedBand,
        feedbackItems,
      };

      saveExamHistoryRecord(newHistoryRecord);
      setLatestSavedRecord(newHistoryRecord);
      setPhase('results');
    } catch (err) {
      console.error('Lỗi khi chấm điểm bài thi:', err);
      message.error('Lỗi trong quá trình chấm điểm. Đang hiển thị kết quả cơ bản.');
      setPhase('results');
    }
  };

  const handleRetake = () => {
    setQuestions([]);
    setResults([]);
    setSelectedHistoryRecord(null);
    setPhase('setup');
    setActiveTab('setup');
  };

  const handleExitExam = () => {
    setQuestions([]);
    setResults([]);
    setPhase('setup');
  };

  const handleViewInHistory = (record) => {
    const target = record || latestSavedRecord;
    setPhase('setup');
    setActiveTab('history');
    setSelectedHistoryRecord(target);
  };

  const handleOpenHistory = () => {
    setSelectedHistoryRecord(null);
    setActiveTab('history');
  };

  const handlePracticeMissedWords = () => {
    const weakResults = results.filter((r) => !r.isPass || (r.usedHintLevel || 0) >= 2);
    if (weakResults.length === 0) return;

    const allWords = getAllWords();
    const matchedMap = new Map();
    weakResults.forEach((r) => {
      const found = allWords.find(
        (w) =>
          (r.wordId && w.id === r.wordId) ||
          (w.word && r.targetWord && w.word.toLowerCase() === r.targetWord.toLowerCase())
      );
      if (found && !matchedMap.has(found.id)) {
        matchedMap.set(found.id, found);
      }
    });

    const missedWords = Array.from(matchedMap.values());
    if (missedWords.length === 0) {
      message.warning('Không tìm thấy từ vựng tương ứng để thực hành lại.');
      return;
    }

    const remediationTypes = filterExamTypes(['typed_recall', 'translate']);
    handleStartExam(
      missedWords,
      remediationTypes.length > 0 ? remediationTypes : filterExamTypes(examSettings.enabledTypes)
    );
  };

  return (
    <div className="exam-workspace-shell">
      {/* Top Tab Bar: visible only when not taking an active test */}
      {phase === 'setup' && (
        <Flex justify="center">
          <Segmented
            size="large"
            value={activeTab}
            onChange={(val) => {
              setActiveTab(val);
              if (val === 'history') {
                setSelectedHistoryRecord(null);
              }
            }}
            options={[
              {
                label: (
                  <Space size={6} style={{ padding: '0 8px', fontWeight: 600 }}>
                    <FormOutlined />
                    <span>Tạo bài thi mới</span>
                  </Space>
                ),
                value: 'setup',
              },
              {
                label: (
                  <Space size={6} style={{ padding: '0 8px', fontWeight: 600 }}>
                    <HistoryOutlined />
                    <span>Lịch sử bài thi ({examHistory.length})</span>
                  </Space>
                ),
                value: 'history',
              },
            ]}
          />
        </Flex>
      )}

      {/* 1. SETUP / HISTORY PHASE */}
      {phase === 'setup' && (
        <>
          {activeTab === 'setup' ? (
            <ExamSetup
              onStartExam={handleStartExam}
              onBackToStudy={onBackToStudy}
              onOpenHistory={handleOpenHistory}
              historyCount={examHistory.length}
            />
          ) : selectedHistoryRecord ? (
            <ExamHistoryDetail
              record={selectedHistoryRecord}
              onBackToList={() => setSelectedHistoryRecord(null)}
            />
          ) : (
            <ExamHistoryList
              onSelectRecord={(rec) => setSelectedHistoryRecord(rec)}
              onNewExam={() => {
                setSelectedHistoryRecord(null);
                setActiveTab('setup');
              }}
            />
          )}
        </>
      )}

      {/* 2. GENERATING PHASE */}
      {phase === 'generating' && (
        <Flex
          vertical
          align="center"
          justify="center"
          style={{ minHeight: '58vh', padding: '24px 0' }}
        >
          <div
            className="exam-surface-card"
            style={{
              maxWidth: 460,
              width: '100%',
              textAlign: 'center',
              padding: '40px 28px',
            }}
          >
            <Flex vertical align="center" gap={18}>
              <Spin size="large" />
              <Flex vertical gap={6}>
                <Title level={4} style={{ margin: 0, color: 'var(--text-primary)' }}>
                  AI Đang Tạo Đề Kiểm Tra...
                </Title>
                <Text type="secondary" style={{ fontSize: '0.9rem' }}>
                  Đang biên soạn câu hỏi ngữ cảnh TOEIC &amp; công việc từ danh sách từ vựng đã chọn.
                </Text>
              </Flex>
            </Flex>
          </div>
        </Flex>
      )}

      {/* 3. TAKING EXAM PHASE */}
      {phase === 'taking' && (
        <ExamRoom
          questions={questions}
          timerMode={examSettings.timerMode || 'none'}
          activeRecallHideTarget={examSettings.activeRecallHideTarget !== false}
          onSubmitExam={handleSubmitExam}
          onExitExam={handleExitExam}
        />
      )}

      {/* 4. EVALUATING / GRADING PHASE */}
      {phase === 'evaluating' && (
        <Flex
          vertical
          align="center"
          justify="center"
          style={{ minHeight: '58vh', padding: '24px 0' }}
        >
          <div
            className="exam-surface-card"
            style={{
              maxWidth: 460,
              width: '100%',
              textAlign: 'center',
              padding: '40px 28px',
              borderTop: '3px solid var(--success)',
            }}
          >
            <Flex vertical align="center" gap={18}>
              <Spin size="large" />
              <Flex vertical gap={6}>
                <Title level={4} style={{ margin: 0, color: 'var(--text-primary)' }}>
                  Trợ Lý AI Đang Chấm Bài...
                </Title>
                <Text type="secondary" style={{ fontSize: '0.9rem' }}>
                  Đang kiểm tra cách dùng từ, độ rõ ý và gợi ý câu giao tiếp tự nhiên trong công việc.
                </Text>
              </Flex>
            </Flex>
          </div>
        </Flex>
      )}

      {/* 5. RESULTS PHASE */}
      {phase === 'results' && (
        <ExamResult
          results={results}
          savedRecord={latestSavedRecord}
          onViewHistory={handleViewInHistory}
          onRetakeExam={handleRetake}
          onPracticeMissedWords={handlePracticeMissedWords}
          onBackToStudy={onBackToStudy}
        />
      )}
    </div>
  );
}
