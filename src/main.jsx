import { StrictMode } from 'react'
import { createRoot, hydrateRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { Provider } from 'react-redux'
import { PersistGate } from 'redux-persist/integration/react'
import { store, persistor } from './store/store'
import './index.css'
import { AppContent, AppProviders } from './App.jsx'
import { ensureBlogDocumentTitle, getBlogSeoForPathname } from './features/info/pages/blog/blogMetadata.js'

const prerenderedBlogMeta = getBlogSeoForPathname(window.location.pathname)
if (prerenderedBlogMeta) {
  ensureBlogDocumentTitle(prerenderedBlogMeta)
}

const root = document.getElementById('root');
const isPrerendered =
  root.hasChildNodes() &&
  !root.querySelector('template[data-msg*="Switched to client rendering"]');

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
        <PersistGate loading={null} persistor={persistor}>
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
  hydrateRoot(root, app)
} else {
  createRoot(root).render(app)
}
