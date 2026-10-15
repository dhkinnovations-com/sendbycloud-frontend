import React from 'react';
import { renderToString } from 'react-dom/server';
import { StaticRouter } from 'react-router-dom/server';
import Footer from './src/shared/components/Footer.jsx';
import { BlogRelatedGuides } from './src/features/info/pages/blog/blogComponents.jsx';
import fs from 'fs';

const footerHtml = renderToString(
  React.createElement(StaticRouter, null, React.createElement(Footer))
);

const relatedHtml = renderToString(
  React.createElement(StaticRouter, null, React.createElement(BlogRelatedGuides, {
    links: [
        { label: 'How to send large files', to: '/send-large-files' },
        { label: 'Password-protected file sharing', to: '/password-protected-file-sharing' },
        { label: 'Expiring and one-time downloads', to: '/expire-and-one-time-download' }
    ]
  }))
);

fs.writeFileSync('footer-static.html', footerHtml);
fs.writeFileSync('related-static.html', relatedHtml);
console.log('done');
