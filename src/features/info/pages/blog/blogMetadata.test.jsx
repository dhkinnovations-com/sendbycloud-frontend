import { render } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it } from 'vitest';
import { generateHelmetMetadata } from '../../../../../generateHelmetMetadata.js';
import BlogSeo from './BlogSeo';
import BlogRouteSeo from './BlogRouteSeo';
import {
  APPROVED_BLOG_SOCIAL_IMAGES,
  applyBlogHead,
  BLOG_ARTICLE_FILES_SEO,
  BLOG_ARTICLE_VIDEOS_SEO,
  BLOG_ARTICLE_PHONE_TO_LAPTOP_SEO,
  BLOG_ARTICLE_VS_WETRANSFER_SEO,
  BLOG_ARTICLE_VS_VIMEO_SEO,
  BLOG_INDEX_SEO,
  countBlogSeoTags,
  clearManagedSeoTags,
  ensureBlogDocumentTitle,
} from './blogMetadata';

const INVALID_IMAGES = {
  files:
    'https://www.sendbycloud.com/assets/social/how-to-send-files-too-large-for-email-social-1200x630-light.png',
  videos:
    'https://www.sendbycloud.com/assets/social/how-to-send-large-videos-without-losing-quality-social-1200x630-light.png',
};

function requiredSeoCounts(meta) {
  const jsonLd = meta?.structuredData
    ? (Array.isArray(meta.structuredData) ? meta.structuredData.length : 1)
    : 1;
  return {
    title: 1,
    canonical: 1,
    description: 1,
    robots: 1,
    ogTitle: 1,
    ogDescription: 1,
    ogType: 1,
    ogUrl: 1,
    ogImage: 1,
    ogImageType: 1,
    ogImageWidth: 1,
    ogImageHeight: 1,
    twitterCard: 1,
    twitterTitle: 1,
    twitterDescription: 1,
    twitterImage: 1,
    jsonLd,
  };
}

afterEach(() => {
  clearManagedSeoTags(document);
  document.head.innerHTML = '';
});

describe('blog SEO source of truth', () => {
  it('uses only explicit approved light PNG social images', () => {
    expect(BLOG_INDEX_SEO.ogImage).toBe(APPROVED_BLOG_SOCIAL_IMAGES.index);
    expect(BLOG_ARTICLE_FILES_SEO.ogImage).toBe(APPROVED_BLOG_SOCIAL_IMAGES.filesTooLarge);
    expect(BLOG_ARTICLE_VIDEOS_SEO.ogImage).toBe(APPROVED_BLOG_SOCIAL_IMAGES.largeVideos);
    expect(BLOG_ARTICLE_PHONE_TO_LAPTOP_SEO.ogImage).toBe(APPROVED_BLOG_SOCIAL_IMAGES.phoneToLaptop);
    expect(BLOG_ARTICLE_VS_WETRANSFER_SEO.ogImage).toBe(APPROVED_BLOG_SOCIAL_IMAGES.vsWetransfer);
    expect(BLOG_ARTICLE_VS_VIMEO_SEO.ogImage).toBe(APPROVED_BLOG_SOCIAL_IMAGES.vsVimeo);
    expect(BLOG_ARTICLE_FILES_SEO.structuredData[0].image).toBe(APPROVED_BLOG_SOCIAL_IMAGES.filesTooLarge);
    expect(BLOG_ARTICLE_VIDEOS_SEO.structuredData[0].image).toBe(APPROVED_BLOG_SOCIAL_IMAGES.largeVideos);
    expect(BLOG_ARTICLE_PHONE_TO_LAPTOP_SEO.structuredData[0].image).toBe(APPROVED_BLOG_SOCIAL_IMAGES.phoneToLaptop);
    expect(BLOG_ARTICLE_VS_WETRANSFER_SEO.structuredData[0].image).toBe(APPROVED_BLOG_SOCIAL_IMAGES.vsWetransfer);
    expect(BLOG_ARTICLE_VS_VIMEO_SEO.structuredData[0].image).toBe(APPROVED_BLOG_SOCIAL_IMAGES.vsVimeo);

    for (const meta of [BLOG_INDEX_SEO, BLOG_ARTICLE_FILES_SEO, BLOG_ARTICLE_VIDEOS_SEO, BLOG_ARTICLE_PHONE_TO_LAPTOP_SEO, BLOG_ARTICLE_VS_WETRANSFER_SEO, BLOG_ARTICLE_VS_VIMEO_SEO]) {
      expect(meta.ogImage).toMatch(/-light\.png$/);
      expect(meta.ogImage).not.toMatch(/blog-index-og-new/);
      const serialized = `${generateHelmetMetadata(meta)}\n${JSON.stringify(meta)}`;
      expect(serialized).not.toMatch(/\/assets\/social\/how-to-send-/);
      expect(serialized).not.toMatch(/og-image\.jpg/);
    }
  });

  it('uses one description string for meta and Open Graph', () => {
    for (const meta of [BLOG_INDEX_SEO, BLOG_ARTICLE_FILES_SEO, BLOG_ARTICLE_VIDEOS_SEO, BLOG_ARTICLE_PHONE_TO_LAPTOP_SEO, BLOG_ARTICLE_VS_WETRANSFER_SEO, BLOG_ARTICLE_VS_VIMEO_SEO]) {
      const headHtml = generateHelmetMetadata(meta);
      const descMatches = headHtml.match(/name="description" content="([^"]*)"/);
      const ogDescMatches = headHtml.match(/property="og:description" content="([^"]*)"/);
      expect(descMatches[1]).toBe(meta.description);
      expect(ogDescMatches[1]).toBe(meta.description);
    }
  });
});

