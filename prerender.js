import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { generateHelmetMetadata } from './generateHelmetMetadata.js';
import {
  getBlogIndexHtml,
  getBlogArticleFilesHtml,
  getBlogArticleVideosHtml,
  KNOWN_BLOG_SLUGS,
  BLOG_PUBLISHED_DATE,
} from './blogPrerenderHtml.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const distDir = path.resolve(__dirname, 'dist');
const indexPath = path.join(distDir, 'index.html');

if (!fs.existsSync(indexPath)) {
  console.error('dist/index.html not found. Run vite build first.');
  process.exit(1);
}

const rawBaseHtml = fs.readFileSync(indexPath, 'utf-8');

function buildOgImageTags(slug) {
  const isIndex = slug === 'blog-index';
  return {
    ogImage: isIndex
      ? 'https://www.sendbycloud.com/assets/social/sendbycloud-blog-social-1200x630-light.png'
      : `https://www.sendbycloud.com/assets/social/${slug}-social-1200x630-light.png`,
    ogImageType: 'image/png',
    ogImageWidth: '1200',
    ogImageHeight: '630',
  };
}

const routes = [
  {
    path: '/blog',
    componentHtml: getBlogIndexHtml(),
    meta: {
      title: 'File Sharing Guides & Resources | SendByCloud',
      canonical: 'https://www.sendbycloud.com/blog',
      description: 'Useful, straightforward guides for delivering large files, protecting access and giving every project a more professional handoff.',
      ogTitle: 'File Sharing Guides & Resources | SendByCloud',
      ogDescription: 'Useful, straightforward guides for delivering large files, protecting access and giving every project a more professional handoff.',
      ogType: 'website',
      ...buildOgImageTags('blog-index'),
    },
  },
  {
    path: '/blog/how-to-send-files-too-large-for-email',
    componentHtml: getBlogArticleFilesHtml(),
    meta: {
      title: 'How to Send Files Too Large for Email | SendByCloud',
      canonical: 'https://www.sendbycloud.com/blog/how-to-send-files-too-large-for-email',
      description: 'Learn how to send files too large for email using a secure delivery link with previews, password protection, expiry and activity tracking.',
      ogTitle: 'How to Send Files Too Large for Email | SendByCloud',
      ogDescription: 'Learn how to send files too large for email using a secure delivery link with previews, password protection, expiry and activity tracking.',
      ogType: 'article',
      publishedTime: BLOG_PUBLISHED_DATE,
      ...buildOgImageTags('how-to-send-files-too-large-for-email'),
      structuredData: {
        "@context": "https://schema.org",
        "@type": "BlogPosting",
        "headline": "How to Send Files Too Large for Email",
        "description": "Learn how to send files too large for email using a secure delivery link with previews, password protection, expiry and activity tracking.",
        "image": "https://www.sendbycloud.com/assets/social/how-to-send-files-too-large-for-email-social-1200x630-light.png",
        "datePublished": "2026-10-04",
        "author": {
          "@type": "Organization",
          "name": "SendByCloud",
          "url": "https://www.sendbycloud.com"
        },
        "publisher": {
          "@type": "Organization",
          "name": "SendByCloud",
          "url": "https://www.sendbycloud.com"
        }
      }
    },
  },
  {
    path: '/blog/how-to-send-large-videos-without-losing-quality',
    componentHtml: getBlogArticleVideosHtml(),
    meta: {
      title: 'How to Send Large Videos Without Losing Quality | SendByCloud',
      canonical: 'https://www.sendbycloud.com/blog/how-to-send-large-videos-without-losing-quality',
      description: 'Deliver the original video file while giving your client or collaborator a convenient browser preview before downloading.',
      ogTitle: 'How to Send Large Videos Without Losing Quality | SendByCloud',
      ogDescription: 'Deliver the original video file while giving your client or collaborator a convenient browser preview before downloading.',
      ogType: 'article',
      publishedTime: BLOG_PUBLISHED_DATE,
      ...buildOgImageTags('how-to-send-large-videos-without-losing-quality'),
      structuredData: {
        "@context": "https://schema.org",
        "@type": "BlogPosting",
        "headline": "How to Send Large Videos Without Losing Quality",
        "description": "Deliver the original video file while giving your client or collaborator a convenient browser preview before downloading.",
        "image": "https://www.sendbycloud.com/assets/social/how-to-send-large-videos-without-losing-quality-social-1200x630-light.png",
        "datePublished": "2026-10-04",
        "author": {
          "@type": "Organization",
          "name": "SendByCloud",
          "url": "https://www.sendbycloud.com"
        },
        "publisher": {
          "@type": "Organization",
          "name": "SendByCloud",
          "url": "https://www.sendbycloud.com"
        }
      }
    },
  },
];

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
