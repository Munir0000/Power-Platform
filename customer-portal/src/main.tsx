import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { Toast } from '@base-ui/react/toast';
import '@fontsource-variable/public-sans/wght.css';
import './styles/theme.css';
import './styles/components.css';
import App from './App';
import { SessionProvider } from './session/session';
import { ToastViewport } from './components/Toasts';

async function start() {
  // Local preview only: a mock Power Pages runtime. Stripped from production builds.
  if (import.meta.env.DEV) {
    const { installDevPortal } = await import('./dev/mockPortal');
    installDevPortal();
  }

  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <BrowserRouter>
        <SessionProvider>
          <Toast.Provider timeout={5000} limit={3}>
            <App />
            <ToastViewport />
          </Toast.Provider>
        </SessionProvider>
      </BrowserRouter>
    </StrictMode>,
  );
}

start();
