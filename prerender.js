import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  getBlogIndexHtml,
  getBlogArticleFilesHtml,
  getBlogArticleVideosHtml,
  BLOG_PUBLISHED_DATE,
} from './blogPrerenderHtml.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const distDir = path.resolve(__dirname, 'dist');
const indexPath = path.join(distDir, 'index.html');

if (!fs.existsSync(indexPath)) {
  console.error("No dist/index.html found. Did you run build first?");
  process.exit(1);
}

const baseHtml = fs.readFileSync(indexPath, 'utf-8');

const OG_IMAGE = 'https://www.sendbycloud.com/og-image.jpg';

const buildOgImageTags = (imageUrl, { width = 1200, height = 630, type = 'image/jpeg' } = {}) => `
    <meta data-rh="true" property="og:site_name" content="SendByCloud" />
    <meta data-rh="true" property="og:image" content="${imageUrl}" />
    <meta data-rh="true" property="og:image:secure_url" content="${imageUrl}" />
    <meta data-rh="true" property="og:image:type" content="${type}" />
    <meta data-rh="true" property="og:image:width" content="${width}" />
    <meta data-rh="true" property="og:image:height" content="${height}" />
    <meta data-rh="true" name="twitter:card" content="summary_large_image" />
    <meta data-rh="true" name="twitter:image" content="${imageUrl}" />`;

const ogImageTags = buildOgImageTags(OG_IMAGE);

const BLOG_OG = {
  index: 'https://www.sendbycloud.com/assets/social/sendbycloud-blog-social-1200x630.webp',
  files: 'https://www.sendbycloud.com/assets/social/send-files-too-large-for-email-social-1200x630.webp',
  videos: 'https://www.sendbycloud.com/assets/social/send-large-videos-without-losing-quality-social-1200x630.webp',
};

