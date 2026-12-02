import { StrictMode, useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import { ConfigProvider, theme, App as AntApp } from 'antd';
import { useStore } from './store/useStore';
import './index.css';
import App from './App.jsx';

const FONT_SANS =
  "'Inter', 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
const FONT_MONO = "'JetBrains Mono', ui-monospace, monospace";

// Sync initial theme attribute before first React paint
const initialTheme = useStore.getState().uiTheme || 'light';
if (typeof document !== 'undefined' && document.documentElement) {
  document.documentElement.setAttribute('data-theme', initialTheme);
  document.documentElement.style.colorScheme = initialTheme;
}

function ThemedApp() {
  const uiTheme = useStore((s) => s.uiTheme);
  const isDark = uiTheme === 'dark';

  useEffect(() => {
    if (typeof document !== 'undefined' && document.documentElement) {
      document.documentElement.setAttribute('data-theme', uiTheme);
      document.documentElement.style.colorScheme = uiTheme;
    }
  }, [uiTheme]);

  const themeConfig = isDark
    ? {
        algorithm: theme.darkAlgorithm,
        token: {
          colorPrimary: '#0F766E',
          colorPrimaryHover: '#14B8A6',
          colorLink: '#2DD4BF',
          colorSuccess: '#4ADE80',
          colorWarning: '#FBBF24',
          colorError: '#F87171',
          colorInfo: '#38BDF8',
          colorBgBase: '#0D0F12',
          colorBgContainer: '#15181E',
          colorBgElevated: '#1B1F27',
          colorBorder: '#2A2F3A',
          colorBorderSecondary: '#222731',
          colorText: '#F4F4F5',
          colorTextSecondary: '#A1A1AA',
          borderRadius: 10,
          fontFamily: FONT_SANS,
          fontFamilyCode: FONT_MONO,
        },
        components: {
          Segmented: {
            trackBg: '#1E222A',
            itemSelectedBg: '#2A303B',
            itemSelectedColor: '#F4F4F5',
          },
          Button: {
            fontWeight: 500,
            controlHeight: 38,
            defaultHoverBorderColor: '#2DD4BF',
            defaultHoverColor: '#2DD4BF',
          },
          Card: {
            borderRadiusLG: 14,
          },
          Modal: {
            borderRadiusLG: 14,
          },
        },
      }
    : {
        algorithm: theme.defaultAlgorithm,
        token: {
          colorPrimary: '#0F766E',
          colorSuccess: '#15803D',
          colorWarning: '#B45309',
          colorError: '#DC2626',
          colorInfo: '#0369A1',
          colorBgBase: '#F7F7F4',
          colorBgContainer: '#FFFFFF',
          colorBgElevated: '#FFFFFF',
          colorBorder: '#E4E2DA',
          colorBorderSecondary: '#ECEAE3',
          colorText: '#18181B',
          colorTextSecondary: '#52525B',
          borderRadius: 10,
          fontFamily: FONT_SANS,
          fontFamilyCode: FONT_MONO,
        },
        components: {
          Segmented: {
            trackBg: '#EDEBE4',
            itemSelectedBg: '#FFFFFF',
            itemSelectedColor: '#18181B',
          },
          Button: {
            fontWeight: 500,
            controlHeight: 38,
            defaultHoverBorderColor: '#2DD4BF',
            defaultHoverColor: '#2DD4BF',
          },
          Card: {
            borderRadiusLG: 14,
          },
          Modal: {
            borderRadiusLG: 14,
          },
        },
      };

  return (
    <ConfigProvider theme={themeConfig}>
      <AntApp>
        <App />
      </AntApp>
    </ConfigProvider>
  );
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <ThemedApp />
  </StrictMode>,
);
