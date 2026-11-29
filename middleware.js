import {
  prefersMarkdown,
  shouldSkipMarkdownPath,
  resolveMarkdownDocumentPath,
  htmlToMarkdown,
  markdownResponse,
  SKIP_HEADER,
} from './markdownNegotiation.js';
import { AGENT_DISCOVERY_LINK_HEADER } from './agentDiscoveryHeaders.js';

const SITE_ORIGIN = 'https://www.sendbycloud.com';
const DEFAULT_OG_IMAGE = `${SITE_ORIGIN}/og-image.jpg`;

/** Same marketing copy as homepage / brand previews (WhatsApp, Meta, etc.) */
const SHARE_TITLE =
  'SendByCloud – Secure File Sharing & Large File Transfer Platform';
const SHARE_DESCRIPTION =
  'Upload, transfer, and share large files securely with SendByCloud. Get secure delivery links, browser previews, and access controls for your files.';

/** Slugs that have prerendered static pages — not transfer short IDs */
const STATIC_SLUGS = new Set([
  'about',
  'contact',
  'terms',
  'privacy',
  'login',
  'register',
  'forgot-password',
  'verify-email',
  'reset-password',
  'my-account',
  'downloads',
  'cookie-policy',
  'acceptable-use',
  'send-large-files',
  'secure-file-sharing',
  'send-large-video-files',
  'audio-file-sharing',
  'file-sharing-for-video-editors',
  'file-sharing-for-photographers',
  'file-sharing-for-agencies',
  'video-file-sharing',
  'password-protected-file-sharing',
  'expire-and-one-time-download',
  'blog',
  'not-found',
  'transfer',
]);

const KNOWN_BLOG_ARTICLE_SLUGS = new Set([
  'sendbycloud-vs-vimeo',
  'sendbycloud-vs-wetransfer',
  'how-to-send-files-from-phone-to-laptop',
  'how-to-send-files-too-large-for-email',
  'how-to-send-large-videos-without-losing-quality',
]);

const KNOWN_MULTI_SEGMENT_PATHS = new Set([
  '/authors/sendbycloud-team',
  '/blog/sendbycloud-vs-vimeo',
  '/blog/sendbycloud-vs-wetransfer',
  '/blog/how-to-send-files-from-phone-to-laptop',
  '/blog/how-to-send-files-too-large-for-email',
  '/blog/how-to-send-large-videos-without-losing-quality',
]);

function normalizePathname(pathname) {
  if (pathname !== '/' && pathname.endsWith('/')) {
    return pathname.replace(/\/+$/, '') || '/';
  }
  return pathname;
}

function hasStaticFileExtension(pathname) {
  const last = pathname.split('/').pop() || '';
  return /\.[a-z0-9]{1,12}$/i.test(last);
}

function isRootLevelTransferPath(pathname) {
  const norm = normalizePathname(pathname);
  const match = norm.match(/^\/([A-Za-z0-9_-]{4,16})$/);
  if (!match) return false;
  return !STATIC_SLUGS.has(match[1].toLowerCase());
}

function isKnownHtmlDocumentPath(pathname) {
  const norm = normalizePathname(pathname);
  if (norm === '/') return true;
  if (KNOWN_MULTI_SEGMENT_PATHS.has(norm)) return true;
  if (norm === '/my-account' || norm.startsWith('/my-account/')) return true;
  if (norm.startsWith('/transfer/')) return true;
  if (norm.startsWith('/blog/')) {
    const slug = norm.slice('/blog/'.length);
    return KNOWN_BLOG_ARTICLE_SLUGS.has(slug);
  }
  const topSegment = norm.slice(1).split('/')[0]?.toLowerCase();
  return Boolean(topSegment && STATIC_SLUGS.has(topSegment));
}

