import { useMemo } from 'react';
import { Flex, Tag, Typography } from 'antd';
import { SwapRightOutlined, SwapOutlined } from '@ant-design/icons';

const { Text } = Typography;

const RELATION_CONFIG = [
  {
    key: 'synonyms',
    label: 'Đồng nghĩa',
    Icon: SwapRightOutlined,
    color: 'var(--brand-fg)',
    background: 'var(--learn-tint)',
    borderColor: 'var(--learn-border)',
  },
  {
    key: 'antonyms',
    label: 'Trái nghĩa',
    Icon: SwapOutlined,
    color: 'var(--quiz-accent)',
    background: 'var(--quiz-tint)',
    borderColor: 'var(--quiz-border)',
  },
];

const CARD_VARIANT_STYLE = {
  containerClassName: 'study-inset',
  containerStyle: { padding: '8px 12px', minWidth: 0, overflowWrap: 'anywhere' },
  rowGap: '6px 8px',
  groupGap: 6,
  labelSize: '0.74rem',
  tagStyle: { fontSize: '0.8rem', lineHeight: 1.4, padding: '1px 8px' },
};

const VARIANT_STYLES = {
  card: CARD_VARIANT_STYLE,
  quiz: CARD_VARIANT_STYLE,
  compact: {
    containerClassName: undefined,
    containerStyle: { minWidth: 0, overflowWrap: 'anywhere' },
    rowGap: '4px 6px',
    groupGap: 4,
    labelSize: '0.72rem',
    tagStyle: { fontSize: '0.74rem', lineHeight: 1.35, padding: '0 6px' },
  },
};

/**
 * Renders synonym and antonym pills for a vocabulary entry.
 * Variants: 'card' (LearnCard back), 'quiz' (QuizCard feedback), 'compact' (VocabListModal).
 */
export function WordRelationsRow({ synonyms = [], antonyms = [], variant = 'card' }) {
  const groups = useMemo(() => {
    const byKey = {
      synonyms: Array.isArray(synonyms) ? synonyms : [],
      antonyms: Array.isArray(antonyms) ? antonyms : [],
    };
    return RELATION_CONFIG.map((cfg) => ({
      ...cfg,
      items: byKey[cfg.key],
    })).filter((group) => group.items.length > 0);
  }, [synonyms, antonyms]);

  if (groups.length === 0) {
    return null;
  }

  const styles = VARIANT_STYLES[variant] || VARIANT_STYLES.card;

  return (
    <div className={styles.containerClassName} style={styles.containerStyle}>
      <Flex vertical gap={styles.groupGap} style={{ minWidth: 0 }}>
        {groups.map(({ key, label, Icon, color, background, borderColor, items }) => (
          <Flex
            key={key}
            align="center"
            wrap="wrap"
            gap={styles.rowGap}
            style={{ minWidth: 0, overflowWrap: 'anywhere' }}
          >
            <Text
              strong
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 4,
                fontSize: styles.labelSize,
                color,
                letterSpacing: '0.02em',
                flexShrink: 0,
              }}
            >
              <Icon aria-hidden="true" style={{ fontSize: '0.78em' }} />
              <span>{label}:</span>
            </Text>

            {items.map((term) => (
              <Tag
                key={`${key}-${term}`}
                style={{
                  margin: 0,
                  borderRadius: 'var(--radius-sm)',
                  background,
                  borderColor,
                  color,
                  fontWeight: 500,
                  whiteSpace: 'normal',
                  overflowWrap: 'anywhere',
                  wordBreak: 'break-word',
                  maxWidth: '100%',
                  ...styles.tagStyle,
                }}
              >
                {term}
              </Tag>
            ))}
          </Flex>
        ))}
      </Flex>
    </div>
  );
}

export default WordRelationsRow;
