import { useState, useEffect, useMemo, useRef } from 'react';
import {
  Flex,
  Typography,
  Button,
  Space,
  Tag,
  Popconfirm,
  Input,
  Progress,
  Modal,
} from 'antd';
import {
  ClockCircleOutlined,
  CheckCircleOutlined,
  CloseOutlined,
  LeftOutlined,
  RightOutlined,
  SendOutlined,
  BulbOutlined,
  EyeOutlined,
  FlagOutlined,
} from '@ant-design/icons';
import { buildProgressiveWordHint } from './examHelpers';

const { Text } = Typography;
const { TextArea } = Input;

function renderBlankPrompt(prompt, answerValue) {
  const displayVal = typeof answerValue === 'string' && answerValue.trim().length > 0
    ? answerValue.trim()
    : '';

  return (prompt || '').split(/_{3,}/).map((part, pIdx, arr) => (
    <span key={pIdx}>
      {part}
      {pIdx < arr.length - 1 && (
        <span
          style={{
            display: 'inline-block',
            minWidth: 88,
            padding: '0 10px',
            margin: '0 4px',
            borderBottom: '2px solid var(--brand-accent)',
            color: displayVal ? 'var(--brand-accent)' : 'var(--text-muted)',
            fontFamily: 'var(--font-sans)',
            fontWeight: 700,
            textAlign: 'center',
          }}
        >
          {displayVal || '_______'}
        </span>
      )}
    </span>
  ));
}

function hasUsedTargetWord(sentence, targetWord) {
  const cleanTarget = (targetWord || '').trim().toLowerCase();
  if (!cleanTarget) return false;
  return (sentence || '').toLowerCase().includes(cleanTarget);
}

function getInitialSeconds(timerMode, questionCount) {
  if (timerMode === '5m') return 5 * 60;
  if (timerMode === '10m') return 10 * 60;
  if (timerMode === '15m') return 15 * 60;
  if (timerMode === 'countdown') return questionCount * 90;
  return 0;
}