async function serveNotFoundHtml(request) {
  const notFoundUrl = new URL('/not-found/index.html', request.url);
  const notFoundRes = await fetch(notFoundUrl.toString(), {
    headers: { Accept: 'text/html', [SKIP_HEADER]: '1' },
  });
  if (!notFoundRes.ok) {
    return new Response('Not Found', { status: 404, headers: { 'Content-Type': 'text/plain' } });
  }
  return new Response(await notFoundRes.text(), {
    status: 404,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'public, max-age=0, must-revalidate',
    },
  });
}

const escapeMeta = (value) =>
  String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;');

const upsertMeta = (html, attr, key, content) => {
  const safe = escapeMeta(content);
  const re = new RegExp(`<meta ${attr}="${key}"[^>]*>`, 'i');
  const tag = `<meta ${attr}="${key}" content="${safe}" />`;
  if (re.test(html)) return html.replace(re, tag);
  return html.replace('</head>', `    ${tag}\n  </head>`);
};

const applyShareMeta = (html, { title, description, pageUrl, imageUrl }) => {
  let out = html.replace(/<title>[^<]*<\/title>/i, `<title>${escapeMeta(title)}</title>`);
  out = upsertMeta(out, 'property', 'og:title', title);
  out = upsertMeta(out, 'property', 'og:description', description);
  out = upsertMeta(out, 'property', 'og:url', pageUrl);
  out = upsertMeta(out, 'property', 'og:type', 'website');
  out = upsertMeta(out, 'property', 'og:image', imageUrl);
  out = upsertMeta(out, 'property', 'og:image:secure_url', imageUrl);
  out = upsertMeta(out, 'name', 'twitter:title', title);
  out = upsertMeta(out, 'name', 'twitter:description', description);
  out = upsertMeta(out, 'name', 'twitter:image', imageUrl);
  out = upsertMeta(out, 'name', 'twitter:card', 'summary_large_image');
  return out;
};

const isTransferSlug = (slug) => {
  if (!slug || slug.includes('.') || slug.includes('/')) return false;
  if (STATIC_SLUGS.has(slug.toLowerCase())) return false;
  return /^[A-Za-z0-9_-]{4,16}$/.test(slug);
};

function buildTransferShareMeta(pageUrl) {
  return {
    title: SHARE_TITLE,
    description: SHARE_DESCRIPTION,
    pageUrl,
    imageUrl: DEFAULT_OG_IMAGE,
  };
}

async function fetchIndexHtml(request) {
  const indexUrl = new URL('/index.html', request.url);
  return fetch(indexUrl.toString(), {
    headers: { Accept: 'text/html', [SKIP_HEADER]: '1' },
  });
}

/** Account area has no prerendered HTML; serve SPA shell so client routing + auth can run. */
async function serveAccountSpaShell(request) {
  const indexRes = await fetchIndexHtml(request);
  if (!indexRes.ok) {
    return;
  }

  let html = await indexRes.text();
  if (!/<meta name="robots"/i.test(html)) {
    html = html.replace(
      '</head>',
      '    <meta name="robots" content="noindex, nofollow" />\n  </head>'
    );
  }

  return new Response(html, {
    status: 200,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'private, no-cache, no-store, must-revalidate',
      Vary: 'Accept',
    },
  });
}

/**
 * Prefer curated static markdown for the homepage when public/index.md exists.
 * @param {Request} request
 * @returns {Promise<Response | null>}
 */
async function serveCuratedHomeMarkdown(request) {
  const mdUrl = new URL('/index.md', request.url);
  const headers = new Headers();
  headers.set('Accept', 'text/markdown');
  headers.set(SKIP_HEADER, '1');
  const mdRes = await fetch(mdUrl.toString(), {
    method: 'GET',
    headers,
    redirect: 'manual',
  });
  if (!mdRes.ok) return null;
  const contentType = mdRes.headers.get('content-type') || '';
  // Avoid serving SPA HTML if the static twin is missing from the build.
  if (contentType.includes('text/html')) return null;
  const body = await mdRes.text();
  if (!body.trim() || body.trimStart().startsWith('<!')) return null;
  return markdownResponse(body, {
    status: 200,
    cacheControl: 'public, max-age=3600',
    linkHeader: AGENT_DISCOVERY_LINK_HEADER,
  });
}

