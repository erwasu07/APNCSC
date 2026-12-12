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

// Mount immediately (0ms delay) when main CSS is already cached/applied;
// otherwise keep the inline-styled SSR HTML visible until the async stylesheet applies (zero FOUC & zero CLS).
const pendingCssLink =
  typeof document !== 'undefined'
    ? (document.querySelector('link[data-csc-main-css="1"]') as HTMLLinkElement | null)
    : null;

const isMainCssReady =
  !pendingCssLink || (pendingCssLink.rel === 'stylesheet' && Boolean(pendingCssLink.sheet));

if (isMainCssReady) {
  mountApp();
} else {
  let mounted = false;
  const finishMount = () => {
    if (mounted) return;
    mounted = true;
    if (pendingCssLink.rel !== 'stylesheet') {
      pendingCssLink.rel = 'stylesheet';
    }
    mountApp();
  };

  const handleLoad = () => {
    if (pendingCssLink.rel !== 'stylesheet') {
      pendingCssLink.rel = 'stylesheet';
    }
    if (pendingCssLink.sheet) {
      finishMount();
    } else {
      // Wait one animation frame for the browser to attach the newly activated stylesheet
      requestAnimationFrame(finishMount);
    }
  };

  pendingCssLink.addEventListener('load', handleLoad, { once: true });
  pendingCssLink.addEventListener('error', finishMount, { once: true });
  // Failure-only fallback if a flaky mobile network drops the stylesheet request
  window.setTimeout(finishMount, 3500);
}
