import {
  SITE_ORIGIN,
  BLOG_PUBLISHED_DATE,
  buildBlogPostingJsonLd,
  blogCollectionJsonLd,
} from './blogShared.js';
import {
  BLOG_INDEX_SOCIAL,
  BLOG_IMAGE_FILES_TOO_LARGE,
  BLOG_IMAGE_LARGE_VIDEOS,
} from './blogImages.js';

const RH = 'data-rh';

/** Explicit approved social images — never derive from route slug. */
export const APPROVED_BLOG_SOCIAL_IMAGES = {
  index: `${SITE_ORIGIN}/assets/social/blog-index-og-new.png`,
  filesTooLarge: `${SITE_ORIGIN}/assets/social/send-files-too-large-for-email-social-1200x630-light.png`,
  largeVideos: `${SITE_ORIGIN}/assets/social/send-large-videos-without-losing-quality-social-1200x630-light.png`,
};

function shareImageMeta(image) {
  return {
    ogImage: image.socialOgUrl,
    ogImageAlt: image.socialOgAlt,
    ogImageType: 'image/png',
    ogImageWidth: String(image.socialWidth),
    ogImageHeight: String(image.socialHeight),
  };
}

const BLOG_INDEX_DESCRIPTION =
  'Practical guides for sending large files, sharing videos, protecting delivery links and delivering creative work online.';

export const BLOG_INDEX_SEO = {
  title: 'File Sharing Guides & Resources | SendByCloud',
  description: BLOG_INDEX_DESCRIPTION,
  canonical: `${SITE_ORIGIN}/blog`,
  robots: 'index, follow',
  ogTitle: 'File Sharing Guides & Resources | SendByCloud',
  ogType: 'website',
  ...shareImageMeta(BLOG_INDEX_SOCIAL),
  structuredData: {
    ...blogCollectionJsonLd,
    description: BLOG_INDEX_DESCRIPTION,
  },
};

const FILES_ARTICLE_DESCRIPTION =
  'Learn how to send files too large for email using a secure delivery link with previews, password protection, expiry and activity tracking.';

export const BLOG_ARTICLE_FILES_SEO = {
  title: 'How to Send Files Too Large for Email | SendByCloud',
  description: FILES_ARTICLE_DESCRIPTION,
  canonical: `${SITE_ORIGIN}/blog/how-to-send-files-too-large-for-email`,
  robots: 'index, follow',
  ogTitle: 'How to Send Files Too Large for Email | SendByCloud',
  ogType: 'article',
  publishedTime: BLOG_PUBLISHED_DATE,
  modifiedTime: '2026-10-08',
  ...shareImageMeta(BLOG_IMAGE_FILES_TOO_LARGE),
  structuredData: [
    buildBlogPostingJsonLd({
      headline: 'How to Send Files Too Large for Email',
      metaDescription: FILES_ARTICLE_DESCRIPTION,
      canonical: `${SITE_ORIGIN}/blog/how-to-send-files-too-large-for-email`,
      shareImageUrl: APPROVED_BLOG_SOCIAL_IMAGES.filesTooLarge,
      dateModified: '2026-10-08',
    }),
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: SITE_ORIGIN },
        { '@type': 'ListItem', position: 2, name: 'Blog', item: `${SITE_ORIGIN}/blog` },
        { '@type': 'ListItem', position: 3, name: 'How to Send Files Too Large for Email', item: `${SITE_ORIGIN}/blog/how-to-send-files-too-large-for-email` },
      ],
    },
  ],
};

const VIDEOS_ARTICLE_DESCRIPTION =
  'Learn how to share large video files while preserving the original quality and giving recipients a convenient browser preview.';

