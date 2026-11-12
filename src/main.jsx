import './instrument.js'
import * as Sentry from '@sentry/react'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { Provider } from 'react-redux'
import { PersistGate } from 'redux-persist/integration/react'
import { store, persistor } from './store/store'
import './index.css'
import { AppContent, AppProviders } from './App.jsx'
import { ensureBlogDocumentTitle, getBlogSeoForPathname } from './features/info/pages/blog/blogMetadata.js'
import { stripPrerenderedDuplicateMetadata } from './shared/utils/stripPrerenderedDuplicateMetadata.js'
import { removeStaleSuspenseStreamingShells } from './shared/utils/removeStaleSuspenseStreamingShells.js'
import {
  applyPrerenderAuthNavPatch,
  bootstrapAuthStoreFromStorage,
} from './features/auth/utils/bootstrapAuthClient.js'

const prerenderedBlogMeta = getBlogSeoForPathname(window.location.pathname)
if (prerenderedBlogMeta) {
  ensureBlogDocumentTitle(prerenderedBlogMeta)
}

const root = document.getElementById('root');
const isPrerendered =
  root.hasChildNodes() &&
  !root.querySelector('template[data-msg*="Switched to client rendering"]');

bootstrapAuthStoreFromStorage(store);
if (isPrerendered) {
  applyPrerenderAuthNavPatch();
}

// Keep a visible shell while redux-persist rehydrates (loading={null} + dark theme = black screen).
const PersistBootShell = (
  <div
    className="flex w-full min-h-screen items-center justify-center bg-[#f0f4f9] dark:bg-zinc-950"
    aria-busy="true"
    aria-label="Loading"
  >
    <div className="h-8 w-8 animate-spin rounded-full border-2 border-[#4858cc] border-t-transparent" />
  </div>
);

const appRouter = (
  <BrowserRouter>
    <AppProviders>
      <AppContent />
    </AppProviders>
  </BrowserRouter>
);

const app = (
  <StrictMode>
    <Provider store={store}>
      {isPrerendered ? (
        appRouter
      ) : (
        <PersistGate loading={PersistBootShell} persistor={persistor}>
          {appRouter}
        </PersistGate>
      )}
    </Provider>
  </StrictMode>
);

// SEO routes ship complete HTML from the production build. Crawlers keep that
// response; the client mounts a single React tree on prerendered pages.
const clientRootOptions = {
  onUncaughtError: Sentry.reactErrorHandler((error, errorInfo) => {
    if (import.meta.env.DEV) {
      console.warn('Uncaught error', error, errorInfo?.componentStack);
    }
  }),
  onCaughtError: Sentry.reactErrorHandler(),
  onRecoverableError: Sentry.reactErrorHandler((error, errorInfo) => {
    if (import.meta.env.DEV) {
      console.warn('Hydration recoverable error:', error, errorInfo?.componentStack);
    }
  }),
};

if (isPrerendered) {
  stripPrerenderedDuplicateMetadata();
  // Prerender HTML is normalized flat markup; hydrateRoot against Suspense streaming
  // output can leave a duplicate route tree in the DOM. Mount once for a single tree.
  createRoot(root, clientRootOptions).render(app);
  queueMicrotask(() => {
    removeStaleSuspenseStreamingShells();
  });
} else {
  createRoot(root, clientRootOptions).render(app);
}
