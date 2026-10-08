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

const routes = [
  { path: '/send-large-files', file: './src/features/info/pages/SendLargeFiles.jsx' },
  { path: '/secure-file-sharing', file: './src/features/info/pages/SecureFileSharing.jsx' },
  { path: '/send-large-video-files', file: './src/features/info/pages/SendLargeVideoFiles.jsx' },
  { path: '/audio-file-sharing', file: './src/features/info/pages/AudioFileSharing.jsx' },
  { path: '/file-sharing-for-video-editors', file: './src/features/info/pages/VideoEditors.jsx' },
  { path: '/file-sharing-for-photographers', file: './src/features/info/pages/Photographers.jsx' },
  { path: '/file-sharing-for-agencies', file: './src/features/info/pages/Agencies.jsx' },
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
    const { StaticRouter } = await vite.ssrLoadModule('react-router-dom/server');
    const { ThemeProvider } = await vite.ssrLoadModule('./src/shared/context/ThemeContext.jsx');

    for (const route of routes) {
      console.log(`Prerendering ${route.path} via SSR...`);
      const module = await vite.ssrLoadModule(route.file);
      const Component = module.default;
      
      const componentHtml = renderToString(
        React.createElement(
          ThemeProvider,
          null,
          React.createElement(
            StaticRouter,
            { location: route.path },
            React.createElement(Component)
          )
        )
      );

      // Extract SEO tags directly from the JSX source file to bypass react-helmet-async SSR context bugs
      const componentSrc = fs.readFileSync(route.file, 'utf-8');
      const helmetMatch = componentSrc.match(/<Helmet>([\s\S]*?)<\/Helmet>/);
      let headInject = '';
      
      if (helmetMatch) {
        headInject = helmetMatch[1].replace(/\{JSON\.stringify\(([\s\S]*?)\)\}/g, (match, p1) => {
           try {
              return JSON.stringify(eval('(' + p1 + ')'));
           } catch(e) {
              return '';
           }
        });
        
        // Add data-rh="true" to prevent client hydration duplication
        headInject = headInject
          .replace(/<title>/gi, '<title data-rh="true">')
          .replace(/<meta\s/gi, '<meta data-rh="true" ')
          .replace(/<link\s/gi, '<link data-rh="true" ')
          .replace(/<script\s/gi, '<script data-rh="true" ');
      }
      
      let baseHtml = rawBaseHtml
        .replace(/<title[^>]*>[\s\S]*?<\/title>/gi, '')
        .replace(/<meta[^>]*property="og:[^>]*>\s*/gi, '')
        .replace(/<meta[^>]*name="twitter:[^>]*>\s*/gi, '')
        .replace(/<meta[^>]*name="description"[^>]*>\s*/gi, '')
        .replace(/<link[^>]*rel="canonical"[^>]*>\s*/gi, '')
        .replace(/<meta[^>]*name="robots"[^>]*>\s*/gi, '')
        .replace(/<script[^>]*type="application\/ld\+json"[^>]*>[\s\S]*?<\/script>\s*/gi, '');
      
      const headBlock = `${headInject}`;
      let html = baseHtml.replace('<head>', `<head>\n    ${headBlock}`);
      
      const cleanComponentHtml = componentHtml
        .replace(/<title[^>]*>[\s\S]*?<\/title>/gi, '')
        .replace(/<script[^>]*type="application\/ld\+json"[^>]*>[\s\S]*?<\/script>/gi, '')
        .replace(/<meta[^>]*\/?>/gi, '')
        .replace(/<link[^>]*\/?>/gi, '');

      html = html.replace('<div id="root"></div>', `<div id="root">${cleanComponentHtml}</div>`);
      
      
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
