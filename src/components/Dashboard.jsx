import { useMemo } from 'react';
import { Progress, Flex, Typography, Tag } from 'antd';
import { useStore } from '../store/useStore';

const { Text } = Typography;

export function Dashboard() {
  const getAllWords = useStore(s => s.getAllWords);
  const customWords = useStore(s => s.customWords);
  const editedWords = useStore(s => s.editedWords);
  const deletedWordIds = useStore(s => s.deletedWordIds);
  const progress = useStore(s => s.progress);
  const topicFilter = useStore(s => s.topicFilter);
  const sessionCorrect = useStore(s => s.sessionCorrect);
  const sessionTotal = useStore(s => s.sessionTotal);

  const stats = useMemo(() => {
    void customWords;
    void editedWords;
    void deletedWordIds;
    const words = getAllWords().filter(w =>
      topicFilter === 'all' || w.topic === topicFilter
    );
    let unseen = 0;
    let learning = 0;
    let mastered = 0;
    let tested = 0;
    words.forEach(w => {
      const ws = progress[w.id];
      if (!ws || ws.status === 'unseen') unseen++;
      else if (ws.status === 'learning') learning++;
      else if (ws.status === 'mastered') mastered++;
      else if (ws.status === 'tested') tested++;
    });
    const total = words.length;
    const accuracy = sessionTotal > 0 ? Math.round((sessionCorrect / sessionTotal) * 100) : 0;
    return { unseen, learning, mastered, tested, total, accuracy };
  }, [getAllWords, customWords, editedWords, deletedWordIds, progress, topicFilter, sessionCorrect, sessionTotal]);

  const masteredPct = stats.total > 0 ? Math.round((stats.mastered / stats.total) * 100) : 0;

  const kpiItems = [
    { key: 'unseen', label: 'Chưa học', value: stats.unseen, color: 'var(--text-primary)' },
    { key: 'learning', label: 'Đang ôn', value: stats.learning, color: 'var(--quiz-accent)' },
    { key: 'tested', label: 'Đã kiểm tra', value: stats.tested, color: 'var(--info)' },
    { key: 'mastered', label: 'Thành thạo', value: stats.mastered, color: 'var(--success)' },
  ];

  return (
    <section className="bento-card" aria-label="Tiến độ học tập">
      <div className="bento-card-header">
        <span className="bento-card-title">Tiến độ học tập</span>
        <Tag
          style={{
            margin: 0,
            borderRadius: 'var(--radius-pill)',
            fontFamily: 'var(--font-mono)',
            fontVariantNumeric: 'tabular-nums',
            fontSize: '0.72rem',
            fontWeight: 600,
            background: 'var(--brand-tint)',
            borderColor: 'var(--brand-border)',
            color: 'var(--brand-fg)',
          }}
        >
          {stats.accuracy}% đúng
        </Tag>
      </div>

      <Flex align="center" gap={16} style={{ marginBottom: 16 }}>
        <Progress
          type="circle"
          percent={masteredPct}
          size={86}
          strokeColor="var(--brand-primary)"
          railColor="var(--border-strong)"
        />
        <Flex vertical gap={4} style={{ minWidth: 0 }}>
          <Text
            strong
            style={{
              fontFamily: 'var(--font-mono)',
              fontVariantNumeric: 'tabular-nums',
              fontSize: '0.95rem',
              color: 'var(--text-primary)',
            }}
          >
            {stats.mastered}/{stats.total} từ thành thạo
          </Text>
          <Text style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
            {topicFilter === 'all' ? 'Tất cả chủ đề' : topicFilter}
          </Text>
        </Flex>
      </Flex>

      <div className="bento-kpi-grid">
        {kpiItems.map((item) => (
          <div key={item.key} className="bento-kpi-tile">
            <span className="bento-kpi-value" style={{ color: item.color }}>
              {item.value}
            </span>
            <span className="bento-kpi-label">{item.label}</span>
          </div>
        ))}
      </div>
    </section>
  );
}

export default Dashboard;
