import { useState, useEffect, useRef, useMemo } from 'react';
import {
  App as AntApp,
  Drawer,
  Button,
  Input,
  Select,
  Collapse,
  Space,
  Tag,
  Badge,
  Avatar,
  Tooltip,
  Popconfirm,
  Typography,
  Flex,
  Alert,
  Spin,
  message as staticMessage,
} from 'antd';
import {
  RobotOutlined,
  SendOutlined,
  DeleteOutlined,
  CopyOutlined,
  CheckOutlined,
  SafetyCertificateOutlined,
  CloudSyncOutlined,
  RocketOutlined,
  KeyOutlined,
  PlusOutlined,
  MessageOutlined,
  MenuUnfoldOutlined,
  MenuFoldOutlined,
  LockOutlined,
  BulbOutlined,
  UnorderedListOutlined,
  QuestionCircleOutlined,
  EditOutlined,
  AimOutlined,
  UpOutlined,
  DownOutlined,
  CloseOutlined,
  ExportOutlined,
} from '@ant-design/icons';
import { useStore } from '../store/useStore';
import {
  getStoredApiKey,
  getActiveModel,
  setActiveConfig,
  testApiKey,
  sendChatMessage,
  CANDIDATE_CONFIGS,
  formatSessionTitle,
} from '../services/geminiService';
import { SECURITY_BLOCKED_MESSAGE } from '../utils/securityGuard';
import { parseBulkVocabText } from '../utils/bulkVocabParser';
import { buildFormatWordsPrompt } from '../data/vocabSchema';
import { useOverlayLock } from '../hooks/useOverlayLock';

/**
 * Helper to safely format inline markdown (code, bold, italic)
 */
