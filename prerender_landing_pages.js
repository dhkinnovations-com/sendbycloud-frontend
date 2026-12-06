import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer } from 'vite';
import React from 'react';
import { renderToReadableStream } from 'react-dom/server';
import { JSDOM } from 'jsdom';
import {
  assertNoObsoletePublicCopy,
  assertRouteShellCounts,
  partitionSeoTagsFromAppHtml,
  markManagedHeadTags,
} from './scripts/prerenderHtmlUtils.js';
import { LANDING_PAGE_PATHS } from './routeManifest.js';



async function renderToHtml(element) {
  const stream = await renderToReadableStream(element, {
    onError(error) {
      console.error('SSR render error:', error);
    },
  });
  await stream.allReady;
  return await new Response(stream).text();
}

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const distDir = path.resolve(__dirname, 'dist');
const indexPath = path.join(distDir, 'index.html');

function setupSsrDom() {
  globalThis.__SEND_BY_CLOUD_SSR__ = true;
  const dom = new JSDOM('<!DOCTYPE html><html><head></head><body></body></html>', {
    url: 'https://www.sendbycloud.com/',
  });
  const { window } = dom;

  global.window = window;
  global.document = window.document;
  global.HTMLElement = window.HTMLElement;
  global.Node = window.Node;
  global.localStorage = window.localStorage;
  global.requestAnimationFrame =
    window.requestAnimationFrame?.bind(window) || ((cb) => setTimeout(() => cb(Date.now()), 0));
  global.cancelAnimationFrame =
    window.cancelAnimationFrame?.bind(window) || ((id) => clearTimeout(id));

  window.matchMedia =
    window.matchMedia ||
    (() => ({
      matches: false,
      media: '',
      addEventListener: () => {},
      removeEventListener: () => {},
      addListener: () => {},
      removeListener: () => {},
      dispatchEvent: () => false,
    }));
}

const routes = [
  { path: '/', expectations: { footer: 0, clientRenderFallback: 0, suspenseHiddenShell: 0, routeLoadingFallback: 0 } },
  { path: '/about', expectations: { footer: 1, title: 1, canonical: 1, description: 1, h1: 1, main: 1, clientRenderFallback: 0 } },
  { path: '/contact', expectations: { footer: 1, title: 1, canonical: 1, description: 1, h1: 1, main: 1, clientRenderFallback: 0 } },
  { path: '/terms', expectations: { footer: 1, title: 1, canonical: 1, description: 1, h1: 1, main: 1, clientRenderFallback: 0 } },
  { path: '/privacy', expectations: { footer: 1, title: 1, canonical: 1, description: 1, h1: 1, main: 1, clientRenderFallback: 0 } },
  { path: '/acceptable-use', expectations: { footer: 1, title: 1, canonical: 1, description: 1, h1: 1, main: 1, clientRenderFallback: 0 } },
  { path: '/404-not-found', expectations: { footer: 0, h1: 1, title: 0, clientRenderFallback: 0 } },
  {
    path: '/send-large-files',
    expectations: {
      footer: 1,
      h1: 1,
      title: 1,
      canonical: 1,
      description: 1,
      breadcrumbList: 1,
      faqPage: 1,
      clientRenderFallback: 0,
      suspenseHiddenShell: 0,
      routeLoadingFallback: 0,
    },
  },
  { path: '/secure-file-sharing', expectations: { footer: 1, h1: 1, clientRenderFallback: 0 } },
  { path: '/send-large-video-files', expectations: { footer: 1, h1: 1, clientRenderFallback: 0 } },
  { path: '/file-preview', expectations: { footer: 1, h1: 1, canonical: 1, faqPage: 1, clientRenderFallback: 0 } },
  { path: '/audio-file-sharing', expectations: { footer: 1, h1: 1, clientRenderFallback: 0 } },
  { path: '/solutions', expectations: { footer: 1, h1: 1, title: 1, canonical: 1, description: 1, clientRenderFallback: 0 } },
  { path: '/file-sharing-for-video-editors', expectations: { footer: 1, h1: 1, clientRenderFallback: 0 } },
  { path: '/file-sharing-for-photographers', expectations: { footer: 1, h1: 1, clientRenderFallback: 0 } },
  { path: '/file-sharing-for-agencies', expectations: { footer: 1, h1: 1, clientRenderFallback: 0 } },
  { path: '/video-file-sharing', expectations: { footer: 1, h1: 1, clientRenderFallback: 0 } },
  { path: '/password-protected-file-sharing', expectations: { footer: 1, h1: 1, clientRenderFallback: 0 } },
  { path: '/expire-and-one-time-download', expectations: { footer: 1, h1: 1, clientRenderFallback: 0 } },
  {
    path: '/authors/sendbycloud-team',
    expectations: { footer: 1, h1: 1, title: 1, canonical: 1, description: 1, clientRenderFallback: 0 },
  },
  { path: '/blog', expectations: { footer: 1, h1: 1, clientRenderFallback: 0 } },
  {
    path: '/blog/sendbycloud-vs-vimeo',
    expectations: { footer: 1, h1: 1, clientRenderFallback: 0 },
    mustInclude: ['Related guides', '/video-file-sharing', 'Vimeo'],
  },
  {
    path: '/blog/sendbycloud-vs-wetransfer',
    expectations: { footer: 1, h1: 1, clientRenderFallback: 0 },
    mustInclude: ['Related guides', '/send-large-files', 'WeTransfer'],
  },
  {
    path: '/blog/how-to-send-files-from-phone-to-laptop',
    expectations: { footer: 1, h1: 1, clientRenderFallback: 0 },
    mustInclude: ['Related guides', '/blog/how-to-send-files-too-large-for-email', '/send-large-files'],
  },
  {
    path: '/blog/how-to-send-files-too-large-for-email',
    expectations: { footer: 1, h1: 1, clientRenderFallback: 0 },
    mustInclude: ['Related guides', '/send-large-files', '/password-protected-file-sharing'],
  },
  {
    path: '/blog/how-to-send-large-videos-without-losing-quality',
    expectations: { footer: 1, h1: 1, clientRenderFallback: 0 },
    mustInclude: ['Related guides', '/video-file-sharing', '/send-large-files'],
  },
];

