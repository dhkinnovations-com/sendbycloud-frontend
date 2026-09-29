const SITE_ORIGIN = 'https://www.sendbycloud.com';
const DEFAULT_OG_IMAGE = `${SITE_ORIGIN}/og-image.jpg`;
const TRANSFER_API_BASE = 'https://transfer.sendbycloud.com/api/transfer';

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
  'not-found',
  'transfer',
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

async function buildTransferShareMeta(shortId, pageUrl) {
  const fallback = {
    title: 'Files shared with you | SendByCloud',
    description: 'Open this secure SendByCloud link to preview and download shared files.',
    pageUrl,
    imageUrl: DEFAULT_OG_IMAGE,
  };

  try {
    const res = await fetch(`${TRANSFER_API_BASE}/get-transfer/${encodeURIComponent(shortId)}?preview=true`, {
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) return fallback;

    const payload = await res.json();
    if (!payload?.status) return fallback;

    const td = payload.transferDetails || payload;
    const files = Array.isArray(td.files) ? td.files : [];
    const message = String(td.message || payload.message || '').trim();
    const first = files[0] || {};
    const baseName = (first.name || first.fileName || 'Shared files').split('/').pop();

    let imageUrl = DEFAULT_OG_IMAGE;
    if (first.thumbnailKey) {
      imageUrl = `${TRANSFER_API_BASE}/stream-image/${encodeURIComponent(shortId)}?key=${encodeURIComponent(first.thumbnailKey)}&w=1200`;
    } else if (typeof first.thumbnailUrl === 'string' && first.thumbnailUrl.startsWith('http')) {
      imageUrl = first.thumbnailUrl;
    }

    const title = message
      ? message.length > 120
        ? `${message.slice(0, 117)}... | SendByCloud`
        : `${message} | SendByCloud`
      : files.length === 1
        ? `${baseName} | SendByCloud`
        : `${files.length} files shared with you | SendByCloud`;

    const description =
      message ||
      (files.length === 1
        ? `Download ${baseName} securely with SendByCloud.`
        : `Download ${files.length} shared files securely with SendByCloud.`);

    return { title, description, pageUrl, imageUrl };
  } catch {
    return fallback;
  }
}

export default async function middleware(request) {
  const url = new URL(request.url);
  let slug = url.pathname.replace(/^\/+|\/+$/g, '');

  if (slug.startsWith('transfer/')) {
    slug = slug.slice('transfer/'.length);
  }

  if (!isTransferSlug(slug)) {
    return;
  }

  const pageUrl = `${SITE_ORIGIN}/${slug}`;
  const shareMeta = await buildTransferShareMeta(slug, pageUrl);

  const indexUrl = new URL('/index.html', url.origin);
  const indexRes = await fetch(indexUrl.toString(), {
    headers: { Accept: 'text/html' },
  });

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
    '/:slug([A-Za-z0-9_-]{4,16})',
    '/transfer/:slug([A-Za-z0-9_-]{4,16})',
  ],
};
