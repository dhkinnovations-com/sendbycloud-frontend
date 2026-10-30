import { StrictMode } from 'react'
import { createRoot, hydrateRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { Provider } from 'react-redux'
import { PersistGate } from 'redux-persist/integration/react'
import { store, persistor } from './store/store'
import './index.css'
import { AppContent, AppProviders } from './App.jsx'
import { ensureBlogDocumentTitle, getBlogSeoForPathname } from './features/info/pages/blog/blogMetadata.js'
import { stripPrerenderedDuplicateMetadata } from './shared/utils/stripPrerenderedDuplicateMetadata.js'

const prerenderedBlogMeta = getBlogSeoForPathname(window.location.pathname)
if (prerenderedBlogMeta) {
  ensureBlogDocumentTitle(prerenderedBlogMeta)
}

const root = document.getElementById('root');
const isPrerendered =
  root.hasChildNodes() &&
  !root.querySelector('template[data-msg*="Switched to client rendering"]');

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

// SEO routes are emitted as complete HTML during the production build. Hydrate
// that markup instead of replacing it, so crawlers and visitors see the same
// route-specific document before and after JavaScript starts.
if (isPrerendered) {
  stripPrerenderedDuplicateMetadata();
  hydrateRoot(root, app, {
    // Avoid console.error here — Lighthouse Best Practices flags logged errors.
    onRecoverableError(error) {
      if (import.meta.env.DEV) {
        console.warn('Hydration recoverable error:', error);
      }
    },
  });
} else {
  createRoot(root).render(app);
}
