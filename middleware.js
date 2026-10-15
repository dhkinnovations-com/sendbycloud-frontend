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
    headers: { Accept: 'text/html' },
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
    },
  });
}

export default async function middleware(request) {
  const url = new URL(request.url);
  const path = url.pathname.replace(/^\/+|\/+$/g, '');

  if (path.startsWith('blog/')) {
    const articleSlug = path.slice('blog/'.length);
    if (articleSlug && !KNOWN_BLOG_ARTICLE_SLUGS.has(articleSlug)) {
      const notFoundUrl = new URL('/not-found/index.html', request.url);
      const notFoundRes = await fetch(notFoundUrl.toString(), {
        headers: { Accept: 'text/html' },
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
    },
  });
}

export const config = {
  matcher: [
    '/blog/:path*',
    '/my-account',
    '/my-account/:path*',
    '/:slug([A-Za-z0-9_-]{4,16})',
    '/transfer/:slug([A-Za-z0-9_-]{4,16})',
  ],
};
