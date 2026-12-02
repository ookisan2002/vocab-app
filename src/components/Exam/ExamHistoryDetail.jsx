import { useState, useMemo } from 'react';
import {
  Flex,
  Typography,
  Button,
  Space,
  Tag,
  Row,
  Col,
  Segmented,
} from 'antd';
import {
  ArrowLeftOutlined,
  BulbOutlined,
  CheckCircleOutlined,
  CloseCircleOutlined,
  TrophyOutlined,
  CalendarOutlined,
  RobotOutlined,
  FileTextOutlined,
  UserOutlined,
} from '@ant-design/icons';
import { formatEstimatedLevel } from './examHelpers';

const { Title, Text } = Typography;

export default function ExamHistoryDetail({ record, onBackToList }) {
  const [filterMode, setFilterMode] = useState('all'); // 'all' | 'fail' | 'pass'

  const feedbackItems = useMemo(() => record?.feedbackItems || [], [record?.feedbackItems]);
  const passItems = useMemo(() => feedbackItems.filter(item => item.isPass), [feedbackItems]);
  const failItems = useMemo(() => feedbackItems.filter(item => !item.isPass), [feedbackItems]);

  const filteredItems = useMemo(() => {
    if (filterMode === 'fail') return failItems;
    if (filterMode === 'pass') return passItems;
    return feedbackItems;
  }, [feedbackItems, failItems, passItems, filterMode]);

  if (!record) {
    return (
      <div className="exam-surface-card" style={{ textAlign: 'center', padding: 40 }}>
        <Text type="secondary">Không tìm thấy thông tin bài thi.</Text>
        <div style={{ marginTop: 16 }}>
          <Button onClick={onBackToList}>Quay lại danh sách</Button>
        </div>
      </div>
    );
  }

  const accuracy = record.accuracy ?? (feedbackItems.length > 0 ? Math.round((passItems.length / feedbackItems.length) * 100) : 0);
  const accuracyStyle = accuracy >= 80
    ? { color: 'var(--success)', bg: 'var(--success-tint)', border: 'var(--success-border)' }
    : accuracy >= 60
    ? { color: 'var(--quiz-accent)', bg: 'var(--quiz-tint)', border: 'var(--quiz-border)' }
    : { color: 'var(--danger)', bg: 'var(--danger-tint)', border: 'var(--danger-border)' };

  const totalCount = record.totalQuestions ?? feedbackItems.length;
  const passCount = record.passCount ?? passItems.length;
  const failCount = record.failCount ?? failItems.length;

  return (
    <Flex vertical gap={20} style={{ paddingBottom: 32 }}>
      {/* Top Bar Navigation */}
      <Flex justify="space-between" align="center" wrap="wrap" gap={10}>
        <Button icon={<ArrowLeftOutlined />} onClick={onBackToList}>
          Quay lại danh sách
        </Button>

        <Tag
          icon={<CalendarOutlined />}
          className="exam-mono-num"
          style={{
            borderRadius: 'var(--radius-md)',
            padding: '4px 12px',
            fontSize: '0.82rem',
            background: 'var(--bg-surface)',
            borderColor: 'var(--border-subtle)',
            color: 'var(--text-secondary)',
            margin: 0,
          }}
        >
          {record.formattedDate || new Date(record.timestamp).toLocaleString('vi-VN')}
        </Tag>
      </Flex>

      {/* Overview Banner */}
      <div className="exam-surface-card" style={{ borderTop: '3px solid var(--brand-primary)' }}>
        <Row gutter={[20, 20]} align="middle">
          <Col xs={24} md={12}>
            <Flex vertical gap={6}>
              <Title level={3} style={{ margin: 0, color: 'var(--text-primary)', fontWeight: 700 }}>
                {record.title || 'Chi Tiết Bài Thi & Nhận Xét AI'}
              </Title>
              <Text type="secondary" style={{ fontSize: '0.86rem' }}>
                Đối chiếu đề bài gốc, câu trả lời của bạn, nhận xét AI và câu gợi ý tự nhiên.
              </Text>
            </Flex>
          </Col>

          <Col xs={24} md={12}>
            <div className="bento-kpi-grid">
              <div
                className="exam-metric-box"
                style={{ background: accuracyStyle.bg, borderColor: accuracyStyle.border }}
              >
                <Text style={{ color: accuracyStyle.color, fontSize: '0.75rem', fontWeight: 600 }}>
                  Độ chính xác
                </Text>
                <span className="exam-mono-num" style={{ color: accuracyStyle.color, fontWeight: 700, fontSize: '1.25rem' }}>
                  {accuracy}%
                </span>
              </div>

              <div
                className="exam-metric-box"
                style={{ background: 'var(--success-tint)', borderColor: 'var(--success-border)' }}
              >
                <Text style={{ color: 'var(--success)', fontSize: '0.75rem', fontWeight: 600 }}>
                  Đạt / Cần ôn
                </Text>
                <span className="exam-mono-num" style={{ color: 'var(--success)', fontWeight: 700, fontSize: '1.25rem' }}>
                  {passCount}/{totalCount}
                  <span style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', marginLeft: 6 }}>
                    ({failCount} ôn)
                  </span>
                </span>
              </div>

              <div
                className="exam-metric-box"
                style={{
                  gridColumn: '1 / -1',
                  background: 'var(--brand-tint)',
                  borderColor: 'var(--brand-border)',
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <Space size={6}>
                  <TrophyOutlined style={{ color: 'var(--quiz-accent)' }} />
                  <Text style={{ color: 'var(--brand-accent)', fontSize: '0.8rem', fontWeight: 600 }}>
                    Trình độ ước tính
                  </Text>
                </Space>
                <span className="exam-mono-num" style={{ color: 'var(--brand-accent)', fontWeight: 700, fontSize: '1rem' }}>
                  {formatEstimatedLevel(record.estimatedBand)}
                </span>
              </div>
            </div>
          </Col>
        </Row>
      </div>

      {/* Feedback Cards Container */}
      <div className="exam-surface-card">
        <Flex vertical gap={18}>
          <Flex justify="space-between" align="center" wrap="wrap" gap={12}>
            <div>
              <Title level={4} style={{ margin: 0, color: 'var(--text-primary)', fontWeight: 700 }}>
                Chi Tiết Câu Hỏi (<span className="exam-mono-num">{filteredItems.length}</span>)
              </Title>
              <Text type="secondary" style={{ fontSize: '0.82rem' }}>
                Phân tích câu trả lời theo ngữ cảnh TOEIC &amp; Công việc
              </Text>
            </div>

            <Segmented
              value={filterMode}
              onChange={setFilterMode}
              options={[
                { label: `Tất cả (${feedbackItems.length})`, value: 'all' },
                { label: `Cần cải thiện (${failItems.length})`, value: 'fail' },
                { label: `Đạt chuẩn (${passItems.length})`, value: 'pass' },
              ]}
            />
          </Flex>

          {filteredItems.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '32px 0', color: 'var(--text-muted)' }}>
              Không có câu hỏi nào trong danh mục lọc này.
            </div>
          ) : (
            <Flex vertical gap={16}>
              {filteredItems.map((item, idx) => {
                const isPass = Boolean(item.isPass);
                const score = item.score !== undefined ? item.score : (isPass ? 10 : 0);
                const TYPE_NAME_MAP = {
                  fill_blank: 'Chọn cụm & ngữ cảnh TOEIC',
                  typed_recall: 'Tự gõ điền từ',
                  translate: 'Viết câu tình huống công sở',
                  reorder: 'Sắp xếp câu',
                };
                const resolvedTypeName = item.typeName || TYPE_NAME_MAP[item.type] || null;
                const hintNote = (item.usedHintLevel || 0) >= 2
                  ? 'Đã mở xem từ mục tiêu'
                  : (item.usedHintLevel || 0) === 1
                  ? 'Có xem gợi ý chữ cái'
                  : '';

                return (
                  <div
                    key={item.wordId ? `${item.wordId}_${idx}` : idx}
                    className="exam-inset-box"
                    style={{
                      background: isPass ? 'var(--success-tint)' : 'var(--danger-tint)',
                      borderColor: isPass ? 'var(--success-border)' : 'var(--danger-border)',
                      padding: '18px 20px',
                    }}
                  >
                    <Flex vertical gap={12}>
                      {/* Part 1: Target Word & Status */}
                      <Flex justify="space-between" align="center" wrap="wrap" gap={10}>
                        <Space size={10} wrap>
                          <Text strong style={{ color: 'var(--brand-accent)', fontSize: '1.1rem' }}>
                            {item.targetWord}
                          </Text>

                          {item.wordVi && (
                            <Text style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
                              ({item.wordVi})
                            </Text>
                          )}

                          {resolvedTypeName && (
                            <Tag
                              style={{
                                borderRadius: 'var(--radius-sm)',
                                fontSize: '0.76rem',
                                margin: 0,
                                background: 'var(--bg-surface)',
                                borderColor: 'var(--border-strong)',
                                color: 'var(--text-secondary)',
                              }}
                            >
                              {resolvedTypeName}
                            </Tag>
                          )}

                          {hintNote && (
                            <Text type="secondary" style={{ fontSize: '0.78rem', fontStyle: 'italic' }}>
                              ({hintNote})
                            </Text>
                          )}
                        </Space>

                        <Tag
                          color={isPass ? 'success' : 'error'}
                          className="exam-mono-num"
                          style={{
                            borderRadius: 'var(--radius-sm)',
                            padding: '3px 10px',
                            fontWeight: 700,
                            fontSize: '0.8rem',
                            margin: 0,
                          }}
                        >
                          {isPass ? (
                            <>
                              <CheckCircleOutlined style={{ marginRight: 4 }} />
                              ĐẠT ({score}/10)
                            </>
                          ) : (
                            <>
                              <CloseCircleOutlined style={{ marginRight: 4 }} />
                              CẦN ÔN ({score}/10)
                            </>
                          )}
                        </Tag>
                      </Flex>

                      {/* Part 2: Context Prompt */}
                      <div className="exam-inset-box" style={{ background: 'var(--bg-surface)', padding: '12px 14px' }}>
                        <Space size={6} style={{ marginBottom: 4 }}>
                          <FileTextOutlined style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }} />
                          <Text type="secondary" style={{ fontSize: '0.78rem' }}>
                            Đề bài ngữ cảnh
                          </Text>
                        </Space>
                        <div className="exam-reading-prompt">
                          {item.contextPrompt}
                        </div>
                      </div>

                      {/* Part 3: User Answer */}
                      <div
                        className="exam-inset-box"
                        style={{
                          background: 'var(--bg-surface)',
                          borderColor: isPass ? 'var(--success-border)' : 'var(--danger-border)',
                          padding: '12px 14px',
                        }}
                      >
                        <Space size={6} style={{ marginBottom: 4 }}>
                          <UserOutlined style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }} />
                          <Text type="secondary" style={{ fontSize: '0.78rem' }}>
                            Câu trả lời của bạn
                          </Text>
                        </Space>
                        <Text
                          strong
                          style={{
                            color: isPass ? 'var(--success)' : 'var(--danger)',
                            fontSize: '0.94rem',
                            lineHeight: 1.5,
                            display: 'block',
                          }}
                        >
                          {item.userAnswer || '(Không có câu trả lời)'}
                        </Text>
                      </div>

                      {/* Part 4: AI Feedback & Natural Suggestion */}
                      {(item.aiFeedback || item.collocationNote || item.betterAlternative || item.mistakeTag) && (
                        <div className="exam-inset-box" style={{ background: 'var(--bg-surface)', padding: '14px 16px' }}>
                          <Flex vertical gap={10}>
                            {item.mistakeTag && (
                              <Flex align="center" gap={6} wrap="wrap">
                                <Tag
                                  color="orange"
                                  style={{ margin: 0, borderRadius: 'var(--radius-sm)', fontWeight: 600 }}
                                >
                                  {item.mistakeTag}
                                </Tag>
                              </Flex>
                            )}

                            {item.aiFeedback && (
                              <Flex align="start" gap={10}>
                                <RobotOutlined style={{ color: 'var(--brand-accent)', fontSize: '1.05rem', marginTop: 3 }} />
                                <div style={{ flex: 1 }}>
                                  <Text strong style={{ color: 'var(--brand-accent)', fontSize: '0.82rem', display: 'block', marginBottom: 2 }}>
                                    Nhận xét AI
                                  </Text>
                                  <div className="exam-reading-prompt" style={{ fontSize: '0.94rem' }}>
                                    {item.aiFeedback}
                                  </div>
                                </div>
                              </Flex>
                            )}

                            {item.collocationNote && (
                              <Text style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
                                <strong>Cụm từ &amp; cách dùng:</strong> {item.collocationNote}
                              </Text>
                            )}

                            {item.betterAlternative && (
                              <div
                                className="exam-inset-box"
                                style={{
                                  background: 'var(--brand-tint)',
                                  borderColor: 'var(--brand-border)',
                                  padding: '10px 14px',
                                }}
                              >
                                <Flex align="start" gap={8}>
                                  <BulbOutlined style={{ color: 'var(--quiz-accent)', fontSize: '0.95rem', marginTop: 3 }} />
                                  <div>
                                    <Text strong style={{ color: 'var(--quiz-accent)', fontSize: '0.8rem', display: 'block', marginBottom: 2 }}>
                                      Câu dùng ngay nơi công sở:
                                    </Text>
                                    <div className="exam-reading-prompt" style={{ fontSize: '0.95rem', fontWeight: 500 }}>
                                      {item.betterAlternative}
                                    </div>
                                  </div>
                                </Flex>
                              </div>
                            )}
                          </Flex>
                        </div>
                      )}
                    </Flex>
                  </div>
                );
              })}
            </Flex>
          )}
        </Flex>
      </div>
    </Flex>
  );
}
