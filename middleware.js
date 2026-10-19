import {
  prefersMarkdown,
  shouldSkipMarkdownPath,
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
  'blog',
  'not-found',
  'transfer',
]);

const KNOWN_BLOG_ARTICLE_SLUGS = new Set([
  'how-to-send-files-too-large-for-email',
  'how-to-send-large-videos-without-losing-quality',
]);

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
 * Fetch the HTML representation of the current URL (loop-safe) and convert to Markdown.
 */
async function serveMarkdownForRequest(request) {
  const url = new URL(request.url);
  const pageUrl = `${SITE_ORIGIN}${url.pathname === '/' ? '/' : url.pathname}`;

  const headers = new Headers();
  headers.set('Accept', 'text/html');
  headers.set(SKIP_HEADER, '1');
  // Avoid forwarding the agent's Accept preference into the origin fetch.
  const cookie = request.headers.get('cookie');
  if (cookie) headers.set('cookie', cookie);

  const htmlRes = await fetch(url.toString(), {
    method: 'GET',
    headers,
    redirect: 'manual',
  });

  // Follow one internal redirect if the platform issues one for trailing slash / host.
  if (htmlRes.status >= 300 && htmlRes.status < 400) {
    const location = htmlRes.headers.get('location');
    if (location) {
      const redirected = new URL(location, url);
      const retry = await fetch(redirected.toString(), {
        method: 'GET',
        headers,
        redirect: 'follow',
      });
      if (!retry.ok) {
        return markdownResponse(
          `# Unavailable\n\nCould not load HTML for ${pageUrl}.\n`,
          { status: retry.status }
        );
      }
      const html = await retry.text();
      return markdownResponse(htmlToMarkdown(html, { pageUrl }), {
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
  return markdownResponse(htmlToMarkdown(html, { pageUrl }), {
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

  // Agents: Accept: text/markdown → markdown body for public pages.
  if (
    prefersMarkdown(request.headers.get('accept')) &&
    !shouldSkipMarkdownPath(pathname)
  ) {
    return serveMarkdownForRequest(request);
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
    '/about',
    '/about/',
    '/contact',
    '/contact/',
    '/terms',
    '/privacy',
    '/cookie-policy',
    '/acceptable-use',
    '/downloads',
    '/login',
    '/register',
    '/forgot-password',
    '/verify-email',
    '/reset-password',
    '/send-large-files',
    '/secure-file-sharing',
    '/send-large-video-files',
    '/audio-file-sharing',
    '/file-sharing-for-video-editors',
    '/file-sharing-for-photographers',
    '/file-sharing-for-agencies',
    '/video-file-sharing',
    '/password-protected-file-sharing',
    '/expire-and-one-time-download',
    '/authors/sendbycloud-team',
    '/blog',
    '/blog/:path*',
    '/my-account',
    '/my-account/:path*',
    '/:slug([A-Za-z0-9_-]{4,16})',
    '/transfer/:slug([A-Za-z0-9_-]{4,16})',
  ],
};
