import { useState, useMemo } from 'react';
import {
  Card,
  Tag,
  Typography,
  Button,
  Progress,
  Alert,
  Flex,
  Space,
  Tooltip,
} from 'antd';
import {
  SoundOutlined,
  CheckCircleOutlined,
  CloseCircleOutlined,
  ArrowRightOutlined,
  FieldTimeOutlined,
  MessageOutlined,
  WarningOutlined,
  SwapOutlined,
} from '@ant-design/icons';
import { speakText } from '../utils/srs';
import { useStore } from '../store/useStore';
import { renderHighlightedExample } from '../utils/exampleHighlight';
import { isRepeatedlyMissed, isWeakWord, findConfusableTip } from '../utils/weakWords';
import { getWordRelations } from '../utils/wordRelations';
import WordRelationsRow from './WordRelationsRow';
import WordNoteCallout from './WordNoteCallout';

const { Text, Paragraph } = Typography;

export function QuizCard({ question, word, onAnswer, onNext }) {
  const [answerState, setAnswerState] = useState({ question: null, selected: null });
  const wordState = useStore(s => s.progress[word?.id]);
  const getAllWords = useStore(s => s.getAllWords);
  const confusableTip = useMemo(
    () => (word ? findConfusableTip(word, getAllWords()) : null),
    [word, getAllWords]
  );
  const relations = useMemo(() => getWordRelations(word), [word]);

  const answered = answerState.question === question && answerState.selected !== null;
  const selected = answerState.question === question ? answerState.selected : null;

  const handleSelect = (opt) => {
    if (answered) return;
    setAnswerState({ question, selected: opt });
    const correct = opt.correct;
    if (correct) {
      speakText(word.word, 'en-US');
    }
    onAnswer(correct);
  };

  const isEnToVi = question.direction === 'en->vi';
  const correctOption = question.options.find(o => o.correct);

  return (
    <Card
      className="card quiz-card"
      styles={{ body: { padding: '26px' } }}
    >
      {/* Header row: Badge, Counter, Direction and Step Progress */}
      <Flex justify="space-between" align="center" gap={8} style={{ marginBottom: 16 }}>
        <Space size={8} wrap>
          <Tag
            icon={<FieldTimeOutlined />}
            className="card-badge"
            style={{
              padding: '3px 10px',
              borderRadius: 'var(--radius-pill)',
              fontSize: '0.76rem',
              fontWeight: 700,
              margin: 0,
              background: 'var(--quiz-tint)',
              borderColor: 'var(--quiz-border)',
              color: 'var(--quiz-accent)',
            }}
          >
            Kiểm tra {isEnToVi ? '1/2' : '2/2'}
          </Tag>
          <Tooltip title="Tăng +1 mỗi khi hoàn thành 2 lần kiểm tra. Hệ thống luôn ưu tiên kiểm tra từ có bộ đếm thấp.">
            <Tag
              style={{
                padding: '3px 10px',
                borderRadius: 'var(--radius-pill)',
                fontFamily: 'var(--font-mono)',
                fontVariantNumeric: 'tabular-nums',
                fontSize: '0.74rem',
                fontWeight: 600,
                margin: 0,
                cursor: 'help',
                background: 'var(--info-tint)',
                borderColor: 'var(--info-border)',
                color: 'var(--info)',
              }}
            >
              Bộ đếm: {wordState?.reviewCount || 0}
            </Tag>
          </Tooltip>
          {isRepeatedlyMissed(wordState) && (
            <Tag
              icon={<WarningOutlined />}
              style={{
                padding: '3px 10px',
                borderRadius: 'var(--radius-pill)',
                fontFamily: 'var(--font-mono)',
                fontVariantNumeric: 'tabular-nums',
                fontSize: '0.74rem',
                fontWeight: 600,
                margin: 0,
                background: 'var(--danger-tint)',
                borderColor: 'var(--danger-border)',
                color: 'var(--danger)',
              }}
            >
              Hay nhầm ({wordState.wrongCount})
            </Tag>
          )}
          <Text
            style={{
              fontSize: '0.76rem',
              color: 'var(--quiz-accent)',
              fontWeight: 600,
              textTransform: 'uppercase',
              letterSpacing: '0.04em',
            }}
          >
            {isEnToVi ? 'Tiếng Anh → Tiếng Việt' : 'Tiếng Việt → Tiếng Anh'}
          </Text>
        </Space>

        <div style={{ width: 64, flexShrink: 0 }}>
          <Progress
            percent={isEnToVi ? 50 : 100}
            size="small"
            showInfo={false}
            strokeColor="var(--quiz-accent)"
            railColor="var(--border-strong)"
          />
        </div>
      </Flex>

      {/* Quiz Prompt */}
      <div
        className="quiz-prompt"
        style={{
          marginBottom: 22,
          userSelect: 'text',
        }}
      >
        <Flex align="center" gap={12} wrap="wrap">
          <h2
            className="study-headword"
            style={{
              margin: 0,
              fontSize: isEnToVi ? 'clamp(1.85rem, 3.6vw, 2.4rem)' : 'clamp(1.45rem, 3vw, 1.95rem)',
              fontFamily: isEnToVi ? 'var(--font-serif)' : 'var(--font-display)',
            }}
          >
            {question.prompt}
          </h2>
          {isEnToVi && word?.phonetic && (
            <span className="ipa-text">{word.phonetic}</span>
          )}
          {isEnToVi && (
            <Tooltip title="Phát âm">
              <Button
                type="text"
                shape="circle"
                className="btn-speak"
                icon={<SoundOutlined style={{ fontSize: '1.2rem', color: 'var(--quiz-accent)' }} />}
                onClick={() => speakText(question.prompt, 'en-US')}
                aria-label="Phát âm"
              />
            </Tooltip>
          )}
        </Flex>
      </div>

      {/* 4 Quiz Options */}
      <div className="quiz-options-bento" style={{ marginBottom: 20 }}>
        {question.options.map((opt, idx) => {
          let optionClass = 'quiz-option';
          let icon = null;

          if (answered) {
            if (opt.correct) {
              optionClass += ' quiz-option--correct';
              icon = <CheckCircleOutlined style={{ fontSize: '1.1rem', color: 'var(--success)', flexShrink: 0 }} />;
            } else if (selected === opt) {
              optionClass += ' quiz-option--wrong';
              icon = <CloseCircleOutlined style={{ fontSize: '1.1rem', color: 'var(--danger)', flexShrink: 0 }} />;
            } else {
              optionClass += ' quiz-option--dim';
            }
          }

          return (
            <button
              type="button"
              key={opt.id}
              className={optionClass}
              onClick={() => handleSelect(opt)}
              disabled={answered}
            >
              <span style={{ flex: 1, minWidth: 0, wordBreak: 'break-word' }}>{opt.text}</span>
              <Flex align="center" gap={8} style={{ flexShrink: 0 }}>
                {icon}
                <span className="keycap">{idx + 1}</span>
              </Flex>
            </button>
          );
        })}
      </div>

      {/* Answer feedback alert */}
      {answered && (
        <Alert
          type={selected?.correct ? 'success' : 'error'}
          showIcon
          style={{
            borderRadius: 'var(--radius-md)',
            borderWidth: 1,
            marginBottom: 4,
          }}
          title={
            <Flex justify="space-between" align="center" wrap="wrap" gap={8}>
              <Text
                strong
                style={{
                  fontSize: '1rem',
                  color: selected?.correct ? 'var(--success)' : 'var(--danger)',
                }}
              >
                {selected?.correct ? 'Chính xác! Làm tốt lắm.' : 'Chưa chính xác!'}
              </Text>
              <Button
                size="small"
                icon={<SoundOutlined />}
                onClick={() => speakText(word.word, 'en-US')}
                style={{
                  borderRadius: 'var(--radius-sm)',
                  fontSize: '0.78rem',
                }}
              >
                Nghe từ
              </Button>
            </Flex>
          }
          description={
            <Flex vertical gap={12} style={{ marginTop: 8, minWidth: 0 }}>
              {!selected?.correct && (
                <div
                  style={{
                    padding: '10px 12px',
                    borderRadius: 'var(--radius-sm)',
                    background: 'var(--danger-tint)',
                    border: '1px solid var(--danger-border)',
                  }}
                >
                  <Text style={{ fontSize: '0.8rem', color: 'var(--danger)', display: 'block' }}>
                    Đáp án đúng là:
                  </Text>
                  <Text strong style={{ fontSize: '1.02rem', color: 'var(--text-primary)' }}>
                    {correctOption?.text}
                  </Text>
                </div>
              )}

              {/* Meanings */}
              <Flex vertical gap={4}>
                <Text style={{ fontSize: '0.88rem', color: 'var(--text-primary)' }}>
                  <Text
                    strong
                    style={{
                      textTransform: 'uppercase',
                      fontSize: '0.74rem',
                      marginRight: 6,
                      color: 'var(--text-muted)',
                    }}
                  >
                    Nghĩa:
                  </Text>
                  <Text strong style={{ color: 'var(--text-primary)' }}>{word.vi}</Text>
                </Text>
                {word.en && (
                  <Text style={{ fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
                    <Text
                      strong
                      style={{
                        textTransform: 'uppercase',
                        fontSize: '0.74rem',
                        marginRight: 6,
                        color: 'var(--text-muted)',
                      }}
                    >
                      Definition:
                    </Text>
                    <span>{word.en}</span>
                  </Text>
                )}
              </Flex>

              {(relations.synonyms.length > 0 || relations.antonyms.length > 0) ? (
                <WordRelationsRow
                  synonyms={relations.synonyms}
                  antonyms={relations.antonyms}
                  variant="quiz"
                />
              ) : null}

              {/* Example */}
              {word.example && (
                <div className="feedback-example">
                  <Flex justify="space-between" align="center" style={{ marginBottom: 6 }}>
                    <Space size={6}>
                      <MessageOutlined style={{ color: 'var(--brand-accent)', fontSize: '0.82rem' }} />
                      <Text
                        style={{
                          fontSize: '0.74rem',
                          fontWeight: 600,
                          textTransform: 'uppercase',
                          color: 'var(--text-muted)',
                        }}
                      >
                        Câu ví dụ
                      </Text>
                    </Space>
                    <Button
                      size="small"
                      className="btn-speak-example"
                      icon={<SoundOutlined />}
                      onClick={() => speakText(word.example, 'en-US')}
                      style={{
                        borderRadius: 'var(--radius-pill)',
                        fontSize: '0.72rem',
                        height: 24,
                        padding: '0 8px',
                      }}
                    >
                      Nghe câu
                    </Button>
                  </Flex>

                  <div style={{ fontSize: '0.92rem', fontStyle: 'italic', color: 'var(--text-primary)', lineHeight: 1.55 }}>
                    &ldquo;{renderHighlightedExample(word.example, word.word)}&rdquo;
                  </div>

                  {word.exampleVi && (
                    <Flex
                      align="start"
                      gap={6}
                      style={{
                        marginTop: 8,
                        paddingTop: 6,
                        borderTop: '1px dashed var(--border-subtle)',
                      }}
                    >
                      <Tag
                        style={{
                          margin: 0,
                          fontSize: '0.68rem',
                          fontWeight: 600,
                          background: 'var(--info-tint)',
                          borderColor: 'var(--info-border)',
                          color: 'var(--info)',
                        }}
                      >
                        Dịch
                      </Tag>
                      <Text style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                        {word.exampleVi}
                      </Text>
                    </Flex>
                  )}
                </div>
              )}

              <WordNoteCallout note={word?.note} />

              {confusableTip && (!selected?.correct || isWeakWord(wordState) || confusableTip.type === 'toeic') && (
                <div
                  className="study-inset"
                  style={{
                    padding: '8px 12px',
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: 8,
                    fontSize: '0.84rem',
                    color: 'var(--text-secondary)',
                  }}
                >
                  <SwapOutlined aria-hidden="true" style={{ color: 'var(--quiz-accent)', marginTop: 3, flexShrink: 0 }} />
                  <span>
                    <Text strong style={{ fontSize: '0.82rem', color: 'var(--text-primary)' }}>
                      Phân biệt dễ nhầm:{' '}
                    </Text>
                    {confusableTip.tip}
                  </span>
                </div>
              )}

              {!selected?.correct && (
                <Paragraph style={{ margin: 0, fontSize: '0.8rem', fontStyle: 'italic', color: 'var(--text-muted)' }}>
                  Streak đặt lại về 0/2 — từ được tăng ưu tiên hỏi lại trong lượt Bộ đếm hiện tại!
                </Paragraph>
              )}

              {/* Next Button */}
              <div style={{ marginTop: 4 }}>
                <Button
                  type="primary"
                  size="large"
                  className="btn-quiz-next"
                  onClick={onNext}
                  block
                  icon={<ArrowRightOutlined />}
                  style={{
                    height: 44,
                    fontWeight: 600,
                    fontSize: '0.96rem',
                    borderRadius: 'var(--radius-md)',
                  }}
                >
                  Tiếp theo
                </Button>
              </div>
            </Flex>
          }
        />
      )}
    </Card>
  );
}

export default QuizCard;
