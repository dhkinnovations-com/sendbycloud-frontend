import { SITE_ORIGIN } from './blogShared.js';

const SOCIAL = {
  // Always the light/white blog social art for OG + Twitter cards
  index: `${SITE_ORIGIN}/assets/social/sendbycloud-blog-social-1200x630-light.png`,
  files: `${SITE_ORIGIN}/assets/social/send-files-too-large-for-email-social-1200x630-light.png`,
  videos: `${SITE_ORIGIN}/assets/social/send-large-videos-without-losing-quality-social-1200x630-light.png`,
  phoneToLaptop: `${SITE_ORIGIN}/assets/social/send-files-from-phone-to-laptop-social-1200x630-light.png`,
  vsWetransfer: `${SITE_ORIGIN}/assets/social/sendbycloud-vs-wetransfer-social-1200x630-light.png`,
  vsVimeo: `${SITE_ORIGIN}/assets/social/sendbycloud-vs-vimeo-social-1200x630-light.png`,
};

/** Responsive WebP stems (see /public/assets/blog/{light|dark}/). */
/** Blog heroes/cards always use the light artwork in both themes (`forceLight`). */
export const BLOG_IMAGE_FILES_TOO_LARGE = {
  lightBase: 'send-files-too-large-for-email',
  darkBase: 'send-files-too-large-for-email-dark',
  forceLight: true,
  alt: 'Send large files that are too large for email using a secure SendByCloud link',
  socialOgUrl: SOCIAL.files,
  socialOgAlt: 'How to send files too large for email with SendByCloud',
  socialWidth: 1200,
  socialHeight: 630,
};

export const BLOG_IMAGE_LARGE_VIDEOS = {
  lightBase: 'send-large-videos-without-losing-quality',
  darkBase: 'send-large-videos-without-losing-quality-dark',
  forceLight: true,
  alt: 'Send and preview large videos without losing original video quality',
  socialOgUrl: SOCIAL.videos,
  socialOgAlt: 'How to send large videos without losing quality with SendByCloud',
  socialWidth: 1200,
  socialHeight: 630,
};

export const BLOG_IMAGE_PHONE_TO_LAPTOP = {
  lightBase: 'send-files-from-phone-to-laptop',
  darkBase: 'send-files-from-phone-to-laptop-dark',
  forceLight: true,
  alt: 'How to send files from a phone to a laptop with a SendByCloud transfer link',
  socialOgUrl: SOCIAL.phoneToLaptop,
  socialOgAlt: 'How to transfer files from phone to laptop with SendByCloud',
  socialWidth: 1200,
  socialHeight: 630,
};

export const BLOG_IMAGE_SBC_VS_WETRANSFER = {
  lightBase: 'sendbycloud-vs-wetransfer',
  darkBase: 'sendbycloud-vs-wetransfer-dark',
  forceLight: true,
  alt: 'SendByCloud vs WeTransfer comparison for sending large files',
  socialOgUrl: SOCIAL.vsWetransfer,
  socialOgAlt: 'SendByCloud vs WeTransfer — which is better for sending large files',
  socialWidth: 1200,
  socialHeight: 630,
};

export const BLOG_IMAGE_SBC_VS_VIMEO = {
  lightBase: 'sendbycloud-vs-vimeo',
  darkBase: 'sendbycloud-vs-vimeo-dark',
  forceLight: true,
  alt: 'SendByCloud vs Vimeo — which is better for protected video sharing',
  socialOgUrl: SOCIAL.vsVimeo,
  socialOgAlt: 'SendByCloud vs Vimeo for protected video sharing',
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
  'sendbycloud-vs-vimeo': BLOG_IMAGE_SBC_VS_VIMEO,
  'sendbycloud-vs-wetransfer': BLOG_IMAGE_SBC_VS_WETRANSFER,
  'how-to-send-files-from-phone-to-laptop': BLOG_IMAGE_PHONE_TO_LAPTOP,
  'how-to-send-files-too-large-for-email': BLOG_IMAGE_FILES_TOO_LARGE,
  'how-to-send-large-videos-without-losing-quality': BLOG_IMAGE_LARGE_VIDEOS,
};
