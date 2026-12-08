import { useState, useEffect, useMemo } from 'react';
import {
  Modal,
  Input,
  Select,
  Table,
  Tag,
  Button,
  Space,
  Popconfirm,
  Tooltip,
  Typography,
  Flex,
} from 'antd';
import {
  SearchOutlined,
  ReloadOutlined,
  PlayCircleOutlined,
  EditOutlined,
  DeleteOutlined,
  FilterOutlined,
  UnorderedListOutlined,
  ClockCircleOutlined,
  CheckCircleOutlined,
  SafetyCertificateOutlined,
  ThunderboltOutlined,
  SoundOutlined,
  FileTextOutlined,
} from '@ant-design/icons';
import { useStore } from '../store/useStore';
import { formatTimeRemaining, formatTimeAgo, speakText } from '../utils/srs';
import { isRepeatedlyMissed } from '../utils/weakWords';
import { getWordRelations } from '../utils/wordRelations';
import { useOverlayLock } from '../hooks/useOverlayLock';
import EditWordModal from './EditWordModal';
import WordRelationsRow from './WordRelationsRow';

const STATUS_FILTER_OPTIONS = [
  { value: 'all', label: 'Tất cả trạng thái' },
  { value: 'unseen', label: 'Chưa xem' },
  { value: 'learning', label: 'Chờ hỏi' },
  { value: 'tested', label: 'Đã kiểm tra' },
  { value: 'mastered', label: 'Đã thuộc' },
  { value: 'due', label: 'Cần ôn ngay' },
];

