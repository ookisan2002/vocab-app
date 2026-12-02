import { useState, useMemo } from 'react';
import {
  Flex,
  Typography,
  Button,
  Space,
  Tag,
  Progress,
  Row,
  Col,
  Segmented,
} from 'antd';
import {
  CheckCircleOutlined,
  CloseCircleOutlined,
  ReloadOutlined,
  ArrowLeftOutlined,
  RiseOutlined,
  FallOutlined,
  BulbOutlined,
  StarOutlined,
  ClockCircleOutlined,
  TrophyOutlined,
  ThunderboltOutlined,
} from '@ant-design/icons';
import { useStore } from '../../store/useStore';
import { estimateToeicLevel } from './examHelpers';

const { Title, Text } = Typography;

export default function ExamResult({
  results = [],
  savedRecord,
  onViewHistory,
  onRetakeExam,
  onPracticeMissedWords,
  onBackToStudy,
}) {
  const getAllWords = useStore(s => s.getAllWords);
  const [filterTab, setFilterTab] = useState('all'); // 'all' | 'pass' | 'fail'

  const allWords = useMemo(() => getAllWords(), [getAllWords]);
  const wordMap = useMemo(() => {
    const map = {};
    allWords.forEach(w => {
      map[w.id] = w;
      map[w.word.toLowerCase()] = w;
    });
    return map;
  }, [allWords]);

  const total = results.length;
  const passCount = results.filter(r => r.isPass).length;
  const failCount = total - passCount;
  const accuracyPct = total > 0 ? Math.round((passCount / total) * 100) : 0;
  const avgScore = total > 0
    ? (results.reduce((acc, cur) => acc + (cur.score || 0), 0) / total).toFixed(1)
    : '0.0';

  const estLevel = estimateToeicLevel(accuracyPct);
  const remediationCount = results.filter(
    (r) => !r.isPass || (r.usedHintLevel || 0) >= 2
  ).length;
  const showRemediationCta = remediationCount > 0 && typeof onPracticeMissedWords === 'function';

  const passedWords = results.filter(r => r.isPass).map(r => {
    const w = wordMap[r.wordId] || wordMap[r.targetWord?.toLowerCase()];
    return {
      word: r.targetWord,
      vi: w?.vi || '',
      score: r.score,
    };
  });

  const failedWords = results.filter(r => !r.isPass).map(r => {
    const w = wordMap[r.wordId] || wordMap[r.targetWord?.toLowerCase()];
    return {
      word: r.targetWord,
      vi: w?.vi || '',
      score: r.score,
    };
  });

  const filteredResults = useMemo(() => {
    if (filterTab === 'pass') return results.filter(r => r.isPass);
    if (filterTab === 'fail') return results.filter(r => !r.isPass);
    return results;
  }, [results, filterTab]);

  return (
    <Flex vertical gap={20} style={{ paddingBottom: 32 }}>
      {/* Top Action Bar */}
      <Flex justify="space-between" align="center" wrap="wrap" gap={12}>
        <Button icon={<ArrowLeftOutlined />} onClick={onBackToStudy}>
          Quay lại học từ vựng
        </Button>
        <Space wrap>
          {onViewHistory && (
            <Button
              icon={<ClockCircleOutlined />}
              onClick={() => onViewHistory(savedRecord)}
            >
              Xem trong lịch sử
            </Button>
          )}
          {showRemediationCta && (
            <Button
              type="primary"
              icon={<ThunderboltOutlined />}
              onClick={onPracticeMissedWords}
              style={{ fontWeight: 600 }}
            >
              Thực hành lại ngay {remediationCount} câu chưa vững
            </Button>
          )}
          <Button
            type={showRemediationCta ? 'default' : 'primary'}
            icon={<ReloadOutlined />}
            onClick={onRetakeExam}
            style={{ fontWeight: 600 }}
          >
            Làm bài kiểm tra mới
          </Button>
        </Space>
      </Flex>

      {/* Hero Summary Card */}
      <div className="exam-surface-card" style={{ borderTop: '3px solid var(--brand-primary)' }}>
        <Row gutter={[24, 24]} align="middle">
          <Col xs={24} md={9} style={{ textAlign: 'center' }}>
            <Progress
              type="circle"
              percent={accuracyPct}
              strokeColor="var(--brand-primary)"
              railColor="var(--border-strong)"
              size={136}
              format={() => (
                <Flex vertical align="center" justify="center">
                  <span
                    className="exam-mono-num"
                    style={{ fontSize: '1.9rem', fontWeight: 700, color: 'var(--text-primary)', lineHeight: 1.1 }}
                  >
                    {accuracyPct}%
                  </span>
                  <Text type="secondary" style={{ fontSize: '0.75rem', marginTop: 2 }}>
                    Tỷ lệ đạt
                  </Text>
                </Flex>
              )}
            />
            <div style={{ marginTop: 12 }}>
              <Text type="secondary" style={{ fontSize: '0.8rem' }}>
                {estLevel.level}
              </Text>
            </div>
          </Col>

          <Col xs={24} md={15}>
            <Flex vertical gap={16}>
              <div>
                <Title level={3} style={{ margin: 0, color: 'var(--text-primary)', fontWeight: 700 }}>
                  Tổng Kết Kết Quả Bài Thi
                </Title>
                <Text type="secondary" style={{ fontSize: '0.88rem' }}>
                  Trạng thái các từ đã được tự động đồng bộ vào chu kỳ ôn tập SRS.
                </Text>
              </div>

              <div className="bento-kpi-grid">
                <div
                  className="exam-metric-box"
                  style={{ background: 'var(--success-tint)', borderColor: 'var(--success-border)' }}
                >
                  <Space size={6}>
                    <CheckCircleOutlined style={{ color: 'var(--success)' }} />
                    <Text style={{ color: 'var(--success)', fontSize: '0.78rem', fontWeight: 600 }}>
                      Đạt (Pass)
                    </Text>
                  </Space>
                  <span className="exam-mono-num" style={{ fontSize: '1.35rem', fontWeight: 700, color: 'var(--success)' }}>
                    {passCount}/{total}
                  </span>
                </div>

                <div
                  className="exam-metric-box"
                  style={{ background: 'var(--danger-tint)', borderColor: 'var(--danger-border)' }}
                >
                  <Space size={6}>
                    <CloseCircleOutlined style={{ color: 'var(--danger)' }} />
                    <Text style={{ color: 'var(--danger)', fontSize: '0.78rem', fontWeight: 600 }}>
                      Chưa đạt
                    </Text>
                  </Space>
                  <span className="exam-mono-num" style={{ fontSize: '1.35rem', fontWeight: 700, color: 'var(--danger)' }}>
                    {failCount}/{total}
                  </span>
                </div>

                <div
                  className="exam-metric-box"
                  style={{ background: 'var(--brand-tint)', borderColor: 'var(--brand-border)' }}
                >
                  <Space size={6}>
                    <StarOutlined style={{ color: 'var(--brand-accent)' }} />
                    <Text style={{ color: 'var(--brand-accent)', fontSize: '0.78rem', fontWeight: 600 }}>
                      Điểm TB
                    </Text>
                  </Space>
                  <span className="exam-mono-num" style={{ fontSize: '1.35rem', fontWeight: 700, color: 'var(--brand-accent)' }}>
                    {avgScore}/10
                  </span>
                </div>

                <div
                  className="exam-metric-box"
                  style={{ background: 'var(--quiz-tint)', borderColor: 'var(--quiz-border)' }}
                >
                  <Space size={6}>
                    <TrophyOutlined style={{ color: 'var(--quiz-accent)' }} />
                    <Text style={{ color: 'var(--quiz-accent)', fontSize: '0.78rem', fontWeight: 600 }}>
                      Ước tính
                    </Text>
                  </Space>
                  <span className="exam-mono-num" style={{ fontSize: '1.15rem', fontWeight: 700, color: 'var(--quiz-accent)' }}>
                    {estLevel.label}
                  </span>
                </div>
              </div>
            </Flex>
          </Col>
        </Row>
      </div>

      {/* SRS Word Progression Card */}
      <div className="exam-surface-card">
        <Flex vertical gap={16}>
          <Title level={4} style={{ margin: 0, color: 'var(--text-primary)', fontWeight: 700 }}>
            Cập Nhật Trạng Thái Từ Vựng SRS
          </Title>

          <div
            className="exam-inset-box"
            style={{ background: 'var(--success-tint)', borderColor: 'var(--success-border)' }}
          >
            <Flex align="center" gap={8} style={{ marginBottom: 8 }}>
              <RiseOutlined style={{ color: 'var(--success)' }} />
              <Text strong style={{ color: 'var(--success)', fontSize: '0.9rem' }}>
                Đã kiểm tra (giãn cách 14 ngày): <span className="exam-mono-num">{passedWords.length}</span> từ
              </Text>
            </Flex>
            {passedWords.length === 0 ? (
              <Text type="secondary" style={{ fontSize: '0.84rem' }}>
                Chưa có từ nào đạt trong lượt thi này.
              </Text>
            ) : (
              <Flex gap={8} wrap="wrap">
                {passedWords.map((pw, i) => (
                  <Tag
                    key={i}
                    color="success"
                    style={{ padding: '4px 10px', borderRadius: 'var(--radius-sm)', fontWeight: 600, margin: 0 }}
                  >
                    {pw.word} {pw.vi ? `(${pw.vi})` : ''} · <span className="exam-mono-num">{pw.score}/10</span>
                  </Tag>
                ))}
              </Flex>
            )}
          </div>

          <div
            className="exam-inset-box"
            style={{ background: 'var(--quiz-tint)', borderColor: 'var(--quiz-border)' }}
          >
            <Flex align="center" gap={8} style={{ marginBottom: 8 }}>
              <FallOutlined style={{ color: 'var(--quiz-accent)' }} />
              <Text strong style={{ color: 'var(--quiz-accent)', fontSize: '0.9rem' }}>
                Chuyển về Đang học (ôn lại flashcard): <span className="exam-mono-num">{failedWords.length}</span> từ
              </Text>
            </Flex>
            {failedWords.length === 0 ? (
              <Text style={{ color: 'var(--success)', fontSize: '0.85rem', fontWeight: 500 }}>
                Không có từ nào cần ôn lại trong đợt thi này.
              </Text>
            ) : (
              <Flex gap={8} wrap="wrap">
                {failedWords.map((fw, i) => (
                  <Tag
                    key={i}
                    color="warning"
                    style={{ padding: '4px 10px', borderRadius: 'var(--radius-sm)', fontWeight: 600, margin: 0 }}
                  >
                    {fw.word} {fw.vi ? `(${fw.vi})` : ''} · <span className="exam-mono-num">{fw.score}/10</span>
                  </Tag>
                ))}
              </Flex>
            )}
          </div>
        </Flex>
      </div>

      {/* Detailed Question Review Card */}
      <div className="exam-surface-card">
        <Flex vertical gap={18}>
          <Flex justify="space-between" align="center" wrap="wrap" gap={12}>
            <Title level={4} style={{ margin: 0, color: 'var(--text-primary)', fontWeight: 700 }}>
              Chi Tiết Câu Hỏi &amp; Nhận Xét AI
            </Title>

            <Segmented
              value={filterTab}
              onChange={setFilterTab}
              options={[
                { label: `Tất cả (${total})`, value: 'all' },
                { label: `Đạt (${passCount})`, value: 'pass' },
                { label: `Chưa đạt (${failCount})`, value: 'fail' },
              ]}
            />
          </Flex>

          <Flex vertical gap={14}>
            {filteredResults.map((r, idx) => {
              const typeLabel = {
                fill_blank: 'Chọn cụm & ngữ cảnh',
                typed_recall: 'Tự gõ điền từ',
                reorder: 'Sắp xếp câu',
                translate: 'Viết câu công sở',
              }[r.type] || r.type;
              const hintNote = (r.usedHintLevel || 0) >= 2
                ? 'Đã mở xem từ mục tiêu'
                : (r.usedHintLevel || 0) === 1
                ? 'Có xem gợi ý chữ cái'
                : '';

              return (
                <div
                  key={r.questionId || idx}
                  className="exam-inset-box"
                  style={{
                    background: r.isPass ? 'var(--success-tint)' : 'var(--danger-tint)',
                    borderColor: r.isPass ? 'var(--success-border)' : 'var(--danger-border)',
                    padding: '18px 20px',
                  }}
                >
                  <Flex vertical gap={12}>
                    <Flex justify="space-between" align="center" wrap="wrap" gap={8}>
                      <Space size={8} wrap>
                        <Tag
                          color={r.isPass ? 'success' : 'error'}
                          className="exam-mono-num"
                          style={{ borderRadius: 'var(--radius-sm)', fontWeight: 700, margin: 0 }}
                        >
                          {r.isPass ? 'ĐẠT' : 'CHƯA ĐẠT'} · {r.score}/10
                        </Tag>
                        <Tag
                          style={{
                            borderRadius: 'var(--radius-sm)',
                            margin: 0,
                            background: 'var(--bg-surface)',
                            borderColor: 'var(--border-strong)',
                            color: 'var(--text-secondary)',
                          }}
                        >
                          {typeLabel}
                        </Tag>
                        <Text strong style={{ color: 'var(--text-primary)', fontSize: '0.96rem' }}>
                          {r.targetWord}
                        </Text>
                        {hintNote && (
                          <Text type="secondary" style={{ fontSize: '0.78rem', fontStyle: 'italic' }}>
                            ({hintNote})
                          </Text>
                        )}
                      </Space>
                    </Flex>

                    <div
                      className="exam-inset-box"
                      style={{ background: 'var(--bg-surface)', padding: '12px 14px' }}
                    >
                      <Text type="secondary" style={{ fontSize: '0.78rem', display: 'block', marginBottom: 4 }}>
                        Đề bài
                      </Text>
                      <div className="exam-reading-prompt">{r.prompt}</div>
                    </div>

                    <Flex vertical gap={6}>
                      <div style={{ fontSize: '0.9rem' }}>
                        <Text type="secondary">Bài làm của bạn: </Text>
                        <Text strong style={{ color: r.isPass ? 'var(--success)' : 'var(--danger)' }}>
                          {r.userAnswer || '(Để trống)'}
                        </Text>
                      </div>

                      {(!r.isPass || r.type === 'translate') && r.correctAnswer && (
                        <div style={{ fontSize: '0.9rem' }}>
                          <Text type="secondary">Đáp án chuẩn: </Text>
                          <Text strong style={{ color: 'var(--success)' }}>
                            {r.correctAnswer}
                          </Text>
                        </div>
                      )}
                    </Flex>

                    {(r.feedback || r.explanation || r.collocationNote || r.betterAlternative || r.mistakeTag) && (
                      <div
                        className="exam-inset-box"
                        style={{ background: 'var(--bg-surface)', padding: '12px 14px' }}
                      >
                        <Flex vertical gap={8}>
                          {r.mistakeTag && (
                            <Flex align="center" gap={6} wrap="wrap">
                              <Tag
                                color="orange"
                                style={{ margin: 0, borderRadius: 'var(--radius-sm)', fontWeight: 600 }}
                              >
                                {r.mistakeTag}
                              </Tag>
                            </Flex>
                          )}

                          {r.feedback && (
                            <Flex align="start" gap={8}>
                              <BulbOutlined style={{ color: 'var(--quiz-accent)', marginTop: 4 }} />
                              <div className="exam-reading-prompt" style={{ fontSize: '0.95rem' }}>
                                {r.feedback}
                              </div>
                            </Flex>
                          )}

                          {r.explanation && (
                            <Text style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
                              <strong>Giải thích:</strong> {r.explanation}
                            </Text>
                          )}

                          {r.collocationNote && (
                            <Text style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
                              <strong>Cụm từ &amp; cách dùng:</strong> {r.collocationNote}
                            </Text>
                          )}

                          {r.betterAlternative && r.betterAlternative !== r.correctAnswer && (
                            <Text style={{ color: 'var(--brand-accent)', fontSize: '0.88rem' }}>
                              <strong>Câu dùng ngay nơi công sở:</strong>{' '}
                              <span className="exam-reading-prompt" style={{ fontSize: '0.95rem', color: 'var(--brand-accent)' }}>
                                {r.betterAlternative}
                              </span>
                            </Text>
                          )}
                        </Flex>
                      </div>
                    )}
                  </Flex>
                </div>
              );
            })}
          </Flex>
        </Flex>
      </div>

      {/* Bottom CTA */}
      <Flex justify="center" wrap="wrap" gap={12}>
        <Button size="large" onClick={onBackToStudy}>
          Quay lại học từ vựng
        </Button>
        {onViewHistory && (
          <Button
            size="large"
            icon={<ClockCircleOutlined />}
            onClick={() => onViewHistory(savedRecord)}
          >
            Xem trong lịch sử
          </Button>
        )}
        {showRemediationCta && (
          <Button
            type="primary"
            size="large"
            icon={<ThunderboltOutlined />}
            onClick={onPracticeMissedWords}
            style={{ fontWeight: 600 }}
          >
            Thực hành lại ngay {remediationCount} câu chưa vững
          </Button>
        )}
        <Button
          type={showRemediationCta ? 'default' : 'primary'}
          size="large"
          icon={<ReloadOutlined />}
          onClick={onRetakeExam}
          style={{ fontWeight: 600 }}
        >
          Làm bài kiểm tra mới
        </Button>
      </Flex>
    </Flex>
  );
}