async function prerender() {
  if (!fs.existsSync(indexPath)) {
    console.error('dist/index.html not found. Run vite build first.');
    process.exit(1);
  }

  setupSsrDom();

  const rawBaseHtml = fs.readFileSync(indexPath, 'utf-8');

  const vite = await createServer({
    server: { middlewareMode: true },
    appType: 'custom',
  });

  try {
    const { StaticRouter } = await vite.ssrLoadModule('react-router-dom/server');
    const { Provider } = await vite.ssrLoadModule('react-redux');
    const { store } = await vite.ssrLoadModule('./src/store/store.js');
    const { AppContent, AppProviders } = await vite.ssrLoadModule('./src/App.jsx');

    // Guard: every path in this script must exist in the canonical manifest.
    const scriptPaths = new Set(routes.map((r) => r.path));
    const manifestPaths = new Set(LANDING_PAGE_PATHS);
    for (const p of scriptPaths) {
      if (!manifestPaths.has(p)) {
        throw new Error(`Route "${p}" is in prerender_landing_pages.js but missing from routeManifest.js — add it to LANDING_PAGE_PATHS.`);
      }
    }

    for (const route of routes) {
      console.log(`Prerendering ${route.path} via SSR...`);

      const helmetContext = {};

      const componentHtml = await renderToHtml(
        React.createElement(
          Provider,
          { store },
          React.createElement(
            StaticRouter,
            { location: route.path },
            React.createElement(AppProviders, { helmetContext }, React.createElement(AppContent))
          )
        )
      );

      const { headParts, body: cleanedBodyHtml } = partitionSeoTagsFromAppHtml(componentHtml);
      const { helmet } = helmetContext;

      const helmetParts = helmet
        ? [
            helmet.title.toString(),
            helmet.priority.toString(),
            helmet.meta.toString(),
            helmet.link.toString(),
            helmet.script.toString(),
          ].filter(Boolean)
        : [];

      const headInject = markManagedHeadTags([...helmetParts, ...headParts].join('\n    '));

      let baseHtml = rawBaseHtml
        .replace(/<title[^>]*>[\s\S]*?<\/title>/gi, '')
        .replace(/<meta[^>]*property="og:title"[^>]*>\s*/gi, '')
        .replace(/<meta[^>]*property="og:description"[^>]*>\s*/gi, '')
        .replace(/<meta[^>]*property="og:url"[^>]*>\s*/gi, '')
        .replace(/<meta[^>]*name="twitter:title"[^>]*>\s*/gi, '')
        .replace(/<meta[^>]*name="twitter:description"[^>]*>\s*/gi, '')
        .replace(/<meta[^>]*name="twitter:url"[^>]*>\s*/gi, '')
        .replace(/<meta[^>]*name="description"[^>]*>\s*/gi, '')
        .replace(/<link[^>]*rel="canonical"[^>]*>\s*/gi, '')
        .replace(/<meta[^>]*name="robots"[^>]*>\s*/gi, '')
        .replace(/<script[^>]*type="application\/ld\+json"[^>]*>[\s\S]*?<\/script>\s*/gi, '');

      let html = headInject
        ? baseHtml.replace('<head>', `<head>\n    ${headInject}`)
        : baseHtml;

      html = html.replace('<div id="root"></div>', `<div id="root">${cleanedBodyHtml}</div>`);

      assertNoObsoletePublicCopy(html, route.path);
      assertRouteShellCounts(html, route.path, route.expectations);

      for (const snippet of route.mustInclude || []) {
        if (!html.includes(snippet)) {
          throw new Error(`Prerender check failed for ${route.path}: missing "${snippet}"`);
        }
      }

      let relativeRoutePath;
      if (route.path === '/') {
        relativeRoutePath = 'index.html';
      } else if (
        route.path === '/about' ||
        route.path === '/contact' ||
        route.path === '/terms' ||
        route.path === '/privacy' ||
        route.path === '/acceptable-use'
      ) {
        relativeRoutePath = `${route.path.slice(1)}/index.html`;
      } else if (route.path === '/404-not-found') {
        relativeRoutePath = 'not-found/index.html';
      } else {
        relativeRoutePath = `${route.path.slice(1)}.html`;
      }
      const filePath = path.join(distDir, relativeRoutePath);
      const routeDir = path.dirname(filePath);
      if (!fs.existsSync(routeDir)) {
        fs.mkdirSync(routeDir, { recursive: true });
      }

      fs.writeFileSync(filePath, html);
      console.log(`Pre-rendered ${route.path} -> ${relativeRoutePath}`);
    }
  } catch (e) {
    console.error('Error during SSR:', e);
    process.exit(1);
  }

  await vite.close();
  console.log('SSR prerendering complete.');
}

prerender().catch(console.error);