export default function VocabListModal({ onClose, onStudyWord, onEditWord }) {
  useOverlayLock(true);
  const getAllWords = useStore(s => s.getAllWords);
  const progress = useStore(s => s.progress);
  const editedWords = useStore(s => s.editedWords);
  const deletedWordIds = useStore(s => s.deletedWordIds);
  const deleteWord = useStore(s => s.deleteWord);
  const restoreAllDefaults = useStore(s => s.restoreAllDefaults);
  const globalTopicFilter = useStore(s => s.topicFilter);

  const [search, setSearch] = useState('');
  const [selectedTopic, setSelectedTopic] = useState(globalTopicFilter || 'all');
  const [selectedStatus, setSelectedStatus] = useState('all');
  const [now, setNow] = useState(() => Date.now());
  const [localEditingWord, setLocalEditingWord] = useState(null);

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  const allWords = getAllWords();

  // Extract unique topics for filter select
  const topicOptions = useMemo(() => {
    const uniqueTopics = Array.from(new Set(allWords.map(w => w.topic).filter(Boolean)));
    return [
      { value: 'all', label: 'Tất cả chủ đề' },
      ...uniqueTopics.map(t => ({ value: t, label: t })),
    ];
  }, [allWords]);

  const filteredWords = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allWords.filter(w => {
      const topicOk = selectedTopic === 'all' || w.topic === selectedTopic;
      if (!topicOk) return false;

      if (q) {
        const baseMatch =
          w.word.toLowerCase().includes(q) ||
          (w.vi && w.vi.toLowerCase().includes(q)) ||
          (w.en && w.en.toLowerCase().includes(q)) ||
          (w.note && w.note.toLowerCase().includes(q));
        if (!baseMatch) {
          const relations = getWordRelations(w);
          const relationMatch =
            relations.synonyms.some(s => s.toLowerCase().includes(q)) ||
            relations.antonyms.some(a => a.toLowerCase().includes(q));
          if (!relationMatch) return false;
        }
      }

      if (selectedStatus === 'all') return true;
      const ws = progress[w.id];
      const status = ws?.status || 'unseen';
      if (selectedStatus === 'due') {
        return (
          (status === 'mastered' || status === 'tested') &&
          Boolean(ws?.nextReviewAt) &&
          ws.nextReviewAt <= now
        );
      }
      return status === selectedStatus;
    });
  }, [allWords, selectedTopic, selectedStatus, search, progress, now]);

  const hasModifications =
    (Array.isArray(deletedWordIds) && deletedWordIds.length > 0) ||
    (editedWords && Object.keys(editedWords).length > 0);

  const handleEdit = (w) => {
    if (onEditWord) {
      onEditWord(w);
    } else {
      setLocalEditingWord(w);
    }
  };

  const columns = [
    {
      title: 'Từ vựng & Định nghĩa',
      key: 'wordInfo',
      render: (_, record) => {
        const isEdited = !!editedWords?.[record.id];
        const relations = getWordRelations(record);
        return (
          <Space orientation="vertical" size={4} style={{ width: '100%', minWidth: 0, overflowWrap: 'anywhere' }}>
            <Flex align="center" gap={8} wrap="wrap">
              <span
                className="study-headword"
                style={{ fontSize: '1.125rem' }}
              >
                {record.word}
              </span>
              {record.phonetic && (
                <span className="ipa-text" style={{ fontSize: '0.8125rem' }}>
                  {record.phonetic}
                </span>
              )}
              <Tooltip title="Nghe phát âm">
                <Button
                  type="text"
                  size="small"
                  icon={<SoundOutlined />}
                  onClick={() => speakText(record.word)}
                  aria-label={`Phát âm ${record.word}`}
                  style={{ color: 'var(--brand-accent)' }}
                />
              </Tooltip>
              {record.topic && <Tag color="blue" style={{ margin: 0 }}>{record.topic}</Tag>}
              {isEdited && <Tag color="gold" style={{ margin: 0 }}>Đã sửa</Tag>}
            </Flex>

            <Typography.Text style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
              {record.vi}
            </Typography.Text>

            {record.en && (
              <Typography.Text type="secondary" italic style={{ fontSize: '0.82rem' }}>
                {record.en}
              </Typography.Text>
            )}

            {(relations.synonyms.length > 0 || relations.antonyms.length > 0) ? (
              <WordRelationsRow
                synonyms={relations.synonyms}
                antonyms={relations.antonyms}
                variant="compact"
              />
            ) : null}

            {record.example && (
              <div
                style={{
                  marginTop: 4,
                  padding: '8px 10px',
                  background: 'var(--bg-subtle)',
                  border: '1px solid var(--border-subtle)',
                  borderRadius: 'var(--radius-sm)',
                  borderLeft: '3px solid var(--brand-accent)',
                  fontSize: '0.84rem',
                }}
              >
                <div style={{ fontStyle: 'italic', color: 'var(--text-primary)' }}>
                  &ldquo;{record.example}&rdquo;
                </div>
                {record.exampleVi && (
                  <div style={{ color: 'var(--text-muted)', fontSize: '0.78rem', marginTop: 2 }}>
                    {record.exampleVi}
                  </div>
                )}
              </div>
            )}

            {record.note?.trim() ? (
              <Typography.Text
                type="secondary"
                style={{
                  fontSize: '0.8rem',
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: 6,
                  minWidth: 0,
                  overflowWrap: 'anywhere',
                }}
              >
                <FileTextOutlined
                  aria-hidden="true"
                  style={{ marginTop: 3, flexShrink: 0, fontSize: '0.78rem' }}
                />
                <span style={{ minWidth: 0, whiteSpace: 'pre-line' }}>
                  <strong>Ghi chú:</strong> {record.note.trim()}
                </span>
              </Typography.Text>
            ) : null}
          </Space>
        );
      },
    },
    {
      title: 'Tiến độ SRS',
      key: 'srsStatus',
      width: 220,
      sorter: (a, b) => {
        const wsA = progress[a.id];
        const wsB = progress[b.id];
        const countDiff = (wsA?.reviewCount || 0) - (wsB?.reviewCount || 0);
        if (countDiff !== 0) return countDiff;
        return (wsA?.lastReviewedAt || 0) - (wsB?.lastReviewedAt || 0);
      },
      sortDirections: ['ascend', 'descend'],
      render: (_, record) => {
        const ws = progress[record.id];
        const timeAgo = ws?.lastReviewedAt ? formatTimeAgo(ws.lastReviewedAt) : null;
        const timeUntilReview = ws?.nextReviewAt ? ws.nextReviewAt - now : null;
        const reviewCount = ws?.reviewCount || 0;
        const cycleChecks = ws?.cycleChecks || 0;

        let statusTag = <Tag color="default" style={{ margin: 0 }}>Chưa xem</Tag>;
        if (ws?.status === 'learning') {
          statusTag = (
            <Tag color="processing" icon={<ClockCircleOutlined />} style={{ margin: 0 }}>
              Chờ hỏi ({ws.correctStreak || 0}/2)
            </Tag>
          );
        } else if (ws?.status === 'mastered') {
          statusTag = (
            <Tag color="success" icon={<CheckCircleOutlined />} style={{ margin: 0 }}>
              Đã thuộc (Bậc {ws.srsStage || 1})
            </Tag>
          );
        } else if (ws?.status === 'tested') {
          statusTag = (
            <Tag color="cyan" icon={<SafetyCertificateOutlined />} style={{ margin: 0 }}>
              Đã kiểm tra (Bậc {ws.srsStage || 1})
            </Tag>
          );
        }

        return (
          <Space orientation="vertical" size={6} style={{ width: '100%' }}>
            <div>{statusTag}</div>
            <Flex gap={6} wrap="wrap" align="center">
              <Tooltip title="Tăng +1 mỗi khi hoàn thành 2 lần kiểm tra đúng. Từ có bộ đếm thấp sẽ được ưu tiên kiểm tra trước.">
                <Tag color="geekblue" style={{ margin: 0, fontSize: '0.75rem' }}>
                  Bộ đếm:{' '}
                  <span className="exam-mono-num">
                    {reviewCount}{cycleChecks > 0 ? ` (${cycleChecks}/2)` : ''}
                  </span>
                </Tag>
              </Tooltip>
              {isRepeatedlyMissed(ws) && (
                <Tag color="warning" style={{ margin: 0, fontSize: '0.75rem' }}>
                  Hay quên ({ws.wrongCount})
                </Tag>
              )}
            </Flex>
            {timeAgo && (
              <Typography.Text type="secondary" style={{ fontSize: '0.78rem', display: 'block' }}>
                Đã học: {timeAgo}
              </Typography.Text>
            )}
            {timeUntilReview !== null && (ws?.status === 'mastered' || ws?.status === 'tested') && (
              <div>
                {timeUntilReview > 0 ? (
                  <Tag color="purple" style={{ margin: 0, fontSize: '0.75rem' }}>
                    Ôn lại sau <span className="exam-mono-num">{formatTimeRemaining(timeUntilReview)}</span>
                  </Tag>
                ) : (
                  <Tag color="error" icon={<ThunderboltOutlined />} style={{ margin: 0, fontSize: '0.75rem' }}>
                    Cần ôn ngay!
                  </Tag>
                )}
              </div>
            )}
          </Space>
        );
      },
    },
    {
      title: 'Thao tác',
      key: 'actions',
      width: 176,
      align: 'right',
      render: (_, record) => (
        <Space size={6} wrap>
          <Tooltip title="Chuyển đến học hoặc hỏi từ này ngay lập tức">
            <Button
              type="primary"
              size="small"
              icon={<PlayCircleOutlined />}
              onClick={() => {
                onStudyWord(record);
                onClose();
              }}
            >
              Học ngay
            </Button>
          </Tooltip>
          <Tooltip title={`Chỉnh sửa từ "${record.word}"`}>
            <Button
              size="small"
              icon={<EditOutlined />}
              onClick={() => handleEdit(record)}
            >
              Sửa
            </Button>
          </Tooltip>
          <Popconfirm
            title={`Xóa từ "${record.word}"?`}
            description="Bạn có chắc chắn muốn xóa từ vựng này khỏi danh sách?"
            onConfirm={() => deleteWord(record.id)}
            okText="Xóa"
            cancelText="Hủy"
            okButtonProps={{ danger: true }}
          >
            <Tooltip title="Xóa từ khỏi danh sách">
              <Button size="small" danger icon={<DeleteOutlined />} aria-label={`Xóa ${record.word}`} />
            </Tooltip>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <>
      <Modal
        open={true}
        onCancel={onClose}
        footer={null}
        width={980}
        style={{ top: 24, maxWidth: 'calc(100vw - 24px)' }}
        styles={{
          mask: { touchAction: 'none', overscrollBehavior: 'contain' },
          body: {
            padding: '16px 24px 20px',
            maxHeight: 'calc(88vh - 80px)',
            overflowY: 'auto',
          },
        }}
        title={
          <Flex align="center" justify="space-between" style={{ paddingRight: 28, width: '100%' }}>
            <Flex align="center" gap={8}>
              <UnorderedListOutlined style={{ color: 'var(--brand-accent)' }} />
              <span>Danh sách từ vựng</span>
              <Tag color="cyan" style={{ margin: 0 }}>
                <span className="exam-mono-num">{filteredWords.length}</span>
              </Tag>
            </Flex>
            {hasModifications && (
              <Popconfirm
                title="Khôi phục từ gốc?"
                description="Khôi phục lại toàn bộ từ mặc định về trạng thái ban đầu? (Sẽ hoàn tác các từ mặc định đã chỉnh sửa hoặc đã xóa)"
                onConfirm={restoreAllDefaults}
                okText="Khôi phục"
                cancelText="Hủy"
                okButtonProps={{ danger: true }}
              >
                <Button size="small" icon={<ReloadOutlined />} danger>
                  Khôi phục từ gốc
                </Button>
              </Popconfirm>
            )}
          </Flex>
        }
      >
        <Space orientation="vertical" size={14} style={{ width: '100%' }}>
          {/* Filter Bar */}
          <Flex gap={10} wrap="wrap">
            <Input.Search
              placeholder="Tìm theo từ tiếng Anh, nghĩa Việt, đồng nghĩa…"
              allowClear
              autoComplete="off"
              value={search}
              onChange={e => setSearch(e.target.value)}
              style={{ flex: 1, minWidth: 220 }}
              prefix={<SearchOutlined style={{ color: 'var(--text-muted)' }} />}
            />
            <Select
              value={selectedTopic}
              onChange={val => setSelectedTopic(val)}
              options={topicOptions}
              style={{ width: 200 }}
              suffixIcon={<FilterOutlined />}
              showSearch
              filterOption={(input, option) =>
                (option?.label ?? '').toLowerCase().includes(input.toLowerCase())
              }
              aria-label="Lọc theo chủ đề"
            />
            <Select
              value={selectedStatus}
              onChange={val => setSelectedStatus(val)}
              options={STATUS_FILTER_OPTIONS}
              style={{ width: 175 }}
              suffixIcon={<FilterOutlined />}
              aria-label="Lọc theo trạng thái SRS"
            />
          </Flex>

          {/* Table */}
          <Table
            dataSource={filteredWords}
            columns={columns}
            rowKey="id"
            pagination={{
              pageSize: 8,
              showSizeChanger: true,
              pageSizeOptions: ['8', '15', '30', '50'],
              showTotal: total => `Tổng ${total} từ`,
              size: 'small',
            }}
            scroll={{ x: 680 }}
            locale={{
              emptyText: 'Không tìm thấy từ vựng nào phù hợp.',
            }}
          />
        </Space>
      </Modal>

      {localEditingWord && (
        <EditWordModal
          word={localEditingWord}
          isOpen={!!localEditingWord}
          onClose={() => setLocalEditingWord(null)}
        />
      )}
    </>
  );
}