const routes = {
  '/': {
    title: 'SendByCloud – Secure File Sharing & Large File Transfer Platform',
    description: 'Upload, transfer, and share large files securely with SendByCloud. Get secure delivery links, browser previews, and access controls for your files.',
    canonical: 'https://www.sendbycloud.com/',
    isHome: true,
    html: ''
  },
  '/about': {
    title: 'About Us | SendByCloud',
    description: 'Learn more about SendByCloud and our secure file transfer platform.',
    canonical: 'https://www.sendbycloud.com/about',
    html: ''
  },
  '/send-large-files': {
    title: 'Send Large Files Online Securely | SendByCloud',
    description: 'Send large files and videos online with secure share links. Add password protection, expiry and download controls with SendByCloud.',
    canonical: 'https://www.sendbycloud.com/send-large-files',
    html: ''
  },
  '/contact': {
    title: 'Contact Us | SendByCloud',
    description: 'Get in touch with the SendByCloud team.',
    canonical: 'https://www.sendbycloud.com/contact',
    html: ''
  },
  '/terms': {
    title: 'Terms of Service | SendByCloud',
    description: 'SendByCloud Terms of Service.',
    canonical: 'https://www.sendbycloud.com/terms',
    html: ''
  },
  '/privacy': {
    title: 'Privacy Policy | SendByCloud',
    description: 'SendByCloud Privacy Policy.',
    canonical: 'https://www.sendbycloud.com/privacy',
    html: ''
  },
  '/acceptable-use': {
    title: 'Acceptable Use Policy | SendByCloud',
    description: 'SendByCloud Acceptable Use Policy.',
    canonical: 'https://www.sendbycloud.com/acceptable-use',
    html: ''
  },
  '/cookie-policy': {
    title: 'Cookie Policy | SendByCloud',
    description: 'SendByCloud Cookie Policy.',
    canonical: 'https://www.sendbycloud.com/cookie-policy',
    noindex: true,
    html: ''
  },
  // Authentication Routes
  '/login': {
    title: 'Sign In - SendByCloud',
    description: '',
    canonical: 'https://www.sendbycloud.com/login',
    noindex: true,
    isAuth: true,
    html: ''
  },
  '/register': {
    title: 'Sign Up - SendByCloud',
    description: '',
    canonical: 'https://www.sendbycloud.com/register',
    noindex: true,
    isAuth: true,
    html: ''
  },
  '/forgot-password': {
    title: 'Forgot Password - SendByCloud',
    description: '',
    canonical: 'https://www.sendbycloud.com/forgot-password',
    noindex: true,
    isAuth: true,
    html: ''
  },
  '/secure-file-sharing': {
    title: 'Secure File Sharing with Access Controls | SendByCloud',
    description: 'Share files with password protection, link expiry, one-time downloads and automatic removal options. Keep delivery activity visible with SendByCloud.',
    canonical: 'https://www.sendbycloud.com/secure-file-sharing',
    html: ''
  },
  '/not-found': {
    title: 'Page Not Found - SendByCloud',
    description: 'This page could not be found on SendByCloud.',
    canonical: 'https://www.sendbycloud.com/not-found',
    noindex: true,
    html: ''
  },
  '/send-large-video-files': {
    title: 'Send Large Video Files Online | SendByCloud',
    description: 'Send large videos through professional delivery links. Let recipients preview before downloading, add access controls and track delivery activity.',
    canonical: 'https://www.sendbycloud.com/send-large-video-files',
    html: ''
  },
  '/audio-file-sharing': {
    title: 'Audio File Sharing with Online Preview | SendByCloud',
    description: 'Share audio files through a professional delivery link. Let recipients listen before downloading, add access controls and keep activity visible.',
    canonical: 'https://www.sendbycloud.com/audio-file-sharing',
    html: ''
  },
  '/file-sharing-for-video-editors': {
    title: 'File Sharing for Video Editors | SendByCloud',
    description: 'Deliver video projects to clients with browser preview, secure delivery controls, multiple-file links and visible recipient activity.',
    canonical: 'https://www.sendbycloud.com/file-sharing-for-video-editors',
    html: ''
  },
  '/file-sharing-for-photographers': {
    title: 'File Sharing for Photographers | SendByCloud',
    description: 'Deliver high-resolution photos and project files through clean share links with image preview, access controls and delivery tracking.',
    canonical: 'https://www.sendbycloud.com/file-sharing-for-photographers',
    html: ''
  },
  '/file-sharing-for-agencies': {
    title: 'File Sharing for Agencies | SendByCloud',
    description: 'Deliver files and assets to clients with browser preview, secure delivery controls, multiple-file links and visible recipient activity.',
    canonical: 'https://www.sendbycloud.com/file-sharing-for-agencies',
    html: ''
  },
  '/blog': {
    title: 'File Sharing Guides & Resources | SendByCloud',
    description: 'Practical guides for sending large files, sharing videos, protecting delivery links and delivering creative work online.',
    canonical: 'https://www.sendbycloud.com/blog',
    html: getBlogIndexHtml(),
    ogImage: BLOG_OG.index,
    ogImageWidth: 1200,
    ogImageHeight: 630,
    ogImageType: 'image/webp',
    structuredData: {
      '@context': 'https://schema.org',
      '@type': 'CollectionPage',
      name: 'File Sharing Guides & Resources',
      description:
        'Practical guides for sending large files, sharing videos, protecting delivery links and delivering creative work online.',
      url: 'https://www.sendbycloud.com/blog',
      publisher: {
        '@type': 'Organization',
        name: 'SendByCloud',
        url: 'https://www.sendbycloud.com/',
        logo: 'https://www.sendbycloud.com/sbc-logo-dark1.svg',
      },
    },
  },
  '/blog/how-to-send-files-too-large-for-email': {
    title: 'How to Send Files Too Large for Email | SendByCloud',
    description:
      'Learn how to send files too large for email using a secure delivery link with previews, password protection, expiry and activity tracking.',
    canonical: 'https://www.sendbycloud.com/blog/how-to-send-files-too-large-for-email',
    ogTitle: 'How to Send Files Too Large for Email',
    ogDescription: 'A practical guide to sharing large files through a secure delivery link.',
    ogType: 'article',
    ogImage: BLOG_OG.files,
    ogImageWidth: 1200,
    ogImageHeight: 630,
    ogImageType: 'image/webp',
    html: getBlogArticleFilesHtml(),
    structuredData: {
      '@context': 'https://schema.org',
      '@type': 'BlogPosting',
      headline: 'How to Send Files Too Large for Email',
      description:
        'Learn how to send files too large for email using a secure delivery link with previews, password protection, expiry and activity tracking.',
      datePublished: BLOG_PUBLISHED_DATE,
      author: {
        '@type': 'Organization',
        name: 'SendByCloud',
        url: 'https://www.sendbycloud.com/',
      },
      publisher: {
        '@type': 'Organization',
        name: 'SendByCloud',
        url: 'https://www.sendbycloud.com/',
        logo: {
          '@type': 'ImageObject',
          url: 'https://www.sendbycloud.com/sbc-logo-dark1.svg',
        },
      },
      mainEntityOfPage: {
        '@type': 'WebPage',
        '@id': 'https://www.sendbycloud.com/blog/how-to-send-files-too-large-for-email',
      },
      image: BLOG_OG.files,
    },
  },
  '/blog/how-to-send-large-videos-without-losing-quality': {
    title: 'How to Send Large Videos Without Losing Quality | SendByCloud',
    description:
      'Learn how to share large video files while preserving the original quality and giving recipients a convenient browser preview.',
    canonical: 'https://www.sendbycloud.com/blog/how-to-send-large-videos-without-losing-quality',
    ogTitle: 'How to Send Large Videos Without Losing Quality',
    ogDescription: 'Deliver the original video file with a convenient browser preview.',
    ogType: 'article',
    ogImage: BLOG_OG.videos,
    ogImageWidth: 1200,
    ogImageHeight: 630,
    ogImageType: 'image/webp',
    html: getBlogArticleVideosHtml(),
    structuredData: {
      '@context': 'https://schema.org',
      '@type': 'BlogPosting',
      headline: 'How to Send Large Videos Without Losing Quality',
      description:
        'Learn how to share large video files while preserving the original quality and giving recipients a convenient browser preview.',
      datePublished: BLOG_PUBLISHED_DATE,
      author: {
        '@type': 'Organization',
        name: 'SendByCloud',
        url: 'https://www.sendbycloud.com/',
      },
      publisher: {
        '@type': 'Organization',
        name: 'SendByCloud',
        url: 'https://www.sendbycloud.com/',
        logo: {
          '@type': 'ImageObject',
          url: 'https://www.sendbycloud.com/sbc-logo-dark1.svg',
        },
      },
      mainEntityOfPage: {
        '@type': 'WebPage',
        '@id': 'https://www.sendbycloud.com/blog/how-to-send-large-videos-without-losing-quality',
      },
      image: BLOG_OG.videos,
    },
  },
};

