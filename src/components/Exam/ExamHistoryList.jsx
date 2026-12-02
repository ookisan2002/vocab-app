import { useState, useMemo } from 'react';
import {
  Flex,
  Typography,
  Button,
  Tag,
  Popconfirm,
  Pagination,
  Empty,
  Tooltip,
} from 'antd';
import {
  EyeOutlined,
  DeleteOutlined,
  ClockCircleOutlined,
  CheckCircleOutlined,
  CloseCircleOutlined,
  TrophyOutlined,
  FormOutlined,
  PlusOutlined,
} from '@ant-design/icons';
import { useStore } from '../../store/useStore';
import { formatEstimatedLevel } from './examHelpers';

const { Title, Text } = Typography;

export default function ExamHistoryList({ onSelectRecord, onNewExam }) {
  const examHistory = useStore(s => s.examHistory || []);
  const deleteExamHistoryRecord = useStore(s => s.deleteExamHistoryRecord);

  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 5;

  const total = examHistory.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const safePage = Math.min(currentPage, totalPages);
  const startIndex = (safePage - 1) * pageSize;
  const paginatedRecords = examHistory.slice(startIndex, startIndex + pageSize);

  const avgAccuracy = useMemo(() => {
    if (total === 0) return 0;
    const sum = examHistory.reduce((acc, rec) => acc + (rec.accuracy ?? 0), 0);
    return Math.round(sum / total);
  }, [examHistory, total]);

  return (
    <Flex vertical gap={18} style={{ paddingBottom: 32 }}>
      {/* Top Header */}
      <Flex justify="space-between" align="center" wrap="wrap" gap={12}>
        <div>
          <Title level={4} style={{ margin: 0, color: 'var(--text-primary)', fontWeight: 700 }}>
            <ClockCircleOutlined style={{ color: 'var(--brand-accent)', marginRight: 8 }} />
            Lịch Sử Bài Thi &amp; Phản Hồi AI
          </Title>
          <Text type="secondary" style={{ fontSize: '0.85rem' }}>
            Lưu trữ <span className="exam-mono-num">{total}/30</span> bài gần nhất với câu hỏi và nhận xét chi tiết.
          </Text>
        </div>

        <Button
          type="primary"
          icon={<PlusOutlined />}
          onClick={onNewExam}
          style={{ fontWeight: 600 }}
        >
          Làm bài kiểm tra mới
        </Button>
      </Flex>

      {/* Summary KPI Grid when records exist */}
      {total > 0 && (
        <div className="bento-kpi-grid">
          <div className="exam-metric-box">
            <Text type="secondary" style={{ fontSize: '0.78rem' }}>Tổng bài thi đã lưu</Text>
            <span className="exam-mono-num" style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--text-primary)' }}>
              {total}/30
            </span>
          </div>
          <div className="exam-metric-box">
            <Text type="secondary" style={{ fontSize: '0.78rem' }}>Độ chính xác trung bình</Text>
            <span className="exam-mono-num" style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--brand-accent)' }}>
              {avgAccuracy}%
            </span>
          </div>
        </div>
      )}

      {/* Empty State */}
      {total === 0 ? (
        <div className="exam-surface-card" style={{ textAlign: 'center', padding: '44px 24px' }}>
          <Empty
            image={Empty.PRESENTED_IMAGE_SIMPLE}
            description={
              <Flex vertical gap={6} align="center">
                <Text strong style={{ color: 'var(--text-primary)', fontSize: '1rem' }}>
                  Chưa có bài kiểm tra nào trong lịch sử
                </Text>
                <Text type="secondary" style={{ maxWidth: 400, fontSize: '0.86rem' }}>
                  Hoàn thành bài kiểm tra TOEIC để lưu lại toàn bộ câu hỏi và phản hồi từ AI tại đây.
                </Text>
              </Flex>
            }
          >
            <Button
              type="primary"
              icon={<FormOutlined />}
              onClick={onNewExam}
              size="large"
              style={{ marginTop: 10, fontWeight: 600 }}
            >
              Bắt đầu bài thi ngay
            </Button>
          </Empty>
        </div>
      ) : (
        <Flex vertical gap={14}>
          {paginatedRecords.map((record) => {
            const accuracy = record.accuracy ?? 0;
            const accuracyStyle = accuracy >= 80
              ? { color: 'var(--success)', bg: 'var(--success-tint)', border: 'var(--success-border)' }
              : accuracy >= 60
              ? { color: 'var(--quiz-accent)', bg: 'var(--quiz-tint)', border: 'var(--quiz-border)' }
              : { color: 'var(--danger)', bg: 'var(--danger-tint)', border: 'var(--danger-border)' };

            return (
              <div
                key={record.id}
                className="exam-surface-card"
                style={{ padding: '18px 22px' }}
              >
                <Flex justify="space-between" align="center" wrap="wrap" gap={16}>
                  <Flex vertical gap={10} style={{ flex: '1 1 320px' }}>
                    <Flex align="center" wrap="wrap" gap={10}>
                      <Text strong style={{ color: 'var(--text-primary)', fontSize: '1.02rem' }}>
                        {record.title || `Bài thi ${record.totalQuestions || 0} từ`}
                      </Text>
                      {record.topic && record.topic !== 'all' && (
                        <Tag color="cyan" style={{ borderRadius: 'var(--radius-sm)', fontSize: '0.75rem', margin: 0 }}>
                          {record.topic}
                        </Tag>
                      )}
                    </Flex>

                    <Flex align="center" wrap="wrap" gap={8}>
                      <Tag
                        className="exam-mono-num"
                        style={{
                          borderRadius: 'var(--radius-sm)',
                          fontWeight: 700,
                          fontSize: '0.82rem',
                          background: accuracyStyle.bg,
                          borderColor: accuracyStyle.border,
                          color: accuracyStyle.color,
                          margin: 0,
                        }}
                      >
                        {accuracy}% Đạt
                      </Tag>

                      <Tag color="success" className="exam-mono-num" style={{ borderRadius: 'var(--radius-sm)', margin: 0 }}>
                        <CheckCircleOutlined style={{ marginRight: 4 }} />
                        {record.passCount ?? 0} Pass
                      </Tag>

                      <Tag
                        color={(record.failCount ?? 0) > 0 ? 'error' : 'default'}
                        className="exam-mono-num"
                        style={{ borderRadius: 'var(--radius-sm)', margin: 0 }}
                      >
                        <CloseCircleOutlined style={{ marginRight: 4 }} />
                        {record.failCount ?? 0} Cần ôn
                      </Tag>

                      {record.estimatedBand && (
                        <Tag
                          style={{
                            borderRadius: 'var(--radius-sm)',
                            fontWeight: 600,
                            background: 'var(--brand-tint)',
                            borderColor: 'var(--brand-border)',
                            color: 'var(--brand-accent)',
                            margin: 0,
                          }}
                        >
                          <TrophyOutlined style={{ marginRight: 4, color: 'var(--quiz-accent)' }} />
                          {formatEstimatedLevel(record.estimatedBand)}
                        </Tag>
                      )}

                      <Text type="secondary" className="exam-mono-num" style={{ fontSize: '0.8rem', marginLeft: 4 }}>
                        <ClockCircleOutlined style={{ marginRight: 4 }} />
                        {record.formattedDate || new Date(record.timestamp).toLocaleString('vi-VN')}
                      </Text>
                    </Flex>
                  </Flex>

                  <Flex align="center" gap={8}>
                    <Button
                      type="primary"
                      icon={<EyeOutlined />}
                      onClick={() => onSelectRecord(record)}
                      style={{ fontWeight: 600 }}
                    >
                      Xem chi tiết
                    </Button>

                    <Popconfirm
                      title="Xóa bài kiểm tra này?"
                      description="Bài thi này sẽ bị xóa vĩnh viễn khỏi lịch sử."
                      onConfirm={() => deleteExamHistoryRecord(record.id)}
                      okText="Xóa"
                      cancelText="Hủy"
                      okButtonProps={{ danger: true }}
                    >
                      <Tooltip title="Xóa khỏi lịch sử">
                        <Button danger type="text" icon={<DeleteOutlined />} />
                      </Tooltip>
                    </Popconfirm>
                  </Flex>
                </Flex>
              </div>
            );
          })}

          {total > pageSize && (
            <Flex justify="center" style={{ marginTop: 8 }}>
              <div className="exam-inset-box" style={{ padding: '8px 16px' }}>
                <Pagination
                  current={safePage}
                  pageSize={pageSize}
                  total={total}
                  onChange={setCurrentPage}
                  showSizeChanger={false}
                />
              </div>
            </Flex>
          )}
        </Flex>
      )}
    </Flex>
  );
}
