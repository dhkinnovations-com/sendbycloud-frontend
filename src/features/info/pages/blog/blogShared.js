/** Actual live publication date — update dateModified only on material content changes. */
export const BLOG_PUBLISHED_DATE = '2026-10-04';

export const BLOG_PUBLISHED_LABEL = 'October 4, 2026';

export const SITE_ORIGIN = 'https://www.sendbycloud.com';

export const OG_IMAGE = `${SITE_ORIGIN}/og-image.jpg`;

export const publisherOrganization = {
  '@type': 'Organization',
  name: 'SendByCloud',
  url: SITE_ORIGIN,
  logo: {
    '@type': 'ImageObject',
    url: `${SITE_ORIGIN}/sbc-logo-dark1.svg`,
  },
};

export const authorTeam = {
  '@type': 'Person',
  name: 'SendByCloud Team',
  url: `${SITE_ORIGIN}/authors/sendbycloud-team`
};

export function buildBlogPostingJsonLd(article) {
  const base = {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: article.headline,
    description: article.metaDescription,
    datePublished: BLOG_PUBLISHED_DATE,
    author: authorTeam,
    publisher: publisherOrganization,
    mainEntityOfPage: {
      '@type': 'WebPage',
      '@id': article.canonical,
    },
    image: article.shareImageUrl || OG_IMAGE,
  };
  if (article.dateModified) {
    base.dateModified = article.dateModified;
  }
  return base;
}

export const blogCollectionJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'CollectionPage',
  name: 'File Sharing Guides & Resources',
  description:
    'Practical guides for sending large files, sharing videos, protecting delivery links and delivering creative work online.',
  url: `${SITE_ORIGIN}/blog`,
  publisher: publisherOrganization,
};

export const blogIndexArticles = [
  {
    slug: 'how-to-send-files-too-large-for-email',
    category: 'Large file sharing',
    title: 'How to Send Files Too Large for Email',
    summary:
      'A practical way to deliver large project files through a secure link, with browser previews and access controls.',
    readingTime: '8 min read',
  },
  {
    slug: 'how-to-send-large-videos-without-losing-quality',
    category: 'Video delivery',
    title: 'How to Send Large Videos Without Losing Quality',
    summary:
      'Deliver the original video file while giving recipients a convenient browser preview before they download it.',
    readingTime: '9 min read',
  },
];
