import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { generateHelmetMetadata } from './generateHelmetMetadata.js';
import {
  getBlogIndexHtml,
  getBlogArticleFilesHtml,
  getBlogArticleVideosHtml,
} from './blogPrerenderHtml.js';
import {
  BLOG_INDEX_SEO,
  BLOG_ARTICLE_FILES_SEO,
  BLOG_ARTICLE_VIDEOS_SEO,
} from './src/features/info/pages/blog/blogMetadata.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const distDir = path.resolve(__dirname, 'dist');
const indexPath = path.join(distDir, 'index.html');

if (!fs.existsSync(indexPath)) {
  console.error('dist/index.html not found. Run vite build first.');
  process.exit(1);
}

const rawBaseHtml = fs.readFileSync(indexPath, 'utf-8');

const routes = [
  {
    path: '/blog',
    componentHtml: getBlogIndexHtml(),
    meta: BLOG_INDEX_SEO,
  },
  {
    path: '/blog/how-to-send-files-too-large-for-email',
    componentHtml: getBlogArticleFilesHtml(),
    meta: BLOG_ARTICLE_FILES_SEO,
  },
  {
    path: '/blog/how-to-send-large-videos-without-losing-quality',
    componentHtml: getBlogArticleVideosHtml(),
    meta: BLOG_ARTICLE_VIDEOS_SEO,
  },
];

function decodeHtmlEntities(value) {
  return String(value ?? '')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, '<');
}

function assertRouteTitle(html, route, expectedTitle) {
  const matches = html.match(/<title\b[^>]*>([\s\S]*?)<\/title>/gi) || [];
  if (matches.length !== 1) {
    console.error(`Prerender title check failed for ${route}: title count=${matches.length} (expected 1)`);
    process.exit(1);
  }
  const inner = matches[0].replace(/<\/?title\b[^>]*>/gi, '').trim();
  const actualTitle = decodeHtmlEntities(inner);
  if (actualTitle !== expectedTitle) {
    console.error(
      `Prerender title check failed for ${route}: got "${actualTitle}" (expected "${expectedTitle}")`
    );
    process.exit(1);
  }
}

function assertSingleSeoTags(html, route) {
  const patterns = {
    title: /<title\b/gi,
    canonical: /<link[^>]*rel="canonical"/gi,
    description: /<meta[^>]*name="description"/gi,
    robots: /<meta[^>]*name="robots"/gi,
    ogTitle: /<meta[^>]*property="og:title"/gi,
    ogDescription: /<meta[^>]*property="og:description"/gi,
    ogType: /<meta[^>]*property="og:type"/gi,
    ogUrl: /<meta[^>]*property="og:url"/gi,
    ogImage: /<meta[^>]*property="og:image"(?![:\w])/gi,
    ogImageType: /<meta[^>]*property="og:image:type"/gi,
    ogImageWidth: /<meta[^>]*property="og:image:width"/gi,
    ogImageHeight: /<meta[^>]*property="og:image:height"/gi,
    twitterCard: /<meta[^>]*name="twitter:card"/gi,
    twitterTitle: /<meta[^>]*name="twitter:title"/gi,
    twitterDescription: /<meta[^>]*name="twitter:description"/gi,
    twitterImage: /<meta[^>]*name="twitter:image"/gi,
    jsonLd: /<script[^>]*type="application\/ld\+json"/gi,
  };

  for (const [key, re] of Object.entries(patterns)) {
    const count = (html.match(re) || []).length;
    if (count !== 1) {
      console.error(`Prerender SEO check failed for ${route}: ${key} count=${count} (expected 1)`);
      process.exit(1);
    }
  }
}

for (const { path: route, componentHtml, meta } of routes) {
  const baseHtml = rawBaseHtml
    .replace(/<title[^>]*>.*?<\/title>/i, '')
    .replace(/<meta[^>]*property="og:[^>]*>\s*/gi, '')
    .replace(/<meta[^>]*name="twitter:[^>]*>\s*/gi, '')
    .replace(/<meta[^>]*name="description"[^>]*>\s*/gi, '')
    .replace(/<link[^>]*rel="canonical"[^>]*>\s*/gi, '')
    .replace(/<meta[^>]*name="robots"[^>]*>\s*/gi, '')
    .replace(/<script[^>]*type="application\/ld\+json"[^>]*>[\s\S]*?<\/script>\s*/gi, '')
    .replace(/<meta[^>]*property="article:[^>]*>\s*/gi, '');

  const headInject = generateHelmetMetadata(meta);
  let html = baseHtml.replace('<head>', '<head>\n    ' + headInject);
  html = html.replace('<div id="root"></div>', `<div id="root">${componentHtml}</div>`);

  if (html.includes('/assets/social/how-to-send-')) {
    console.error(`Invalid social image URL written for ${route}`);
    process.exit(1);
  }

  assertRouteTitle(html, route, meta.title);
  assertSingleSeoTags(html, route);

  const routePath = route === '/' ? '/index.html' : `${route}.html`;
  const filePath = path.join(distDir, routePath);

  const routeDir = path.dirname(filePath);
  if (!fs.existsSync(routeDir)) {
    fs.mkdirSync(routeDir, { recursive: true });
  }

  fs.writeFileSync(filePath, html);
  console.log(`Pre-rendered ${route} -> ${routePath}`);
}

console.log('Static prerendering complete.');