export default function ExamRoom({
  questions = [],
  timerMode = 'none',
  activeRecallHideTarget = true,
  onSubmitExam,
  onExitExam,
}) {
  const hasTimer = Boolean(timerMode && timerMode !== 'none');
  const [currentIndex, setCurrentIndex] = useState(0);
  const [userAnswers, setUserAnswers] = useState({});
  const [hintLevels, setHintLevels] = useState({});
  const [flaggedIds, setFlaggedIds] = useState({});
  const [secondsRemaining, setSecondsRemaining] = useState(() =>
    getInitialSeconds(timerMode, questions.length)
  );

  const timerRef = useRef(null);
  const hasAutoSubmitted = useRef(false);
  const userAnswersRef = useRef(userAnswers);
  const hintLevelsRef = useRef(hintLevels);
  useEffect(() => {
    userAnswersRef.current = userAnswers;
  }, [userAnswers]);
  useEffect(() => {
    hintLevelsRef.current = hintLevels;
  }, [hintLevels]);

  // Countdown timer & auto-submit
  useEffect(() => {
    if (!hasTimer) return undefined;

    timerRef.current = setInterval(() => {
      setSecondsRemaining((prev) => {
        if (prev <= 1) {
          clearInterval(timerRef.current);
          if (!hasAutoSubmitted.current) {
            hasAutoSubmitted.current = true;
            setTimeout(() => {
              Modal.warning({
                title: 'Hết giờ làm bài!',
                content: 'Thời gian thi đã kết thúc. Bài làm của bạn đang được tự động gửi đến AI để chấm điểm.',
                okText: 'Xem kết quả',
              });
              onSubmitExam(userAnswersRef.current, hintLevelsRef.current);
            }, 0);
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [hasTimer, onSubmitExam]);

  const currentQ = questions[currentIndex] || null;

  // Format countdown mm:ss
  const formatTime = (secs) => {
    const mins = Math.floor(secs / 60);
    const rem = secs % 60;
    return `${mins.toString().padStart(2, '0')}:${rem.toString().padStart(2, '0')}`;
  };

  // Answer status checks
  const isQuestionAnswered = (q) => {
    if (!q) return false;
    const ans = userAnswers[q.id];
    if (ans === undefined || ans === null) return false;
    if (typeof ans === 'string') return ans.trim().length > 0;
    return Boolean(ans);
  };

  const answeredCount = useMemo(() => {
    return questions.filter((q) => {
      const ans = userAnswers[q.id];
      if (ans === undefined || ans === null) return false;
      if (typeof ans === 'string') return ans.trim().length > 0;
      return Boolean(ans);
    }).length;
  }, [questions, userAnswers]);

  const unansweredCount = questions.length - answeredCount;
  const flaggedCount = useMemo(
    () => questions.filter((q) => Boolean(flaggedIds[q.id])).length,
    [questions, flaggedIds]
  );

  // Handlers
  const handleSelectOption = (opt) => {
    if (!currentQ) return;
    setUserAnswers((prev) => ({
      ...prev,
      [currentQ.id]: opt,
    }));
  };

  const handleTextChange = (e) => {
    if (!currentQ) return;
    const val = e.target.value;
    setUserAnswers((prev) => ({
      ...prev,
      [currentQ.id]: val,
    }));
  };

  const setQuestionHintLevel = (qId, level) => {
    setHintLevels((prev) => ({
      ...prev,
      [qId]: level,
    }));
  };

  const toggleFlag = (qId) => {
    setFlaggedIds((prev) => ({
      ...prev,
      [qId]: !prev[qId],
    }));
  };

  const handleFinalSubmit = () => {
    if (timerRef.current) clearInterval(timerRef.current);
    onSubmitExam(userAnswers, hintLevels);
  };

  const handleConfirmExit = () => {
    if (timerRef.current) clearInterval(timerRef.current);
    onExitExam();
  };

  if (!currentQ) {
    return null;
  }

  const typeMeta = {
    fill_blank: { label: 'Chọn cụm & ngữ cảnh TOEIC', color: 'cyan' },
    typed_recall: { label: 'Tự gõ điền vào câu', color: 'purple' },
    translate: { label: 'Viết câu tình huống công sở', color: 'gold' },
  }[currentQ.type] || { label: 'Kiểm tra', color: 'default' };

  const currentHintLevel = hintLevels[currentQ.id] || 0;
  const shouldHideTarget = Boolean(activeRecallHideTarget && currentHintLevel < 2);
  const isCurrentFlagged = Boolean(flaggedIds[currentQ.id]);
  const progressPct = questions.length > 0 ? Math.round((answeredCount / questions.length) * 100) : 0;

  return (
    <div className="exam-room-split">
      {/* LEFT STICKY RAIL */}
      <aside className="exam-surface-card exam-sidebar-sticky">
        <Flex vertical gap={16}>
          {/* Live Timer */}
          <Flex justify="space-between" align="center" gap={8}>
            <Text strong style={{ color: 'var(--text-primary)', fontSize: '0.9rem' }}>
              TOEIC Arena
            </Text>
            <div
              className={`exam-timer-pill${hasTimer && secondsRemaining <= 60 ? ' urgent' : ''}`}
            >
              <ClockCircleOutlined />
              <span>{hasTimer ? formatTime(secondsRemaining) : 'Không giới hạn'}</span>
            </div>
          </Flex>

          {/* Answered Progress */}
          <Flex vertical gap={6}>
            <Flex justify="space-between" align="center">
              <Text style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                Đã làm{' '}
                <strong className="exam-mono-num" style={{ color: 'var(--text-primary)' }}>
                  {answeredCount}/{questions.length}
                </strong>
              </Text>
              {flaggedCount > 0 && (
                <Text className="exam-mono-num" style={{ fontSize: '0.78rem', color: 'var(--quiz-accent)', fontWeight: 600 }}>
                  <FlagOutlined style={{ marginRight: 4 }} />
                  {flaggedCount} đánh dấu
                </Text>
              )}
            </Flex>
            <Progress
              percent={progressPct}
              showInfo={false}
              size="small"
              strokeColor="var(--brand-primary)"
              railColor="var(--border-strong)"
              style={{ margin: 0 }}
            />
          </Flex>

          {/* Question Matrix Grid */}
          <div className="exam-matrix-grid">
            {questions.map((q, idx) => {
              const isActive = idx === currentIndex;
              const isAnswered = isQuestionAnswered(q);
              const isFlagged = Boolean(flaggedIds[q.id]);

              return (
                <button
                  key={q.id}
                  type="button"
                  className={`exam-q-num-btn${isActive ? ' active' : isAnswered ? ' answered' : ''}${isFlagged ? ' flagged' : ''}`}
                  onClick={() => setCurrentIndex(idx)}
                  aria-label={`Câu ${idx + 1}`}
                >
                  {idx + 1}
                </button>
              );
            })}
          </div>

          {/* Primary Submit & Exit Actions */}
          <Flex vertical gap={8} style={{ paddingTop: 4 }}>
            <Popconfirm
              title={unansweredCount > 0 ? `Còn ${unansweredCount} câu chưa làm!` : 'Xác nhận nộp bài?'}
              description={
                unansweredCount > 0
                  ? 'Những câu chưa trả lời sẽ tính 0 điểm. Bạn vẫn muốn nộp bài ngay?'
                  : 'Bài thi sẽ được gửi đến AI để chấm điểm và phân tích kết quả.'
              }
              okText="Nộp bài"
              cancelText="Xem lại"
              onConfirm={handleFinalSubmit}
              okButtonProps={{ type: 'primary', danger: unansweredCount > 0 }}
            >
              <Button
                type="primary"
                size="large"
                block
                icon={<SendOutlined />}
                style={{ fontWeight: 600 }}
              >
                Nộp bài
              </Button>
            </Popconfirm>

            <Popconfirm
              title="Thoát phòng thi?"
              description="Tiến trình làm bài hiện tại sẽ bị hủy và không được lưu."
              okText="Thoát"
              cancelText="Làm tiếp"
              okButtonProps={{ danger: true }}
              onConfirm={handleConfirmExit}
            >
              <Button
                danger
                block
                icon={<CloseOutlined />}
              >
                Thoát
              </Button>
            </Popconfirm>
          </Flex>
        </Flex>
      </aside>

      {/* RIGHT ACTIVE PAPER SHEET */}
      <section className="exam-surface-card" style={{ borderTop: '3px solid var(--quiz-accent)' }}>
        <Flex vertical gap={22}>
          {/* Paper Sheet Header */}
          <Flex justify="space-between" align="center" wrap="wrap" gap={10}>
            <Space size={10} wrap>
              <Text strong className="exam-mono-num" style={{ color: 'var(--text-primary)', fontSize: '1.05rem' }}>
                Câu {currentIndex + 1} / {questions.length}
              </Text>
              <Tag color={typeMeta.color} style={{ borderRadius: 'var(--radius-sm)', margin: 0, fontWeight: 600 }}>
                {typeMeta.label}
              </Tag>
              {isQuestionAnswered(currentQ) && (
                <Tag color="success" icon={<CheckCircleOutlined />} style={{ borderRadius: 'var(--radius-sm)', margin: 0 }}>
                  Đã làm
                </Tag>
              )}
            </Space>

            <Button
              size="small"
              icon={<FlagOutlined />}
              onClick={() => toggleFlag(currentQ.id)}
              style={
                isCurrentFlagged
                  ? {
                      background: 'var(--quiz-tint)',
                      borderColor: 'var(--quiz-border)',
                      color: 'var(--quiz-accent)',
                      fontWeight: 600,
                    }
                  : undefined
              }
            >
              {isCurrentFlagged ? 'Đã đánh dấu' : 'Đánh dấu'}
            </Button>
          </Flex>

          {/* TYPE 1: FILL_BLANK */}
          {currentQ.type === 'fill_blank' && (
            <Flex vertical gap={20}>
              <div className="exam-inset-box" style={{ padding: '20px 22px' }}>
                <div className="exam-reading-prompt">
                  {renderBlankPrompt(currentQ.prompt, userAnswers[currentQ.id])}
                </div>
              </div>

              <Flex vertical gap={10}>
                <Text style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                  Chọn đáp án đúng nhất để điền vào chỗ trống:
                </Text>
                <div className="exam-options-bento">
                  {(currentQ.options || []).map((opt, optIdx) => {
                    const isSelected = userAnswers[currentQ.id] === opt;
                    const letter = String.fromCharCode(65 + optIdx);

                    return (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => handleSelectOption(opt)}
                        className={`exam-option-tile${isSelected ? ' selected' : ''}`}
                        style={{ width: '100%', textAlign: 'left', fontFamily: 'inherit' }}
                      >
                        <span
                          className="keycap"
                          style={
                            isSelected
                              ? {
                                  background: 'var(--brand-primary)',
                                  borderColor: 'var(--brand-primary)',
                                  color: '#FFFFFF',
                                }
                              : undefined
                          }
                        >
                          {letter}
                        </span>
                        <Text strong style={{ fontSize: '0.96rem', color: 'var(--text-primary)' }}>
                          {opt}
                        </Text>
                      </button>
                    );
                  })}
                </div>
              </Flex>
            </Flex>
          )}

          {/* TYPE 2: TYPED_RECALL */}
          {currentQ.type === 'typed_recall' && (
            <Flex vertical gap={18}>
              <div className="exam-inset-box" style={{ padding: '20px 22px' }}>
                <div className="exam-reading-prompt">
                  {renderBlankPrompt(currentQ.prompt, userAnswers[currentQ.id])}
                </div>
                {currentQ.viHint && (
                  <Text type="secondary" style={{ fontSize: '0.86rem', display: 'block', marginTop: 10 }}>
                    Gợi ý nghĩa: <strong style={{ color: 'var(--text-primary)' }}>{currentQ.viHint}</strong>
                  </Text>
                )}
              </div>

              <Input
                size="large"
                value={userAnswers[currentQ.id] || ''}
                onChange={handleTextChange}
                placeholder="Gõ từ tiếng Anh phù hợp vào chỗ trống..."
                autoComplete="off"
                style={{
                  borderRadius: 'var(--radius-md)',
                  fontSize: '1rem',
                  padding: '10px 14px',
                }}
              />

              <Flex align="center" justify="space-between" wrap="wrap" gap={8}>
                <Space size={8} wrap>
                  {currentHintLevel === 0 && (
                    <>
                      <Button
                        size="small"
                        icon={<BulbOutlined />}
                        onClick={() => setQuestionHintLevel(currentQ.id, 1)}
                      >
                        Gợi ý chữ cái
                      </Button>
                      <Button
                        size="small"
                        icon={<EyeOutlined />}
                        onClick={() => setQuestionHintLevel(currentQ.id, 2)}
                      >
                        Hiện đáp án
                      </Button>
                    </>
                  )}
                  {currentHintLevel === 1 && (
                    <>
                      <Tag
                        className="exam-mono-num"
                        style={{
                          margin: 0,
                          borderRadius: 'var(--radius-sm)',
                          background: 'var(--quiz-tint)',
                          borderColor: 'var(--quiz-border)',
                          color: 'var(--quiz-accent)',
                          fontWeight: 700,
                          letterSpacing: '0.04em',
                        }}
                      >
                        {buildProgressiveWordHint(currentQ.targetWord)}
                      </Tag>
                      <Button
                        size="small"
                        icon={<EyeOutlined />}
                        onClick={() => setQuestionHintLevel(currentQ.id, 2)}
                      >
                        Hiện đáp án
                      </Button>
                    </>
                  )}
                  {currentHintLevel >= 2 && (
                    <Space size={6}>
                      <Text type="secondary" style={{ fontSize: '0.82rem' }}>
                        Đáp án:
                      </Text>
                      <Tag
                        style={{
                          margin: 0,
                          borderRadius: 'var(--radius-sm)',
                          background: 'var(--brand-tint)',
                          borderColor: 'var(--brand-border)',
                          color: 'var(--brand-accent)',
                          fontWeight: 700,
                        }}
                      >
                        {currentQ.targetWord}
                      </Tag>
                    </Space>
                  )}
                </Space>
              </Flex>
            </Flex>
          )}

          {/* TYPE 3: TRANSLATE */}
          {currentQ.type === 'translate' && (
            <Flex vertical gap={18}>
              <div className="exam-inset-box" style={{ padding: '20px 22px' }}>
                <Text type="secondary" style={{ fontSize: '0.8rem', display: 'block', marginBottom: 6 }}>
                  Xử lý tình huống công việc (1–2 câu ngắn, tự nhiên):
                </Text>
                <div className="exam-reading-prompt" style={{ fontWeight: 500 }}>
                  {currentQ.viPrompt}
                </div>
              </div>

              <Flex align="center" justify="space-between" wrap="wrap" gap={8}>
                {activeRecallHideTarget && currentHintLevel === 0 && (
                  <>
                    <Space size={8}>
                      <BulbOutlined style={{ color: 'var(--quiz-accent)' }} />
                      <Text type="secondary" style={{ fontSize: '0.84rem' }}>
                        Từ mục tiêu đang được ẩn để luyện nhớ chủ động
                      </Text>
                    </Space>
                    <Space size={8} wrap>
                      <Button
                        size="small"
                        icon={<BulbOutlined />}
                        onClick={() => setQuestionHintLevel(currentQ.id, 1)}
                      >
                        Gợi ý chữ cái đầu
                      </Button>
                      <Button
                        size="small"
                        icon={<EyeOutlined />}
                        onClick={() => setQuestionHintLevel(currentQ.id, 2)}
                      >
                        Hiện từ mục tiêu
                      </Button>
                    </Space>
                  </>
                )}

                {activeRecallHideTarget && currentHintLevel === 1 && (
                  <>
                    <Space size={8}>
                      <BulbOutlined style={{ color: 'var(--quiz-accent)' }} />
                      <Text style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                        Gợi ý từ mục tiêu:
                      </Text>
                      <Tag
                        className="exam-mono-num"
                        style={{
                          margin: 0,
                          borderRadius: 'var(--radius-sm)',
                          background: 'var(--quiz-tint)',
                          borderColor: 'var(--quiz-border)',
                          color: 'var(--quiz-accent)',
                          fontWeight: 700,
                          letterSpacing: '0.04em',
                        }}
                      >
                        {buildProgressiveWordHint(currentQ.targetWord)}
                      </Tag>
                    </Space>
                    <Button
                      size="small"
                      icon={<EyeOutlined />}
                      onClick={() => setQuestionHintLevel(currentQ.id, 2)}
                    >
                      Hiện đủ từ
                    </Button>
                  </>
                )}

                {(!activeRecallHideTarget || currentHintLevel >= 2) && (
                  <>
                    <Space size={8}>
                      <BulbOutlined style={{ color: 'var(--quiz-accent)' }} />
                      <Text style={{ fontSize: '0.86rem', color: 'var(--text-primary)' }}>
                        Từ mục tiêu:{' '}
                        <Tag
                          style={{
                            margin: 0,
                            borderRadius: 'var(--radius-sm)',
                            background: 'var(--brand-tint)',
                            borderColor: 'var(--brand-border)',
                            color: 'var(--brand-accent)',
                            fontWeight: 700,
                          }}
                        >
                          {currentQ.targetWord}
                        </Tag>
                      </Text>
                    </Space>

                    {hasUsedTargetWord(userAnswers[currentQ.id], currentQ.targetWord) ? (
                      <Tag color="success" icon={<CheckCircleOutlined />} style={{ margin: 0 }}>
                        Đã dùng &quot;{currentQ.targetWord}&quot;
                      </Tag>
                    ) : (
                      <Tag color="warning" style={{ margin: 0 }}>
                        Cần dùng &quot;{currentQ.targetWord}&quot;
                      </Tag>
                    )}
                  </>
                )}
              </Flex>

              <TextArea
                rows={4}
                value={userAnswers[currentQ.id] || ''}
                onChange={handleTextChange}
                placeholder={
                  shouldHideTarget
                    ? 'Viết 1–2 câu tiếng Anh ngắn gọn phản hồi tình huống công việc...'
                    : `Viết 1–2 câu tiếng Anh ngắn gọn có chứa "${currentQ.targetWord}"...`
                }
                style={{
                  borderRadius: 'var(--radius-md)',
                  fontSize: '1rem',
                  lineHeight: 1.6,
                  padding: '12px 14px',
                }}
              />
            </Flex>
          )}

          {/* Bottom Prev / Next Navigation Row */}
          <Flex
            justify="space-between"
            align="center"
            wrap="wrap"
            gap={12}
            style={{
              paddingTop: 14,
              borderTop: '1px solid var(--border-subtle)',
            }}
          >
            <Button
              icon={<LeftOutlined />}
              onClick={() => setCurrentIndex((idx) => Math.max(0, idx - 1))}
              disabled={currentIndex === 0}
            >
              Câu trước
            </Button>

            {currentIndex < questions.length - 1 ? (
              <Button
                type="primary"
                onClick={() => setCurrentIndex((idx) => Math.min(questions.length - 1, idx + 1))}
                style={{ fontWeight: 600 }}
              >
                Câu tiếp theo <RightOutlined />
              </Button>
            ) : (
              <Popconfirm
                title={unansweredCount > 0 ? `Còn ${unansweredCount} câu chưa làm!` : 'Xác nhận nộp bài?'}
                description={
                  unansweredCount > 0
                    ? 'Những câu chưa trả lời sẽ tính 0 điểm. Bạn vẫn muốn nộp bài ngay?'
                    : 'Bài thi sẽ được gửi đến AI để chấm điểm và phân tích kết quả.'
                }
                okText="Nộp bài"
                cancelText="Xem lại"
                onConfirm={handleFinalSubmit}
                okButtonProps={{ type: 'primary', danger: unansweredCount > 0 }}
              >
                <Button
                  type="primary"
                  icon={<SendOutlined />}
                  style={{ fontWeight: 600 }}
                >
                  Hoàn tất &amp; Nộp bài
                </Button>
              </Popconfirm>
            )}
          </Flex>
        </Flex>
      </section>
    </div>
  );
}
