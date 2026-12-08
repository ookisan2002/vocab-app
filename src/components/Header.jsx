import { useState } from 'react';
import {
  Flex,
  Typography,
  Avatar,
  Button,
  Tag,
  Tooltip,
  Modal,
} from 'antd';
import {
  SyncOutlined,
  CheckCircleOutlined,
  ExclamationCircleOutlined,
  LockOutlined,
  BookOutlined,
  FileTextOutlined,
  RobotOutlined,
  UnorderedListOutlined,
  PlusOutlined,
  SunOutlined,
  MoonOutlined,
  LogoutOutlined,
} from '@ant-design/icons';
import { useStore } from '../store/useStore';
import { useOverlayLock } from '../hooks/useOverlayLock';

const { Text, Paragraph } = Typography;

const BrandMark = () => (
  <svg
    width="30"
    height="30"
    viewBox="0 0 32 32"
    fill="none"
    aria-hidden="true"
    style={{ flexShrink: 0, display: 'block' }}
  >
    <rect x="2" y="4" width="23" height="23" rx="6" fill="var(--brand-primary)" />
    <rect
      x="7"
      y="7"
      width="21"
      height="21"
      rx="5"
      fill="var(--bg-surface)"
      stroke="var(--brand-primary)"
      strokeWidth="2"
    />
    <path
      d="M12.5 14H22.5M12.5 18.5H19"
      stroke="var(--brand-primary)"
      strokeWidth="2.2"
      strokeLinecap="round"
    />
  </svg>
);

const GoogleIcon = () => (
  <svg width="16" height="16" viewBox="0 0 48 48" fill="none" aria-hidden="true" style={{ display: 'inline-block', verticalAlign: 'middle', flexShrink: 0 }}>
    <path d="M44.5 20H24v8.5h11.8C34.7 33.9 30.1 37 24 37c-7.2 0-13-5.8-13-13s5.8-13 13-13c3.1 0 5.9 1.1 8.1 2.9l6.4-6.4C34.6 4.1 29.6 2 24 2 11.8 2 2 11.8 2 24s9.8 22 22 22c11 0 21-8 21-22 0-1.3-.2-2.7-.5-4z" fill="#FFC107"/>
    <path d="M6.3 14.7l7 5.1C15.1 15.4 19.2 12 24 12c3.1 0 5.9 1.1 8.1 2.9l6.4-6.4C34.6 4.1 29.6 2 24 2 16.3 2 9.7 7.4 6.3 14.7z" fill="#FF3D00"/>
    <path d="M24 46c5.5 0 10.5-1.9 14.4-5.1l-6.6-5.5C29.8 37.1 27 38 24 38c-6 0-10.7-3.9-11.7-9.1l-7 5.4C8.7 42 15.8 46 24 46z" fill="#4CAF50"/>
    <path d="M44.5 20H24v8.5h11.8c-.5 2.5-2 4.6-4 6l6.6 5.5C42.2 36.5 45 30.7 45 24c0-1.3-.2-2.7-.5-4z" fill="#1976D2"/>
  </svg>
);

