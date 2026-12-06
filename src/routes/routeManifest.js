/**
 * Canonical route manifest — single source of truth for all public page paths.
 *
 * Rules:
 *  - Add or remove a route here before touching prerender scripts, vercel.json, or the sitemap.
 *  - App.jsx (React Router) and vercel.json are intentionally NOT driven by this file to avoid
 *    runtime/deployment risk from automated edits.
 *  - BLOG_PATHS must be a strict subset of LANDING_PAGE_PATHS.
 */

export const LANDING_PAGE_PATHS = [
  '/',
  '/404-not-found',
  '/about',
  '/acceptable-use',
  '/audio-file-sharing',
  '/authors/sendbycloud-team',
  '/blog',
  '/blog/how-to-send-files-from-phone-to-laptop',
  '/blog/how-to-send-files-too-large-for-email',
  '/blog/how-to-send-large-videos-without-losing-quality',
  '/blog/sendbycloud-vs-vimeo',
  '/blog/sendbycloud-vs-wetransfer',
  '/contact',
  '/expire-and-one-time-download',
  '/file-preview',
  '/file-sharing-for-agencies',
  '/file-sharing-for-photographers',
  '/file-sharing-for-video-editors',
  '/password-protected-file-sharing',
  '/privacy',
  '/secure-file-sharing',
  '/send-large-files',
  '/send-large-video-files',
  '/solutions',
  '/terms',
  '/video-file-sharing',
];

export const BLOG_PATHS = [
  '/blog',
  '/blog/sendbycloud-vs-vimeo',
  '/blog/sendbycloud-vs-wetransfer',
  '/blog/how-to-send-files-from-phone-to-laptop',
  '/blog/how-to-send-files-too-large-for-email',
  '/blog/how-to-send-large-videos-without-losing-quality',
];
