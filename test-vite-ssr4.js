import { createServer } from 'vite';
import React from 'react';
import { renderToString } from 'react-dom/server';

async function prerender() {
  const vite = await createServer({
    server: { middlewareMode: true },
    appType: 'custom'
  });

  try {
    const { HelmetProvider, HelmetData } = await vite.ssrLoadModule('react-helmet-async');
    const { StaticRouter } = await vite.ssrLoadModule('react-router-dom/server');
    const { default: BlogIndex } = await vite.ssrLoadModule('./src/features/info/pages/blog/BlogIndex.jsx');
    
    // We create HelmetData context using the Vite-loaded version
    const helmetContext = {};
    const helmetData = new HelmetData(helmetContext);
    
    const html = renderToString(
      React.createElement(
        HelmetProvider,
        { context: helmetData.context },
        React.createElement(
          StaticRouter,
          { location: '/blog' },
          React.createElement(BlogIndex)
        )
      )
    );
    
    console.log('HTML Length:', html.length);
    console.log('Context Keys:', Object.keys(helmetData.context));
    if (helmetData.context.helmet) {
      console.log('Title:', helmetData.context.helmet.title.toString());
      console.log('Meta:', helmetData.context.helmet.meta.toString());
    }
  } catch (e) {
    console.error(e);
  }
  
  await vite.close();
}

prerender();