function formatInline(str) {
  if (!str) return str;
  const parts = [];
  const regex = /(`[^`]+`|\*\*[^*]+\*\*|\*[^*]+\*)/g;
  let lastIndex = 0;
  let match;

  while ((match = regex.exec(str)) !== null) {
    if (match.index > lastIndex) {
      parts.push(str.substring(lastIndex, match.index));
    }
    const token = match[0];
    if (token.startsWith('`') && token.endsWith('`')) {
      parts.push(<code key={match.index} className="ai-inline-code">{token.slice(1, -1)}</code>);
    } else if (token.startsWith('**') && token.endsWith('**')) {
      parts.push(<strong key={match.index}>{token.slice(2, -2)}</strong>);
    } else if (token.startsWith('*') && token.endsWith('*')) {
      parts.push(<em key={match.index}>{token.slice(1, -1)}</em>);
    }
    lastIndex = regex.lastIndex;
  }

  if (lastIndex < str.length) {
    parts.push(str.substring(lastIndex));
  }
  return parts.length > 0 ? parts : str;
}

/**
 * Component to render a code block with copy and 1-click vocab import buttons
 */
function CodeBlock({ code, language, onCopied, onImportWords }) {
  const [copied, setCopied] = useState(false);
  const parsedVocab = useMemo(() => parseBulkVocabText(code), [code]);

  const handleCopy = async () => {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(code);
      } else {
        const textArea = document.createElement('textarea');
        textArea.value = code;
        textArea.style.position = 'fixed';
        textArea.style.left = '-9999px';
        document.body.appendChild(textArea);
        textArea.select();
        document.execCommand('copy');
        document.body.removeChild(textArea);
      }
      setCopied(true);
      onCopied?.('Đã sao chép khối mã!');
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy text:', err);
    }
  };

  return (
    <div
      className="ai-code-block"
      style={{
        margin: '10px 0',
        maxWidth: '100%',
        boxSizing: 'border-box',
      }}
    >
      <Flex
        className="ai-code-header"
        justify="space-between"
        align="center"
        gap={8}
        wrap="wrap"
        style={{
          userSelect: 'none',
          WebkitUserSelect: 'none',
        }}
      >
        <span className="ai-code-lang">
          {language || 'text'}
        </span>
        <Space size={6} wrap>
          {parsedVocab.length > 0 && onImportWords && (
            <Button
              size="small"
              type="primary"
              icon={<PlusOutlined />}
              onClick={() => onImportWords(parsedVocab)}
            >
              Nhập {parsedVocab.length} từ
            </Button>
          )}
          <Button
            className="ai-copy-btn"
            type="text"
            size="small"
            icon={copied ? <CheckOutlined style={{ color: 'var(--success)' }} /> : <CopyOutlined />}
            onClick={handleCopy}
            style={{ fontSize: 12 }}
          >
            {copied ? 'Đã chép' : 'Copy'}
          </Button>
        </Space>
      </Flex>
      <pre
        className="ai-code-content"
        style={{
          margin: 0,
          whiteSpace: 'pre-wrap',
          wordBreak: 'break-word',
          overflowWrap: 'break-word',
          maxWidth: '100%',
          boxSizing: 'border-box',
          userSelect: 'text',
          WebkitUserSelect: 'text',
        }}
      >
        <code
          style={{
            whiteSpace: 'pre-wrap',
            wordBreak: 'break-word',
            overflowWrap: 'break-word',
            maxWidth: '100%',
          }}
        >
          {code}
        </code>
      </pre>
    </div>
  );
}

/**
 * Render standard text lines (bullets, numbers, paragraphs)
 */
function renderTextLines(text, keyPrefix = '') {
  const lines = text.split('\n');
  return lines.map((line, idx) => {
    const trimmed = line.trim();
    if (!trimmed) {
      return <div key={`${keyPrefix}-blank-${idx}`} className="ai-blank-line" />;
    }
    if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
      return (
        <div key={`${keyPrefix}-bullet-${idx}`} className="ai-bullet-item">
          <span className="ai-bullet-dot">•</span>
          <span className="ai-bullet-text">{formatInline(trimmed.substring(2))}</span>
        </div>
      );
    }
    const numMatch = trimmed.match(/^(\d+)\.\s+(.*)/);
    if (numMatch) {
      return (
        <div key={`${keyPrefix}-num-${idx}`} className="ai-numbered-item">
          <span className="ai-number-prefix">{numMatch[1]}.</span>
          <span className="ai-numbered-text">{formatInline(numMatch[2])}</span>
        </div>
      );
    }
    return (
      <p key={`${keyPrefix}-p-${idx}`} className="ai-paragraph" style={{ lineHeight: 1.6 }}>
        {formatInline(line)}
      </p>
    );
  });
}

/**
 * Component to render structured AI messages including code blocks
 */
function FormattedMessage({ content, onCopied, onImportWords }) {
  if (!content) return null;

  const codeBlockRegex = /```([a-zA-Z0-9_-]*)\s*?(?:\r?\n)([\s\S]*?)```/g;
  const segments = [];
  let lastIndex = 0;
  let match;

  while ((match = codeBlockRegex.exec(content)) !== null) {
    if (match.index > lastIndex) {
      segments.push({
        type: 'text',
        text: content.substring(lastIndex, match.index),
      });
    }
    segments.push({
      type: 'code',
      language: match[1]?.trim() || 'text',
      code: match[2]?.replace(/\r?\n$/, '') || '',
    });
    lastIndex = codeBlockRegex.lastIndex;
  }

  if (lastIndex < content.length) {
    segments.push({
      type: 'text',
      text: content.substring(lastIndex),
    });
  }

  return (
    <div
      className="ai-formatted-content"
      style={{
        fontSize: '0.92rem',
        color: 'var(--text-primary)',
        wordBreak: 'break-word',
        overflowWrap: 'break-word',
        minWidth: 0,
        maxWidth: '100%',
        userSelect: 'text',
        WebkitUserSelect: 'text',
      }}
    >
      {segments.map((seg, sIdx) => {
        if (seg.type === 'code') {
          return (
            <CodeBlock
              key={`code-${sIdx}`}
              code={seg.code}
              language={seg.language}
              onCopied={onCopied}
              onImportWords={onImportWords}
            />
          );
        }
        return renderTextLines(seg.text, `seg-${sIdx}`);
      })}
    </div>
  );
}

const EMPTY_ARRAY = [];
const EMPTY_MESSAGES = [];

export function AiTutorModal({ currentWord, open = false, onClose }) {
  useOverlayLock(open);
  const { message: appMessage } = AntApp.useApp();
  const notify = appMessage?.success ? appMessage : staticMessage;

  const user = useStore(s => s.user);
  const geminiApiKey = useStore(s => s.geminiApiKey);
  const setGeminiApiKey = useStore(s => s.setGeminiApiKey);
  const geminiModelConfig = useStore(s => s.geminiModelConfig);
  const setGeminiModelConfig = useStore(s => s.setGeminiModelConfig);
  const chatSessions = useStore(s => s.chatSessions) || EMPTY_ARRAY;
  const activeSessionId = useStore(s => s.activeSessionId);
  const setActiveSessionId = useStore(s => s.setActiveSessionId);
  const createChatSession = useStore(s => s.createChatSession);
  const deleteChatSession = useStore(s => s.deleteChatSession);
  const updateActiveSessionMessages = useStore(s => s.updateActiveSessionMessages);
  const addCustomWords = useStore(s => s.addCustomWords);

  // Derive active key from store/storage without synchronous setState in useEffect
  const activeKey = geminiApiKey || getStoredApiKey() || '';
  const [manualConfigOverride, setManualConfigOverride] = useState(null);
  const isConfiguringKey = manualConfigOverride !== null ? manualConfigOverride : !activeKey;

  const [inputKey, setInputKey] = useState(() => geminiApiKey || getStoredApiKey() || '');
  const [selectedModel, setSelectedModel] = useState(() => geminiModelConfig?.model || getActiveModel() || 'gemini-1.5-flash');
  const [isTestingKey, setIsTestingKey] = useState(false);
  const [keyError, setKeyError] = useState('');
  const [keySuccess, setKeySuccess] = useState('');

  // Responsive Drawer width (780px desktop/iPad landscape, 100% mobile/iPad portrait)
  const [drawerWidth, setDrawerWidth] = useState(() =>
    typeof window !== 'undefined' && window.innerWidth <= 900 ? '100%' : 780
  );

  // Sidebar & Chat states
  const [isSidebarOpen, setIsSidebarOpen] = useState(() =>
    typeof window === 'undefined' ? true : window.innerWidth >= 768
  );
  const [searchText, setSearchText] = useState('');
  const [inputText, setInputText] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [chatError, setChatError] = useState('');
  const [isPromptsOpen, setIsPromptsOpen] = useState(true);

  const chatContainerRef = useRef(null);
  const chatBottomRef = useRef(null);
  const inputRef = useRef(null);

  // Listen to viewport resize for responsive drawer width
  useEffect(() => {
    const handleResize = () => {
      setDrawerWidth(window.innerWidth <= 900 ? '100%' : 780);
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Smooth scroll to bottom helper
  const scrollToBottom = (smooth = true) => {
    if (chatBottomRef.current) {
      chatBottomRef.current.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto' });
    }
  };

  // Extract word details
  const wordText = typeof currentWord === 'string' ? currentWord : currentWord?.word;
  const wordPhonetic = typeof currentWord === 'object' ? currentWord?.phonetic : '';
  const wordVi = typeof currentWord === 'object' ? currentWord?.vi : '';
  const wordTopic = typeof currentWord === 'object' ? currentWord?.topic : '';

  // Active session and messages
  const activeSession = useMemo(() => {
    if (!activeSessionId) return null;
    return chatSessions.find(s => s.id === activeSessionId) || null;
  }, [chatSessions, activeSessionId]);

  const currentMessages = useMemo(() => {
    return activeSession ? (activeSession.messages || EMPTY_MESSAGES) : EMPTY_MESSAGES;
  }, [activeSession]);

  const displayMessages = useMemo(() => {
    if (!isSending) return currentMessages;
    return [
      ...currentMessages,
      { id: '__thinking__', role: 'thinking' },
    ];
  }, [currentMessages, isSending]);

  // Filter sessions by search text (title or content)
  const filteredSessions = useMemo(() => {
    if (!searchText.trim()) return chatSessions;
    const term = searchText.toLowerCase().trim();
    return chatSessions.filter(session => {
      const titleMatch = (session.title || '').toLowerCase().includes(term);
      const messageMatch = (session.messages || []).some(m =>
        (m.content || '').toLowerCase().includes(term)
      );
      return titleMatch || messageMatch;
    });
  }, [chatSessions, searchText]);

  // Auto-scroll chat to bottom on new message or session switch
  useEffect(() => {
    if (open && displayMessages.length > 0) {
      scrollToBottom(true);
      const timer = setTimeout(() => scrollToBottom(false), 80);
      return () => clearTimeout(timer);
    }
  }, [open, displayMessages.length, activeSessionId]);

  // Focus input when drawer opens or switches
  useEffect(() => {
    if (open && !isConfiguringKey && !isSending) {
      const timer = setTimeout(() => {
        inputRef.current?.focus?.();
      }, 220);
      return () => clearTimeout(timer);
    }
  }, [open, isConfiguringKey, isSending, activeSessionId]);

  // Connect & verify API Key
  const handleConnectKey = async (e) => {
    if (e?.preventDefault) e.preventDefault();
    setKeyError('');
    setKeySuccess('');

    if (!inputKey.trim()) {
      setKeyError('Vui lòng nhập API Key từ Google AI Studio.');
      return;
    }

    setIsTestingKey(true);
    try {
      const testRes = await testApiKey(inputKey);
      const cleanKey = inputKey.trim();
      setGeminiApiKey(cleanKey);

      const workingConfig = {
        model: testRes?.model || selectedModel || 'gemini-1.5-flash',
        apiVersion: testRes?.apiVersion || 'v1',
      };
      setActiveConfig(workingConfig.model, workingConfig.apiVersion);
      setGeminiModelConfig(workingConfig);
      setSelectedModel(workingConfig.model);

      const activeModelName = workingConfig.model;
      setKeySuccess(`Kết nối thành công (${activeModelName})! Đang chuyển vào phòng học...`);
      setTimeout(() => {
        setManualConfigOverride(false);
        setKeySuccess('');
      }, 900);
    } catch (err) {
      setKeyError(err.message || 'Không thể kết nối với API Key này. Vui lòng kiểm tra lại.');
    } finally {
      setIsTestingKey(false);
    }
  };

  const handleModelChange = (modelName) => {
    setSelectedModel(modelName);
    const matched = CANDIDATE_CONFIGS.find(c => c.model === modelName);
    const apiVersion = matched ? matched.apiVersion : 'v1';
    setActiveConfig(modelName, apiVersion);
    setGeminiModelConfig({ model: modelName, apiVersion });
    notify.info(`Đã đổi mô hình sang ${modelName}`);
  };

  const handleClearKey = () => {
    setInputKey('');
    setGeminiApiKey('');
    setGeminiModelConfig(null);
    setManualConfigOverride(true);
    notify.success('Đã xóa API Key!');
  };

  const handleToggleKeyConfig = () => {
    const nextConfig = !isConfiguringKey;
    if (nextConfig && !inputKey && activeKey) {
      setInputKey(activeKey);
    }
    setManualConfigOverride(nextConfig);
    setKeyError('');
    setKeySuccess('');
  };

  // Switch to new empty chat draft
  const handleNewChat = () => {
    setActiveSessionId(null);
    setInputText('');
    setChatError('');
    setManualConfigOverride(false);
    if (typeof window !== 'undefined' && window.innerWidth < 768) {
      setIsSidebarOpen(false);
    }
  };

  // Select an existing session
  const handleSelectSession = (sessionId) => {
    setActiveSessionId(sessionId);
    setInputText('');
    setChatError('');
    setManualConfigOverride(false);
    if (typeof window !== 'undefined' && window.innerWidth < 768) {
      setIsSidebarOpen(false);
    }
  };

  // Delete a session
  const handleDeleteSession = (sessionId) => {
    deleteChatSession(sessionId);
    notify.success('Đã xóa đoạn chat');
  };

  // Send a message
  const handleSendMessage = async (textToSend) => {
    const text = (textToSend || inputText).trim();
    if (!text || isSending) return;

    if (!activeKey) {
      setManualConfigOverride(true);
      return;
    }

    const userMsg = {
      id: Date.now().toString(),
      role: 'user',
      content: text,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setInputText('');
    setChatError('');
    setIsSending(true);

    let messagesForAi = [];
    if (!activeSessionId) {
      const newTitle = formatSessionTitle(new Date());
      createChatSession(userMsg, newTitle);
      messagesForAi = [userMsg];
    } else {
      const updated = [...currentMessages, userMsg];
      updateActiveSessionMessages(updated);
      messagesForAi = updated;
    }

    try {
      const reply = await sendChatMessage(activeKey, messagesForAi, currentWord);
      const isSecurityBlocked =
        reply === SECURITY_BLOCKED_MESSAGE ||
        (typeof reply === 'string' && reply.startsWith('🛡️'));

      const assistantMsg = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: reply,
        isSecurityBlocked,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };

      updateActiveSessionMessages(prev => [...prev, assistantMsg]);
    } catch (err) {
      const errMsg = err?.message || '';
      const isModelUnavailable =
        errMsg.includes('404') ||
        errMsg.toLowerCase().includes('not found') ||
        errMsg.toLowerCase().includes('không tìm thấy model') ||
        errMsg.toLowerCase().includes('is not supported for generatecontent') ||
        errMsg.toLowerCase().includes('model');

      if (isModelUnavailable) {
        try {
          console.info('[AiTutorModal] Model không khả dụng, đang tự động dò tìm model mới...');
          const testRes = await testApiKey(activeKey);
          if (testRes?.model) {
            const workingConfig = {
              model: testRes.model,
              apiVersion: testRes.apiVersion || 'v1',
            };
            setActiveConfig(workingConfig.model, workingConfig.apiVersion);
            setGeminiModelConfig(workingConfig);
            setSelectedModel(workingConfig.model);

            const retryReply = await sendChatMessage(activeKey, messagesForAi, currentWord, true);
            const isSecurityBlocked =
              retryReply === SECURITY_BLOCKED_MESSAGE ||
              (typeof retryReply === 'string' && retryReply.startsWith('🛡️'));

            const assistantMsg = {
              id: (Date.now() + 1).toString(),
              role: 'assistant',
              content: retryReply,
              isSecurityBlocked,
              timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            };

            updateActiveSessionMessages(prev => [...prev, assistantMsg]);
            return;
          }
        } catch (reconnectErr) {
          console.error('[AiTutorModal] Tự động kết nối lại thất bại:', reconnectErr);
        }
      }

      setChatError(err.message || 'Có lỗi xảy ra khi trò chuyện với AI.');
    } finally {
      setIsSending(false);
    }
  };

  // Quick prompt triggers
  const handleQuickPrompt = (type) => {
    let prompt = '';
    if (type === 'format_words') {
      const topicName = wordTopic || 'Workplace Communication';
      prompt = buildFormatWordsPrompt(topicName);
    } else if (type === 'guide') {
      prompt = `Hướng dẫn thật súc tích cách dùng các tính năng chính trong VocabMaster: Bento Studio (Thẻ học & Thẻ kiểm tra xen kẽ, SRS tự động), Bộ đếm tiến độ, Từ hay quên, Đồng nghĩa/Trái nghĩa và Bài kiểm tra AI 3 dạng (điền từ, nhớ chủ động, dịch câu). Đi thẳng vào nội dung, không chào hỏi, không dạo đầu.`;
    } else if (type === 'explain') {
      if (wordText) {
        prompt = `Giải thích từ "${wordText}" (${wordVi || ''}) theo ngữ cảnh TOEIC & công sở: 1 dòng nghĩa cốt lõi, Đồng nghĩa / Trái nghĩa ngắn gọn, 2-3 collocations công sở tự nhiên kèm nghĩa, và 1-2 câu ví dụ kèm dịch. Đi thẳng vào nội dung, không chào hỏi, không dạo đầu.`;
      } else {
        prompt = `Hướng dẫn ngắn gọn cách học từ vựng TOEIC & công sở hiệu quả (kèm Đồng nghĩa / Trái nghĩa và collocation), cho 3 ví dụ tiêu biểu. Đi thẳng vào nội dung, không chào hỏi, không dạo đầu.`;
      }
    } else if (type === 'writing') {
      if (wordText) {
        prompt = `Viết trực tiếp 1 đoạn email hoặc tin nhắn Slack công sở ngắn có sử dụng và in đậm từ "${wordText}", kèm 1 dòng lưu ý ngắn về cách dùng. Đi thẳng vào nội dung, không chào hỏi, không dạo đầu.`;
      } else {
        prompt = `Viết trực tiếp 1 đoạn email hoặc tin nhắn Slack công sở ngắn có sử dụng và in đậm các từ vựng TOEIC/công sở chuyên nghiệp, kèm 1 dòng lưu ý ngắn về cách dùng. Đi thẳng vào nội dung, không chào hỏi, không dạo đầu.`;
      }
    } else if (type === 'quiz') {
      if (wordText) {
        prompt = `Đố tôi 1 câu hỏi trắc nghiệm TOEIC ngữ cảnh công sở gồm 4 lựa chọn A, B, C, D kiểm tra cách dùng chính xác của từ "${wordText}". Đưa trực tiếp câu hỏi và 4 đáp án, chưa đưa đáp án hay giải thích vội. Đi thẳng vào nội dung, không chào hỏi, không dạo đầu.`;
      } else {
        prompt = `Đố tôi 1 câu hỏi trắc nghiệm TOEIC ngữ cảnh công sở (gồm câu hỏi và 4 lựa chọn A, B, C, D, chưa đưa đáp án vội). Đi thẳng vào nội dung, không chào hỏi, không dạo đầu.`;
      }
    }

    if (prompt) {
      handleSendMessage(prompt);
    }
  };

  // Keyboard shortcut: Enter to send
  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const modelOptions = useMemo(() => [
    { value: 'gemini-1.5-flash', label: 'Gemini 1.5 Flash (Khuyên dùng - Siêu tốc & Ổn định)' },
    { value: 'gemini-2.0-flash', label: 'Gemini 2.0 Flash (Thế hệ mới)' },
    { value: 'gemini-1.5-pro', label: 'Gemini 1.5 Pro (Tư duy & Phân tích chuyên sâu)' },
  ], []);

  const handleCopiedToast = (text) => {
    notify.success(text);
  };

  const handleImportFromCode = (words) => {
    if (!Array.isArray(words) || words.length === 0) return;
    addCustomWords(words);
    notify.success(`Đã nhập ${words.length} từ vào kho từ vựng!`);
  };

  // Render individual message item in chat
  const renderMessageItem = (msg) => {
    if (msg.role === 'thinking') {
      return (
        <div key={msg.id} className="ai-message-row">
          <Flex justify="flex-start" align="flex-start" gap={10}>
            <Avatar
              size={32}
              icon={<RobotOutlined />}
              style={{
                backgroundColor: 'var(--brand-tint)',
                color: 'var(--brand-accent)',
                border: '1px solid var(--brand-border)',
                flexShrink: 0,
                userSelect: 'none',
                WebkitUserSelect: 'none',
              }}
            />
            <div
              className="ai-message-bubble ai-message-bubble--assistant"
              style={{
                userSelect: 'none',
                WebkitUserSelect: 'none',
              }}
            >
              <Space size={8}>
                <Spin size="small" />
                <Typography.Text type="secondary" style={{ fontSize: 13 }}>
                  AI Tutor đang suy nghĩ...
                </Typography.Text>
              </Space>
            </div>
          </Flex>
        </div>
      );
    }

    if (msg.role === 'user') {
      return (
        <div key={msg.id} className="ai-message-row">
          <div
            className="ai-message-bubble ai-message-bubble--user"
            style={{
              minWidth: 0,
              overflowWrap: 'anywhere',
              userSelect: 'text',
              WebkitUserSelect: 'text',
            }}
          >
            <Typography.Text
              style={{
                color: 'var(--text-primary)',
                whiteSpace: 'pre-wrap',
                userSelect: 'text',
                WebkitUserSelect: 'text',
              }}
            >
              {msg.content}
            </Typography.Text>
            <div
              className="ai-message-time"
              style={{
                textAlign: 'right',
                marginTop: 4,
                userSelect: 'none',
                WebkitUserSelect: 'none',
              }}
            >
              {msg.timestamp}
            </div>
          </div>
        </div>
      );
    }

    const isSecurityAlert =
      msg.isSecurityBlocked ||
      msg.content === SECURITY_BLOCKED_MESSAGE ||
      (typeof msg.content === 'string' && msg.content.startsWith('🛡️'));

    return (
      <div key={msg.id} className="ai-message-row">
        <Flex justify="flex-start" align="flex-start" gap={10} style={{ width: '100%', minWidth: 0 }}>
          <Avatar
            size={32}
            icon={isSecurityAlert ? <SafetyCertificateOutlined /> : <RobotOutlined />}
            style={{
              backgroundColor: isSecurityAlert ? 'var(--danger-tint)' : 'var(--brand-tint)',
              color: isSecurityAlert ? 'var(--danger)' : 'var(--brand-accent)',
              border: isSecurityAlert ? '1px solid var(--danger-border)' : '1px solid var(--brand-border)',
              flexShrink: 0,
              userSelect: 'none',
              WebkitUserSelect: 'none',
            }}
          />
          <div
            className={`ai-message-bubble ${isSecurityAlert ? 'ai-message-bubble--alert' : 'ai-message-bubble--assistant'}`}
            style={{
              minWidth: 0,
              flex: isSecurityAlert ? 1 : undefined,
              overflowWrap: 'anywhere',
              userSelect: 'text',
              WebkitUserSelect: 'text',
            }}
          >
            {isSecurityAlert && (
              <Tag color="error" icon={<SafetyCertificateOutlined />} style={{ marginBottom: 8, userSelect: 'none', WebkitUserSelect: 'none' }}>
                Lá chắn An toàn & Bảo mật
              </Tag>
            )}
            <FormattedMessage
              content={msg.content}
              onCopied={handleCopiedToast}
              onImportWords={handleImportFromCode}
            />
            <div
              className="ai-message-time"
              style={{
                marginTop: 6,
                userSelect: 'none',
                WebkitUserSelect: 'none',
              }}
            >
              {msg.timestamp}
            </div>
          </div>
        </Flex>
      </div>
    );
  };

  return (
    <Drawer
      open={open}
      onClose={onClose}
      closable={false}
      placement="right"
      size={drawerWidth}
      classNames={{ body: 'ai-drawer-body' }}
      styles={{
        mask: { touchAction: 'none', overscrollBehavior: 'contain' },
        wrapper: { overscrollBehavior: 'contain', maxWidth: '100vw' },
        body: {
          padding: 0,
          display: 'flex',
          flexDirection: 'column',
          height: '100%',
          overflow: 'hidden',
        },
      }}
    >
      <div className="ai-modal-layout" style={{ flex: 1, minHeight: 0 }}>
        {/* ─── Column 1: Sidebar (Chat Sessions) ─── */}
        <div className={`ai-sidebar ${isSidebarOpen ? 'open' : 'closed'}`}>
          <div className="ai-sidebar-header">
            <Flex justify="space-between" align="center" gap={8}>
              <Button
                type="primary"
                icon={<PlusOutlined />}
                block
                onClick={handleNewChat}
              >
                Đoạn chat mới
              </Button>
              {drawerWidth === '100%' && (
                <Button
                  type="text"
                  icon={<CloseOutlined />}
                  onClick={() => setIsSidebarOpen(false)}
                  aria-label="Đóng danh sách đoạn chat"
                />
              )}
            </Flex>
            <Input.Search
              placeholder="Tìm kiếm đoạn chat…"
              autoComplete="off"
              allowClear
              value={searchText}
              onChange={e => setSearchText(e.target.value)}
            />
          </div>

          <div className="ai-sidebar-list">
            {filteredSessions.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '30px 10px', color: 'var(--text-muted)', fontSize: 13 }}>
                {searchText ? 'Không tìm thấy đoạn chat nào' : 'Chưa có đoạn chat nào'}
              </div>
            ) : (
              filteredSessions.map(session => {
                const isActive = session.id === activeSessionId;
                const msgCount = session.messages?.length || 0;
                return (
                  <div
                    key={session.id}
                    className={`ai-session-item ${isActive ? 'active' : ''}`}
                    onClick={() => handleSelectSession(session.id)}
                  >
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <Flex align="center" gap={6}>
                        <MessageOutlined
                          style={{
                            color: isActive ? 'var(--brand-accent)' : 'var(--text-muted)',
                            fontSize: 13,
                            flexShrink: 0,
                          }}
                        />
                        <Typography.Text
                          strong={isActive}
                          ellipsis
                          style={{
                            color: isActive ? 'var(--text-primary)' : 'var(--text-secondary)',
                            fontSize: 13,
                            display: 'block',
                          }}
                        >
                          {session.title || 'Đoạn chat'}
                        </Typography.Text>
                      </Flex>
                      <Flex justify="space-between" align="center" style={{ marginTop: 4 }}>
                        <Typography.Text type="secondary" style={{ fontSize: 11 }}>
                          {msgCount} tin nhắn
                        </Typography.Text>
                        {session.createdAt && (
                          <Typography.Text type="secondary" style={{ fontSize: 10, opacity: 0.7 }}>
                            {new Date(session.createdAt).toLocaleDateString([], { month: 'numeric', day: 'numeric' })}
                          </Typography.Text>
                        )}
                      </Flex>
                    </div>

                    <Popconfirm
                      title="Xóa đoạn chat?"
                      description="Bạn có chắc chắn muốn xóa đoạn chat này?"
                      onConfirm={(e) => {
                        e?.stopPropagation?.();
                        handleDeleteSession(session.id);
                      }}
                      onCancel={(e) => e?.stopPropagation?.()}
                      okText="Xóa"
                      cancelText="Hủy"
                      okButtonProps={{ danger: true }}
                    >
                      <Button
                        type="text"
                        danger
                        size="small"
                        icon={<DeleteOutlined />}
                        onClick={(e) => e.stopPropagation()}
                        className="ai-session-delete-btn"
                        aria-label="Xóa đoạn chat"
                      />
                    </Popconfirm>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* ─── Column 2: Main Chat / Config View ─── */}
        <div className="ai-chat-main">
          {/* Header Bar */}
          <div className="ai-chat-header">
            <Flex align="center" gap={10} style={{ minWidth: 0, flex: 1 }}>
              <Tooltip title={isSidebarOpen ? 'Thu gọn danh sách' : 'Mở danh sách đoạn chat'}>
                <Button
                  type="text"
                  icon={isSidebarOpen ? <MenuFoldOutlined /> : <MenuUnfoldOutlined />}
                  onClick={() => setIsSidebarOpen(!isSidebarOpen)}
                  aria-label="Ẩn/hiện danh sách đoạn chat"
                />
              </Tooltip>

              <Avatar
                size={32}
                icon={<RobotOutlined />}
                style={{
                  backgroundColor: 'var(--brand-tint)',
                  color: 'var(--brand-accent)',
                  border: '1px solid var(--brand-border)',
                  flexShrink: 0,
                }}
              />

              <div style={{ minWidth: 0, flex: 1 }}>
                <Flex align="center" gap={8} wrap="wrap">
                  <Typography.Text
                    strong
                    ellipsis
                    style={{ fontSize: 15, color: 'var(--text-primary)', maxWidth: 260 }}
                  >
                    {isConfiguringKey
                      ? 'Cài đặt Gemini API & Model'
                      : (activeSession ? activeSession.title : 'AI Vocab Tutor')}
                  </Typography.Text>
                  {!isConfiguringKey && (
                    <Badge
                      status={activeKey ? 'processing' : 'default'}
                      text={
                        <span style={{ fontSize: 11, color: activeKey ? 'var(--success)' : 'var(--text-muted)' }}>
                          {activeSession ? `${currentMessages.length} tin nhắn` : (activeKey ? 'Sẵn sàng' : 'Chưa có Key')}
                        </span>
                      }
                    />
                  )}
                </Flex>
              </div>
            </Flex>

            <Space size={4} style={{ flexShrink: 0 }}>
              {activeSession && currentMessages.length > 0 && !isConfiguringKey && (
                <Popconfirm
                  title="Xóa đoạn chat này?"
                  description="Bạn có chắc chắn muốn xóa toàn bộ tin nhắn trong đoạn chat này?"
                  onConfirm={() => handleDeleteSession(activeSession.id)}
                  okText="Xóa"
                  cancelText="Hủy"
                  okButtonProps={{ danger: true }}
                >
                  <Tooltip title="Xóa đoạn chat hiện tại">
                    <Button type="text" danger icon={<DeleteOutlined />} aria-label="Xóa đoạn chat hiện tại" />
                  </Tooltip>
                </Popconfirm>
              )}

              <Tooltip title={isConfiguringKey && activeKey ? 'Quay lại Chat' : 'Cài đặt Gemini API & Model'}>
                <Button
                  type={isConfiguringKey ? 'primary' : 'text'}
                  icon={<KeyOutlined />}
                  onClick={handleToggleKeyConfig}
                  aria-label="Cài đặt API Key"
                />
              </Tooltip>

              <Tooltip title="Đóng AI Tutor">
                <Button
                  type="text"
                  icon={<CloseOutlined />}
                  onClick={onClose}
                  aria-label="Đóng AI Tutor"
                />
              </Tooltip>
            </Space>
          </div>

          {/* Context strip when viewing a word */}
          {wordText && !isConfiguringKey && (
            <div className="ai-context-strip">
              <Flex align="center" gap={8} wrap="wrap" style={{ minWidth: 0 }}>
                <Tag color="cyan" style={{ margin: 0 }}>Đang học</Tag>
                <Typography.Text strong style={{ color: 'var(--brand-accent)' }}>
                  {wordText}
                </Typography.Text>
                {wordPhonetic && (
                  <span className="ipa-text" style={{ fontSize: '0.8rem' }}>
                    {wordPhonetic}
                  </span>
                )}
                {wordVi && (
                  <Typography.Text type="secondary" style={{ fontSize: '0.8125rem' }}>
                    ({wordVi})
                  </Typography.Text>
                )}
                {wordTopic && <Tag color="blue" style={{ margin: 0 }}>{wordTopic}</Tag>}
              </Flex>
            </div>
          )}

          {/* View 1: Gemini API Key Settings Panel */}
          {isConfiguringKey ? (
            <div style={{ flex: 1, overflowY: 'auto', padding: '20px 24px', minHeight: 0 }}>
              <Space orientation="vertical" size={16} style={{ width: '100%' }}>
                <Collapse
                  defaultActiveKey={['config']}
                  items={[
                    {
                      key: 'config',
                      label: (
                        <Space>
                          <KeyOutlined style={{ color: 'var(--brand-accent)' }} />
                          <Typography.Text strong>Cài đặt Gemini API & Model</Typography.Text>
                        </Space>
                      ),
                      children: (
                        <Space orientation="vertical" size={14} style={{ width: '100%' }}>
                          <Alert
                            type="info"
                            showIcon
                            title="AI Vocab Tutor kết nối mô hình Gemini Flash siêu tốc và miễn phí từ Google AI Studio."
                          />

                          {user && activeKey && (
                            <Alert
                              type="success"
                              showIcon
                              icon={<CloudSyncOutlined />}
                              title={`Đã đồng bộ API Key theo tài khoản Google (${user.email})`}
                            />
                          )}

                          <div
                            style={{
                              background: 'var(--bg-subtle)',
                              border: '1px solid var(--border-subtle)',
                              padding: '12px 16px',
                              borderRadius: 'var(--radius-md)',
                              fontSize: 13,
                            }}
                          >
                            <Typography.Text strong style={{ display: 'block', marginBottom: 6 }}>
                              Hướng dẫn lấy API Key miễn phí (1 phút):
                            </Typography.Text>
                            <ol style={{ margin: 0, paddingLeft: 20, lineHeight: 1.7 }}>
                              <li>
                                Truy cập{' '}
                                <a
                                  href="https://aistudio.google.com/app/apikey"
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  style={{
                                    color: 'var(--brand-accent)',
                                    textDecoration: 'underline',
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: 4,
                                  }}
                                >
                                  <span>Google AI Studio</span>
                                  <ExportOutlined style={{ fontSize: 11 }} />
                                </a>
                              </li>
                              <li>Đăng nhập tài khoản Google và bấm <strong>Create API key</strong>.</li>
                              <li>Sao chép key, dán vào ô bên dưới rồi nhấn <strong>Kiểm tra & Kết nối</strong>.</li>
                            </ol>
                          </div>

                          <div>
                            <Typography.Text style={{ display: 'block', marginBottom: 6 }}>
                              Google Gemini API Key:
                            </Typography.Text>
                            <Input.Password
                              placeholder="AIzaSy…"
                              autoComplete="off"
                              value={inputKey}
                              onChange={(e) => setInputKey(e.target.value)}
                              disabled={isTestingKey}
                              size="large"
                            />
                          </div>

                          <div>
                            <Typography.Text style={{ display: 'block', marginBottom: 6 }}>
                              Mô hình AI ưu tiên (Gemini Model):
                            </Typography.Text>
                            <Select
                              value={selectedModel}
                              onChange={handleModelChange}
                              options={modelOptions}
                              style={{ width: '100%' }}
                              size="large"
                            />
                          </div>

                          {keyError && <Alert type="error" showIcon title={keyError} />}
                          {keySuccess && <Alert type="success" showIcon title={keySuccess} />}

                          <Flex justify="space-between" align="center" wrap="wrap" gap={8} style={{ marginTop: 8 }}>
                            <Button
                              type="primary"
                              icon={<RocketOutlined />}
                              loading={isTestingKey}
                              disabled={!inputKey.trim()}
                              onClick={handleConnectKey}
                              size="large"
                            >
                              Kiểm tra & Kết nối
                            </Button>

                            <Space>
                              {activeKey && (
                                <Button
                                  onClick={() => {
                                    setInputKey(activeKey);
                                    setManualConfigOverride(false);
                                    setKeyError('');
                                  }}
                                  disabled={isTestingKey}
                                >
                                  Quay lại chat
                                </Button>
                              )}

                              {activeKey && (
                                <Popconfirm
                                  title="Xóa API Key?"
                                  description="Xóa API Key khỏi ứng dụng và tài khoản Google?"
                                  onConfirm={handleClearKey}
                                  okText="Xóa"
                                  cancelText="Hủy"
                                  okButtonProps={{ danger: true }}
                                >
                                  <Button danger disabled={isTestingKey}>
                                    Xóa Key
                                  </Button>
                                </Popconfirm>
                              )}
                            </Space>
                          </Flex>
                        </Space>
                      ),
                    },
                  ]}
                />

                <Typography.Text
                  type="secondary"
                  style={{
                    fontSize: 12,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 6,
                  }}
                >
                  {user ? (
                    <>
                      <CloudSyncOutlined />
                      <span>Key và lịch sử học tập được đồng bộ bảo mật qua Cloud Firestore theo tài khoản Google của bạn.</span>
                    </>
                  ) : (
                    <>
                      <LockOutlined />
                      <span>Key được lưu an toàn trên trình duyệt của bạn (localStorage) và chỉ gửi trực tiếp tới máy chủ Google API.</span>
                    </>
                  )}
                </Typography.Text>
              </Space>
            </div>
          ) : (
            <>
              {/* View 2: Messages Container */}
              <div className="ai-messages-container" ref={chatContainerRef}>
                {displayMessages.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: '36px 16px', margin: 'auto' }}>
                    <Avatar
                      size={54}
                      icon={<RobotOutlined />}
                      style={{
                        backgroundColor: 'var(--brand-tint)',
                        color: 'var(--brand-accent)',
                        border: '1px solid var(--brand-border)',
                        marginBottom: 16,
                      }}
                    />
                    <Typography.Title level={4} style={{ margin: '0 0 8px 0', color: 'var(--text-primary)' }}>
                      Chào mừng bạn đến với AI Vocab Tutor
                    </Typography.Title>
                    <Typography.Paragraph type="secondary" style={{ maxWidth: 440, margin: '0 auto 16px auto', fontSize: 13 }}>
                      Tôi là gia sư AI đồng hành cùng bạn mở rộng vốn từ vựng TOEIC, IELTS và giao tiếp. Hãy hỏi tôi về collocations, ví dụ ngữ cảnh, đoạn văn mẫu hoặc các câu hỏi trắc nghiệm.
                    </Typography.Paragraph>
                    <Tag color="cyan" icon={<MessageOutlined />} style={{ padding: '4px 10px', fontSize: 12 }}>
                      Nhập tin nhắn bên dưới để bắt đầu đoạn chat mới
                    </Tag>
                  </div>
                ) : (
                  <>
                    {displayMessages.map(msg => renderMessageItem(msg))}
                    <div ref={chatBottomRef} style={{ height: 1 }} />
                  </>
                )}
              </div>

              {/* Chat Error Banner */}
              {chatError && (
                <Alert
                  type="error"
                  showIcon
                  title={chatError}
                  action={
                    <Button size="small" onClick={() => handleSendMessage()}>
                      Thử lại
                    </Button>
                  }
                  style={{ margin: '8px 14px', flexShrink: 0 }}
                />
              )}

              {/* Quick Prompts Suggestions */}
              <div
                className="ai-prompts-drawer"
                style={{
                  flexDirection: 'column',
                  flexShrink: 0,
                  userSelect: 'none',
                  WebkitUserSelect: 'none',
                }}
              >
                <Flex justify="space-between" align="center" style={{ width: '100%' }}>
                  <Typography.Text type="secondary" style={{ fontSize: 11, display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                    <BulbOutlined style={{ color: 'var(--brand-accent)' }} />
                    <span>Gợi ý hỏi nhanh:</span>
                  </Typography.Text>
                  <Button
                    type="text"
                    size="small"
                    icon={isPromptsOpen ? <UpOutlined /> : <DownOutlined />}
                    iconPlacement="end"
                    onClick={() => setIsPromptsOpen(!isPromptsOpen)}
                    style={{ fontSize: 11, padding: '0 6px', height: 22, color: 'var(--text-muted)' }}
                  >
                    {isPromptsOpen ? 'Thu gọn' : 'Mở rộng'}
                  </Button>
                </Flex>
                {isPromptsOpen && (
                  <Space wrap size={[6, 6]}>
                    <Button
                      type="dashed"
                      size="small"
                      icon={<UnorderedListOutlined />}
                      onClick={() => handleQuickPrompt('format_words')}
                      disabled={isSending}
                    >
                      5 từ TOEIC chuẩn format
                    </Button>
                    <Button
                      type="dashed"
                      size="small"
                      icon={<QuestionCircleOutlined />}
                      onClick={() => handleQuickPrompt('guide')}
                      disabled={isSending}
                    >
                      Hướng dẫn sử dụng app
                    </Button>
                    <Button
                      type="dashed"
                      size="small"
                      icon={<BulbOutlined />}
                      onClick={() => handleQuickPrompt('explain')}
                      disabled={isSending}
                    >
                      Phân tích từ &amp; đồng nghĩa
                    </Button>
                    <Button
                      type="dashed"
                      size="small"
                      icon={<EditOutlined />}
                      onClick={() => handleQuickPrompt('writing')}
                      disabled={isSending}
                    >
                      Đặt câu &amp; email công sở
                    </Button>
                    <Button
                      type="dashed"
                      size="small"
                      icon={<AimOutlined />}
                      onClick={() => handleQuickPrompt('quiz')}
                      disabled={isSending}
                    >
                      Trắc nghiệm TOEIC
                    </Button>
                  </Space>
                )}
              </div>

              {/* Chat Input Bar */}
              <div className="ai-input-dock" style={{ flexShrink: 0 }}>
                <Input.TextArea
                  ref={inputRef}
                  autoSize={{ minRows: 1, maxRows: 4 }}
                  autoComplete="off"
                  placeholder={
                    wordText
                      ? `Hỏi AI về "${wordText}" hoặc chọn gợi ý trên (Enter để gửi)…`
                      : 'Nhập câu hỏi để cùng luyện tập từ vựng (Enter để gửi)…'
                  }
                  value={inputText}
                  onChange={e => setInputText(e.target.value)}
                  onKeyDown={handleKeyDown}
                  disabled={isSending}
                />
                <Button
                  type="primary"
                  icon={<SendOutlined />}
                  loading={isSending}
                  disabled={!inputText.trim() || isSending}
                  onClick={() => handleSendMessage()}
                  aria-label="Gửi tin nhắn"
                />
              </div>
            </>
          )}
        </div>
      </div>
    </Drawer>
  );
}

export default AiTutorModal;