async function prerender() {
  console.log("Starting static SEO injection...");

  for (const [route, meta] of Object.entries(routes)) {
    console.log(`Processing route: ${route}`);
    
    // Create base head block
    let headInject = `
    <title data-rh="true">${meta.title}</title>
    <link data-rh="true" rel="canonical" href="${meta.canonical}" />
    ${meta.noindex ? '<meta data-rh="true" name="robots" content="noindex, follow" />' : '<meta data-rh="true" name="robots" content="index, follow" />'}`;

    // Add description and social tags if they exist (auth routes might not have them)
    if (meta.description) {
      const ogTitle = meta.ogTitle || meta.title;
      const ogDescription = meta.ogDescription || meta.description;
      const ogType = meta.ogType || 'website';
      const routeOgImageTags = meta.ogImage
        ? buildOgImageTags(meta.ogImage, {
            width: meta.ogImageWidth || 1200,
            height: meta.ogImageHeight || 630,
            type: meta.ogImageType || 'image/jpeg',
          })
        : ogImageTags;
      headInject += `
    <meta data-rh="true" name="description" content="${meta.description}" />
    <meta data-rh="true" property="og:title" content="${ogTitle}" />
    <meta data-rh="true" property="og:description" content="${ogDescription}" />
    <meta data-rh="true" property="og:url" content="${meta.canonical}" />
    <meta data-rh="true" property="og:type" content="${ogType}" />
    <meta data-rh="true" name="twitter:title" content="${ogTitle}" />
    <meta data-rh="true" name="twitter:description" content="${ogDescription}" />${routeOgImageTags}`;
      if (ogType === 'article') {
        headInject += `
    <meta data-rh="true" property="article:published_time" content="${BLOG_PUBLISHED_DATE}" />
    <meta data-rh="true" property="article:author" content="SendByCloud" />`;
      }
    }

    if (meta.structuredData) {
      headInject += `
    <script data-rh="true" type="application/ld+json">${JSON.stringify(meta.structuredData)}</script>`;
    }

    // Add structured data for homepage only
    if (meta.isHome) {
      headInject += `
    <script data-rh="true" type="application/ld+json">
    {
      "@context": "https://schema.org",
      "@graph": [
          {
              "@type": "WebSite",
              "@id": "https://www.sendbycloud.com/#website",
              "url": "https://www.sendbycloud.com/",
              "name": "SendByCloud",
              "description": "${meta.description}"
          },
          {
              "@type": "Organization",
              "@id": "https://www.sendbycloud.com/#organization",
              "name": "SendByCloud",
              "url": "https://www.sendbycloud.com/",
              "logo": "https://www.sendbycloud.com/sbc-logo-dark1.svg"
          }
      ]
    }
    </script>`;
    }

    // Replace the default title with our comprehensive head injection
    let html = baseHtml.replace('<title>SendByCloud</title>', headInject);

    if (meta.ogImage) {
      html = html.replace(/<meta property="og:image" content="https:\/\/www\.sendbycloud\.com\/og-image\.jpg"[^>]*>\s*/gi, '');
      html = html.replace(/<meta property="og:image:secure_url" content="https:\/\/www\.sendbycloud\.com\/og-image\.jpg"[^>]*>\s*/gi, '');
      html = html.replace(/<meta property="og:image:type" content="image\/jpeg"[^>]*>\s*/gi, '');
      html = html.replace(/<meta name="twitter:image" content="https:\/\/www\.sendbycloud\.com\/og-image\.jpg"[^>]*>\s*/gi, '');
    }
    
    // Strip out default generic tags from index.html if we are injecting auth routes 
    // to ensure NO homepage metadata remains. The regex removes the hardcoded tags in index.html
    if (meta.isAuth) {
      html = html.replace(/<meta name="description" content="[^"]*"\s*\/?>/g, '');
      html = html.replace(/<meta property="og:(title|description|url|image)[^>]*>/gi, '');
      html = html.replace(/<meta name="twitter:(title|description|image)[^>]*>/gi, '');
    }

    // Inject genuine semantic visible HTML content into <div id="root">
    html = html.replace(
      '<div id="root"></div>',
      `<div id="root">${meta.html}</div>`
    );

    // Determine output path
    let routePath;
    if (route === '/') routePath = '/index.html';
    else routePath = `${route}/index.html`;
    
    const filePath = path.join(distDir, routePath);
    const dirPath = path.dirname(filePath);
    
    // Create directory if not exists
    if (!fs.existsSync(dirPath)) {
      fs.mkdirSync(dirPath, { recursive: true });
    }
    
    fs.writeFileSync(filePath, html);
    console.log(`Saved ${filePath}`);
  }

  const legacy404 = path.join(distDir, '404.html');
  if (fs.existsSync(legacy404)) {
    fs.unlinkSync(legacy404);
    console.log('Removed legacy dist/404.html');
  }
  const legacy404Dir = path.join(distDir, '404');
  if (fs.existsSync(legacy404Dir)) {
    fs.rmSync(legacy404Dir, { recursive: true, force: true });
    console.log('Removed legacy dist/404/ (Vercel was using it for all unknown URLs).');
  }

  console.log('Static SEO injection completed successfully.');
}

prerender().catch(err => {
  console.error('Prerendering failed:', err);
  process.exit(1);
});
