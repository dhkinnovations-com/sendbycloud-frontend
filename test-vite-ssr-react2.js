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
    
    console.log(Object.keys(helmetContext));
    if (helmetContext.helmet) {
       console.log('Title:', helmetContext.helmet.title.toString());
    } else {
       console.log('No helmet in context!');
    }
  } catch (e) {
    console.error(e);
  }
  
  await vite.close();
}

testSsr();
