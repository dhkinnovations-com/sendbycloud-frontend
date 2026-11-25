#!/usr/bin/env node
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  assertNoObsoletePublicCopy,
  assertRouteShellCounts,
  OBSOLETE_PUBLIC_COPY_PATTERNS,
} from './prerenderHtmlUtils.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const distDir = path.resolve(__dirname, '../dist');

const ROUTES = [
  {
    path: '/',
    file: 'index.html',
    expected: { footer: 0, h1: 1, title: 1, description: 1, canonical: 1, clientRenderFallback: 0 },
  },
  {
    path: '/send-large-files',
    file: 'send-large-files.html',
    expected: {
      footer: 1,
      h1: 1,
      title: 1,
      canonical: 1,
      description: 1,
      breadcrumbList: 1,
      faqPage: 1,
      clientRenderFallback: 0,
    },
  },
  {
    path: '/blog',
    file: 'blog.html',
    expected: { footer: 1, h1: 1, title: 1, canonical: 1, clientRenderFallback: 0 },
  },
  {
    path: '/blog/sendbycloud-vs-vimeo',
    file: 'blog/sendbycloud-vs-vimeo.html',
    expected: { footer: 1, h1: 1, title: 1, canonical: 1, clientRenderFallback: 0 },
    mustInclude: ['Related guides', 'Vimeo', '/video-file-sharing'],
  },
  {
    path: '/blog/sendbycloud-vs-wetransfer',
    file: 'blog/sendbycloud-vs-wetransfer.html',
    expected: { footer: 1, h1: 1, title: 1, canonical: 1, clientRenderFallback: 0 },
    mustInclude: ['Related guides', 'WeTransfer', '/send-large-files'],
  },
  {
    path: '/blog/how-to-send-files-too-large-for-email',
    file: 'blog/how-to-send-files-too-large-for-email.html',
    expected: { footer: 1, h1: 1, title: 1, canonical: 1, clientRenderFallback: 0 },
    mustInclude: ['Related guides', 'SendByCloud Team', '/authors/sendbycloud-team'],
  },
  {
    path: '/blog/how-to-send-large-videos-without-losing-quality',
    file: 'blog/how-to-send-large-videos-without-losing-quality.html',
    expected: { footer: 1, h1: 1, title: 1, canonical: 1, clientRenderFallback: 0 },
    mustInclude: ['Related guides', '/video-file-sharing'],
  },
  {
    path: '/authors/sendbycloud-team',
    file: 'authors/sendbycloud-team.html',
    expected: { footer: 1, h1: 1, title: 1, canonical: 1, description: 1, clientRenderFallback: 0 },
  },
];

function scanDistAssetsForObsoleteCopy() {
  const assetsDir = path.join(distDir, 'assets');
  if (!fs.existsSync(assetsDir)) return;

  for (const file of fs.readdirSync(assetsDir)) {
    if (!file.endsWith('.js')) continue;
    const content = fs.readFileSync(path.join(assetsDir, file), 'utf8');
    for (const pattern of OBSOLETE_PUBLIC_COPY_PATTERNS) {
      if (pattern.test(content)) {
        throw new Error(`Obsolete public copy found in dist/assets/${file} (${pattern})`);
      }
    }
  }
}

function validateRawHtml() {
  let passed = 0;
  for (const route of ROUTES) {
    const filePath = path.join(distDir, route.file);
    if (!fs.existsSync(filePath)) {
      throw new Error(`Missing prerender file: ${route.file}`);
    }
    const html = fs.readFileSync(filePath, 'utf8');
    if (route.path === '/' && html.includes('<div id="root"></div>')) {
      throw new Error('Homepage index.html is still an empty SPA shell (missing SSR prerender).');
    }
    if (route.path === '/' && html.length < 15000) {
      throw new Error(`Homepage index.html is too small (${html.length} bytes); expected full SSR markup.`);
    }
    assertNoObsoletePublicCopy(html, route.path);
    assertRouteShellCounts(html, route.path, route.expected);
    for (const snippet of route.mustInclude || []) {
      if (!html.includes(snippet)) {
        throw new Error(`${route.path} raw HTML missing "${snippet}"`);
      }
    }
    passed += 1;
    console.log(`OK raw HTML ${route.path}`);
  }
  return passed;
}

function main() {
  if (!fs.existsSync(distDir)) {
    console.error('dist/ not found. Run npm run build first.');
    process.exit(1);
  }

  scanDistAssetsForObsoleteCopy();
  const count = validateRawHtml();
  console.log(`\nSEO raw-HTML validation passed for ${count} routes.`);
  console.log('Run vitest publicSeoValidation.test.jsx for hydrated DOM checks.');
}

main();
