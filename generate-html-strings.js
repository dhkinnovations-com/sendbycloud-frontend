import { createServer } from 'vite';
import React from 'react';
import { renderToString } from 'react-dom/server';
import fs from 'fs';
import path from 'path';

global.localStorage = {
  getItem: () => null,
  setItem: () => {},
  removeItem: () => {},
};

global.window = {
  matchMedia: () => ({ matches: false }),
};

async function generateHtmlFiles() {
  const vite = await createServer({
    server: { middlewareMode: true },
    appType: 'custom'
  });

  try {
    const { HelmetProvider } = await vite.ssrLoadModule('react-helmet-async');
    const { StaticRouter } = await vite.ssrLoadModule('react-router-dom/server');
    const { ThemeProvider } = await vite.ssrLoadModule('./src/shared/context/ThemeContext.jsx');
    
    // Blog Index
    const { default: BlogIndex } = await vite.ssrLoadModule('./src/features/info/pages/blog/BlogIndex.jsx');
    const indexHtml = renderToString(
      React.createElement(
        HelmetProvider,
        null,
        React.createElement(
          ThemeProvider,
          null,
          React.createElement(
            StaticRouter,
            { location: '/blog' },
            React.createElement(BlogIndex)
          )
        )
      )
    );
    
    // Blog Article (Files)
    const { default: BlogArticleFiles } = await vite.ssrLoadModule('./src/features/info/pages/blog/articles/HowToSendFilesTooLargeForEmail.jsx');
    const filesHtml = renderToString(
      React.createElement(
        HelmetProvider,
        null,
        React.createElement(
          ThemeProvider,
          null,
          React.createElement(
            StaticRouter,
            { location: '/blog/how-to-send-files-too-large-for-email' },
            React.createElement(BlogArticleFiles)
          )
        )
      )
    );

    // Blog Article (Videos)
    const { default: BlogArticleVideos } = await vite.ssrLoadModule('./src/features/info/pages/blog/articles/HowToSendLargeVideosWithoutLosingQuality.jsx');
    const videosHtml = renderToString(
      React.createElement(
        HelmetProvider,
        null,
        React.createElement(
          ThemeProvider,
          null,
          React.createElement(
            StaticRouter,
            { location: '/blog/how-to-send-large-videos-without-losing-quality' },
            React.createElement(BlogArticleVideos)
          )
        )
      )
    );

    const outContent = `
export const getBlogIndexHtml = () => \`${indexHtml}\`;
export const getBlogArticleFilesHtml = () => \`${filesHtml}\`;
export const getBlogArticleVideosHtml = () => \`${videosHtml}\`;

export const BLOG_PUBLISHED_DATE = '2026-10-04';
export const BLOG_PUBLISHED_LABEL = 'October 4, 2026';
export const KNOWN_BLOG_SLUGS = new Set([
  'how-to-send-files-too-large-for-email',
  'how-to-send-large-videos-without-losing-quality',
]);
`;
    fs.writeFileSync('blogPrerenderHtml.js', outContent);
    console.log('Successfully generated blogPrerenderHtml.js');

  } catch (e) {
    console.error(e);
  }
  
  await vite.close();
}

generateHtmlFiles();