export const BLOG_ARTICLE_VIDEOS_SEO = {
  title: 'How to Send Large Videos Without Losing Quality | SendByCloud',
  description: VIDEOS_ARTICLE_DESCRIPTION,
  canonical: `${SITE_ORIGIN}/blog/how-to-send-large-videos-without-losing-quality`,
  robots: 'index, follow',
  ogTitle: 'How to Send Large Videos Without Losing Quality | SendByCloud',
  ogType: 'article',
  publishedTime: BLOG_PUBLISHED_DATE,
  modifiedTime: '2026-10-08',
  ...shareImageMeta(BLOG_IMAGE_LARGE_VIDEOS),
  structuredData: [
    buildBlogPostingJsonLd({
      headline: 'How to Send Large Videos Without Losing Quality',
      metaDescription: VIDEOS_ARTICLE_DESCRIPTION,
      canonical: `${SITE_ORIGIN}/blog/how-to-send-large-videos-without-losing-quality`,
      shareImageUrl: APPROVED_BLOG_SOCIAL_IMAGES.largeVideos,
      dateModified: '2026-10-08',
    }),
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: SITE_ORIGIN },
        { '@type': 'ListItem', position: 2, name: 'Blog', item: `${SITE_ORIGIN}/blog` },
        { '@type': 'ListItem', position: 3, name: 'How to Send Large Videos Without Losing Quality', item: `${SITE_ORIGIN}/blog/how-to-send-large-videos-without-losing-quality` },
      ],
    },
  ],
};

export const BLOG_SEO_BY_PATH = {
  '/blog': BLOG_INDEX_SEO,
  '/blog/how-to-send-files-too-large-for-email': BLOG_ARTICLE_FILES_SEO,
  '/blog/how-to-send-large-videos-without-losing-quality': BLOG_ARTICLE_VIDEOS_SEO,
};

export function getBlogSeoForPathname(pathname) {
  const path = pathname.replace(/\/$/, '') || '/';
  return BLOG_SEO_BY_PATH[path] ?? null;
}

function isManagedMetaName(name) {
  return name === 'description' || name === 'robots' || name.startsWith('twitter:');
}

function isManagedMetaProperty(property) {
  return property.startsWith('og:') || property.startsWith('article:');
}

/** Keep exactly one route title in place (used before React hydrates). */
export function ensureBlogDocumentTitle(meta) {
  if (typeof document === 'undefined' || !meta?.title) return;

  const titles = [...document.querySelectorAll('head title')];
  const keeper = titles[0] || document.createElement('title');
  keeper.setAttribute(RH, 'true');
  keeper.textContent = meta.title;
  if (!keeper.parentNode) {
    document.head.prepend(keeper);
  }
  titles.forEach((node) => {
    if (node !== keeper) node.remove();
  });
  document.title = meta.title;
}

function clearManagedSeoTagsExceptTitle(root = document) {
  root.querySelectorAll('link[rel="canonical"]').forEach((node) => node.remove());
  root.querySelectorAll('meta[name]').forEach((node) => {
    const name = node.getAttribute('name') || '';
    if (isManagedMetaName(name)) node.remove();
  });
  root.querySelectorAll('meta[property]').forEach((node) => {
    const property = node.getAttribute('property') || '';
    if (isManagedMetaProperty(property)) node.remove();
  });
  root.querySelectorAll('script[type="application/ld+json"]').forEach((node) => node.remove());
}

/** Remove route SEO tags anywhere in the document (head or body). */
export function clearManagedSeoTags(root = document) {
  root.querySelectorAll('title').forEach((node) => node.remove());
  root.querySelectorAll('link[rel="canonical"]').forEach((node) => node.remove());
  root.querySelectorAll('meta[name]').forEach((node) => {
    const name = node.getAttribute('name') || '';
    if (isManagedMetaName(name)) node.remove();
  });
  root.querySelectorAll('meta[property]').forEach((node) => {
    const property = node.getAttribute('property') || '';
    if (isManagedMetaProperty(property)) node.remove();
  });
  root.querySelectorAll('script[type="application/ld+json"]').forEach((node) => node.remove());
}

function appendMeta(head, attr, key, content) {
  if (content == null || content === '') return;
  const meta = document.createElement('meta');
  meta.setAttribute(attr, key);
  meta.setAttribute('content', String(content));
  meta.setAttribute(RH, 'true');
  head.appendChild(meta);
}

