import React from 'react';
import { renderToString } from 'react-dom/server';
import { Helmet, HelmetProvider } from 'react-helmet-async';

export function generateHelmetMetadata(meta) {
  const helmetContext = {};
  
  renderToString(
    React.createElement(
      HelmetProvider,
      { context: helmetContext },
      React.createElement(
        Helmet,
        null,
        React.createElement('title', null, meta.title),
        React.createElement('link', { rel: 'canonical', href: meta.canonical }),
        React.createElement('meta', { name: 'robots', content: meta.noindex ? 'noindex, follow' : 'index, follow' }),
        meta.description && React.createElement('meta', { name: 'description', content: meta.description }),
        meta.description && React.createElement('meta', { property: 'og:title', content: meta.ogTitle || meta.title }),
        meta.description && React.createElement('meta', { property: 'og:description', content: meta.ogDescription || meta.description }),
        meta.description && React.createElement('meta', { property: 'og:url', content: meta.canonical }),
        meta.description && React.createElement('meta', { property: 'og:type', content: meta.ogType || 'website' }),
        meta.description && React.createElement('meta', { name: 'twitter:title', content: meta.ogTitle || meta.title }),
        meta.description && React.createElement('meta', { name: 'twitter:description', content: meta.ogDescription || meta.description }),
        meta.description && meta.ogImage && React.createElement('meta', { property: 'og:image', content: meta.ogImage }),
        meta.description && meta.ogImage && React.createElement('meta', { property: 'og:image:secure_url', content: meta.ogImage }),
        meta.description && meta.ogImage && React.createElement('meta', { property: 'og:image:type', content: meta.ogImageType || 'image/jpeg' }),
        meta.description && meta.ogImage && React.createElement('meta', { property: 'og:image:width', content: meta.ogImageWidth || '1200' }),
        meta.description && meta.ogImage && React.createElement('meta', { property: 'og:image:height', content: meta.ogImageHeight || '630' }),
        meta.description && meta.ogImage && React.createElement('meta', { name: 'twitter:card', content: 'summary_large_image' }),
        meta.description && meta.ogImage && React.createElement('meta', { name: 'twitter:image', content: meta.ogImage }),
        meta.ogType === 'article' && React.createElement('meta', { property: 'article:published_time', content: meta.publishedTime }),
        meta.ogType === 'article' && React.createElement('meta', { property: 'article:author', content: 'SendByCloud' }),
        meta.structuredData && React.createElement('script', { type: 'application/ld+json' }, JSON.stringify(meta.structuredData))
      )
    )
  );
  
  const { helmet } = helmetContext;
  return (
    helmet.title.toString() +
    helmet.meta.toString() +
    helmet.link.toString() +
    helmet.script.toString()
  );
}
