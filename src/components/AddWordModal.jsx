import { useState, useMemo } from 'react';
import {
  App as AntApp,
  Modal,
  Tabs,
  Form,
  Input,
  Button,
  Space,
  Checkbox,
  Upload,
  Table,
  Tag,
  Alert,
  Typography,
  Flex,
  message as staticMessage,
} from 'antd';
import {
  EditOutlined,
  FileTextOutlined,
  TableOutlined,
  InboxOutlined,
  CloudDownloadOutlined,
  PlusOutlined,
  CloseOutlined,
  CheckCircleOutlined,
} from '@ant-design/icons';
import Papa from 'papaparse';
import { useStore } from '../store/useStore';
import {
  parseBulkVocabText,
  parseSpreadsheetRows,
  CANONICAL_BULK_EXAMPLE,
} from '../utils/bulkVocabParser';
import {
  BULK_COLUMN_COUNT,
  BULK_PIPE_SEPARATOR_COUNT,
  getBulkTemplateLine,
  getSpreadsheetHelpText,
  normalizeWordValues,
} from '../data/vocabSchema';
import { useOverlayLock } from '../hooks/useOverlayLock';
import VocabFormFields from './VocabFormFields';

function generateId() {
  return 'c' + Date.now() + Math.random().toString(36).slice(2, 6);
}

// Convert Google Sheets URL to CSV export URL
function toCsvUrl(url) {
  try {
    const match = url.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
    const gidMatch = url.match(/gid=(\d+)/);
    if (!match) return null;
    const sheetId = match[1];
    const gid = gidMatch ? gidMatch[1] : '0';
    return `https://docs.google.com/spreadsheets/d/${sheetId}/export?format=csv&gid=${gid}`;
  } catch {
    return null;
  }
}

