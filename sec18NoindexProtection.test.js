/**
 * SEC-18 — Server-side noindex protection
 *
 * Behavioral and source tests verifying that private/non-indexable routes
 * return X-Robots-Tag: noindex before JavaScript hydration, while public
 * marketing pages remain indexable.
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { readFileSync, existsSync } from 'fs';
import { resolve } from 'path';
import { SKIP_HEADER } from './markdownNegotiation.js';
import { isNoindexPath, isTransferSlug, STATIC_SLUGS } from './robotsPolicy.js';

const ORIGIN = 'https://www.sendbycloud.com';
const FRONTEND_ROOT = import.meta.dirname;
const FAKE_HTML = '<!DOCTYPE html><html><head><title>T</title><meta name="robots" content="index, follow" /></head><body></body></html>';
const SECRET = 'test-sec18-secret';

function makeRequest(url, { headers = {} } = {}) {
  return new Request(url, { headers });
}

function okFetch(html = FAKE_HTML) {
  return vi.fn().mockImplementation(() =>
    Promise.resolve(
      new Response(html, { status: 200, headers: { 'Content-Type': 'text/html; charset=utf-8' } })
    )
  );
}

async function loadMiddleware() {
  const mod = await import('./middleware.js');
  return mod.default;
}

// ---------------------------------------------------------------------------
// Suite A — robotsPolicy.js unit tests
// ---------------------------------------------------------------------------

describe('SEC-18 A: robotsPolicy.js — isNoindexPath', () => {
  it('transfer slugs are noindex', () => {
    expect(isNoindexPath('/abcd1234')).toBe(true);
    expect(isNoindexPath('/XYZ9')).toBe(true);
    expect(isNoindexPath('/a1b2c3d4')).toBe(true);
  });

  it('auth and private exact paths are noindex', () => {
    for (const p of ['/login', '/register', '/forgot-password', '/reset-password',
                      '/verify-email', '/downloads', '/file-preview', '/404-not-found']) {
      expect(isNoindexPath(p)).toBe(true);
    }
  });

  it('/my-account and nested paths are noindex', () => {
    expect(isNoindexPath('/my-account')).toBe(true);
    expect(isNoindexPath('/my-account/uploads')).toBe(true);
    expect(isNoindexPath('/my-account/settings')).toBe(true);
  });

  it('/transfer/ prefix paths are noindex', () => {
    expect(isNoindexPath('/transfer/abcd1234')).toBe(true);
  });

  it('public marketing pages are NOT noindex', () => {
    for (const p of ['/', '/about', '/contact', '/terms', '/privacy',
                      '/send-large-files', '/blog', '/blog/sendbycloud-vs-vimeo',
                      '/secure-file-sharing']) {
      expect(isNoindexPath(p)).toBe(false);
    }
  });

  it('file-preview is noindex (not a transfer slug)', () => {
    expect(isTransferSlug('file-preview')).toBe(false);
    expect(STATIC_SLUGS.has('file-preview')).toBe(true);
    expect(isNoindexPath('/file-preview')).toBe(true);
  });

  it('404-not-found is noindex (not a transfer slug)', () => {
    expect(isTransferSlug('404-not-found')).toBe(false);
    expect(isNoindexPath('/404-not-found')).toBe(true);
  });
});

// ---------------------------------------------------------------------------
// Suite B — middleware behavioral tests
// ---------------------------------------------------------------------------

describe('SEC-18 B: middleware — X-Robots-Tag and HTML meta injection', () => {
  let middleware;
  let fetchSpy;

  beforeEach(async () => {
    vi.resetModules();
    process.env.MARKDOWN_INTERNAL_SECRET = SECRET;
    fetchSpy = okFetch();
    vi.stubGlobal('fetch', fetchSpy);
    middleware = await loadMiddleware();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.resetModules();
    delete process.env.MARKDOWN_INTERNAL_SECRET;
  });

  // B-1: Transfer slug — X-Robots-Tag header
  it('transfer slug response has X-Robots-Tag: noindex, nofollow', async () => {
    const res = await middleware(makeRequest(`${ORIGIN}/abcd1234`));
    expect(res).toBeTruthy();
    expect(res.headers.get('X-Robots-Tag')).toBe('noindex, nofollow');
  });

  // B-2: Transfer slug — HTML meta tag replaced
  it('transfer slug HTML has <meta name="robots" content="noindex, nofollow">', async () => {
    const res = await middleware(makeRequest(`${ORIGIN}/abcd1234`));
    const body = await res.text();
    expect(body).toMatch(/meta\s+name="robots"\s+content="noindex, nofollow"/i);
    expect(body).not.toMatch(/content="index, follow"/i);
  });

  // B-3: Transfer slug — OG tags preserved (social previews unaffected)
  it('transfer slug HTML retains OG title and OG image after noindex injection', async () => {
    const res = await middleware(makeRequest(`${ORIGIN}/abcd1234`));
    const body = await res.text();
    expect(body).toMatch(/og:title/i);
    expect(body).toMatch(/og:image/i);
    expect(body).toMatch(/SendByCloud/i);
  });

  // B-4: /my-account — X-Robots-Tag header
  it('/my-account response has X-Robots-Tag: noindex, nofollow', async () => {
    const res = await middleware(makeRequest(`${ORIGIN}/my-account`));
    expect(res).toBeTruthy();
    expect(res.headers.get('X-Robots-Tag')).toBe('noindex, nofollow');
  });

  // B-5: /my-account — HTML meta tag replaced (not "index, follow")
  it('/my-account HTML has noindex meta (old conditional-insert bug fixed)', async () => {
    const res = await middleware(makeRequest(`${ORIGIN}/my-account`));
    const body = await res.text();
    expect(body).toMatch(/meta\s+name="robots"\s+content="noindex, nofollow"/i);
    expect(body).not.toMatch(/content="index, follow"/i);
  });

  // B-6: /my-account/uploads nested route
  it('/my-account/uploads has X-Robots-Tag: noindex', async () => {
    const res = await middleware(makeRequest(`${ORIGIN}/my-account/uploads`));
    expect(res?.headers.get('X-Robots-Tag')).toBe('noindex, nofollow');
  });

  // B-7: Trailing-slash redirect for transfer path gets noindex header
  it('/abcd1234/ trailing-slash redirect has X-Robots-Tag: noindex', async () => {
    const res = await middleware(makeRequest(`${ORIGIN}/abcd1234/`));
    expect(res?.status).toBe(301);
    expect(res.headers.get('X-Robots-Tag')).toBe('noindex, nofollow');
  });

  // B-8: Transfer slug markdown response — noindex (agent access)
  it('transfer slug with Accept:text/markdown has X-Robots-Tag: noindex', async () => {
    fetchSpy.mockImplementation(() =>
      Promise.resolve(new Response(
        '<html><head><title>T</title></head><body><p>content</p></body></html>',
        { status: 200, headers: { 'Content-Type': 'text/html; charset=utf-8' } }
      ))
    );
    const res = await middleware(makeRequest(`${ORIGIN}/abcd1234`, { headers: { Accept: 'text/markdown, */*;q=0.5' } }));
    expect(res).toBeTruthy();
    expect(res.headers.get('X-Robots-Tag')).toBe('noindex, nofollow');
  });

  // B-9: /login.md markdown twin — noindex
  it('/login.md markdown response has X-Robots-Tag: noindex', async () => {
    fetchSpy.mockImplementation(() =>
      Promise.resolve(new Response(
        '<html><head><title>Login</title></head><body><h1>Login</h1></body></html>',
        { status: 200, headers: { 'Content-Type': 'text/html; charset=utf-8' } }
      ))
    );
    const res = await middleware(makeRequest(`${ORIGIN}/login.md`, { headers: { Accept: 'text/markdown' } }));
    expect(res).toBeTruthy();
    expect(res.headers.get('X-Robots-Tag')).toBe('noindex, nofollow');
  });

  // B-10: Homepage remains indexable
  it('homepage does not have X-Robots-Tag noindex', async () => {
    // Homepage returns undefined from routeRequest (falls through to static serving)
    const res = await middleware(makeRequest(`${ORIGIN}/`));
    if (res) {
      expect(res.headers.get('X-Robots-Tag')).not.toMatch(/noindex/i);
    }
    // undefined means pass-through (CDN serves it with index, follow) — also acceptable
  });

  // B-11: Marketing page /about — no noindex
  it('/about markdown does not have X-Robots-Tag noindex', async () => {
    fetchSpy.mockImplementation(() =>
      Promise.resolve(new Response(
        '<html><head><title>About</title></head><body><h1>About</h1></body></html>',
        { status: 200, headers: { 'Content-Type': 'text/html; charset=utf-8' } }
      ))
    );
    const res = await middleware(makeRequest(`${ORIGIN}/about`, { headers: { Accept: 'text/markdown, */*;q=0.5' } }));
    expect(res).toBeTruthy();
    const tag = res.headers.get('X-Robots-Tag');
    expect(tag ?? '').not.toMatch(/noindex/i);
  });

  // B-12: Blog article — no noindex
  it('/blog/sendbycloud-vs-vimeo markdown does not get noindex', async () => {
    fetchSpy.mockImplementation(() =>
      Promise.resolve(new Response(
        '<html><head><title>Blog</title></head><body><p>post</p></body></html>',
        { status: 200, headers: { 'Content-Type': 'text/html; charset=utf-8' } }
      ))
    );
    const res = await middleware(makeRequest(`${ORIGIN}/blog/sendbycloud-vs-vimeo`, {
      headers: { Accept: 'text/markdown, */*;q=0.5' },
    }));
    if (res) {
      const tag = res.headers.get('X-Robots-Tag');
      expect(tag ?? '').not.toMatch(/noindex/i);
    }
  });

  // B-13: SEC-08 headers still present on noindex transfer response
  it('transfer slug response retains all five SEC-08 security headers', async () => {
    const res = await middleware(makeRequest(`${ORIGIN}/abcd1234`));
    expect(res.headers.get('X-Frame-Options')).toBe('SAMEORIGIN');
    expect(res.headers.get('X-Content-Type-Options')).toBe('nosniff');
    expect(res.headers.get('Permissions-Policy')).toBeTruthy();
    expect(res.headers.get('Referrer-Policy')).toBeTruthy();
    expect(res.headers.get('Content-Security-Policy-Report-Only')).toBeTruthy();
  });

  // B-14: SEC-17 regression — external x-markdown-skip:1 on private path still blocked
  it('SEC-17 bypass is still blocked on private paths', async () => {
    const res = await middleware(makeRequest(`${ORIGIN}/abcd1234`, { headers: { [SKIP_HEADER]: '1' } }));
    expect(res).toBeTruthy();
    expect(res.headers.get('X-Frame-Options')).toBe('SAMEORIGIN');
    expect(res.headers.get('X-Robots-Tag')).toBe('noindex, nofollow');
  });
});