/**
 * Fetch HTML for a page and convert to Markdown.
 * @param {Request} request
 * @param {{ htmlPathname?: string, mdLinks?: boolean }} [opts]
 */
async function serveMarkdownForRequest(request, opts = {}) {
  const url = new URL(request.url);
  const htmlPathname = opts.htmlPathname || url.pathname;
  const pageUrl = `${SITE_ORIGIN}${htmlPathname === '/' ? '/' : htmlPathname}`;

  if (htmlPathname === '/') {
    const curated = await serveCuratedHomeMarkdown(request);
    if (curated) return curated;
  }

  const fetchUrl = new URL(htmlPathname, url.origin);
  fetchUrl.search = url.search;

  const headers = new Headers();
  headers.set('Accept', 'text/html');
  headers.set(SKIP_HEADER, '1');
  const cookie = request.headers.get('cookie');
  if (cookie) headers.set('cookie', cookie);

  const mdOpts = {
    pageUrl,
    mdLinks: opts.mdLinks !== false,
    siteOrigin: SITE_ORIGIN,
  };

  const htmlRes = await fetch(fetchUrl.toString(), {
    method: 'GET',
    headers,
    redirect: 'manual',
  });

  if (htmlRes.status >= 300 && htmlRes.status < 400) {
    const location = htmlRes.headers.get('location');
    if (location) {
      const redirected = new URL(location, fetchUrl);
      const retry = await fetch(redirected.toString(), {
        method: 'GET',
        headers,
        redirect: 'follow',
      });
      if (!retry.ok) {
        return markdownResponse(
          `# Unavailable\n\nCould not load HTML for ${pageUrl}.\n`,
          { status: retry.status, linkHeader: AGENT_DISCOVERY_LINK_HEADER }
        );
      }
      const html = await retry.text();
      return markdownResponse(htmlToMarkdown(html, mdOpts), {
        status: 200,
        cacheControl: 'public, max-age=0, must-revalidate',
        linkHeader: AGENT_DISCOVERY_LINK_HEADER,
      });
    }
  }

  if (!htmlRes.ok) {
    return markdownResponse(
      `# Unavailable\n\nCould not load HTML for ${pageUrl}.\n`,
      { status: htmlRes.status, linkHeader: AGENT_DISCOVERY_LINK_HEADER }
    );
  }

  const html = await htmlRes.text();
  return markdownResponse(htmlToMarkdown(html, mdOpts), {
    status: 200,
    cacheControl: 'public, max-age=0, must-revalidate',
    linkHeader: AGENT_DISCOVERY_LINK_HEADER,
  });
}