describe('applyBlogHead', () => {
  it.each([
    ['index', BLOG_INDEX_SEO, APPROVED_BLOG_SOCIAL_IMAGES.index, APPROVED_BLOG_SOCIAL_IMAGES.index],
    ['files article', BLOG_ARTICLE_FILES_SEO, APPROVED_BLOG_SOCIAL_IMAGES.filesTooLarge, INVALID_IMAGES.files],
    ['videos article', BLOG_ARTICLE_VIDEOS_SEO, APPROVED_BLOG_SOCIAL_IMAGES.largeVideos, INVALID_IMAGES.videos],
  ])('replaces stale SSG + client duplicates for %s', (_label, meta, imageUrl, invalidImageUrl) => {
    document.head.innerHTML = generateHelmetMetadata({
      ...meta,
      description: 'Stale prerender description that must not remain.',
      ogImage: invalidImageUrl,
      structuredData: Array.isArray(meta.structuredData)
        ? [{ ...meta.structuredData[0], image: invalidImageUrl }, ...meta.structuredData.slice(1)]
        : { ...meta.structuredData, image: invalidImageUrl },
    });
    document.head.insertAdjacentHTML(
      'beforeend',
      generateHelmetMetadata(meta) +
        `<meta property="og:image" content="${invalidImageUrl}" />
         <meta name="description" content="Second client description" />`
    );

    applyBlogHead(meta);

    expect(countBlogSeoTags()).toEqual(requiredSeoCounts(meta));
    expect(document.querySelector('meta[name="description"]').getAttribute('content')).toBe(meta.description);
    expect(document.querySelector('meta[property="og:description"]').getAttribute('content')).toBe(meta.description);
    expect(document.querySelector('meta[property="og:image"]').getAttribute('content')).toBe(imageUrl);
    expect(document.querySelector('meta[name="twitter:image"]').getAttribute('content')).toBe(imageUrl);
    expect(document.documentElement.innerHTML).not.toContain('/assets/social/how-to-send-');
  });
});

describe('ensureBlogDocumentTitle', () => {
  it('replaces the generic SendByCloud fallback before hydration', () => {
    document.head.innerHTML = '<title>SendByCloud</title>';
    ensureBlogDocumentTitle(BLOG_INDEX_SEO);
    expect(document.querySelectorAll('title')).toHaveLength(1);
    expect(document.title).toBe(BLOG_INDEX_SEO.title);
    expect(document.querySelector('title').textContent).toBe(BLOG_INDEX_SEO.title);
  });
});

describe('BlogSeo', () => {
  it('leaves exactly one metadata set after mount', () => {
    document.head.innerHTML =
      generateHelmetMetadata(BLOG_ARTICLE_FILES_SEO) +
      generateHelmetMetadata({
        ...BLOG_ARTICLE_FILES_SEO,
        ogImage: INVALID_IMAGES.files,
      });
    render(<BlogSeo meta={BLOG_ARTICLE_FILES_SEO} />);
    expect(countBlogSeoTags()).toEqual(requiredSeoCounts(BLOG_ARTICLE_FILES_SEO));
  });
});

describe('BlogRouteSeo', () => {
  it('applies metadata for blog article paths', () => {
    document.head.innerHTML = generateHelmetMetadata(BLOG_INDEX_SEO) + generateHelmetMetadata(BLOG_INDEX_SEO);
    render(
      <MemoryRouter initialEntries={['/blog/how-to-send-files-too-large-for-email']}>
        <BlogRouteSeo />
      </MemoryRouter>
    );
    expect(countBlogSeoTags()).toEqual(requiredSeoCounts(BLOG_ARTICLE_FILES_SEO));
    expect(document.title).toBe(BLOG_ARTICLE_FILES_SEO.title);
  });
});