export default function AddWordModal({ onClose }) {
  useOverlayLock(true);
  const { message: appMessage } = AntApp.useApp();
  const notify = appMessage?.success ? appMessage : staticMessage;

  const addCustomWords = useStore(s => s.addCustomWords);
  const getAllWords = useStore(s => s.getAllWords);
  const sheetsUrl = useStore(s => s.sheetsUrl);
  const setSheetsUrl = useStore(s => s.setSheetsUrl);

  const [activeTab, setActiveTab] = useState('single');
  const [goStudy, setGoStudy] = useState(true);

  // Single form instance
  const [form] = Form.useForm();

  // Bulk text state
  const [bulkText, setBulkText] = useState('');
  const [csvPreview, setCsvPreview] = useState([]);

  // Google Sheets state
  const [sheetInput, setSheetInput] = useState(sheetsUrl || '');
  const [sheetLoading, setSheetLoading] = useState(false);
  const [sheetPreview, setSheetPreview] = useState(null);
  const [sheetError, setSheetError] = useState('');

  // Schema-driven spreadsheet columns helper text
  const { requiredKeys, optionalKeys } = useMemo(() => getSpreadsheetHelpText(), []);

  // Extract unique topics for autocomplete
  const topicOptions = useMemo(() => {
    const unique = Array.from(new Set(getAllWords().map(w => w.topic).filter(Boolean)));
    return unique.map(t => ({ value: t, label: t }));
  }, [getAllWords]);

  // Single word submit
  const handleSingleFinish = (values) => {
    const newWord = normalizeWordValues(values, {
      defaultTopic: 'Từ tự thêm',
      id: generateId(),
    });
    addCustomWords([newWord]);
    notify.success(`Đã thêm từ "${newWord.word}" thành công!`);
    onClose(goStudy ? newWord : null);
  };

  const parsedBulkWords = useMemo(() => parseBulkVocabText(bulkText), [bulkText]);

  // Bulk text submit
  const handleBulkSave = () => {
    if (parsedBulkWords.length === 0) {
      notify.error(
        `Không tìm thấy từ hợp lệ nào. Hãy dùng định dạng ${BULK_COLUMN_COUNT} cột ngăn cách bởi dấu | hoặc format cũ dùng —.`
      );
      return;
    }
    addCustomWords(parsedBulkWords);
    notify.success(`Đã thêm ${parsedBulkWords.length} từ vào danh sách!`);
    onClose(goStudy ? parsedBulkWords[0] : null);
  };

  // CSV file parser
  const handleCsvFile = (file) => {
    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete: (result) => {
        const parsed = parseSpreadsheetRows(result.data, 'Từ File CSV');

        if (parsed.length === 0) {
          notify.error(
            `Không tìm thấy từ hợp lệ trong file CSV. File cần có cột ${requiredKeys.join(', ')}.`
          );
          return;
        }

        setCsvPreview(parsed);
        notify.success(`Đã đọc được ${parsed.length} từ từ file CSV!`);
      },
      error: (err) => {
        notify.error(`Lỗi đọc file CSV: ${err.message}`);
      },
    });
    return false; // Prevent automatic HTTP upload
  };

  const handleCsvSave = () => {
    if (!csvPreview.length) return;
    addCustomWords(csvPreview);
    notify.success(`Đã thêm ${csvPreview.length} từ từ CSV!`);
    onClose(goStudy ? csvPreview[0] : null);
  };

  // Google Sheets load
  const loadFromSheets = async () => {
    const csvUrl = toCsvUrl(sheetInput);
    if (!csvUrl) {
      setSheetError('URL không hợp lệ. Cần link Google Sheets dạng /spreadsheets/d/…');
      return;
    }
    setSheetLoading(true);
    setSheetError('');
    try {
      const resp = await fetch(csvUrl);
      if (!resp.ok) {
        throw new Error('Không thể tải Sheet. Đảm bảo Sheet đã được "Share -> Anyone with link can view".');
      }
      const text = await resp.text();
      const result = Papa.parse(text, { header: true, skipEmptyLines: true });
      const parsed = parseSpreadsheetRows(result.data, 'Từ Google Sheets');

      if (parsed.length === 0) {
        setSheetError(
          `Không tìm thấy dòng từ vựng hợp lệ nào trong bảng tính (cần cột ${requiredKeys.join(', ')}).`
        );
      } else {
        setSheetPreview(parsed);
        setSheetsUrl(sheetInput);
        notify.success(`Tìm thấy ${parsed.length} từ vựng từ Google Sheets!`);
      }
    } catch (err) {
      setSheetError(err.message);
    } finally {
      setSheetLoading(false);
    }
  };

  const handleSheetsSave = () => {
    if (!sheetPreview?.length) return;
    addCustomWords(sheetPreview);
    notify.success(`Đã thêm ${sheetPreview.length} từ từ Google Sheets!`);
    onClose(goStudy ? sheetPreview[0] : null);
  };

  const previewColumns = [
    {
      title: 'Từ vựng',
      dataIndex: 'word',
      key: 'word',
      render: (text, record) => (
        <Space size={6} wrap>
          <span className="study-headword" style={{ fontSize: '0.95rem' }}>{text}</span>
          {record.phonetic ? (
            <span className="ipa-text" style={{ fontSize: '0.78rem' }}>{record.phonetic}</span>
          ) : null}
        </Space>
      ),
    },
    {
      title: 'Nghĩa tiếng Việt',
      dataIndex: 'vi',
      key: 'vi',
      render: (vi, record) => (
        <div style={{ minWidth: 0 }}>
          <div>{vi}</div>
          {record.note?.trim() ? (
            <Typography.Text
              type="secondary"
              style={{ fontSize: 12, display: 'block', marginTop: 2 }}
            >
              Ghi chú: {record.note.trim()}
            </Typography.Text>
          ) : null}
        </div>
      ),
    },
    {
      title: 'Đồng nghĩa / Trái nghĩa',
      key: 'relations',
      render: (_, record) => {
        const syns = Array.isArray(record.synonyms) ? record.synonyms : [];
        const ants = Array.isArray(record.antonyms) ? record.antonyms : [];
        if (syns.length === 0 && ants.length === 0) {
          return <Typography.Text type="secondary" style={{ fontSize: 12 }}>—</Typography.Text>;
        }
        return (
          <Space size={[4, 4]} wrap>
            {syns.slice(0, 2).map((s, idx) => (
              <Tag key={`syn-${idx}-${s}`} color="green" style={{ margin: 0, fontSize: 11 }}>
                ĐN: {s}
              </Tag>
            ))}
            {syns.length > 2 ? (
              <Tag color="green" style={{ margin: 0, fontSize: 11 }}>+{syns.length - 2}</Tag>
            ) : null}
            {ants.slice(0, 2).map((a, idx) => (
              <Tag key={`ant-${idx}-${a}`} color="volcano" style={{ margin: 0, fontSize: 11 }}>
                TN: {a}
              </Tag>
            ))}
            {ants.length > 2 ? (
              <Tag color="volcano" style={{ margin: 0, fontSize: 11 }}>+{ants.length - 2}</Tag>
            ) : null}
          </Space>
        );
      },
    },
    {
      title: 'Chủ đề',
      dataIndex: 'topic',
      key: 'topic',
      render: (topic) => <Tag color="blue" style={{ margin: 0 }}>{topic}</Tag>,
    },
  ];

  const tabItems = [
    {
      key: 'single',
      label: (
        <Space size={6}>
          <EditOutlined aria-hidden="true" />
          <span>Thêm từng từ</span>
        </Space>
      ),
      children: (
        <Form
          form={form}
          layout="vertical"
          onFinish={handleSingleFinish}
          requiredMark="optional"
          style={{ marginTop: 10 }}
        >
          <VocabFormFields topicOptions={topicOptions} />

          <Form.Item style={{ marginBottom: 0, paddingTop: 4 }}>
            <Flex justify="space-between" align="center" wrap="wrap" gap={12}>
              <Checkbox checked={goStudy} onChange={e => setGoStudy(e.target.checked)}>
                Chuyển đến học từ này ngay lập tức
              </Checkbox>
              <Space>
                <Button onClick={() => onClose(null)} icon={<CloseOutlined />}>
                  Hủy
                </Button>
                <Button type="primary" htmlType="submit" icon={<PlusOutlined />}>
                  Lưu từ vựng
                </Button>
              </Space>
            </Flex>
          </Form.Item>
        </Form>
      ),
    },
    {
      key: 'bulk',
      label: (
        <Space size={6}>
          <FileTextOutlined aria-hidden="true" />
          <span>Nhập hàng loạt / CSV</span>
        </Space>
      ),
      children: (
        <Space orientation="vertical" size={16} style={{ width: '100%', marginTop: 10 }}>
          {/* File CSV upload */}
          <Upload.Dragger
            accept=".csv,.txt"
            beforeUpload={handleCsvFile}
            showUploadList={false}
            style={{
              padding: '16px 0',
              background: 'var(--bg-subtle)',
              borderColor: 'var(--border-strong)',
              borderRadius: 'var(--radius-md)',
            }}
          >
            <p className="ant-upload-drag-icon" style={{ marginBottom: 8 }}>
              <InboxOutlined aria-hidden="true" style={{ fontSize: 34, color: 'var(--brand-accent)' }} />
            </p>
            <Typography.Text strong style={{ fontSize: 14, color: 'var(--text-primary)' }}>
              Kéo thả hoặc bấm để chọn file CSV từ máy tính
            </Typography.Text>
            <div>
              <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                Hỗ trợ file CSV chứa các cột: {requiredKeys.join(', ')} (tùy chọn: {optionalKeys.join(', ')})
              </Typography.Text>
            </div>
          </Upload.Dragger>

          {csvPreview.length > 0 ? (
            <div style={{ marginTop: 4 }}>
              <Alert
                type="success"
                showIcon
                title={`Đã đọc thành công ${csvPreview.length} từ từ file CSV`}
                style={{ marginBottom: 10 }}
              />
              <Table
                dataSource={csvPreview.slice(0, 5)}
                columns={previewColumns}
                rowKey="id"
                pagination={false}
                size="small"
              />
              {csvPreview.length > 5 ? (
                <Typography.Text type="secondary" style={{ fontSize: 12, marginTop: 6, display: 'block' }}>
                  …và còn {csvPreview.length - 5} từ nữa
                </Typography.Text>
              ) : null}
              <Flex justify="space-between" align="center" wrap="wrap" gap={10} style={{ marginTop: 12 }}>
                <Checkbox checked={goStudy} onChange={e => setGoStudy(e.target.checked)}>
                  Chuyển đến học từ đầu tiên ngay lập tức
                </Checkbox>
                <Button type="primary" icon={<CheckCircleOutlined />} onClick={handleCsvSave}>
                  Lưu {csvPreview.length} từ từ CSV
                </Button>
              </Flex>
            </div>
          ) : null}

          {/* Paste bulk text */}
          <div style={{ marginTop: 4 }}>
            <Alert
              type="info"
              showIcon
              title={`Hoặc dán danh sách từ theo chuẩn ${BULK_COLUMN_COUNT} cột:`}
              description={
                <div style={{ fontSize: 12, marginTop: 4 }}>
                  <div><code>### Tên chủ đề</code></div>
                  <div><code>{getBulkTemplateLine()}</code></div>
                  <Typography.Text type="secondary" style={{ display: 'block', marginTop: 2, fontSize: 12 }}>
                    Mỗi dòng gồm {BULK_COLUMN_COUNT} cột ({BULK_PIPE_SEPARATOR_COUNT} dấu <code>|</code>). Dùng <code>-</code> nếu bỏ trống cột tùy chọn (vẫn hỗ trợ format cũ dùng <code>—</code>).
                  </Typography.Text>
                </div>
              }
              style={{ marginBottom: 12 }}
            />

            <Input.TextArea
              rows={6}
              value={bulkText}
              onChange={e => setBulkText(e.target.value)}
              autoComplete="off"
              placeholder={CANONICAL_BULK_EXAMPLE}
              style={{ fontFamily: 'var(--font-mono)', fontSize: '0.84rem' }}
            />

            {parsedBulkWords.length > 0 ? (
              <div style={{ marginTop: 12 }}>
                <Table
                  dataSource={parsedBulkWords.slice(0, 5)}
                  columns={previewColumns}
                  rowKey="id"
                  pagination={false}
                  size="small"
                />
                {parsedBulkWords.length > 5 ? (
                  <Typography.Text type="secondary" style={{ fontSize: 12, marginTop: 6, display: 'block' }}>
                    …và còn {parsedBulkWords.length - 5} từ nữa
                  </Typography.Text>
                ) : null}
              </div>
            ) : null}

            <Flex justify="space-between" align="center" style={{ marginTop: 12 }} wrap="wrap" gap={8}>
              <Typography.Text type="secondary">
                {parsedBulkWords.length > 0
                  ? `Sẽ thêm ${parsedBulkWords.length} từ vựng hợp lệ`
                  : 'Chưa có từ nào được nhận diện'}
              </Typography.Text>
              <Space>
                <Checkbox checked={goStudy} onChange={e => setGoStudy(e.target.checked)}>
                  Học ngay
                </Checkbox>
                <Button
                  type="primary"
                  icon={<PlusOutlined />}
                  disabled={parsedBulkWords.length === 0}
                  onClick={handleBulkSave}
                >
                  Lưu {parsedBulkWords.length > 0 ? `${parsedBulkWords.length} từ` : 'hàng loạt'}
                </Button>
              </Space>
            </Flex>
          </div>
        </Space>
      ),
    },
    {
      key: 'sheets',
      label: (
        <Space size={6}>
          <TableOutlined aria-hidden="true" />
          <span>Google Sheets</span>
        </Space>
      ),
      children: (
        <Space orientation="vertical" size={14} style={{ width: '100%', marginTop: 10 }}>
          <Alert
            type="info"
            showIcon
            title="Nhập link Google Sheets công khai"
            description={
              <span style={{ fontSize: 12 }}>
                Đảm bảo bảng tính đã bật chia sẻ: <strong>&ldquo;Bất kỳ ai có đường liên kết đều có thể xem&rdquo;</strong> (Anyone with link can view). Cột yêu cầu:{' '}
                {requiredKeys.map((k, idx) => (
                  <span key={k}>
                    {idx > 0 ? ', ' : null}
                    <code>{k}</code>
                  </span>
                ))}{' '}
                (tùy chọn:{' '}
                {optionalKeys.map((k, idx) => (
                  <span key={k}>
                    {idx > 0 ? ', ' : null}
                    <code>{k}</code>
                  </span>
                ))}).
              </span>
            }
          />

          <Flex gap={8}>
            <Input
              placeholder="https://docs.google.com/spreadsheets/d/…"
              autoComplete="off"
              value={sheetInput}
              onChange={e => setSheetInput(e.target.value)}
              style={{ flex: 1, minWidth: 0 }}
            />
            <Button
              type="primary"
              icon={<CloudDownloadOutlined />}
              onClick={loadFromSheets}
              loading={sheetLoading}
            >
              Tải Sheet
            </Button>
          </Flex>

          {sheetError ? (
            <Alert type="error" showIcon title={sheetError} />
          ) : null}

          {sheetPreview ? (
            <div>
              <Alert
                type="success"
                showIcon
                title={`Tìm thấy ${sheetPreview.length} từ vựng hợp lệ trong Google Sheet:`}
                style={{ marginBottom: 10 }}
              />
              <Table
                dataSource={sheetPreview.slice(0, 5)}
                columns={previewColumns}
                rowKey="id"
                pagination={false}
                size="small"
              />
              {sheetPreview.length > 5 ? (
                <Typography.Text type="secondary" style={{ fontSize: 12, marginTop: 6, display: 'block' }}>
                  …và còn {sheetPreview.length - 5} từ nữa trong bảng tính
                </Typography.Text>
              ) : null}
              <Flex justify="space-between" align="center" wrap="wrap" gap={10} style={{ marginTop: 14 }}>
                <Checkbox checked={goStudy} onChange={e => setGoStudy(e.target.checked)}>
                  Chuyển đến học từ đầu tiên ngay lập tức
                </Checkbox>
                <Button
                  type="primary"
                  icon={<CheckCircleOutlined />}
                  onClick={handleSheetsSave}
                >
                  Lưu {sheetPreview.length} từ vào danh sách
                </Button>
              </Flex>
            </div>
          ) : null}
        </Space>
      ),
    },
  ];

  return (
    <Modal
      open={true}
      onCancel={() => onClose(null)}
      footer={null}
      width={720}
      style={{ top: 24, maxWidth: 'calc(100vw - 24px)' }}
      styles={{
        mask: { touchAction: 'none', overscrollBehavior: 'contain' },
        body: {
          padding: '12px 24px 20px',
          maxHeight: 'calc(88vh - 80px)',
          overflowY: 'auto',
        },
      }}
      title={
        <Flex align="center" gap={8}>
          <PlusOutlined aria-hidden="true" style={{ color: 'var(--brand-accent)' }} />
          <span>Thêm từ mới vào VocabMaster</span>
        </Flex>
      }
    >
      <Tabs
        activeKey={activeTab}
        onChange={setActiveTab}
        items={tabItems}
      />
    </Modal>
  );
}
