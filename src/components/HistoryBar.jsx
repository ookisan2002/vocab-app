import { Tag, Typography } from 'antd';
import { useStore } from '../store/useStore';

const { Text } = Typography;

export function HistoryBar({ onSelectWord }) {
  const history = useStore(s => s.history);

  const getItemMeta = (h) => {
    switch (h.type) {
      case 'mastered':
        return { dotClass: 'bento-feed-dot--success', status: 'Thành thạo' };
      case 'correct':
        return { dotClass: 'bento-feed-dot--quiz', status: `Đúng ${h.streak}/2` };
      case 'wrong':
        return { dotClass: 'bento-feed-dot--danger', status: 'Cần ôn' };
      case 'seen':
      default:
        return { dotClass: 'bento-feed-dot--quiz', status: 'Đã xem' };
    }
  };

  return (
    <section className="bento-card" aria-label="Hoạt động gần đây">
      <div className="bento-card-header">
        <span className="bento-card-title">Hoạt động gần đây</span>
        <Tag
          style={{
            margin: 0,
            borderRadius: 'var(--radius-pill)',
            fontFamily: 'var(--font-mono)',
            fontVariantNumeric: 'tabular-nums',
            fontSize: '0.72rem',
            fontWeight: 600,
            background: 'var(--bg-subtle)',
            borderColor: 'var(--border-subtle)',
            color: 'var(--text-secondary)',
          }}
        >
          {history.length}
        </Tag>
      </div>

      {history.length === 0 ? (
        <Text style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
          Chưa có hoạt động nào trong phiên này.
        </Text>
      ) : (
        <div className="bento-feed-list">
          {history.map((item, idx) => {
            const meta = getItemMeta(item);
            return (
              <button
                key={`${item.word}-${item.time || idx}`}
                type="button"
                className="bento-feed-item"
                onClick={() => onSelectWord?.(item.word)}
                style={{ textAlign: 'left', width: '100%' }}
              >
                <span className="bento-feed-item-main">
                  <span className={`bento-feed-dot ${meta.dotClass}`} aria-hidden="true" />
                  <span className="bento-feed-word">{item.word}</span>
                </span>
                <span className="bento-feed-status">{meta.status}</span>
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}

export default HistoryBar;