export default async function middleware(request) {
  const url = new URL(request.url);
  const pathname = url.pathname;
  const path = pathname.replace(/^\/+|\/+$/g, '');

  // Loop prevention for internal HTML self-fetch used by markdown negotiation.
  if (request.headers.get(SKIP_HEADER) === '1') {
    return;
  }

  if (!hasStaticFileExtension(pathname) && !pathname.startsWith('/.well-known')) {
    const normalizedPath = normalizePathname(pathname);
    if (pathname !== normalizedPath) {
      const redirectUrl = new URL(normalizedPath, request.url);
      redirectUrl.search = url.search;
      return Response.redirect(redirectUrl.toString(), 301);
    }

    const isTransfer =
      isRootLevelTransferPath(pathname) || normalizePathname(pathname).startsWith('/transfer/');
    if (!isKnownHtmlDocumentPath(pathname) && !isTransfer) {
      return serveNotFoundHtml(request);
    }
  }

  // Cloudflare-style /page.md twins (no Accept header required).
  const mdHtmlPath = resolveMarkdownDocumentPath(pathname);
  if (mdHtmlPath && !shouldSkipMarkdownPath(mdHtmlPath)) {
    return serveMarkdownForRequest(request, {
      htmlPathname: mdHtmlPath,
      mdLinks: true,
    });
  }

  // Agents: Accept: text/markdown → markdown body for public pages.
  if (
    prefersMarkdown(request.headers.get('accept')) &&
    !shouldSkipMarkdownPath(pathname)
  ) {
    return serveMarkdownForRequest(request, { mdLinks: true });
  }

  if (path.startsWith('blog/')) {
    const articleSlug = path.slice('blog/'.length);
    if (articleSlug && !KNOWN_BLOG_ARTICLE_SLUGS.has(articleSlug)) {
      const notFoundUrl = new URL('/not-found/index.html', request.url);
      const notFoundRes = await fetch(notFoundUrl.toString(), {
        headers: { Accept: 'text/html', [SKIP_HEADER]: '1' },
      });
      if (notFoundRes.ok) {
        return new Response(await notFoundRes.text(), {
          status: 404,
          headers: {
            'Content-Type': 'text/html; charset=utf-8',
            'Cache-Control': 'public, max-age=0, must-revalidate',
          },
        });
      }
    }
    return;
  }

  if (path === 'my-account' || path.startsWith('my-account/')) {
    return serveAccountSpaShell(request);
  }

  let slug = path;
  if (slug.startsWith('transfer/')) {
    slug = slug.slice('transfer/'.length);
  }

  if (!isTransferSlug(slug)) {
    // Homepage HTML Link headers come from vercel.json; middleware only
    // injects them on markdown responses above.
    return;
  }

  const pageUrl = `${SITE_ORIGIN}/${slug}`;
  const shareMeta = buildTransferShareMeta(pageUrl);

  const indexRes = await fetchIndexHtml(request);
  if (!indexRes.ok) {
    return;
  }

  let html = await indexRes.text();
  html = applyShareMeta(html, shareMeta);

  return new Response(html, {
    status: 200,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'public, max-age=0, must-revalidate',
      Vary: 'Accept',
    },
  });
}

export const config = {
  matcher: [
    // All public document routes (exclude static asset folders / well-known binaries)
    '/',
    '/index.md',
    '/about',
    '/about/',
    '/about.md',
    '/contact',
    '/contact/',
    '/contact.md',
    '/terms',
    '/terms.md',
    '/privacy',
    '/privacy.md',
    '/cookie-policy',
    '/cookie-policy.md',
    '/acceptable-use',
    '/acceptable-use.md',
    '/downloads',
    '/downloads.md',
    '/login',
    '/login.md',
    '/register',
    '/register.md',
    '/forgot-password',
    '/forgot-password.md',
    '/verify-email',
    '/verify-email.md',
    '/reset-password',
    '/reset-password.md',
    '/send-large-files',
    '/send-large-files.md',
    '/secure-file-sharing',
    '/secure-file-sharing.md',
    '/send-large-video-files',
    '/send-large-video-files.md',
    '/audio-file-sharing',
    '/audio-file-sharing.md',
    '/file-sharing-for-video-editors',
    '/file-sharing-for-video-editors.md',
    '/file-sharing-for-photographers',
    '/file-sharing-for-photographers.md',
    '/file-sharing-for-agencies',
    '/file-sharing-for-agencies.md',
    '/video-file-sharing',
    '/video-file-sharing.md',
    '/password-protected-file-sharing',
    '/password-protected-file-sharing.md',
    '/expire-and-one-time-download',
    '/expire-and-one-time-download.md',
    '/authors/sendbycloud-team',
    '/authors/sendbycloud-team.md',
    '/blog',
    '/blog.md',
    '/blog/:path*',
    '/my-account',
    '/my-account/:path*',
    '/:slug([A-Za-z0-9_-]{4,16})',
    '/:slug([A-Za-z0-9_-]{4,16}).md',
    '/transfer/:slug([A-Za-z0-9_-]{4,16})',
    '/transfer/:slug([A-Za-z0-9_-]{4,16}).md',
    '/:slug([A-Za-z0-9_-]{17,})',
    '/:first([a-zA-Z0-9-]+)/:rest*',
  ],
};
