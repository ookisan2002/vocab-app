import { useState, useMemo } from 'react';
import {
  Flex,
  Typography,
  Select,
  Button,
  Space,
  Tag,
  Switch,
  Radio,
  Modal,
  Input,
  Tooltip,
  message,
} from 'antd';
import {
  RocketOutlined,
  SettingOutlined,
  ClockCircleOutlined,
  AppstoreOutlined,
  ArrowLeftOutlined,
  InfoCircleOutlined,
  BookOutlined,
  HistoryOutlined,
  CheckCircleOutlined,
  EditOutlined,
  FormOutlined,
  TranslationOutlined,
  KeyOutlined,
  ThunderboltOutlined,
} from '@ant-design/icons';
import { useStore } from '../../store/useStore';
import { testApiKey } from '../../services/geminiService';
import { filterExamTypes, sanitizeExamTypes } from './examHelpers';
import { useOverlayLock } from '../../hooks/useOverlayLock';

const { Title, Text } = Typography;

const QUESTION_COUNT_OPTIONS = [5, 10, 15];
const TIMER_OPTIONS = [
  { value: 'none', label: 'Không giới hạn' },
  { value: '5m', label: '5 phút' },
  { value: '10m', label: '10 phút' },
  { value: '15m', label: '15 phút' },
];

const EXAM_TYPE_CARDS = [
  {
    value: 'fill_blank',
    title: 'Chọn cụm & ngữ cảnh TOEIC',
    description: 'Chọn từ hợp nghĩa và đúng cụm từ đi kèm (Collocation).',
    icon: EditOutlined,
  },
  {
    value: 'typed_recall',
    title: 'Tự gõ điền vào câu',
    description: 'Tự nhớ mặt từ và điền đúng ngữ pháp vào câu công việc.',
    icon: FormOutlined,
  },
  {
    value: 'translate',
    title: 'Viết câu tình huống công sở',
    description: 'Tự đặt câu phản hồi thực tế dùng từ mục tiêu.',
    icon: TranslationOutlined,
  },
];

const EXAM_TYPE_LABELS = {
  fill_blank: 'Chọn cụm & ngữ cảnh',
  typed_recall: 'Tự gõ điền từ',
  translate: 'Viết câu công sở',
};

function checkExamReadiness({ geminiApiKey, eligiblePool, requestedCount, validTypes, selectionMode, manualWordIds }) {
  const hasApiKey = Boolean((geminiApiKey || '').trim());
  const eligibleIds = new Set(eligiblePool.map((w) => w.id));
  const actualCount = selectionMode === 'manual'
    ? (manualWordIds || []).filter((id) => eligibleIds.has(id)).length
    : Math.min(requestedCount, eligiblePool.length);

  const isReady = actualCount > 0 && validTypes.length > 0;
  return {
    isReady,
    hasApiKey,
    actualCount,
  };
}

function formatTimerSummary(timerMode) {
  const matched = TIMER_OPTIONS.find((opt) => opt.value === timerMode);
  if (matched) return matched.label;
  if (timerMode === 'countdown') return 'Đếm ngược (1.5p/câu)';
  return 'Không giới hạn';
}

