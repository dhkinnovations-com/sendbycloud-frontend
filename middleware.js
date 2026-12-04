import {
  prefersMarkdown,
  shouldSkipMarkdownPath,
  resolveMarkdownDocumentPath,
  htmlToMarkdown,
  markdownResponse,
  SKIP_HEADER,
} from './markdownNegotiation.js';
import { STATIC_SLUGS, isTransferSlug, isNoindexPath, isSensitiveAuthPath } from './robotsPolicy.js';

// SEC-17: Shared per-deployment secret for the loop-prevention header.
// Set MARKDOWN_INTERNAL_SECRET in Vercel environment variables (server-only;
// no VITE_ prefix — never bundled into browser assets, never logged, never
// sent in responses).  All edge instances read the same env var value, so
// internal self-fetches succeed even when Vercel routes them to a different
// instance.  When the secret is not configured the bypass is disabled and
// serveCuratedHomeMarkdown skips its recursive /index.md fetch to prevent an
// infinite re-entry loop via resolveMarkdownDocumentPath('/index.md') → '/'.
const INTERNAL_SKIP_SECRET = process.env.MARKDOWN_INTERNAL_SECRET ?? '';
if (!INTERNAL_SKIP_SECRET) {
  // Log once at module load; visible in Vercel function logs, never in responses.
  console.error(
    '[SEC-17] MARKDOWN_INTERNAL_SECRET is not set. ' +
    'Internal middleware self-fetch bypass is disabled. ' +
    'Set this variable in your Vercel project environment (non-VITE_ prefix).'
  );
}
import { AGENT_DISCOVERY_LINK_HEADER } from './agentDiscoveryHeaders.js';
import { frontendReferrerPolicy } from './src/shared/utils/referrerPolicy.js';
import { CSP_REPORT_ONLY_HEADER, FRONTEND_CSP_REPORT_ONLY } from './security/contentSecurityPolicy.js';
import { requestCacheScope, applyCacheHeaders, middlewareCacheScope } from './cachePolicy.js'; // SEC-19

const SITE_ORIGIN = 'https://www.sendbycloud.com';
const DEFAULT_OG_IMAGE = `${SITE_ORIGIN}/og-image.jpg`;

/** Same marketing copy as homepage / brand previews (WhatsApp, Meta, etc.) */
const SHARE_TITLE =
  'SendByCloud – Secure File Sharing & Large File Transfer Platform';
const SHARE_DESCRIPTION =
  'Upload, transfer, and share large files securely with SendByCloud. Get secure delivery links, browser previews, and access controls for your files.';

// STATIC_SLUGS and isTransferSlug are imported from robotsPolicy.js (SEC-18).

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
  // redirect: 'manual' prevents the skip secret from being forwarded to any
  // redirected destination outside this deployment.
  const notFoundRes = await fetch(notFoundUrl.toString(), {
    headers: { Accept: 'text/html', [SKIP_HEADER]: INTERNAL_SKIP_SECRET },
    redirect: 'manual',
  });
  if (!notFoundRes.ok) {
    return new Response('Not Found', { status: 404, headers: { 'Content-Type': 'text/plain' } });
  }
  const notFoundHeaders = new Headers({
    'Content-Type': 'text/html; charset=utf-8',
  });
  // SEC-19: 404 pages for authenticated users must not be publicly cached.
  applyCacheHeaders(notFoundHeaders, requestCacheScope(request), 'public, max-age=0, must-revalidate');
  return new Response(await notFoundRes.text(), { status: 404, headers: notFoundHeaders });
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

// isTransferSlug is imported from robotsPolicy.js (SEC-18).

/**
 * SEC-18: Replace or insert <meta name="robots"> in an HTML string.
 * index.html ships with "index, follow"; private/transfer pages must override it.
 */
function setRobotsMetaTag(html, content) {
  const tag = `<meta name="robots" content="${content}" />`;
  if (/<meta\s+name="robots"/i.test(html)) {
    return html.replace(/<meta\s+name="robots"[^>]*>/i, tag);
  }
  return html.replace('</head>', `    ${tag}\n  </head>`);
}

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
    headers: { Accept: 'text/html', [SKIP_HEADER]: INTERNAL_SKIP_SECRET },
    redirect: 'manual',
  });
}

