import { SITE_ORIGIN, buildBlogPostingJsonLd } from './blogShared';

export function formatBlogPublishedLabel(isoDate) {
  if (!isoDate) return '';
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

export function formatBlogPublishedDate(isoDate) {
  if (!isoDate) return '';
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return '';
  return date.toISOString().slice(0, 10);
}

export function buildDynamicBlogSeoMeta(post) {
  if (!post?.slug) return null;

  const canonical = `${SITE_ORIGIN}/blog/${post.slug}`;
  const title = (post.metaTitle || `${post.title} | SendByCloud`).trim();
  const description = (post.metaDescription || post.summary || '').trim();
  const publishedDate = formatBlogPublishedDate(post.publishedAt);
  const modifiedDate = formatBlogPublishedDate(post.updatedAt || post.publishedAt);
  const shareImage =
    (post.ogImageUrl || post.featuredImage?.src || '').trim() ||
    `${SITE_ORIGIN}/assets/social/sendbycloud-blog-social-1200x630-light.png`;

  return {
    title,
    description,
    canonical,
    robots: 'index, follow',
    ogTitle: title,
    ogType: 'article',
    ogImage: shareImage,
    ogImageAlt: post.featuredImage?.alt || post.title,
    publishedTime: publishedDate || undefined,
    modifiedTime: modifiedDate || publishedDate || undefined,
    structuredData: [
      buildBlogPostingJsonLd({
        headline: post.title,
        metaDescription: description,
        canonical,
        shareImageUrl: shareImage,
        datePublished: publishedDate || undefined,
        dateModified: modifiedDate || publishedDate || undefined,
      }),
      {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: SITE_ORIGIN },
          { '@type': 'ListItem', position: 2, name: 'Blog', item: `${SITE_ORIGIN}/blog` },
          { '@type': 'ListItem', position: 3, name: post.title, item: canonical },
        ],
      },
    ],
  };
}