// ---------------------------------------------------------------------------
// Suite C — Source and configuration assertions
// ---------------------------------------------------------------------------

describe('SEC-18 C: configuration source assertions', () => {
  // C-1: vercel.json has X-Robots-Tag rule for auth paths
  it('vercel.json has X-Robots-Tag: noindex for auth/private paths', () => {
    const raw = readFileSync(resolve(FRONTEND_ROOT, 'vercel.json'), 'utf-8');
    const json = JSON.parse(raw);
    const noindexRule = json.headers.find(h =>
      h.headers?.some(x => x.key === 'X-Robots-Tag' && x.value.includes('noindex'))
    );
    expect(noindexRule).toBeTruthy();
    const source = noindexRule.source;
    expect(source).toMatch(/login/);
    expect(source).toMatch(/register/);
    expect(source).toMatch(/forgot-password/);
    expect(source).toMatch(/reset-password/);
    expect(source).toMatch(/verify-email/);
    expect(source).toMatch(/downloads/);
    expect(source).toMatch(/file-preview/);
  });

  // C-2: admin vercel.json has global X-Robots-Tag
  it('admin vercel.json has X-Robots-Tag: noindex, nofollow on /(.*)', () => {
    const adminVercel = resolve(FRONTEND_ROOT, '../sbc-admin/vercel.json');
    if (!existsSync(adminVercel)) return; // sbc-admin not checked out in standalone CI
    const raw = readFileSync(adminVercel, 'utf-8');
    const json = JSON.parse(raw);
    const globalRule = json.headers.find(h => h.source === '/(.*)');
    expect(globalRule).toBeTruthy();
    const robotsHeader = globalRule.headers.find(x => x.key === 'X-Robots-Tag');
    expect(robotsHeader).toBeTruthy();
    expect(robotsHeader.value).toBe('noindex, nofollow');
  });

  // C-3: admin index.html has noindex meta
  it('admin index.html contains <meta name="robots" content="noindex, nofollow">', () => {
    const adminIndex = resolve(FRONTEND_ROOT, '../sbc-admin/index.html');
    if (!existsSync(adminIndex)) return; // sbc-admin not checked out in standalone CI
    const src = readFileSync(adminIndex, 'utf-8');
    expect(src).toMatch(/meta\s+name="robots"\s+content="noindex, nofollow"/i);
  });

  // C-4: FilePreview.jsx no longer sets index, follow
  it('FilePreview.jsx uses noindex, nofollow (not index, follow)', () => {
    const src = readFileSync(
      resolve(FRONTEND_ROOT, 'src/features/info/pages/FilePreview.jsx'), 'utf-8'
    );
    expect(src).not.toMatch(/content="index, follow"/);
    expect(src).toMatch(/content="noindex, nofollow"/);
  });

  // C-5: robots.txt does not have Disallow for my-account, transfer, or downloads
  it('robots.txt has no conflicting Disallow rules for private routes', () => {
    const src = readFileSync(resolve(FRONTEND_ROOT, 'public/robots.txt'), 'utf-8');
    expect(src).not.toMatch(/^Disallow:\s*\/my-account/m);
    expect(src).not.toMatch(/^Disallow:\s*\/transfer/m);
    expect(src).not.toMatch(/^Disallow:\s*\/downloads/m);
  });

  // C-6: sitemap.xml contains no transfer slug URLs, auth paths, or /my-account
  it('sitemap.xml contains no private or auth URLs', () => {
    const src = readFileSync(resolve(FRONTEND_ROOT, 'public/sitemap.xml'), 'utf-8');
    // Extract all <loc> values
    const locs = [...src.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1]);
    for (const loc of locs) {
      const path = new URL(loc).pathname;
      expect(isNoindexPath(path)).toBe(false);
    }
  });

  // C-7: middleware.js uses setRobotsMetaTag for transfer slug HTML
  it('middleware.js calls setRobotsMetaTag on transfer slug HTML', () => {
    const src = readFileSync(resolve(FRONTEND_ROOT, 'middleware.js'), 'utf-8');
    expect(src).toMatch(/setRobotsMetaTag/);
    // Both transfer slug and serveAccountSpaShell call it
    const matches = src.match(/setRobotsMetaTag/g) ?? [];
    expect(matches.length).toBeGreaterThanOrEqual(2);
  });

  // C-8: middleware.js imports from robotsPolicy.js
  it('middleware.js imports isNoindexPath from robotsPolicy.js', () => {
    const src = readFileSync(resolve(FRONTEND_ROOT, 'middleware.js'), 'utf-8');
    expect(src).toMatch(/import.*isNoindexPath.*from.*robotsPolicy/);
    expect(src).toMatch(/import.*STATIC_SLUGS.*from.*robotsPolicy/);
  });

  // C-9: STATIC_SLUGS includes file-preview and 404-not-found
  it('STATIC_SLUGS includes file-preview and 404-not-found', () => {
    expect(STATIC_SLUGS.has('file-preview')).toBe(true);
    expect(STATIC_SLUGS.has('404-not-found')).toBe(true);
  });

  // C-10: No marketing page slug is in the noindex set
  it('marketing slugs are correctly NOT noindex', () => {
    const marketingSlugs = [
      'about', 'contact', 'terms', 'privacy', 'blog',
      'send-large-files', 'secure-file-sharing', 'video-file-sharing',
    ];
    for (const s of marketingSlugs) {
      expect(isNoindexPath(`/${s}`)).toBe(false);
    }
  });
});