/** Account area has no prerendered HTML; serve SPA shell so client routing + auth can run. */
async function serveAccountSpaShell(request) {
  const indexRes = await fetchIndexHtml(request);
  if (!indexRes.ok) {
    return;
  }

  let html = await indexRes.text();
  // SEC-18: Replace rather than conditionally insert — index.html ships with
  // "index, follow" so the conditional guard never fired before this fix.
  html = setRobotsMetaTag(html, 'noindex, nofollow');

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
  // SEC-17: Without a configured secret the self-fetch to /index.md would
  // re-enter routeRequest (it is in the middleware matcher) and loop via
  // resolveMarkdownDocumentPath('/index.md') → '/'. Skip it; callers fall
  // through to the main HTML-to-markdown path instead.
  if (!INTERNAL_SKIP_SECRET) return null;
  const mdUrl = new URL('/index.md', request.url);
  const headers = new Headers();
  headers.set('Accept', 'text/markdown');
  headers.set(SKIP_HEADER, INTERNAL_SKIP_SECRET);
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

  // SEC-19: Do not forward caller cookies into internal self-fetches. The
  // target is a static Vercel CDN asset that ignores cookies; forwarding them
  // would pollute shared cache entries and leak session state unnecessarily.
  const headers = new Headers();
  headers.set('Accept', 'text/html');
  headers.set(SKIP_HEADER, INTERNAL_SKIP_SECRET);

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
      // SEC-17/19: Validate that the redirect destination is same-origin before
      // following it. External redirects must not receive cookies, Authorization
      // headers or the internal skip secret.
      if (redirected.origin !== fetchUrl.origin) {
        return markdownResponse(
          `# Unavailable\n\nRedirected off-origin for ${pageUrl}.\n`,
          { status: 400, linkHeader: AGENT_DISCOVERY_LINK_HEADER }
        );
      }
      // Fresh headers — no credentials, no skip secret — safe to follow.
      const retryHeaders = new Headers({ Accept: 'text/html' });
      const retry = await fetch(redirected.toString(), {
        method: 'GET',
        headers: retryHeaders,
        redirect: 'follow',
      });
      if (!retry.ok) {
        return markdownResponse(
          `# Unavailable\n\nCould not load HTML for ${pageUrl}.\n`,
          { status: retry.status, linkHeader: AGENT_DISCOVERY_LINK_HEADER }
        );
      }
      const html = await retry.text();
      // SEC-19: scope the cache directive to the original caller's auth state.
      const retryScope = requestCacheScope(request);
      return markdownResponse(htmlToMarkdown(html, mdOpts), {
        status: 200,
        cacheControl: retryScope === 'private' ? 'private, no-store' : 'public, max-age=0, must-revalidate',
        linkHeader: AGENT_DISCOVERY_LINK_HEADER,
        cdnNoStore: retryScope === 'private',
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
  // SEC-19: authenticated callers must not populate public CDN cache entries.
  const mdScope = requestCacheScope(request);
  return markdownResponse(htmlToMarkdown(html, mdOpts), {
    status: 200,
    cacheControl: mdScope === 'private' ? 'private, no-store' : 'public, max-age=0, must-revalidate',
    linkHeader: AGENT_DISCOVERY_LINK_HEADER,
    cdnNoStore: mdScope === 'private',
  });
}

async function routeRequest(request, url) {
  const pathname = url.pathname;
  const path = pathname.replace(/^\/+|\/+$/g, '');

  // SEC-17: Loop prevention for internal self-fetches only.
  // Requires a non-empty secret so the guard never fires when
  // MARKDOWN_INTERNAL_SECRET is not configured.
  if (INTERNAL_SKIP_SECRET && request.headers.get(SKIP_HEADER) === INTERNAL_SKIP_SECRET) {
    return;
  }

  if (!hasStaticFileExtension(pathname) && !pathname.startsWith('/.well-known')) {
    const normalizedPath = normalizePathname(pathname);
    if (pathname !== normalizedPath) {
      const redirectUrl = new URL(normalizedPath, request.url);
      redirectUrl.search = url.search;
      const resolvedForPolicy = resolveMarkdownDocumentPath(normalizedPath) ?? normalizedPath;
      const h = new Headers();
      h.set('Location', redirectUrl.toString());
      // SEC-18: propagate noindex to trailing-slash redirects for private paths.
      if (isNoindexPath(resolvedForPolicy)) {
        h.set('X-Robots-Tag', 'noindex, nofollow');
      }
      // SEC-19: auth routes and token-bearing redirects must not be CDN-cached.
      if (isSensitiveAuthPath(resolvedForPolicy) || url.searchParams.has('token')) {
        applyCacheHeaders(h, 'private');
      }
      return new Response(null, { status: 301, headers: h });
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
        headers: { Accept: 'text/html', [SKIP_HEADER]: INTERNAL_SKIP_SECRET },
        redirect: 'manual',
      });
      if (notFoundRes.ok) {
        const blogNotFoundHeaders = new Headers({ 'Content-Type': 'text/html; charset=utf-8' });
        // SEC-19: scope 404 caching to auth state.
        applyCacheHeaders(blogNotFoundHeaders, requestCacheScope(request), 'public, max-age=0, must-revalidate');
        return new Response(await notFoundRes.text(), { status: 404, headers: blogNotFoundHeaders });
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
  // SEC-18: Transfer pages must not be indexed. Replace the base "index, follow"
  // that index.html ships with before serving the OG-decorated response.
  html = setRobotsMetaTag(html, 'noindex, nofollow');

  // SEC-19: transfer slug HTML is not personalized, but the caller may carry
  // transfer-access cookies. If so, serve private to avoid cross-user cache
  // pollution; crawlers/bots (no cookies) still get the public entry for OG previews.
  const xferScope = requestCacheScope(request);
  const xferHeaders = new Headers({
    'Content-Type': 'text/html; charset=utf-8',
    Vary: 'Accept',
  });
  applyCacheHeaders(xferHeaders, xferScope, 'public, max-age=0, must-revalidate');
  return new Response(html, { status: 200, headers: xferHeaders });
}

export default async function middleware(request) {
  const url = new URL(request.url);
  const response = await routeRequest(request, url);
  if (!response) return;

  // Redirect responses can have immutable headers. Copy before setting the policy.
  const headers = new Headers(response.headers);
  // SEC-19: If the response doesn't already have an explicit private Cache-Control
  // (set by serveAccountSpaShell or the scope-aware helpers above), apply the
  // request's scope now. This covers any path that falls through routeRequest
  // without setting its own Cache-Control.
  const pathForCache = resolveMarkdownDocumentPath(url.pathname) ?? url.pathname;
  if (!headers.get('Cache-Control')) {
    applyCacheHeaders(headers, middlewareCacheScope(request, pathForCache));
  } else if (headers.get('Cache-Control')?.includes('private')) {
    // Reinforce: ensure CDN headers are also set for private responses.
    headers.set('CDN-Cache-Control', 'no-store');
    headers.set('Vercel-CDN-Cache-Control', 'no-store');
  }
  headers.set('X-Content-Type-Options', 'nosniff');
  headers.set('Referrer-Policy', frontendReferrerPolicy(url.pathname, url.search));
  headers.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  headers.set('X-Frame-Options', 'SAMEORIGIN');
  // Same policy vercel.json sends for static responses (Report-Only; never enforced here).
  headers.set(CSP_REPORT_ONLY_HEADER, FRONTEND_CSP_REPORT_ONLY);
  // SEC-18: Inject X-Robots-Tag for private/non-indexable routes.
  // resolveMarkdownDocumentPath maps /foo.md → /foo so the policy covers .md twins.
  const pathForPolicy = resolveMarkdownDocumentPath(url.pathname) ?? url.pathname;
  if (isNoindexPath(pathForPolicy)) {
    headers.set('X-Robots-Tag', 'noindex, nofollow');
  }
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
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
