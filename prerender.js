import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { buildRouteTitleTag, generateHelmetMetadata } from './generateHelmetMetadata.js';
import {
  getBlogIndexHtml,
  getBlogArticleFilesHtml,
  getBlogArticleVideosHtml,
} from './blogPrerenderHtml.js';
import {
  BLOG_INDEX_SEO,
  BLOG_ARTICLE_FILES_SEO,
  BLOG_ARTICLE_VIDEOS_SEO,
  BLOG_ARTICLE_PHONE_TO_LAPTOP_SEO,
  BLOG_ARTICLE_VS_WETRANSFER_SEO,
  BLOG_ARTICLE_VS_VIMEO_SEO,
} from './src/features/info/pages/blog/blogMetadata.js';
import { BLOG_PATHS } from './routeManifest.js';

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
    meta: BLOG_INDEX_SEO,
  },
  {
    path: '/blog/sendbycloud-vs-vimeo',
    meta: BLOG_ARTICLE_VS_VIMEO_SEO,
  },
  {
    path: '/blog/sendbycloud-vs-wetransfer',
    meta: BLOG_ARTICLE_VS_WETRANSFER_SEO,
  },
  {
    path: '/blog/how-to-send-files-from-phone-to-laptop',
    meta: BLOG_ARTICLE_PHONE_TO_LAPTOP_SEO,
  },
  {
    path: '/blog/how-to-send-files-too-large-for-email',
    meta: BLOG_ARTICLE_FILES_SEO,
  },
  {
    path: '/blog/how-to-send-large-videos-without-losing-quality',
    meta: BLOG_ARTICLE_VIDEOS_SEO,
  },
];

function decodeHtmlEntities(value) {
  return String(value ?? '')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, '<');
}

function assertPrerenderTitle(html, meta, route) {
  const titleMatches = [...html.matchAll(/<title[^>]*>([\s\S]*?)<\/title>/gi)];
  if (titleMatches.length !== 1) {
    console.error(`Prerender title check failed for ${route}: count=${titleMatches.length} (expected 1)`);
    process.exit(1);
  }

  const titleText = decodeHtmlEntities(titleMatches[0][1]).trim();
  if (titleText !== meta.title) {
    console.error(
      `Prerender title mismatch for ${route}.\n  expected: ${meta.title}\n  found: ${titleText}`
    );
    process.exit(1);
  }

  if (titleText === 'SendByCloud') {
    console.error(`Prerender title for ${route} must not be the generic SendByCloud fallback.`);
    process.exit(1);
  }
}

function assertSingleSeoTags(html, route, expectedJsonLdCount = 1) {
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
    const expected = key === 'jsonLd' ? expectedJsonLdCount : 1;
    if (count !== expected) {
      console.error(`Prerender SEO check failed for ${route}: ${key} count=${count} (expected ${expected})`);
      process.exit(1);
    }
  }
}

// Guard: every path in this script must exist in the canonical manifest.
const scriptBlogPaths = new Set(routes.map((r) => r.path));
const manifestBlogPaths = new Set(BLOG_PATHS);
for (const p of scriptBlogPaths) {
  if (!manifestBlogPaths.has(p)) {
    console.error(`Route "${p}" is in prerender.js but missing from routeManifest.js BLOG_PATHS — add it.`);
    process.exit(1);
  }
}

for (const { path: route, meta } of routes) {
  const relativeRoutePath = route === '/' ? 'index.html' : `${route.slice(1)}.html`;
  const filePath = path.join(distDir, relativeRoutePath);

  if (!fs.existsSync(filePath)) {
    console.error(`Prerender failed: ${filePath} does not exist. Ensure prerender_landing_pages.js runs first.`);
    process.exit(1);
  }

  const rawBaseHtml = fs.readFileSync(filePath, 'utf-8');

  const titleTag = buildRouteTitleTag(meta);
  const headInjectWithoutTitle = generateHelmetMetadata(meta)
    .split('\n')
    .filter((line) => !line.includes('<title'))
    .join('\n')
    .trim();

  const baseHtml = rawBaseHtml
    .replace(/<title[^>]*>[\s\S]*?<\/title>/gi, '')
    .replace(/<meta[^>]*property="og:[^>]*>\s*/gi, '')
    .replace(/<meta[^>]*name="twitter:[^>]*>\s*/gi, '')
    .replace(/<meta[^>]*name="description"[^>]*>\s*/gi, '')
    .replace(/<link[^>]*rel="canonical"[^>]*>\s*/gi, '')
    .replace(/<meta[^>]*name="robots"[^>]*>\s*/gi, '')
    .replace(/<script[^>]*type="application\/ld\+json"[^>]*>[\s\S]*?<\/script>\s*/gi, '')
    .replace(/<meta[^>]*property="article:[^>]*>\s*/gi, '');

  const headBlock = headInjectWithoutTitle ? `${titleTag}\n    ${headInjectWithoutTitle}` : titleTag;
  let html = baseHtml.replace('<head>', `<head>\n    ${headBlock}`);

  if (html.includes('/assets/social/how-to-send-')) {
    console.error(`Invalid social image URL written for ${route}`);
    process.exit(1);
  }

  assertPrerenderTitle(html, meta, route);
  assertSingleSeoTags(html, route, Array.isArray(meta.structuredData) ? meta.structuredData.length : 1);

  fs.writeFileSync(filePath, html);
  console.log(`Injected SEO for ${route} -> ${relativeRoutePath}`);
}

console.log('Static prerendering complete.');
