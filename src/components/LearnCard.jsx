import { useState, useMemo } from 'react';
import {
  Tag,
  Typography,
  Button,
  Space,
  Tooltip,
  Flex,
} from 'antd';
import {
  SoundOutlined,
  EditOutlined,
  BookOutlined,
  MessageOutlined,
  BulbOutlined,
  CheckOutlined,
  UndoOutlined,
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

// Re-export for backward compatibility and test access
export { renderHighlightedExample, getSearchRegex } from '../utils/exampleHighlight';

const { Text, Paragraph } = Typography;

export function LearnCard({ word, onUnderstood, onMastered, onEditWord }) {
  const showMeaningFirst = useStore(s => s.showMeaningFirst);
  const wordState = useStore(s => s.progress[word?.id]);
  const getAllWords = useStore(s => s.getAllWords);
  const reviewCount = wordState?.reviewCount || 0;
  const [flipped, setFlipped] = useState(false);
  const confusableTip = useMemo(
    () => (word ? findConfusableTip(word, getAllWords()) : null),
    [word, getAllWords]
  );
  const relations = useMemo(() => getWordRelations(word), [word]);

  const handleFrontClick = () => {
    const selection = window.getSelection()?.toString();
    if (selection && selection.trim().length > 0) return;
    setFlipped(true);
    speakText(word.word, 'en-US');
  };

  return (
    <div className="deck-stack-wrap">
      <div className="flip-card-perspective">
        <div className={`flip-card-inner${flipped ? ' is-flipped' : ''}`}>
          {/* Front Face */}
          <div
            className="flip-card-face flip-card-face--front flip-card-front"
            onClick={handleFrontClick}
          >
            {/* Top row */}
            <Flex justify="space-between" align="center" wrap="wrap" gap={8}>
              <Space size={8} wrap>
                <Tag
                  icon={<BookOutlined />}
                  className="card-badge"
                  style={{
                    padding: '3px 10px',
                    borderRadius: 'var(--radius-pill)',
                    fontSize: '0.74rem',
                    fontWeight: 700,
                    letterSpacing: '0.04em',
                    margin: 0,
                    background: 'var(--learn-tint)',
                    borderColor: 'var(--learn-border)',
                    color: 'var(--learn-accent)',
                  }}
                >
                  TỪ VỰNG
                </Tag>
                <Tag
                  style={{
                    padding: '3px 10px',
                    borderRadius: 'var(--radius-pill)',
                    fontSize: '0.74rem',
                    fontWeight: 600,
                    margin: 0,
                    background: 'var(--bg-subtle)',
                    borderColor: 'var(--border-subtle)',
                    color: 'var(--text-secondary)',
                  }}
                >
                  {word.topic}
                </Tag>
                <Tag
                  style={{
                    padding: '3px 10px',
                    borderRadius: 'var(--radius-pill)',
                    fontFamily: 'var(--font-mono)',
                    fontVariantNumeric: 'tabular-nums',
                    fontSize: '0.74rem',
                    fontWeight: 600,
                    margin: 0,
                    background: 'var(--info-tint)',
                    borderColor: 'var(--info-border)',
                    color: 'var(--info)',
                  }}
                >
                  Bộ đếm: {reviewCount}
                </Tag>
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
              </Space>

              <Tooltip title="Chỉnh sửa từ vựng này">
                <Button
                  size="small"
                  className="btn-edit-card"
                  icon={<EditOutlined />}
                  onClick={(e) => {
                    e.stopPropagation();
                    onEditWord?.(word);
                  }}
                  style={{
                    borderRadius: 'var(--radius-sm)',
                    fontSize: '0.78rem',
                  }}
                >
                  Sửa từ
                </Button>
              </Tooltip>
            </Flex>

            {/* Center headword / meaning */}
            <Flex
              vertical
              align="center"
              justify="center"
              gap={12}
              style={{ textAlign: 'center', padding: '14px 8px' }}
            >
              {!showMeaningFirst ? (
                <>
                  <h1
                    className="study-headword"
                    style={{ fontSize: 'clamp(2.25rem, 4.5vw, 3.1rem)', margin: 0 }}
                  >
                    {word.word}
                  </h1>
                  {word.phonetic && (
                    <span className="ipa-text">{word.phonetic}</span>
                  )}
                  <Button
                    className="btn-speak"
                    icon={<SoundOutlined />}
                    onClick={(e) => {
                      e.stopPropagation();
                      speakText(word.word, 'en-US');
                    }}
                    style={{
                      borderRadius: 'var(--radius-pill)',
                      marginTop: 4,
                    }}
                  >
                    Nghe phát âm
                  </Button>
                </>
              ) : (
                <>
                  <h1
                    className="study-headword"
                    style={{ fontSize: 'clamp(1.85rem, 4vw, 2.55rem)', margin: 0 }}
                  >
                    {word.vi}
                  </h1>
                  {word.en && (
                    <Text
                      style={{
                        fontSize: '0.95rem',
                        color: 'var(--text-muted)',
                        maxWidth: 460,
                      }}
                    >
                      {word.en}
                    </Text>
                  )}
                </>
              )}
            </Flex>

            {/* Footer flip button */}
            <button
              type="button"
              className="card-flip-hint btn-flip-front"
              onClick={(e) => {
                e.stopPropagation();
                setFlipped(true);
                speakText(word.word, 'en-US');
              }}
              style={{ width: '100%', fontFamily: 'inherit' }}
            >
              Lật thẻ để xem nghĩa, phiên âm &amp; ví dụ TOEIC [Space]
            </button>
          </div>

          {/* Back Face */}
          <div className="flip-card-face flip-card-face--back flip-card-back">
            {/* Top bar */}
            <Flex justify="space-between" align="center" wrap="wrap" gap={8} style={{ marginBottom: 14 }}>
              <Flex align="center" gap={10} wrap="wrap" style={{ minWidth: 0 }}>
                <span className="study-headword" style={{ fontSize: '1.35rem' }}>
                  {word.word}
                </span>
                {word.phonetic && (
                  <span className="ipa-text">{word.phonetic}</span>
                )}
                <Tooltip title="Nghe phát âm">
                  <Button
                    type="text"
                    size="small"
                    shape="circle"
                    className="btn-speak"
                    icon={<SoundOutlined style={{ color: 'var(--learn-accent)' }} />}
                    onClick={() => speakText(word.word, 'en-US')}
                    aria-label="Nghe phát âm"
                  />
                </Tooltip>
              </Flex>

              <Space size={6}>
                <Button
                  size="small"
                  icon={<UndoOutlined />}
                  onClick={() => setFlipped(false)}
                  style={{ borderRadius: 'var(--radius-sm)', fontSize: '0.78rem' }}
                >
                  Lật lại
                </Button>
                <Tooltip title="Chỉnh sửa từ vựng này">
                  <Button
                    size="small"
                    className="btn-edit-card"
                    icon={<EditOutlined />}
                    onClick={() => onEditWord?.(word)}
                    style={{ borderRadius: 'var(--radius-sm)', fontSize: '0.78rem' }}
                  >
                    Sửa từ
                  </Button>
                </Tooltip>
              </Space>
            </Flex>

            {/* Body: Meanings + Relations + Example */}
            <Flex vertical gap={10} style={{ marginBottom: 18, userSelect: 'text', minWidth: 0 }}>
              <div className="study-inset">
                <Text
                  style={{
                    fontSize: '0.72rem',
                    color: 'var(--text-muted)',
                    fontWeight: 600,
                    textTransform: 'uppercase',
                    letterSpacing: '0.05em',
                    display: 'block',
                    marginBottom: 4,
                  }}
                >
                  Nghĩa &amp; Định nghĩa
                </Text>
                <Text strong style={{ fontSize: '1.15rem', color: 'var(--brand-accent)', display: 'block' }}>
                  {word.vi}
                </Text>
                {word.en && (
                  <Paragraph style={{ margin: '6px 0 0', fontSize: '0.92rem', color: 'var(--text-secondary)' }}>
                    {word.en}
                  </Paragraph>
                )}
              </div>

              {(relations.synonyms.length > 0 || relations.antonyms.length > 0) ? (
                <WordRelationsRow
                  synonyms={relations.synonyms}
                  antonyms={relations.antonyms}
                  variant="card"
                />
              ) : null}

              {word.example && (
                <div className="card-example">
                  <Flex justify="space-between" align="center" style={{ marginBottom: 8 }}>
                    <Space size={6}>
                      <MessageOutlined style={{ color: 'var(--learn-accent)', fontSize: '0.85rem' }} />
                      <Text
                        style={{
                          fontSize: '0.72rem',
                          color: 'var(--learn-accent)',
                          fontWeight: 600,
                          textTransform: 'uppercase',
                          letterSpacing: '0.05em',
                        }}
                      >
                        Câu ví dụ TOEIC
                      </Text>
                    </Space>
                    <Button
                      size="small"
                      className="btn-speak-example"
                      icon={<SoundOutlined />}
                      onClick={() => speakText(word.example, 'en-US')}
                      style={{
                        borderRadius: 'var(--radius-pill)',
                        fontSize: '0.75rem',
                        borderColor: 'var(--learn-border)',
                        color: 'var(--learn-accent)',
                      }}
                    >
                      Nghe câu
                    </Button>
                  </Flex>

                  <div style={{ fontSize: '0.95rem', fontStyle: 'italic', color: 'var(--text-primary)', lineHeight: 1.6 }}>
                    &ldquo;{renderHighlightedExample(word.example, word.word)}&rdquo;
                  </div>

                  {word.exampleVi && (
                    <Flex
                      align="start"
                      gap={8}
                      style={{
                        marginTop: 10,
                        paddingTop: 8,
                        borderTop: '1px dashed var(--learn-border)',
                      }}
                    >
                      <Tag
                        style={{
                          margin: 0,
                          fontSize: '0.7rem',
                          fontWeight: 600,
                          background: 'var(--info-tint)',
                          borderColor: 'var(--info-border)',
                          color: 'var(--info)',
                        }}
                      >
                        Dịch
                      </Tag>
                      <Text style={{ fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
                        {word.exampleVi}
                      </Text>
                    </Flex>
                  )}
                </div>
              )}

              <WordNoteCallout note={word.note} />

              {confusableTip && (isWeakWord(wordState) || confusableTip.type === 'toeic') && (
                <div
                  className="study-inset"
                  style={{
                    padding: '8px 12px',
                    fontSize: '0.82rem',
                    color: 'var(--text-secondary)',
                    lineHeight: 1.45,
                  }}
                >
                  <SwapOutlined aria-hidden="true" style={{ color: 'var(--learn-accent)', marginRight: 6 }} />
                  <Text strong style={{ fontSize: '0.8rem', color: 'var(--text-primary)' }}>
                    Phân biệt:{' '}
                  </Text>
                  {confusableTip.tip}
                </div>
              )}
            </Flex>

            {/* Bottom actions */}
            <Flex gap={10} wrap="wrap" className="card-actions">
              <Button
                className="btn-understood"
                type="primary"
                size="large"
                icon={<BulbOutlined />}
                onClick={onUnderstood}
                style={{
                  flex: 1,
                  minWidth: 180,
                  height: 44,
                  fontWeight: 600,
                  borderRadius: 'var(--radius-md)',
                }}
              >
                Đã hiểu — Tiếp theo
              </Button>
              <Button
                size="large"
                icon={<CheckOutlined />}
                onClick={onMastered}
                style={{
                  height: 44,
                  fontWeight: 600,
                  borderRadius: 'var(--radius-md)',
                  background: 'var(--success-tint)',
                  borderColor: 'var(--success-border)',
                  color: 'var(--success)',
                }}
              >
                Đánh dấu đã thuộc
              </Button>
            </Flex>
          </div>
        </div>
      </div>
    </div>
  );
}

export default LearnCard;
