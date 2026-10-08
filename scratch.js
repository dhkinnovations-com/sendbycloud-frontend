import { createServer } from 'vite';
import React from 'react';
import { renderToString } from 'react-dom/server';
import fs from 'fs';

async function test() {
  const vite = await createServer({
    server: { middlewareMode: true },
    appType: 'custom'
  });

  const { HelmetProvider } = await vite.ssrLoadModule('react-helmet-async');
  console.log('HelmetProvider:', typeof HelmetProvider);

  const context = {};
  renderToString(React.createElement(HelmetProvider, { context }, React.createElement('div', null, 'test')));
  console.log('Context after render:', Object.keys(context));
  console.log('Context.helmet:', context.helmet ? Object.keys(context.helmet) : 'undefined');

  await vite.close();
}

test().catch(console.error);
