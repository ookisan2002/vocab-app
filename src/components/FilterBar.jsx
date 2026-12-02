import { useMemo } from 'react';
import { Flex, Select, Segmented, Typography, Space, Button, Popconfirm } from 'antd';
import {
  AppstoreOutlined,
  FieldTimeOutlined,
  BranchesOutlined,
  EyeOutlined,
  SwapOutlined,
  ReloadOutlined,
} from '@ant-design/icons';
import { useStore } from '../store/useStore';
import { SRS_MODES, INTERLEAVE_MODES } from '../utils/srs';

const { Text } = Typography;

export function FilterBar({ onResetProgress }) {
  const getAllWords = useStore(s => s.getAllWords);
  const customWords = useStore(s => s.customWords);
  const editedWords = useStore(s => s.editedWords);
  const deletedWordIds = useStore(s => s.deletedWordIds);
  const topicFilter = useStore(s => s.topicFilter);
  const setTopicFilter = useStore(s => s.setTopicFilter);
  const srsMode = useStore(s => s.srsMode);
  const setSrsMode = useStore(s => s.setSrsMode);
  const interleaveMode = useStore(s => s.interleaveMode);
  const setInterleaveMode = useStore(s => s.setInterleaveMode);
  const showMeaningFirst = useStore(s => s.showMeaningFirst);
  const setShowMeaningFirst = useStore(s => s.setShowMeaningFirst);
  const resetProgress = useStore(s => s.resetProgress);

  const topics = useMemo(() => {
    void customWords;
    void editedWords;
    void deletedWordIds;
    const all = getAllWords().map(w => w.topic);
    return ['all', ...new Set(all)];
  }, [getAllWords, customWords, editedWords, deletedWordIds]);

  const topicOptions = useMemo(() => {
    return topics.map(t => ({
      value: t,
      label: t === 'all' ? 'Tất cả chủ đề' : t,
    }));
  }, [topics]);

  const srsOptions = useMemo(() => {
    return Object.entries(SRS_MODES).map(([key, val]) => ({
      value: key,
      label: val.label,
    }));
  }, []);

  const interleaveOptions = useMemo(() => {
    return Object.entries(INTERLEAVE_MODES).map(([key, val]) => ({
      value: key,
      label: val.label,
    }));
  }, []);

  const labelStyle = {
    fontSize: '0.75rem',
    color: 'var(--text-muted)',
    fontWeight: 600,
    textTransform: 'uppercase',
    letterSpacing: '0.04em',
  };

  return (
    <div className="filter-panel">
      <Flex wrap="wrap" gap={14} align="flex-end">
        <Flex vertical gap={6} style={{ minWidth: 160, flex: 1 }}>
          <Space size={6}>
            <AppstoreOutlined style={{ color: 'var(--brand-accent)', fontSize: '0.85rem' }} />
            <Text style={labelStyle}>Chủ đề</Text>
          </Space>
          <Select
            value={topicFilter}
            onChange={val => setTopicFilter(val)}
            options={topicOptions}
            style={{ width: '100%' }}
            size="middle"
          />
        </Flex>

        <Flex vertical gap={6} style={{ minWidth: 160, flex: 1 }}>
          <Space size={6}>
            <FieldTimeOutlined style={{ color: 'var(--quiz-accent)', fontSize: '0.85rem' }} />
            <Text style={labelStyle}>Chu kỳ ôn SRS</Text>
          </Space>
          <Select
            value={srsMode}
            onChange={val => setSrsMode(val)}
            options={srsOptions}
            style={{ width: '100%' }}
            size="middle"
          />
        </Flex>
      </Flex>

      <Flex vertical gap={6}>
        <Space size={6}>
          <BranchesOutlined style={{ color: 'var(--success)', fontSize: '0.85rem' }} />
          <Text style={labelStyle}>Xen kẽ kiểm tra</Text>
        </Space>
        <Segmented
          value={interleaveMode}
          onChange={val => setInterleaveMode(val)}
          options={interleaveOptions}
          block
          size="middle"
        />
      </Flex>

      <Flex wrap="wrap" gap={14} align="flex-end">
        <Flex vertical gap={6} style={{ minWidth: 210, flex: 1 }}>
          <Text style={labelStyle}>Mặt trước thẻ</Text>
          <Segmented
            value={showMeaningFirst}
            onChange={val => setShowMeaningFirst(val)}
            options={[
              {
                label: (
                  <Space size={4}>
                    <SwapOutlined />
                    <span>Từ vựng</span>
                  </Space>
                ),
                value: false,
              },
              {
                label: (
                  <Space size={4}>
                    <EyeOutlined />
                    <span>Hiện nghĩa</span>
                  </Space>
                ),
                value: true,
              },
            ]}
            block
            size="middle"
          />
        </Flex>

        <Popconfirm
          title="Đặt lại toàn bộ tiến độ học?"
          description="Các từ tự thêm vẫn được giữ lại sau khi đặt lại."
          okText="Đặt lại"
          cancelText="Hủy"
          okButtonProps={{ danger: true }}
          onConfirm={() => {
            if (onResetProgress) {
              onResetProgress();
            } else {
              resetProgress();
            }
          }}
        >
          <Button
            danger
            icon={<ReloadOutlined />}
            style={{ borderRadius: 'var(--radius-md)' }}
          >
            Đặt lại tiến độ
          </Button>
        </Popconfirm>
      </Flex>
    </div>
  );
}

export default FilterBar;
