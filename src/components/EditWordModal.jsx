import { useEffect, useMemo } from 'react';
import {
  App as AntApp,
  Modal,
  Form,
  Button,
  Space,
  Flex,
  message as staticMessage,
} from 'antd';
import { SaveOutlined, CloseOutlined, EditOutlined } from '@ant-design/icons';
import { useStore } from '../store/useStore';
import { getWordRelations } from '../utils/wordRelations';
import {
  buildWordInitialValues,
  normalizeWordValues,
} from '../data/vocabSchema';
import { useOverlayLock } from '../hooks/useOverlayLock';
import VocabFormFields from './VocabFormFields';

export default function EditWordModal({ word, isOpen, onClose, onSaved }) {
  useOverlayLock(isOpen);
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
      form.setFieldsValue(buildWordInitialValues(word, getWordRelations));
    }
  }, [word, isOpen, form]);

  const handleFinish = (values) => {
    if (!word) return;
    const updatedFields = normalizeWordValues(values, { defaultTopic: 'Chung' });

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
        mask: { touchAction: 'none', overscrollBehavior: 'contain' },
        body: {
          padding: '16px 24px 20px',
          maxHeight: 'calc(88vh - 80px)',
          overflowY: 'auto',
        },
      }}
      title={
        <Flex align="center" gap={8}>
          <EditOutlined aria-hidden="true" style={{ color: 'var(--brand-accent)' }} />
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
        <VocabFormFields topicOptions={topicOptions} />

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