export default function ExamSetup({ onStartExam, onBackToStudy, onOpenHistory, historyCount = 0 }) {
  const getAllWords = useStore(s => s.getAllWords);
  const progress = useStore(s => s.progress);
  const examSettings = useStore(s => s.examSettings);
  const setExamSettings = useStore(s => s.setExamSettings);
  const geminiApiKey = useStore(s => s.geminiApiKey);
  const setGeminiApiKey = useStore(s => s.setGeminiApiKey);

  const [includeLearningWords, setIncludeLearningWords] = useState(false);
  const [manualSearch, setManualSearch] = useState('');
  const [apiModalOpen, setApiModalOpen] = useState(false);
  const [apiKeyDraft, setApiKeyDraft] = useState('');
  const [testingApi, setTestingApi] = useState(false);
  const [apiModalError, setApiModalError] = useState('');
  useOverlayLock(apiModalOpen);

  const allWords = useMemo(() => getAllWords(), [getAllWords]);

  // Unique topics
  const topics = useMemo(() => {
    const set = new Set();
    allWords.forEach(w => {
      if (w.topic) set.add(w.topic);
    });
    return Array.from(set).sort();
  }, [allWords]);

  // Mastered & tested words
  const masteredWords = useMemo(() => {
    return allWords.filter(w => {
      const st = progress[w.id]?.status;
      return st === 'mastered' || st === 'tested';
    });
  }, [allWords, progress]);

  // Learning words
  const learningWords = useMemo(() => {
    return allWords.filter(w => {
      const st = progress[w.id]?.status;
      return st === 'learning';
    });
  }, [allWords, progress]);

  // Pool of words based on topic and includeLearningWords
  const eligiblePool = useMemo(() => {
    let pool = [];
    const useLearningFallback = masteredWords.length === 0 || includeLearningWords;

    if (useLearningFallback) {
      pool = allWords.filter(w => {
        const st = progress[w.id]?.status;
        return st === 'mastered' || st === 'tested' || st === 'learning';
      });
      if (pool.length === 0) {
        pool = allWords; // fallback to all words if brand new user
      }
    } else {
      pool = masteredWords;
    }

    if (examSettings.topicFilter && examSettings.topicFilter !== 'all') {
      pool = pool.filter(w => w.topic === examSettings.topicFilter);
    }
    return pool;
  }, [allWords, masteredWords, includeLearningWords, progress, examSettings.topicFilter]);

  // Low-counter (reviewCount) priority insights
  const lowCounterStats = useMemo(() => {
    if (eligiblePool.length === 0) {
      return { minCount: 0, priorityWordCount: 0 };
    }
    const counts = eligiblePool.map((w) => progress[w.id]?.reviewCount || 0);
    const minCount = Math.min(...counts);
    const priorityWordCount = counts.filter((c) => c === minCount).length;
    return { minCount, priorityWordCount };
  }, [eligiblePool, progress]);

  // Update setting helper
  const updateSetting = (key, val) => {
    setExamSettings({ [key]: val });
  };

  // Normalized active types
  const activeTypes = useMemo(
    () => sanitizeExamTypes(examSettings.enabledTypes),
    [examSettings.enabledTypes]
  );

  // Toggle exam type card while guaranteeing at least 1 active type
  const handleToggleType = (typeValue) => {
    const exists = activeTypes.includes(typeValue);
    if (exists) {
      if (activeTypes.length <= 1) {
        message.warning('Vui lòng giữ lại ít nhất một dạng câu hỏi.');
        return;
      }
      const next = filterExamTypes(activeTypes.filter((t) => t !== typeValue));
      updateSetting('enabledTypes', next.length > 0 ? next : [typeValue]);
    } else {
      const next = filterExamTypes([...activeTypes, typeValue]);
      updateSetting('enabledTypes', next);
    }
  };

  // Filtered manual selection words
  const manualCandidates = useMemo(() => {
    if (!manualSearch) return eligiblePool;
    const q = manualSearch.toLowerCase().trim();
    return eligiblePool.filter(w =>
      w.word.toLowerCase().includes(q) ||
      (w.vi && w.vi.toLowerCase().includes(q))
    );
  }, [eligiblePool, manualSearch]);

  const requestedCount = examSettings.wordCount || 10;
  const selectionMode = examSettings.selectionMode || 'random';
  const timerMode = examSettings.timerMode || 'none';

  const readiness = useMemo(
    () =>
      checkExamReadiness({
        geminiApiKey,
        eligiblePool,
        requestedCount,
        validTypes: activeTypes,
        selectionMode,
        manualWordIds: examSettings.manualWordIds,
      }),
    [geminiApiKey, eligiblePool, requestedCount, activeTypes, selectionMode, examSettings.manualWordIds]
  );

  const handleStart = () => {
    const validTypes = filterExamTypes(examSettings.enabledTypes);
    if (validTypes.length === 0) {
      message.warning('Vui lòng chọn ít nhất một dạng câu hỏi.');
      return;
    }

    let finalWords = [];

    if (selectionMode === 'manual') {
      const selectedSet = new Set(examSettings.manualWordIds || []);
      finalWords = eligiblePool.filter(w => selectedSet.has(w.id));
      if (finalWords.length === 0) {
        message.warning('Vui lòng chọn ít nhất một từ vựng từ danh sách thủ công.');
        return;
      }
    } else if (selectionMode === 'due_or_oldest') {
      // Prioritize lowest reviewCount first, then higher weakScore, higher wrongCount, then oldest lastReviewedAt
      const sorted = [...eligiblePool].sort((a, b) => {
        const wsA = progress[a.id];
        const wsB = progress[b.id];
        const countA = wsA?.reviewCount || 0;
        const countB = wsB?.reviewCount || 0;
        if (countA !== countB) return countA - countB;
        const weakDiff = (wsB?.weakScore || 0) - (wsA?.weakScore || 0);
        if (weakDiff !== 0) return weakDiff;
        const wrongDiff = (wsB?.wrongCount || 0) - (wsA?.wrongCount || 0);
        if (wrongDiff !== 0) return wrongDiff;
        return (wsA?.lastReviewedAt || 0) - (wsB?.lastReviewedAt || 0);
      });
      finalWords = sorted.slice(0, requestedCount);
    } else {
      // Random
      const shuffled = [...eligiblePool].sort(() => Math.random() - 0.5);
      finalWords = shuffled.slice(0, requestedCount);
    }

    if (finalWords.length === 0) {
      message.error('Không tìm thấy từ vựng phù hợp với bộ lọc hiện tại.');
      return;
    }

    onStartExam(finalWords, validTypes);
  };

  const openApiModal = () => {
    setApiKeyDraft(geminiApiKey || '');
    setApiModalError('');
    setApiModalOpen(true);
  };

  const handleSaveApiKey = async () => {
    const clean = apiKeyDraft.trim();
    if (!clean) {
      setGeminiApiKey('');
      setApiModalOpen(false);
      message.info('Đã chuyển sang chế độ Offline AI.');
      return;
    }
    setTestingApi(true);
    setApiModalError('');
    try {
      await testApiKey(clean);
      setGeminiApiKey(clean);
      setApiModalOpen(false);
      message.success('Kết nối Gemini API Key thành công!');
    } catch (err) {
      setApiModalError(err.message || 'Không thể xác thực API Key.');
    } finally {
      setTestingApi(false);
    }
  };

  const selectedTypesLabel = activeTypes
    .map((t) => EXAM_TYPE_LABELS[t] || t)
    .join(' + ');

  const selectionModeLabel = {
    random: 'Ngẫu nhiên',
    due_or_oldest: 'Ưu tiên bộ đếm thấp',
    manual: 'Tự chọn thủ công',
  }[selectionMode] || 'Ngẫu nhiên';

  return (
    <>
      <div className="exam-setup-split">
        {/* LEFT COLUMN: Exam Configuration Workspace */}
        <div className="exam-surface-card">
          <Flex vertical gap={20}>
            {/* Top Title + History & Back actions */}
            <Flex justify="space-between" align="center" wrap="wrap" gap={12}>
              <div>
                <Title
                  level={3}
                  style={{
                    margin: 0,
                    color: 'var(--text-primary)',
                    fontFamily: 'var(--font-display)',
                    fontWeight: 700,
                    letterSpacing: '-0.02em',
                  }}
                >
                  Bài kiểm tra TOEIC AI
                </Title>
                <Text type="secondary" style={{ fontSize: '0.86rem' }}>
                  Luyện phản xạ từ vựng công sở qua chọn cụm từ, tự gõ điền từ và viết câu tình huống.
                </Text>
              </div>

              <Space size={8} wrap>
                {onOpenHistory && (
                  <Button
                    icon={<HistoryOutlined />}
                    onClick={onOpenHistory}
                  >
                    Lịch sử (<span className="exam-mono-num">{historyCount}</span>)
                  </Button>
                )}
                {onBackToStudy && (
                  <Button
                    icon={<ArrowLeftOutlined />}
                    onClick={onBackToStudy}
                  >
                    Học từ vựng
                  </Button>
                )}
              </Space>
            </Flex>

            {/* Word Pool & Topic Selection inside .exam-inset-box */}
            <div className="exam-inset-box">
              <Flex vertical gap={14}>
                <Flex justify="space-between" align="center" wrap="wrap" gap={8}>
                  <Space size={8}>
                    <BookOutlined style={{ color: 'var(--brand-accent)' }} />
                    <Text strong style={{ color: 'var(--text-primary)', fontSize: '0.92rem' }}>
                      Nguồn từ vựng &amp; Chủ đề
                    </Text>
                  </Space>

                  <Space size={6} wrap>
                    <Tag
                      className="exam-mono-num"
                      style={{
                        margin: 0,
                        borderRadius: 'var(--radius-pill)',
                        background: 'var(--brand-tint)',
                        borderColor: 'var(--brand-border)',
                        color: 'var(--brand-fg)',
                        fontWeight: 600,
                      }}
                    >
                      Khả dụng: {eligiblePool.length} từ
                    </Tag>
                    <Tooltip title="Ưu tiên từ có bộ đếm thấp nhất, đồng thời đẩy các từ hay sai/yếu lên trước trong cùng mức bộ đếm.">
                      <Tag
                        className="exam-mono-num"
                        style={{
                          margin: 0,
                          borderRadius: 'var(--radius-pill)',
                          background: 'var(--quiz-tint)',
                          borderColor: 'var(--quiz-border)',
                          color: 'var(--quiz-accent)',
                          fontWeight: 600,
                          cursor: 'help',
                        }}
                      >
                        <ThunderboltOutlined style={{ marginRight: 4 }} />
                        Bộ đếm thấp ({lowCounterStats.minCount}): {lowCounterStats.priorityWordCount} từ
                      </Tag>
                    </Tooltip>
                  </Space>
                </Flex>

                {masteredWords.length === 0 && (
                  <Flex align="center" gap={8}>
                    <InfoCircleOutlined style={{ color: 'var(--info)', flexShrink: 0 }} />
                    <Text type="secondary" style={{ fontSize: '0.82rem' }}>
                      Chưa có từ &quot;Đã thuộc&quot;; hệ thống tự dùng từ đang có để bạn thi thử ngay.
                    </Text>
                  </Flex>
                )}

                <Flex gap={12} wrap="wrap">
                  <Flex vertical gap={6} style={{ flex: '1 1 220px' }}>
                    <Text type="secondary" style={{ fontSize: '0.8rem', fontWeight: 500 }}>
                      Lọc theo chủ đề
                    </Text>
                    <Select
                      value={examSettings.topicFilter || 'all'}
                      onChange={val => updateSetting('topicFilter', val)}
                      style={{ width: '100%' }}
                      options={[
                        { label: 'Tất cả chủ đề', value: 'all' },
                        ...topics.map(t => ({ label: `Chủ đề: ${t}`, value: t })),
                      ]}
                    />
                  </Flex>

                  <Flex vertical gap={6} style={{ flex: '1 1 220px' }}>
                    <Text type="secondary" style={{ fontSize: '0.8rem', fontWeight: 500 }}>
                      Cách chọn từ
                    </Text>
                    <Select
                      value={selectionMode}
                      onChange={val => updateSetting('selectionMode', val)}
                      style={{ width: '100%' }}
                      options={[
                        { label: 'Ngẫu nhiên (Khuyên dùng)', value: 'random' },
                        { label: 'Ưu tiên bộ đếm thấp / Lâu chưa ôn', value: 'due_or_oldest' },
                        { label: 'Tự chọn thủ công', value: 'manual' },
                      ]}
                    />
                  </Flex>
                </Flex>

                {/* Manual word picker */}
                {selectionMode === 'manual' && (
                  <Flex vertical gap={8} style={{ paddingTop: 4 }}>
                    <Flex justify="space-between" align="center" wrap="wrap" gap={8}>
                      <Text strong style={{ color: 'var(--text-secondary)', fontSize: '0.82rem' }}>
                        Đã chọn: <span className="exam-mono-num" style={{ color: 'var(--brand-accent)' }}>{(examSettings.manualWordIds || []).length}</span> từ
                      </Text>
                      <Space size={8}>
                        <Button
                          size="small"
                          type="link"
                          onClick={() => {
                            const ids = manualCandidates.slice(0, requestedCount).map(w => w.id);
                            updateSetting('manualWordIds', ids);
                          }}
                        >
                          Chọn nhanh {requestedCount} từ đầu
                        </Button>
                        <Button
                          size="small"
                          type="link"
                          danger
                          onClick={() => updateSetting('manualWordIds', [])}
                        >
                          Bỏ chọn hết
                        </Button>
                      </Space>
                    </Flex>

                    <Select
                      mode="multiple"
                      allowClear
                      placeholder="Tìm kiếm và chọn từ vựng..."
                      style={{ width: '100%' }}
                      value={examSettings.manualWordIds || []}
                      onChange={val => updateSetting('manualWordIds', val)}
                      onSearch={v => setManualSearch(v)}
                      filterOption={false}
                      maxTagCount={6}
                      options={manualCandidates.map(w => ({
                        label: `${w.word} — ${w.vi}`,
                        value: w.id,
                      }))}
                    />
                  </Flex>
                )}

                {/* Toggle include learning words */}
                {masteredWords.length > 0 && (
                  <Flex justify="space-between" align="center" gap={12}>
                    <Text style={{ color: 'var(--text-secondary)', fontSize: '0.84rem' }}>
                      Gộp thêm từ &quot;Đang học&quot; (<span className="exam-mono-num">{learningWords.length}</span> từ)
                    </Text>
                    <Switch
                      size="small"
                      checked={includeLearningWords}
                      onChange={setIncludeLearningWords}
                    />
                  </Flex>
                )}

                {/* Toggle active recall hide target word */}
                <Flex justify="space-between" align="center" gap={12}>
                  <Text style={{ color: 'var(--text-secondary)', fontSize: '0.84rem' }}>
                    Ẩn từ mục tiêu ở phần viết câu (Khuyên dùng)
                  </Text>
                  <Switch
                    size="small"
                    checked={examSettings.activeRecallHideTarget !== false}
                    onChange={(val) => updateSetting('activeRecallHideTarget', val)}
                  />
                </Flex>
              </Flex>
            </div>

            {/* Interactive Exam Type Cards (.exam-type-grid) */}
            <Flex vertical gap={10}>
              <Flex justify="space-between" align="center" wrap="wrap" gap={8}>
                <Space size={8}>
                  <AppstoreOutlined style={{ color: 'var(--brand-accent)' }} />
                  <Text strong style={{ color: 'var(--text-primary)', fontSize: '0.92rem' }}>
                    Dạng bài kiểm tra
                  </Text>
                </Space>
                <Text type="secondary" style={{ fontSize: '0.78rem' }}>
                  Chọn ít nhất 1 dạng bài
                </Text>
              </Flex>

              <div
                className="exam-type-grid"
                style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(min(185px, 100%), 1fr))' }}
              >
                {EXAM_TYPE_CARDS.map((card) => {
                  const isSelected = activeTypes.includes(card.value);
                  const IconComp = card.icon;
                  return (
                    <button
                      key={card.value}
                      type="button"
                      className={`exam-type-card${isSelected ? ' active' : ''}`}
                      onClick={() => handleToggleType(card.value)}
                      aria-pressed={isSelected}
                    >
                      <Flex justify="space-between" align="center" style={{ width: '100%' }}>
                        <Space size={8}>
                          <IconComp style={{ fontSize: '1rem' }} />
                          <span style={{ fontWeight: 600, fontSize: '0.92rem' }}>
                            {card.title}
                          </span>
                        </Space>
                        {isSelected && (
                          <CheckCircleOutlined style={{ fontSize: '0.95rem' }} />
                        )}
                      </Flex>
                      <Text
                        style={{
                          fontSize: '0.8rem',
                          color: 'var(--text-secondary)',
                          lineHeight: 1.45,
                        }}
                      >
                        {card.description}
                      </Text>
                    </button>
                  );
                })}
              </div>
            </Flex>

            {/* Question Count & Time Limit Controls */}
            <Flex vertical gap={16}>
              <Flex vertical gap={8}>
                <Text strong style={{ color: 'var(--text-primary)', fontSize: '0.9rem' }}>
                  Số lượng câu hỏi
                </Text>
                <Radio.Group
                  value={requestedCount}
                  onChange={e => updateSetting('wordCount', e.target.value)}
                  buttonStyle="solid"
                  disabled={selectionMode === 'manual'}
                  style={{ width: '100%' }}
                >
                  <Flex gap={8} wrap="wrap">
                    {QUESTION_COUNT_OPTIONS.map((cnt) => (
                      <Radio.Button
                        key={cnt}
                        value={cnt}
                        className="exam-mono-num"
                        style={{
                          minWidth: 92,
                          textAlign: 'center',
                          borderRadius: 'var(--radius-md)',
                          fontWeight: 600,
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {cnt} câu
                      </Radio.Button>
                    ))}
                  </Flex>
                </Radio.Group>
              </Flex>

              <Flex vertical gap={8}>
                <Space size={6}>
                  <ClockCircleOutlined style={{ color: 'var(--quiz-accent)' }} />
                  <Text strong style={{ color: 'var(--text-primary)', fontSize: '0.9rem' }}>
                    Giới hạn thời gian
                  </Text>
                </Space>
                <Radio.Group
                  value={timerMode}
                  onChange={e => updateSetting('timerMode', e.target.value)}
                  buttonStyle="solid"
                  style={{ width: '100%' }}
                >
                  <Flex gap={8} wrap="wrap">
                    {TIMER_OPTIONS.map((opt) => (
                      <Radio.Button
                        key={opt.value}
                        value={opt.value}
                        style={{
                          minWidth: 100,
                          textAlign: 'center',
                          borderRadius: 'var(--radius-md)',
                          fontWeight: 600,
                          fontSize: '0.82rem',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {opt.label}
                      </Radio.Button>
                    ))}
                  </Flex>
                </Radio.Group>
              </Flex>
            </Flex>
          </Flex>
        </div>

        {/* RIGHT COLUMN: Sticky Launchpad */}
        <div className="exam-surface-card exam-sidebar-sticky">
          <Flex vertical gap={16}>
            <Flex justify="space-between" align="center">
              <Title level={4} style={{ margin: 0, color: 'var(--text-primary)', fontWeight: 700 }}>
                Tổng quan bài thi
              </Title>
              <Tag
                style={{
                  margin: 0,
                  borderRadius: 'var(--radius-pill)',
                  background: 'var(--quiz-tint)',
                  borderColor: 'var(--quiz-border)',
                  color: 'var(--quiz-accent)',
                  fontWeight: 600,
                }}
              >
                TOEIC Arena
              </Tag>
            </Flex>

            <div className="bento-kpi-grid">
              <div className="exam-metric-box">
                <Text type="secondary" style={{ fontSize: '0.76rem' }}>Số câu</Text>
                <Text strong className="exam-mono-num" style={{ fontSize: '1.05rem', color: 'var(--text-primary)' }}>
                  {readiness.actualCount} câu
                </Text>
              </div>
              <div className="exam-metric-box">
                <Text type="secondary" style={{ fontSize: '0.76rem' }}>Thời gian</Text>
                <Text strong style={{ fontSize: '0.95rem', color: 'var(--text-primary)' }}>
                  {formatTimerSummary(timerMode)}
                </Text>
              </div>
            </div>

            <div className="exam-inset-box">
              <Flex vertical gap={10}>
                <Flex justify="space-between" gap={8}>
                  <Text type="secondary" style={{ fontSize: '0.82rem' }}>Dạng bài</Text>
                  <Text strong style={{ fontSize: '0.82rem', color: 'var(--text-primary)', textAlign: 'right' }}>
                    {selectedTypesLabel}
                  </Text>
                </Flex>
                <Flex justify="space-between" gap={8}>
                  <Text type="secondary" style={{ fontSize: '0.82rem' }}>Nguồn từ vựng</Text>
                  <Text strong style={{ fontSize: '0.82rem', color: 'var(--text-primary)', textAlign: 'right' }}>
                    {examSettings.topicFilter && examSettings.topicFilter !== 'all'
                      ? examSettings.topicFilter
                      : 'Tất cả chủ đề'} ({selectionModeLabel})
                  </Text>
                </Flex>
              </Flex>
            </div>

            {/* API Readiness & Settings Shortcut */}
            <div
              className="exam-inset-box"
              style={{
                background: readiness.hasApiKey ? 'var(--success-tint)' : 'var(--quiz-tint)',
                borderColor: readiness.hasApiKey ? 'var(--success-border)' : 'var(--quiz-border)',
              }}
            >
              <Flex justify="space-between" align="center" gap={10}>
                <Flex vertical gap={2}>
                  <Space size={6}>
                    <KeyOutlined
                      style={{
                        color: readiness.hasApiKey ? 'var(--success)' : 'var(--quiz-accent)',
                        fontSize: '0.85rem',
                      }}
                    />
                    <Text
                      strong
                      style={{
                        fontSize: '0.82rem',
                        color: readiness.hasApiKey ? 'var(--success)' : 'var(--quiz-accent)',
                      }}
                    >
                      {readiness.hasApiKey ? 'Gemini AI Sẵn sàng' : 'Chế độ Offline AI'}
                    </Text>
                  </Space>
                  <Text type="secondary" style={{ fontSize: '0.76rem' }}>
                    {readiness.hasApiKey
                      ? 'Sinh đề và chấm dịch câu bằng Gemini.'
                      : 'Dùng bộ câu mẫu nội bộ, hoặc thêm API Key.'}
                  </Text>
                </Flex>

                <Button
                  size="small"
                  icon={<SettingOutlined />}
                  onClick={openApiModal}
                >
                  Cài đặt
                </Button>
              </Flex>
            </div>

            <Button
              type="primary"
              size="large"
              block
              icon={<RocketOutlined />}
              onClick={handleStart}
              disabled={!readiness.isReady}
              style={{
                height: 46,
                borderRadius: 'var(--radius-md)',
                fontWeight: 600,
              }}
            >
              Bắt đầu làm bài
            </Button>
          </Flex>
        </div>
      </div>

      {/* Gemini API Key Quick Config Modal */}
      <Modal
        title="Cấu hình Gemini API Key"
        open={apiModalOpen}
        onCancel={() => setApiModalOpen(false)}
        footer={[
          <Button key="cancel" onClick={() => setApiModalOpen(false)}>
            Đóng
          </Button>,
          <Button
            key="save"
            type="primary"
            loading={testingApi}
            onClick={handleSaveApiKey}
          >
            {apiKeyDraft.trim() ? 'Kiểm tra & Lưu' : 'Dùng Offline AI'}
          </Button>,
        ]}
      >
        <Flex vertical gap={12} style={{ paddingTop: 8 }}>
          <Text type="secondary" style={{ fontSize: '0.85rem' }}>
            Nhập Gemini API Key từ Google AI Studio để tạo câu hỏi TOEIC linh hoạt và chấm bài dịch tự nhiên. Để trống nếu muốn dùng chế độ Offline AI.
          </Text>
          <Input.Password
            placeholder="AIzaSy..."
            value={apiKeyDraft}
            onChange={(e) => {
              setApiKeyDraft(e.target.value);
              setApiModalError('');
            }}
            onPressEnter={handleSaveApiKey}
          />
          {apiModalError && (
            <Text style={{ color: 'var(--danger)', fontSize: '0.82rem' }}>
              {apiModalError}
            </Text>
          )}
        </Flex>
      </Modal>
    </>
  );
}
