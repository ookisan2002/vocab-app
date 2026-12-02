import { useState, useMemo } from 'react';
import {
  App as AntApp,
  Modal,
  Tabs,
  Form,
  Input,
  AutoComplete,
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

function generateId() {
  return 'c' + Date.now() + Math.random().toString(36).slice(2, 6);
}

// Parse bulk text format
function parseBulkText(text) {
  if (!text) return [];
  const lines = text.split('\n').map(l => l.trim()).filter(Boolean);
  const words = [];
  let currentTopic = 'Từ tự thêm';

  for (const line of lines) {
    if (line.startsWith('###')) {
      currentTopic = line.replace(/^###\s*/, '').trim();
      continue;
    }

    // Try to split on separators: —, –, -, =, :
    const sepMatch = line.match(/^(.+?)\s*[—–\-=:]\s*(.+)$/);
    if (!sepMatch) continue;

    const word = sepMatch[1].trim();
    const rest = sepMatch[2].trim();

    // Split rest by | to get vi | en | example | exampleVi
    const parts = rest.split('|').map(p => p.trim());
    const vi = parts[0] || '';
    const en = parts[1] || '';
    const example = parts[2] || '';
    const exampleVi = parts[3] || '';

    if (word && vi) {
      words.push({ id: generateId(), word, topic: currentTopic, vi, en, example, exampleVi });
    }
  }
  return words;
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

  // Extract unique topics for autocomplete
  const topicOptions = useMemo(() => {
    const unique = Array.from(new Set(getAllWords().map(w => w.topic).filter(Boolean)));
    return unique.map(t => ({ value: t, label: t }));
  }, [getAllWords]);

  // Single word submit
  const handleSingleFinish = (values) => {
    const newWord = {
      id: generateId(),
      word: values.word.trim(),
      phonetic: values.phonetic?.trim() || '',
      topic: values.topic?.trim() || 'Từ tự thêm',
      vi: values.vi.trim(),
      en: values.en?.trim() || '',
      example: values.example?.trim() || '',
      exampleVi: values.exampleVi?.trim() || '',
      note: values.note?.trim() || '',
    };
    addCustomWords([newWord]);
    notify.success(`Đã thêm từ "${newWord.word}" thành công!`);
    onClose(goStudy ? newWord : null);
  };

  // Bulk text submit
  const handleBulkSave = () => {
    const parsedWords = parseBulkText(bulkText);
    if (parsedWords.length === 0) {
      notify.error('Không tìm thấy từ hợp lệ nào. Định dạng: Từ — Nghĩa | Definition | Example');
      return;
    }
    addCustomWords(parsedWords);
    notify.success(`Đã thêm ${parsedWords.length} từ vào danh sách!`);
    onClose(goStudy ? parsedWords[0] : null);
  };

  // CSV file parser
  const handleCsvFile = (file) => {
    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete: (result) => {
        const rows = result.data.map(row => {
          const r = {};
          Object.entries(row).forEach(([k, v]) => {
            r[k.toLowerCase().trim()] = (v || '').toString().trim();
          });
          return r;
        });

        const parsed = rows
          .filter(r => r.word || r['từ'] || r['english'])
          .map(r => ({
            id: generateId(),
            word: (r.word || r['từ'] || r['english'] || '').trim(),
            phonetic: (r.phonetic || r.ipa || r['phiên âm'] || r['phien am'] || '').trim(),
            topic: (r.topic || r['chủ đề'] || r['chu de'] || 'Từ File CSV').trim(),
            vi: (r.vi || r['nghĩa'] || r['vietnamese'] || r['nghia'] || '').trim(),
            en: (r.en || r['definition'] || r['english definition'] || '').trim(),
            example: (r.example || r['câu ví dụ'] || r['sentence'] || '').trim(),
            exampleVi: (r.examplevi || r['example_vi'] || r['dịch ví dụ'] || r['dich vi du'] || r['câu ví dụ tiếng việt'] || '').trim(),
          }))
          .filter(r => r.word && r.vi);

        if (parsed.length === 0) {
          notify.error('Không tìm thấy từ hợp lệ trong file CSV. File cần có cột word, vi.');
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
      setSheetError('URL không hợp lệ. Cần link Google Sheets dạng /spreadsheets/d/...');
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
      const rows = result.data.map(row => {
        const r = {};
        Object.entries(row).forEach(([k, v]) => {
          r[k.toLowerCase().trim()] = (v || '').toString().trim();
        });
        return r;
      });

      const parsed = rows
        .filter(r => r.word || r['từ'] || r['english'])
        .map(r => ({
          id: generateId(),
          word: (r.word || r['từ'] || r['english'] || '').trim(),
          phonetic: (r.phonetic || r.ipa || r['phiên âm'] || r['phien am'] || '').trim(),
          topic: (r.topic || r['chủ đề'] || r['chu de'] || 'Từ Google Sheets').trim(),
          vi: (r.vi || r['nghĩa'] || r['vietnamese'] || r['nghia'] || '').trim(),
          en: (r.en || r['definition'] || r['english definition'] || '').trim(),
          example: (r.example || r['câu ví dụ'] || r['sentence'] || '').trim(),
          exampleVi: (r.examplevi || r['example_vi'] || r['dịch ví dụ'] || r['dich vi du'] || r['câu ví dụ tiếng việt'] || '').trim(),
        }))
        .filter(r => r.word && r.vi);

      if (parsed.length === 0) {
        setSheetError('Không tìm thấy dòng từ vựng hợp lệ nào trong bảng tính (cần cột word, vi).');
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
          {record.phonetic && (
            <span className="ipa-text" style={{ fontSize: '0.78rem' }}>{record.phonetic}</span>
          )}
        </Space>
      ),
    },
    {
      title: 'Nghĩa tiếng Việt',
      dataIndex: 'vi',
      key: 'vi',
    },
    {
      title: 'Chủ đề',
      dataIndex: 'topic',
      key: 'topic',
      render: (topic) => <Tag color="blue" style={{ margin: 0 }}>{topic}</Tag>,
    },
  ];

  const parsedBulkCount = useMemo(() => parseBulkText(bulkText).length, [bulkText]);

  const tabItems = [
    {
      key: 'single',
      label: (
        <Space size={6}>
          <EditOutlined />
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
          <Flex gap={12} wrap="wrap">
            <Form.Item
              name="word"
              label="Từ tiếng Anh"
              rules={[{ required: true, message: 'Vui lòng nhập từ tiếng Anh!' }]}
              style={{ flex: '2 1 240px', marginBottom: 14 }}
            >
              <Input placeholder="e.g. critical thinking" autoFocus />
            </Form.Item>

            <Form.Item
              name="phonetic"
              label="Phiên âm IPA"
              style={{ flex: '1 1 180px', marginBottom: 14 }}
            >
              <Input
                className="ipa-text"
                placeholder="e.g. /ˈkrɪt.ɪ.kəl ˈθɪŋ.kɪŋ/"
                style={{ fontFamily: 'var(--font-mono)', color: 'var(--text-primary)' }}
              />
            </Form.Item>
          </Flex>

          <Flex gap={12} wrap="wrap">
            <Form.Item
              name="topic"
              label="Chủ đề (Topic)"
              style={{ flex: '1 1 200px', marginBottom: 14 }}
            >
              <AutoComplete
                options={topicOptions}
                placeholder="Chọn hoặc nhập tên chủ đề mới..."
                filterOption={(inputValue, option) =>
                  (option?.value ?? '').toUpperCase().indexOf(inputValue.toUpperCase()) !== -1
                }
              />
            </Form.Item>

            <Form.Item
              name="vi"
              label="Nghĩa tiếng Việt"
              rules={[{ required: true, message: 'Vui lòng nhập nghĩa tiếng Việt!' }]}
              style={{ flex: '2 1 240px', marginBottom: 14 }}
            >
              <Input placeholder="e.g. tư duy phản biện" />
            </Form.Item>
          </Flex>

          <Form.Item
            name="en"
            label="Nghĩa tiếng Anh (Definition)"
            style={{ marginBottom: 14 }}
          >
            <Input.TextArea
              rows={2}
              placeholder="e.g. the objective analysis and evaluation of an issue..."
            />
          </Form.Item>

          <Form.Item
            name="example"
            label="Câu ví dụ tiếng Anh"
            style={{ marginBottom: 14 }}
          >
            <Input.TextArea
              rows={2}
              placeholder="e.g. She uses critical thinking to solve complex problems."
            />
          </Form.Item>

          <Form.Item
            name="exampleVi"
            label="Dịch câu ví dụ"
            style={{ marginBottom: 14 }}
          >
            <Input.TextArea
              rows={2}
              placeholder="e.g. Cô ấy áp dụng tư duy phản biện để giải quyết các vấn đề phức tạp."
            />
          </Form.Item>

          <Form.Item
            name="note"
            label="Ghi chú cá nhân (tùy chọn)"
            style={{ marginBottom: 16 }}
          >
            <Input placeholder="Ghi chú bổ sung..." />
          </Form.Item>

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
          <FileTextOutlined />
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
              <InboxOutlined style={{ fontSize: 34, color: 'var(--brand-accent)' }} />
            </p>
            <Typography.Text strong style={{ fontSize: 14, color: 'var(--text-primary)' }}>
              Kéo thả hoặc bấm để chọn file CSV từ máy tính
            </Typography.Text>
            <div>
              <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                Hỗ trợ file CSV chứa các cột: word, vi, phonetic, topic, en, example, exampleVi
              </Typography.Text>
            </div>
          </Upload.Dragger>

          {csvPreview.length > 0 && (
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
              {csvPreview.length > 5 && (
                <Typography.Text type="secondary" style={{ fontSize: 12, marginTop: 6, display: 'block' }}>
                  ...và còn {csvPreview.length - 5} từ nữa
                </Typography.Text>
              )}
              <Flex justify="space-between" align="center" wrap="wrap" gap={10} style={{ marginTop: 12 }}>
                <Checkbox checked={goStudy} onChange={e => setGoStudy(e.target.checked)}>
                  Chuyển đến học từ đầu tiên ngay lập tức
                </Checkbox>
                <Button type="primary" icon={<CheckCircleOutlined />} onClick={handleCsvSave}>
                  Lưu {csvPreview.length} từ từ CSV
                </Button>
              </Flex>
            </div>
          )}

          {/* Paste bulk text */}
          <div style={{ marginTop: 4 }}>
            <Alert
              type="info"
              showIcon
              title="Hoặc dán danh sách từ theo cú pháp văn bản:"
              description={
                <div style={{ fontSize: 12, marginTop: 4 }}>
                  <div><code>### Tên chủ đề</code> (để đặt nhóm chủ đề cho các từ bên dưới)</div>
                  <div><code>Từ tiếng Anh — Nghĩa Việt | Định nghĩa | Câu ví dụ | Dịch ví dụ</code></div>
                  <Typography.Text type="secondary" style={{ display: 'block', marginTop: 2, fontSize: 12 }}>
                    Dấu phân cách: <code>— – - = :</code> | Dấu <code>|</code> để phân tách definition &amp; example
                  </Typography.Text>
                </div>
              }
              style={{ marginBottom: 12 }}
            />

            <Input.TextArea
              rows={6}
              value={bulkText}
              onChange={e => setBulkText(e.target.value)}
              placeholder={`### Technology\ncritical thinking — tư duy phản biện | the ability to analyze | She uses critical thinking daily. | Cô ấy dùng tư duy phản biện hàng ngày.\nremote working — làm việc từ xa | working from home`}
              style={{ fontFamily: 'var(--font-mono)', fontSize: '0.84rem' }}
            />

            <Flex justify="space-between" align="center" style={{ marginTop: 12 }} wrap="wrap" gap={8}>
              <Typography.Text type="secondary">
                {parsedBulkCount > 0
                  ? `Sẽ thêm ~${parsedBulkCount} từ vựng hợp lệ`
                  : 'Chưa có từ nào được nhận diện'}
              </Typography.Text>
              <Space>
                <Checkbox checked={goStudy} onChange={e => setGoStudy(e.target.checked)}>
                  Học ngay
                </Checkbox>
                <Button
                  type="primary"
                  icon={<PlusOutlined />}
                  disabled={parsedBulkCount === 0}
                  onClick={handleBulkSave}
                >
                  Lưu {parsedBulkCount > 0 ? `~${parsedBulkCount} từ` : 'hàng loạt'}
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
          <TableOutlined />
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
                Đảm bảo bảng tính đã bật chia sẻ: <strong>&ldquo;Bất kỳ ai có đường liên kết đều có thể xem&rdquo;</strong> (Anyone with link can view). Cột yêu cầu: <code>word</code>, <code>vi</code> (tùy chọn: <code>phonetic</code>, <code>topic</code>, <code>en</code>, <code>example</code>, <code>exampleVi</code>).
              </span>
            }
          />

          <Flex gap={8}>
            <Input
              placeholder="https://docs.google.com/spreadsheets/d/..."
              value={sheetInput}
              onChange={e => setSheetInput(e.target.value)}
              style={{ flex: 1 }}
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

          {sheetError && (
            <Alert type="error" showIcon title={sheetError} />
          )}

          {sheetPreview && (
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
              {sheetPreview.length > 5 && (
                <Typography.Text type="secondary" style={{ fontSize: 12, marginTop: 6, display: 'block' }}>
                  ...và còn {sheetPreview.length - 5} từ nữa trong bảng tính
                </Typography.Text>
              )}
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
          )}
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
        body: {
          padding: '12px 24px 20px',
          maxHeight: 'calc(88vh - 80px)',
          overflowY: 'auto',
        },
      }}
      title={
        <Flex align="center" gap={8}>
          <PlusOutlined style={{ color: 'var(--brand-accent)' }} />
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
