import { StrictMode, lazy, Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/inter/latin-400.css';
import '@fontsource/inter/latin-600.css';
import '@fontsource/inter/latin-700.css';
import App from './App.tsx';
import { ThemeProvider } from './context/ThemeContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import './index.css';

const shouldLoadVercelAnalytics =
  typeof window !== 'undefined' &&
  (window.location.hostname.endsWith('.vercel.app') ||
    import.meta.env.VITE_ENABLE_VERCEL_ANALYTICS === 'true');

const LazyVercelAnalytics = shouldLoadVercelAnalytics
  ? lazy(() =>
      import('@vercel/analytics/react').then((mod) => ({ default: mod.Analytics }))
    )
  : null;

function mountApp() {
  const rootEl = document.getElementById('root');
  if (!rootEl) return;
  createRoot(rootEl).render(
    <StrictMode>
      <ErrorBoundary>
        <ThemeProvider>
          <App />
          {LazyVercelAnalytics ? (
            <Suspense fallback={null}>
              <LazyVercelAnalytics />
            </Suspense>
          ) : null}
        </ThemeProvider>
      </ErrorBoundary>
    </StrictMode>,
  );
}

// Ensure non-blocking main CSS has applied before React replaces styled SSR HTML (zero FOUC)
const pendingCssLink =
  typeof document !== 'undefined'
    ? (document.querySelector('link[data-csc-main-css="1"]') as HTMLLinkElement | null)
    : null;

if (pendingCssLink && pendingCssLink.rel !== 'stylesheet') {
  let mounted = false;
  const finishMount = () => {
    if (mounted) return;
    mounted = true;
    if (pendingCssLink.rel !== 'stylesheet') {
      pendingCssLink.rel = 'stylesheet';
    }
    mountApp();
  };
  pendingCssLink.addEventListener('load', finishMount, { once: true });
  pendingCssLink.addEventListener('error', finishMount, { once: true });
  window.setTimeout(finishMount, 1200);
} else {
  mountApp();
}