export function Header({
  onSignIn,
  onSignOut,
  syncStatus,
  activeTab = 'learn',
  onTabChange,
  onOpenList,
  onOpenAdd,
  onOpenTutor,
  totalWordsCount = 0,
  hasActiveWord = false,
}) {
  const user = useStore(s => s.user);
  const uiTheme = useStore(s => s.uiTheme);
  const toggleUiTheme = useStore(s => s.toggleUiTheme);
  const [showConfirmSignOut, setShowConfirmSignOut] = useState(false);
  useOverlayLock(showConfirmSignOut);

  const renderSyncPill = () => {
    switch (syncStatus) {
      case 'syncing':
        return (
          <Tag icon={<SyncOutlined spin />} color="warning" style={{ margin: 0, fontSize: '0.68rem', borderRadius: 'var(--radius-pill)' }}>
            đồng bộ...
          </Tag>
        );
      case 'synced':
        return (
          <Tag icon={<CheckCircleOutlined />} color="success" style={{ margin: 0, fontSize: '0.68rem', borderRadius: 'var(--radius-pill)' }}>
            đã lưu
          </Tag>
        );
      case 'error':
        return (
          <Tag icon={<ExclamationCircleOutlined />} color="error" style={{ margin: 0, fontSize: '0.68rem', borderRadius: 'var(--radius-pill)' }}>
            lỗi đồng bộ
          </Tag>
        );
      case 'idle':
      default:
        return (
          <Tag color="default" style={{ margin: 0, fontSize: '0.68rem', borderRadius: 'var(--radius-pill)' }}>
            chờ đồng bộ
          </Tag>
        );
    }
  };

  return (
    <>
      {/* a) Desktop sticky left rail */}
      <aside className="studio-rail" aria-label="Thanh điều hướng chính">
        <div className="studio-rail-brand">
          <BrandMark />
          <Flex vertical gap={0} style={{ minWidth: 0 }}>
            <Text
              strong
              style={{
                fontFamily: 'var(--font-display)',
                fontSize: '1.05rem',
                lineHeight: 1.2,
                letterSpacing: '-0.02em',
                color: 'var(--text-primary)',
              }}
            >
              VocabMaster
            </Text>
            <Text
              style={{
                fontFamily: 'var(--font-mono)',
                fontSize: '0.68rem',
                color: 'var(--text-muted)',
                letterSpacing: '0.02em',
              }}
            >
              TOEIC Studio
            </Text>
          </Flex>
        </div>

        <div className="studio-rail-section">
          <div className="studio-rail-section-title">HỌC TẬP</div>
          <button
            type="button"
            className={`studio-nav-btn${activeTab === 'learn' ? ' active' : ''}`}
            onClick={() => onTabChange?.('learn')}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
              <BookOutlined />
              <span>Phòng học từ</span>
            </span>
          </button>
          <button
            type="button"
            className={`studio-nav-btn${activeTab === 'exam' ? ' active' : ''}`}
            onClick={() => onTabChange?.('exam')}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
              <FileTextOutlined />
              <span>Bài kiểm tra AI</span>
            </span>
          </button>
        </div>

        <div className="studio-rail-section">
          <div className="studio-rail-section-title">CÔNG CỤ</div>
          <button
            type="button"
            className="studio-nav-btn"
            onClick={onOpenTutor}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
              <RobotOutlined />
              <span>AI Vocab Tutor</span>
            </span>
            {hasActiveWord && (
              <span
                aria-hidden="true"
                style={{
                  width: 7,
                  height: 7,
                  borderRadius: 'var(--radius-pill)',
                  background: 'var(--brand-accent)',
                  flexShrink: 0,
                }}
              />
            )}
          </button>
          <button
            type="button"
            className="studio-nav-btn"
            onClick={onOpenList}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
              <UnorderedListOutlined />
              <span>Kho từ vựng</span>
            </span>
            <span
              style={{
                fontFamily: 'var(--font-mono)',
                fontVariantNumeric: 'tabular-nums',
                fontSize: '0.72rem',
                fontWeight: 600,
                padding: '1px 7px',
                borderRadius: 'var(--radius-pill)',
                background: 'var(--bg-subtle)',
                border: '1px solid var(--border-subtle)',
                color: 'var(--text-secondary)',
              }}
            >
              {totalWordsCount}
            </span>
          </button>
          <button
            type="button"
            className="studio-nav-btn"
            onClick={onOpenAdd}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
              <PlusOutlined />
              <span>Thêm từ mới</span>
            </span>
          </button>
        </div>

        <div className="studio-rail-footer">
          <button
            type="button"
            className="studio-nav-btn"
            aria-label="Chuyển giao diện Sáng / Tối"
            onClick={toggleUiTheme}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
              {uiTheme === 'dark'
                ? <SunOutlined style={{ color: 'var(--quiz-accent)' }} />
                : <MoonOutlined style={{ color: 'var(--text-primary)' }} />}
              <span>{uiTheme === 'dark' ? 'Nền Sáng' : 'Nền Tối'}</span>
            </span>
          </button>

          {user ? (
            <div
              style={{
                padding: '10px',
                borderRadius: 'var(--radius-md)',
                background: 'var(--bg-subtle)',
                border: '1px solid var(--border-subtle)',
                display: 'flex',
                flexDirection: 'column',
                gap: 8,
              }}
            >
              <Flex align="center" gap={10}>
                <Avatar
                  src={user.photoURL || undefined}
                  alt={user.displayName || 'User'}
                  size={32}
                  style={{
                    border: '2px solid var(--brand-primary)',
                    backgroundColor: 'var(--brand-primary)',
                    flexShrink: 0,
                  }}
                >
                  {(!user.photoURL && (user.displayName || user.email || 'U')[0].toUpperCase())}
                </Avatar>
                <Flex vertical gap={3} style={{ minWidth: 0, flex: 1 }}>
                  <Text
                    strong
                    ellipsis
                    style={{ fontSize: '0.8rem', lineHeight: 1.2, color: 'var(--text-primary)' }}
                  >
                    {user.displayName || user.email}
                  </Text>
                  <div>{renderSyncPill()}</div>
                </Flex>
              </Flex>
              <Button
                size="small"
                block
                icon={<LogoutOutlined />}
                onClick={() => setShowConfirmSignOut(true)}
                style={{ borderRadius: 'var(--radius-sm)', fontSize: '0.78rem' }}
              >
                Đăng xuất
              </Button>
            </div>
          ) : (
            <Button
              type="default"
              block
              icon={<GoogleIcon />}
              onClick={onSignIn}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 8,
                fontWeight: 500,
                borderRadius: 'var(--radius-md)',
              }}
            >
              Đăng nhập Google
            </Button>
          )}
        </div>
      </aside>

      {/* b) Mobile compact top bar (<= 900px) */}
      <header className="studio-mobile-header">
        <Flex align="center" gap={10}>
          <BrandMark />
          <Text
            strong
            style={{
              fontFamily: 'var(--font-display)',
              fontSize: '1rem',
              letterSpacing: '-0.02em',
              color: 'var(--text-primary)',
            }}
          >
            VocabMaster
          </Text>
        </Flex>

        <Flex align="center" gap={8}>
          <Button
            type="default"
            size="small"
            icon={
              uiTheme === 'dark'
                ? <SunOutlined style={{ color: 'var(--quiz-accent)' }} />
                : <MoonOutlined style={{ color: 'var(--text-primary)' }} />
            }
            onClick={toggleUiTheme}
            aria-label="Chuyển giao diện Sáng / Tối"
            style={{ borderRadius: 'var(--radius-md)' }}
          />
          <Button
            type="default"
            size="small"
            icon={<PlusOutlined />}
            onClick={onOpenAdd}
            style={{ borderRadius: 'var(--radius-md)', fontWeight: 600 }}
          >
            Thêm
          </Button>
          {user ? (
            <Tooltip title="Tài khoản / Đăng xuất">
              <Button
                type="text"
                size="small"
                onClick={() => setShowConfirmSignOut(true)}
                style={{ padding: 2, height: 'auto', borderRadius: 'var(--radius-pill)' }}
                aria-label="Tài khoản"
              >
                <Avatar
                  src={user.photoURL || undefined}
                  alt={user.displayName || 'User'}
                  size={28}
                  style={{
                    border: '2px solid var(--brand-primary)',
                    backgroundColor: 'var(--brand-primary)',
                  }}
                >
                  {(!user.photoURL && (user.displayName || user.email || 'U')[0].toUpperCase())}
                </Avatar>
              </Button>
            </Tooltip>
          ) : (
            <Button
              type="default"
              size="small"
              icon={<GoogleIcon />}
              onClick={onSignIn}
              aria-label="Đăng nhập Google"
              style={{ borderRadius: 'var(--radius-md)' }}
            />
          )}
        </Flex>
      </header>

      {/* c) Mobile fixed bottom dock (<= 900px) */}
      <nav className="studio-mobile-dock" aria-label="Điều hướng chính">
        <button
          type="button"
          className={`studio-mobile-dock-btn${activeTab === 'learn' ? ' active' : ''}`}
          onClick={() => onTabChange?.('learn')}
        >
          <BookOutlined style={{ fontSize: '1.1rem' }} />
          <span>Học tập</span>
        </button>
        <button
          type="button"
          className={`studio-mobile-dock-btn${activeTab === 'exam' ? ' active' : ''}`}
          onClick={() => onTabChange?.('exam')}
        >
          <FileTextOutlined style={{ fontSize: '1.1rem' }} />
          <span>Thi TOEIC</span>
        </button>
        <button
          type="button"
          className="studio-mobile-dock-btn"
          onClick={onOpenList}
        >
          <UnorderedListOutlined style={{ fontSize: '1.1rem' }} />
          <span>Kho từ</span>
        </button>
        <button
          type="button"
          className="studio-mobile-dock-btn"
          onClick={onOpenTutor}
        >
          <RobotOutlined style={{ fontSize: '1.1rem' }} />
          <span>AI Tutor</span>
        </button>
      </nav>

      {/* Confirmation Modal before signing out */}
      <Modal
        title={
          <Flex align="center" gap={8}>
            <LockOutlined style={{ color: 'var(--danger)', fontSize: '1.15rem' }} />
            <Text strong style={{ fontSize: '1.05rem' }}>Xác nhận Đăng xuất</Text>
          </Flex>
        }
        open={showConfirmSignOut}
        onCancel={() => setShowConfirmSignOut(false)}
        onOk={() => {
          setShowConfirmSignOut(false);
          onSignOut();
        }}
        okText="Đăng xuất"
        cancelText="Hủy bỏ"
        okButtonProps={{ danger: true, size: 'middle' }}
        cancelButtonProps={{ size: 'middle' }}
        centered
        destroyOnHidden
      >
        {user && (
          <Flex vertical gap={16} style={{ paddingTop: 12 }}>
            <Flex
              align="center"
              gap={12}
              style={{
                padding: '12px 16px',
                borderRadius: 'var(--radius-md)',
                background: 'var(--bg-subtle)',
                border: '1px solid var(--border-subtle)',
              }}
            >
              <Avatar
                src={user.photoURL || undefined}
                alt={user.displayName}
                size={42}
                style={{
                  border: '2px solid var(--brand-primary)',
                  backgroundColor: 'var(--brand-primary)',
                }}
              >
                {(!user.photoURL && (user.displayName || user.email || 'U')[0].toUpperCase())}
              </Avatar>
              <Flex vertical>
                <Text strong style={{ fontSize: '0.95rem', color: 'var(--text-primary)' }}>
                  {user.displayName}
                </Text>
                <Text type="secondary" style={{ fontSize: '0.8rem' }}>
                  {user.email}
                </Text>
              </Flex>
            </Flex>

            <Paragraph type="secondary" style={{ margin: 0, fontSize: '0.9rem', lineHeight: 1.5 }}>
              Tiến độ học tập của bạn đã được lưu an toàn trên Cloud Firestore. Bạn có chắc chắn muốn đăng xuất không?
            </Paragraph>
          </Flex>
        )}
      </Modal>
    </>
  );
}

export default Header;
