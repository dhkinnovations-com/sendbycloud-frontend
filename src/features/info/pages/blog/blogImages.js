import { SITE_ORIGIN } from './blogShared.js';

const SOCIAL = {
  index: `${SITE_ORIGIN}/assets/social/sendbycloud-blog-social-1200x630-light.png`,
  files: `${SITE_ORIGIN}/assets/social/send-files-too-large-for-email-social-1200x630-light.png`,
  videos: `${SITE_ORIGIN}/assets/social/send-large-videos-without-losing-quality-social-1200x630-light.png`,
};

/** Responsive WebP stems (see /public/assets/blog/{light|dark}/). */
export const BLOG_IMAGE_FILES_TOO_LARGE = {
  lightBase: 'send-files-too-large-for-email',
  darkBase: 'send-files-too-large-for-email-dark',
  alt: 'Send large files that are too large for email using a secure SendByCloud link',
  socialOgUrl: SOCIAL.files,
  socialOgAlt: 'How to send files too large for email with SendByCloud',
  socialWidth: 1200,
  socialHeight: 630,
};

export const BLOG_IMAGE_LARGE_VIDEOS = {
  lightBase: 'send-large-videos-without-losing-quality',
  darkBase: 'send-large-videos-without-losing-quality-dark',
  alt: 'Send and preview large videos without losing original video quality',
  socialOgUrl: SOCIAL.videos,
  socialOgAlt: 'How to send large videos without losing quality with SendByCloud',
  socialWidth: 1200,
  socialHeight: 630,
};

export const BLOG_INDEX_SOCIAL = {
  socialOgUrl: SOCIAL.index,
  socialOgAlt: 'SendByCloud file sharing guides and resources',
  socialWidth: 1200,
  socialHeight: 630,
};

export const BLOG_ARTICLE_IMAGES_BY_SLUG = {
  'how-to-send-files-too-large-for-email': BLOG_IMAGE_FILES_TOO_LARGE,
  'how-to-send-large-videos-without-losing-quality': BLOG_IMAGE_LARGE_VIDEOS,
};