/**
 * Single client-side metadata writer: replaces the full managed SEO set.
 * Prerender uses the same meta objects via generateHelmetMetadata.
 */
export function applyBlogHead(meta) {
  if (typeof document === 'undefined' || !meta) return;

  ensureBlogDocumentTitle(meta);
  clearManagedSeoTagsExceptTitle(document);

  const head = document.head;
  const ogTitle = meta.ogTitle || meta.title;
  const socialDescription = meta.description;

  const canonical = document.createElement('link');
  canonical.setAttribute('rel', 'canonical');
  canonical.setAttribute('href', meta.canonical);
  canonical.setAttribute(RH, 'true');
  head.appendChild(canonical);

  appendMeta(head, 'name', 'description', meta.description);
  appendMeta(head, 'name', 'robots', meta.robots || 'index, follow');

  appendMeta(head, 'property', 'og:title', ogTitle);
  appendMeta(head, 'property', 'og:description', socialDescription);
  appendMeta(head, 'property', 'og:type', meta.ogType || 'website');
  appendMeta(head, 'property', 'og:url', meta.canonical);

  if (meta.ogImage) {
    appendMeta(head, 'property', 'og:image', meta.ogImage);
    appendMeta(head, 'property', 'og:image:secure_url', meta.ogImage);
    appendMeta(head, 'property', 'og:image:type', meta.ogImageType || 'image/png');
    appendMeta(head, 'property', 'og:image:width', meta.ogImageWidth || '1200');
    appendMeta(head, 'property', 'og:image:height', meta.ogImageHeight || '630');
    appendMeta(head, 'property', 'og:image:alt', meta.ogImageAlt);
    appendMeta(head, 'name', 'twitter:card', 'summary_large_image');
    appendMeta(head, 'name', 'twitter:image', meta.ogImage);
  }

  appendMeta(head, 'name', 'twitter:title', ogTitle);
  appendMeta(head, 'name', 'twitter:description', socialDescription);

  if (meta.ogType === 'article') {
    appendMeta(head, 'property', 'article:published_time', meta.publishedTime);
    appendMeta(head, 'property', 'article:modified_time', meta.modifiedTime);
    appendMeta(head, 'property', 'article:author', 'SendByCloud');
  }

  if (meta.structuredData) {
    const schemas = Array.isArray(meta.structuredData) ? meta.structuredData : [meta.structuredData];
    schemas.forEach((schema) => {
      const script = document.createElement('script');
      script.setAttribute('type', 'application/ld+json');
      script.setAttribute(RH, 'true');
      script.textContent = JSON.stringify(schema);
      head.appendChild(script);
    });
  }
}

export function countBlogSeoTags() {
  const count = (selector) => document.querySelectorAll(selector).length;
  const ogImageCount = [...document.querySelectorAll('meta[property="og:image"]')].filter(
    (el) => el.getAttribute('property') === 'og:image'
  ).length;
  return {
    title: count('title'),
    canonical: count('link[rel="canonical"]'),
    description: count('meta[name="description"]'),
    robots: count('meta[name="robots"]'),
    ogTitle: count('meta[property="og:title"]'),
    ogDescription: count('meta[property="og:description"]'),
    ogType: count('meta[property="og:type"]'),
    ogUrl: count('meta[property="og:url"]'),
    ogImage: ogImageCount,
    ogImageType: count('meta[property="og:image:type"]'),
    ogImageWidth: count('meta[property="og:image:width"]'),
    ogImageHeight: count('meta[property="og:image:height"]'),
    twitterCard: count('meta[name="twitter:card"]'),
    twitterTitle: count('meta[name="twitter:title"]'),
    twitterDescription: count('meta[name="twitter:description"]'),
    twitterImage: count('meta[name="twitter:image"]'),
    jsonLd: count('script[type="application/ld+json"]'),
  };
}
