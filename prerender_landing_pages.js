import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer } from 'vite';
import React from 'react';
import { renderToString } from 'react-dom/server';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const distDir = path.resolve(__dirname, 'dist');
const indexPath = path.join(distDir, 'index.html');

global.localStorage = { getItem: () => null, setItem: () => {}, removeItem: () => {} };
global.window = { 
  matchMedia: () => ({ matches: false }), 
  scrollTo: () => {}, 
  plausible: () => {},
  addEventListener: () => {},
  removeEventListener: () => {}
};
global.document = {
  createElement: () => ({}),
  addEventListener: () => {},
  removeEventListener: () => {}
};

const routes = [
  { path: '/send-large-files', file: './src/features/info/pages/SendLargeFiles.jsx' },
  { path: '/secure-file-sharing', file: './src/features/info/pages/SecureFileSharing.jsx' },
  { path: '/send-large-video-files', file: './src/features/info/pages/SendLargeVideoFiles.jsx' },
  { path: '/audio-file-sharing', file: './src/features/info/pages/AudioFileSharing.jsx' },
  { path: '/file-sharing-for-video-editors', file: './src/features/info/pages/FileSharingForVideoEditors.jsx' },
  { path: '/file-sharing-for-photographers', file: './src/features/info/pages/FileSharingForPhotographers.jsx' },
  { path: '/file-sharing-for-agencies', file: './src/features/info/pages/FileSharingForAgencies.jsx' },
  { path: '/video-file-sharing', file: './src/features/info/pages/VideoFileSharing.jsx' },
  { path: '/password-protected-file-sharing', file: './src/features/info/pages/PasswordProtectedFileSharing.jsx' },
  { path: '/expire-and-one-time-download', file: './src/features/info/pages/ExpireAndOneTimeDownload.jsx' }
];

async function prerender() {
  if (!fs.existsSync(indexPath)) {
    console.error('dist/index.html not found. Run vite build first.');
    process.exit(1);
  }

  const rawBaseHtml = fs.readFileSync(indexPath, 'utf-8');
  
  const vite = await createServer({
    server: { middlewareMode: true },
    appType: 'custom'
  });

  try {
    const { HelmetProvider } = await vite.ssrLoadModule('react-helmet-async');
    const { StaticRouter } = await vite.ssrLoadModule('react-router-dom/server');
    const { ThemeProvider } = await vite.ssrLoadModule('./src/shared/context/ThemeContext.jsx');

    for (const route of routes) {
      console.log(`Prerendering ${route.path} via SSR...`);
      const module = await vite.ssrLoadModule(route.file);
      const Component = module.default;
      
      const helmetContext = {};
      const componentHtml = renderToString(
        React.createElement(
          HelmetProvider,
          { context: helmetContext },
          React.createElement(
            ThemeProvider,
            null,
            React.createElement(
              StaticRouter,
              { location: route.path },
              React.createElement(Component)
            )
          )
        )
      );

      const { helmet } = helmetContext;
      
      const titleTag = helmet.title.toString();
      const metaTags = helmet.meta.toString();
      const linkTags = helmet.link.toString();
      const scriptTags = helmet.script.toString();
      
      let baseHtml = rawBaseHtml
        .replace(/<title[^>]*>[\s\S]*?<\/title>/gi, '')
        .replace(/<meta[^>]*property="og:[^>]*>\s*/gi, '')
        .replace(/<meta[^>]*name="twitter:[^>]*>\s*/gi, '')
        .replace(/<meta[^>]*name="description"[^>]*>\s*/gi, '')
        .replace(/<link[^>]*rel="canonical"[^>]*>\s*/gi, '')
        .replace(/<meta[^>]*name="robots"[^>]*>\s*/gi, '')
        .replace(/<script[^>]*type="application\/ld\+json"[^>]*>[\s\S]*?<\/script>\s*/gi, '');
      
      const headBlock = `${titleTag}\n    ${metaTags}\n    ${linkTags}\n    ${scriptTags}`;
      let html = baseHtml.replace('<head>', `<head>\n    ${headBlock}`);
      
      html = html.replace('<div id="root"></div>', `<div id="root">${componentHtml}</div>`);
      
      
      const relativeRoutePath = `${route.path.slice(1)}.html`;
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
