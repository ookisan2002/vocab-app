import { Typography } from 'antd';
import { FileTextOutlined } from '@ant-design/icons';

const { Text } = Typography;

/**
 * Compact study-inset callout displaying personal grammar/usage notes when present.
 */
export function WordNoteCallout({ note }) {
  const trimmed = typeof note === 'string' ? note.trim() : '';
  if (!trimmed) return null;

  return (
    <div
      className="study-inset"
      style={{
        padding: '8px 12px',
        display: 'flex',
        alignItems: 'flex-start',
        gap: 8,
        fontSize: '0.82rem',
        color: 'var(--text-secondary)',
        lineHeight: 1.45,
        minWidth: 0,
        overflowWrap: 'anywhere',
      }}
    >
      <FileTextOutlined
        aria-hidden="true"
        style={{ color: 'var(--text-muted)', marginTop: 3, flexShrink: 0 }}
      />
      <span style={{ minWidth: 0, whiteSpace: 'pre-line' }}>
        <Text strong style={{ fontSize: '0.8rem', color: 'var(--text-primary)' }}>
          Ghi chú:{' '}
        </Text>
        {trimmed}
      </span>
    </div>
  );
}

export default WordNoteCallout;
