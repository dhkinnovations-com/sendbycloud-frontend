import { createServer } from 'vite';
import React from 'react';
import { renderToString } from 'react-dom/server';
import fs from 'fs';

async function prerender() {
  const vite = await createServer({
    server: { middlewareMode: true },
    appType: 'custom'
  });

  try {
    const { HelmetProvider, HelmetData } = await vite.ssrLoadModule('react-helmet-async');
    const { StaticRouter } = await vite.ssrLoadModule('react-router-dom/server');
    const { default: BlogIndex } = await vite.ssrLoadModule('./src/features/info/pages/blog/BlogIndex.jsx');
    
    const helmetData = new HelmetData({});
    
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
    
    const { helmet } = helmetData.context;
    console.log('HTML Length:', html.length);
    console.log('Title:', helmet.title.toString());
  } catch (e) {
    console.error(e);
  }
  
  await vite.close();
}

prerender();
