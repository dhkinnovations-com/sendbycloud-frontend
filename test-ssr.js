import fs from 'fs';
import { fileURLToPath } from 'url';
import path from 'path';
import { createServer } from 'vite';
import React from 'react';
import { renderToString } from 'react-dom/server';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

async function run() {
  const vite = await createServer({
    server: { middlewareMode: true },
    appType: 'custom'
  });
  try {
    const { StaticRouter } = await vite.ssrLoadModule('react-router-dom/server');
    const { ThemeProvider } = await vite.ssrLoadModule('./src/shared/context/ThemeContext.jsx');
    const module = await vite.ssrLoadModule('./src/features/info/pages/SendLargeFiles.jsx');
    const Component = module.default;

    const componentHtml = renderToString(
      React.createElement(
        ThemeProvider,
        null,
        React.createElement(
          StaticRouter,
          { location: '/send-large-files' },
          React.createElement(Component)
        )
      )
    );

    console.log("FAQ schema count in componentHtml:", (componentHtml.match(/FAQPage/g) || []).length);
    console.log("BreadcrumbList count in componentHtml:", (componentHtml.match(/BreadcrumbList/g) || []).length);
  } catch(e) {
    console.error(e);
  }

  await vite.close();
}
run();
