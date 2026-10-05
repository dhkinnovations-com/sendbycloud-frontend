import { createServer } from 'vite';
import React from 'react';
import { renderToString } from 'react-dom/server';

async function testSsr() {
  const vite = await createServer({
    server: { middlewareMode: true },
    appType: 'custom'
  });

  try {
    const { HelmetProvider } = await vite.ssrLoadModule('react-helmet-async');
    const { StaticRouter } = await vite.ssrLoadModule('react-router-dom/server');
    const { default: BlogIndex } = await vite.ssrLoadModule('./src/features/info/pages/blog/BlogIndex.jsx');
    
    const helmetContext = {};
    const html = renderToString(
      React.createElement(
        HelmetProvider,
        { context: helmetContext },
        React.createElement(
          StaticRouter,
          { location: '/blog' },
          React.createElement(BlogIndex)
        )
      )
    );
    
    const { helmet } = helmetContext;
    console.log('--- HEAD ---');
    console.log(helmet.title.toString());
    console.log(helmet.meta.toString());
    console.log(helmet.link.toString());
    console.log(helmet.script.toString());
    console.log('--- BODY ---');
    console.log(html.substring(0, 200) + '...');
  } catch (e) {
    console.error(e);
  }
  
  await vite.close();
}

testSsr();
