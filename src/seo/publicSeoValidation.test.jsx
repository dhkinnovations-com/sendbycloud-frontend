import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { afterEach, describe, expect, it } from 'vitest';
import { existsSync } from 'node:fs';
import { waitFor } from '@testing-library/dom';
import { JSDOM } from 'jsdom';
import { StrictMode } from 'react';
import { Provider } from 'react-redux';
import { MemoryRouter } from 'react-router-dom';
import { createRoot } from 'react-dom/client';
import { act } from 'react';
import { store } from '../store/store';
import { logOut } from '../store/authSlice';
import { baseApi } from '../app/baseApi';
import { AppContent, AppProviders } from '../App.jsx';
import {
  assertNoObsoletePublicCopy,
  countMatches,
} from '../../scripts/prerenderHtmlUtils.js';
import { removeStaleSuspenseStreamingShells } from '../shared/utils/removeStaleSuspenseStreamingShells.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const distDir = path.resolve(__dirname, '../../dist');

const HYDRATION_ROUTES = [
  {
    path: '/send-large-files',
    file: 'send-large-files.html',
    expected: { footer: 1, h1: 1, main: 1, canonical: 1, breadcrumbList: 1, faqPage: 1, description: 1, title: 1 },
  },
  {
    path: '/send-large-video-files',
    file: 'send-large-video-files.html',
    expected: { footer: 1, h1: 1, main: 1, canonical: 1, description: 1, title: 1 },
  },
  {
    path: '/secure-file-sharing',
    file: 'secure-file-sharing.html',
    expected: { footer: 1, h1: 1, main: 1, canonical: 1, description: 1, title: 1 },
  },
  {
    path: '/',
    file: 'index.html',
    expected: { footer: 0, h1: 1, main: 1 },
  },
  {
    path: '/blog/sendbycloud-vs-vimeo',
    file: 'blog/sendbycloud-vs-vimeo.html',
    expected: { footer: 1, h1: 1, main: 1, canonical: 1 },
  },
  {
    path: '/blog/sendbycloud-vs-wetransfer',
    file: 'blog/sendbycloud-vs-wetransfer.html',
    expected: { footer: 1, h1: 1, main: 1, canonical: 1 },
  },
  {
    path: '/blog/how-to-send-files-too-large-for-email',
    file: 'blog/how-to-send-files-too-large-for-email.html',
    expected: { footer: 1, h1: 1, main: 1, canonical: 1 },
  },
];

function readRouteHtml(routeFile) {
  return fs.readFileSync(path.join(distDir, routeFile), 'utf8');
}

function countInDocument(doc, key) {
  const html = doc.documentElement.outerHTML;
  return {
    title: doc.querySelectorAll('title').length,
    description: doc.querySelectorAll('meta[name="description"]').length,
    canonical: doc.querySelectorAll('link[rel="canonical"]').length,
    h1: doc.querySelectorAll('h1').length,
    footer: doc.querySelectorAll('footer').length,
    main: doc.querySelectorAll('main').length,
    jsonLd: doc.querySelectorAll('script[type="application/ld+json"]').length,
    breadcrumbList: countMatches(html, /"@type"\s*:\s*"BreadcrumbList"/g),
    faqPage: countMatches(html, /"@type"\s*:\s*"FAQPage"/g),
  }[key];
}

// These tests read prerendered HTML from dist/. They are intentionally skipped
// when dist/ does not exist (clean checkout, unit-only CI runs). Run the build
// first (npm run build && node prerender_landing_pages.js && node prerender.js)
// to enable them.
const distExists = existsSync(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../dist'));

describe.skipIf(!distExists).sequential('public SEO hydration', () => {
  /** @type {import('jsdom').JSDOM | null} */
  let activeDom = null;
  /** @type {import('react-dom/client').Root | null} */
  let activeRoot = null;

  beforeEach(() => {
    global.IntersectionObserver = class {
      observe() {}
      unobserve() {}
      disconnect() {}
    };
  });

  afterEach(async () => {
    if (activeRoot) {
      await act(async () => {
        activeRoot.unmount();
      });
      activeRoot = null;
    }
    if (activeDom) {
      activeDom.window.localStorage.clear();
      activeDom.window.sessionStorage.clear();
      activeDom.window.close();
      activeDom = null;
    }
    store.dispatch(logOut());
    store.dispatch(baseApi.util.resetApiState());
    delete global.window;
    delete global.document;
    delete global.navigator;
    delete global.HTMLElement;
    delete global.Node;
  });

  it.each(HYDRATION_ROUTES)('does not duplicate shell tags after hydration for %s', async (route) => {
    const html = readRouteHtml(route.file);
    assertNoObsoletePublicCopy(html, route.path);

    const dom = new JSDOM(html, {
      url: `https://www.sendbycloud.com${route.path}`,
      runScripts: 'outside-only',
      resources: 'usable',
    });
    activeDom = dom;

    global.window = dom.window;
    global.document = dom.window.document;
    global.navigator = dom.window.navigator;
    global.HTMLElement = dom.window.HTMLElement;
    global.Node = dom.window.Node;
    dom.window.matchMedia =
      dom.window.matchMedia ||
      (() => ({
        matches: false,
        media: '',
        addEventListener: () => {},
        removeEventListener: () => {},
      }));
    delete globalThis.__SEND_BY_CLOUD_SSR__;

    const root = dom.window.document.getElementById('root');
    expect(root).toBeTruthy();

    const before = {};
    for (const key of Object.keys(route.expected)) {
      before[key] = countInDocument(dom.window.document, key);
    }

    await act(async () => {
      activeRoot = createRoot(root);
      activeRoot.render(
        <StrictMode>
          <Provider store={store}>
            <MemoryRouter initialEntries={[route.path]}>
              <AppProviders>
                <AppContent />
              </AppProviders>
            </MemoryRouter>
          </Provider>
        </StrictMode>
      );
      removeStaleSuspenseStreamingShells();
    });

    expect(dom.window.document.querySelectorAll('div[hidden][id^="S:"]').length).toBe(0);

    expect(countMatches(html, /<div hidden id="S:\d+"/g)).toBe(0);

    await waitFor(
      () => {
        for (const [key, count] of Object.entries(route.expected)) {
          expect(countInDocument(dom.window.document, key)).toBe(count);
        }
      },
      { timeout: 5000, interval: 50 }
    );

    for (const [key, count] of Object.entries(route.expected)) {
      const after = countInDocument(dom.window.document, key);
      expect(after).toBe(count);
      expect(after).toBe(before[key]);
    }
  });
});
