import { useEffect, useMemo } from 'react';
import {
  App as AntApp,
  Modal,
  Form,
  Input,
  AutoComplete,
  Button,
  Space,
  Flex,
  message as staticMessage,
} from 'antd';
import { SaveOutlined, CloseOutlined, EditOutlined } from '@ant-design/icons';
import { useStore } from '../store/useStore';

export default function EditWordModal({ word, isOpen, onClose, onSaved }) {
  const { message: appMessage } = AntApp.useApp();
  const notify = appMessage?.success ? appMessage : staticMessage;

  const [form] = Form.useForm();
  const updateWord = useStore(s => s.updateWord);
  const getAllWords = useStore(s => s.getAllWords);

  // Extract unique topics for autocomplete suggestions
  const topicOptions = useMemo(() => {
    const existingTopics = Array.from(new Set(getAllWords().map(w => w.topic).filter(Boolean)));
    return existingTopics.map(t => ({ value: t, label: t }));
  }, [getAllWords]);

  useEffect(() => {
    if (word && isOpen) {
      form.setFieldsValue({
        word: word.word || '',
        phonetic: word.phonetic || '',
        topic: word.topic || '',
        vi: word.vi || '',
        en: word.en || '',
        example: word.example || '',
        exampleVi: word.exampleVi || '',
      });
    }
  }, [word, isOpen, form]);

  const handleFinish = (values) => {
    if (!word) return;
    const updatedFields = {
      word: values.word.trim(),
      phonetic: values.phonetic?.trim() || '',
      topic: values.topic?.trim() || 'Chung',
      vi: values.vi.trim(),
      en: values.en?.trim() || '',
      example: values.example?.trim() || '',
      exampleVi: values.exampleVi?.trim() || '',
    };

    updateWord(word.id, updatedFields);
    onSaved?.(updatedFields);
    notify.success(`Đã cập nhật từ "${updatedFields.word}"!`);
    onClose();
  };

  return (
    <Modal
      open={isOpen}
      onCancel={onClose}
      footer={null}
      destroyOnHidden
      width={620}
      style={{ top: 24, maxWidth: 'calc(100vw - 24px)' }}
      styles={{
        body: {
          padding: '16px 24px 20px',
          maxHeight: 'calc(88vh - 80px)',
          overflowY: 'auto',
        },
      }}
      title={
        <Flex align="center" gap={8}>
          <EditOutlined style={{ color: 'var(--brand-accent)' }} />
          <span>Chỉnh sửa từ vựng</span>
        </Flex>
      }
    >
      <Form
        form={form}
        layout="vertical"
        onFinish={handleFinish}
        requiredMark="optional"
        style={{ marginTop: 8 }}
      >
        <Flex gap={12} wrap="wrap">
          <Form.Item
            name="word"
            label="Từ vựng / Collocation tiếng Anh"
            rules={[{ required: true, message: 'Vui lòng nhập từ tiếng Anh!' }]}
            style={{ flex: '2 1 240px', marginBottom: 14 }}
          >
            <Input placeholder="e.g. acquire a language" autoFocus />
          </Form.Item>

          <Form.Item
            name="phonetic"
            label="Phiên âm IPA"
            style={{ flex: '1 1 180px', marginBottom: 14 }}
          >
            <Input
              className="ipa-text"
              placeholder="e.g. /əˈkwaɪər/"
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
              placeholder="Chọn hoặc nhập chủ đề mới..."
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
            <Input placeholder="e.g. tiếp thu / học một ngôn ngữ" />
          </Form.Item>
        </Flex>

        <Form.Item
          name="en"
          label="Định nghĩa tiếng Anh (English Definition)"
          style={{ marginBottom: 14 }}
        >
          <Input.TextArea
            rows={2}
            placeholder="e.g. to learn a language naturally through exposure"
          />
        </Form.Item>

        <Form.Item
          name="example"
          label="Câu ví dụ tiếng Anh (Example sentence)"
          style={{ marginBottom: 14 }}
        >
          <Input.TextArea
            rows={2}
            placeholder="e.g. Children can acquire a second language with remarkable speed."
          />
        </Form.Item>

        <Form.Item
          name="exampleVi"
          label="Dịch nghĩa câu ví dụ (Example translation)"
          style={{ marginBottom: 16 }}
        >
          <Input.TextArea
            rows={2}
            placeholder="e.g. Trẻ em có thể tiếp thu ngôn ngữ thứ hai với tốc độ đáng kinh ngạc."
          />
        </Form.Item>

        <Form.Item style={{ marginBottom: 0, paddingTop: 4 }}>
          <Space style={{ display: 'flex', justifyContent: 'flex-end', width: '100%' }}>
            <Button onClick={onClose} icon={<CloseOutlined />}>
              Hủy
            </Button>
            <Button type="primary" htmlType="submit" icon={<SaveOutlined />}>
              Lưu thay đổi
            </Button>
          </Space>
        </Form.Item>
      </Form>
    </Modal>
  );
}
