/**
 * SEC-19 — Public caching of cookie-bearing and authenticated requests
 *
 * Tests verify:
 * - Anonymous requests retain public caching.
 * - Auth cookies (sbc_xfer_*) trigger private, no-store.
 * - Authorization header triggers private, no-store.
 * - Consent-only cookies preserve public caching.
 * - Unknown cookies are handled conservatively (private).
 * - Internal self-fetches do not forward cookies.
 * - External redirects cannot receive credentials.
 * - CDN-Cache-Control and Vercel-CDN-Cache-Control reinforce private responses.
 * - Account pages retain no-store.
 * - SEC-17 and SEC-18 regression coverage.
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { SKIP_HEADER } from './markdownNegotiation.js';
import {
  requestCacheScope,
  cacheControlForScope,
  applyCacheHeaders,
  middlewareCacheScope,
} from './cachePolicy.js';

const ORIGIN = 'https://www.sendbycloud.com';
const SECRET = 'test-sec19-secret';

function makeRequest(url, { headers = {} } = {}) {
  return new Request(url, { headers });
}

function okFetch(html = '<!DOCTYPE html><html><head><title>T</title><meta name="robots" content="index, follow" /></head><body></body></html>') {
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
// Suite A — cachePolicy.js unit tests
// ---------------------------------------------------------------------------

describe('SEC-19 A: cachePolicy.js — requestCacheScope', () => {
  it('anonymous request (no cookies, no auth) → public', () => {
    expect(requestCacheScope(makeRequest(`${ORIGIN}/about`))).toBe('public');
  });

  it('consent-only cookie → public', () => {
    expect(requestCacheScope(makeRequest(`${ORIGIN}/about`, {
      headers: { cookie: 'sbc_cookie_consent=accepted' },
    }))).toBe('public');
  });

  it('analytics cookies only → public', () => {
    expect(requestCacheScope(makeRequest(`${ORIGIN}/about`, {
      headers: { cookie: '_ga=GA1.1.123; _gid=GA1.1.456; _fbp=fb.1.0.789' },
    }))).toBe('public');
  });

  it('transfer-access cookie (sbc_xfer_*) → private', () => {
    expect(requestCacheScope(makeRequest(`${ORIGIN}/abcd1234`, {
      headers: { cookie: 'sbc_xfer_abcd1234=eyJhbGciOiJIUzI1NiJ9.test' },
    }))).toBe('private');
  });

  it('Authorization header → private', () => {
    expect(requestCacheScope(makeRequest(`${ORIGIN}/about`, {
      headers: { authorization: 'Bearer eyJhbGciOiJIUzI1NiJ9.test' },
    }))).toBe('private');
  });

  it('unknown cookie → private (conservative)', () => {
    expect(requestCacheScope(makeRequest(`${ORIGIN}/about`, {
      headers: { cookie: 'some_unknown_cookie=value' },
    }))).toBe('private');
  });

  it('mixed: consent + unknown → private (conservative)', () => {
    expect(requestCacheScope(makeRequest(`${ORIGIN}/about`, {
      headers: { cookie: 'sbc_cookie_consent=accepted; mysterious_session=xyz' },
    }))).toBe('private');
  });

  it('cacheControlForScope returns private, no-store for private scope', () => {
    expect(cacheControlForScope('private')).toBe('private, no-store');
  });

  it('cacheControlForScope returns public value for public scope', () => {
    expect(cacheControlForScope('public', 'public, max-age=3600')).toBe('public, max-age=3600');
  });

  it('applyCacheHeaders sets CDN-Cache-Control and Vercel-CDN-Cache-Control for private', () => {
    const h = new Headers();
    applyCacheHeaders(h, 'private');
    expect(h.get('Cache-Control')).toBe('private, no-store');
    expect(h.get('CDN-Cache-Control')).toBe('no-store');
    expect(h.get('Vercel-CDN-Cache-Control')).toBe('no-store');
  });

  it('applyCacheHeaders does NOT set CDN headers for public', () => {
    const h = new Headers();
    applyCacheHeaders(h, 'public', 'public, max-age=0, must-revalidate');
    expect(h.get('Cache-Control')).toBe('public, max-age=0, must-revalidate');
    expect(h.get('CDN-Cache-Control')).toBeNull();
    expect(h.get('Vercel-CDN-Cache-Control')).toBeNull();
  });

  it('middlewareCacheScope → private for reset-password path', () => {
    const req = makeRequest(`${ORIGIN}/reset-password`);
    expect(middlewareCacheScope(req, '/reset-password')).toBe('private');
  });

  it('middlewareCacheScope → private when token query present', () => {
    const req = makeRequest(`${ORIGIN}/about?token=leak`);
    expect(middlewareCacheScope(req, '/about')).toBe('private');
  });

  it('middlewareCacheScope → public for anonymous marketing path', () => {
    const req = makeRequest(`${ORIGIN}/about`);
    expect(middlewareCacheScope(req, '/about')).toBe('public');
  });
});

// ---------------------------------------------------------------------------
// Suite B — middleware behavioral tests
// ---------------------------------------------------------------------------

describe('SEC-19 B: middleware — cache scoping', () => {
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

  // B-1: Anonymous transfer slug → public cache
  it('anonymous transfer slug → public, max-age=0, must-revalidate', async () => {
    const res = await middleware(makeRequest(`${ORIGIN}/abcd1234`));
    expect(res).toBeTruthy();
    expect(res.headers.get('Cache-Control')).toBe('public, max-age=0, must-revalidate');
  });

  // B-2: Transfer-access cookie on transfer slug → private, no-store
  it('transfer-access cookie on transfer slug → private, no-store', async () => {
    const res = await middleware(makeRequest(`${ORIGIN}/abcd1234`, {
      headers: { cookie: 'sbc_xfer_abcd1234=eyJhbGciOiJIUzI1NiJ9.test' },
    }));
    expect(res).toBeTruthy();
    expect(res.headers.get('Cache-Control')).toBe('private, no-store');
    expect(res.headers.get('CDN-Cache-Control')).toBe('no-store');
    expect(res.headers.get('Vercel-CDN-Cache-Control')).toBe('no-store');
  });

  // B-3: Authorization header → private, no-store on any path
  it('Authorization header → private, no-store', async () => {
    const res = await middleware(makeRequest(`${ORIGIN}/abcd1234`, {
      headers: { authorization: 'Bearer eyJhbGciOiJIUzI1NiJ9.test' },
    }));
    expect(res).toBeTruthy();
    expect(res.headers.get('Cache-Control')).toBe('private, no-store');
  });

  // B-4: Consent cookie only → public
  it('consent-only cookie → public cache on marketing page', async () => {
    fetchSpy.mockImplementation(() =>
      Promise.resolve(new Response(
        '<html><head><title>About</title></head><body><h1>About</h1></body></html>',
        { status: 200, headers: { 'Content-Type': 'text/html; charset=utf-8' } }
      ))
    );
    const res = await middleware(makeRequest(`${ORIGIN}/about`, {
      headers: {
        Accept: 'text/markdown',
        cookie: 'sbc_cookie_consent=accepted',
      },
    }));
    expect(res).toBeTruthy();
    const cc = res.headers.get('Cache-Control');
    expect(cc).toMatch(/^public/);
    expect(cc).not.toMatch(/private/);
  });

  // B-5: Unknown cookie → private
  it('unknown cookie → private, no-store', async () => {
    const res = await middleware(makeRequest(`${ORIGIN}/abcd1234`, {
      headers: { cookie: 'weird_session=abc123' },
    }));
    expect(res).toBeTruthy();
    expect(res.headers.get('Cache-Control')).toBe('private, no-store');
  });

  // B-6: Account page always private, no-store (pre-existing + CDN headers)
  it('/my-account → private, no-store + CDN no-store headers', async () => {
    const res = await middleware(makeRequest(`${ORIGIN}/my-account`));
    expect(res).toBeTruthy();
    expect(res.headers.get('Cache-Control')).toMatch(/private.*no-store|no-store.*private/);
    expect(res.headers.get('CDN-Cache-Control')).toBe('no-store');
    expect(res.headers.get('Vercel-CDN-Cache-Control')).toBe('no-store');
  });

  // B-7: Markdown response — anonymous → public
  it('anonymous markdown request → public, max-age=0', async () => {
    fetchSpy.mockImplementation(() =>
      Promise.resolve(new Response(
        '<html><head><title>About</title></head><body><p>content</p></body></html>',
        { status: 200, headers: { 'Content-Type': 'text/html; charset=utf-8' } }
      ))
    );
    const res = await middleware(makeRequest(`${ORIGIN}/about`, {
      headers: { Accept: 'text/markdown' },
    }));
    expect(res).toBeTruthy();
    expect(res.headers.get('Cache-Control')).toBe('public, max-age=0, must-revalidate');
    expect(res.headers.get('CDN-Cache-Control')).toBeNull();
  });

  // B-8: Markdown response — sbc_xfer_* cookie → private, no-store
  it('authenticated markdown request (sbc_xfer_* cookie) → private, no-store', async () => {
    fetchSpy.mockImplementation(() =>
      Promise.resolve(new Response(
        '<html><head><title>About</title></head><body><p>content</p></body></html>',
        { status: 200, headers: { 'Content-Type': 'text/html; charset=utf-8' } }
      ))
    );
    const res = await middleware(makeRequest(`${ORIGIN}/about`, {
      headers: {
        Accept: 'text/markdown',
        cookie: 'sbc_xfer_xyz9=eyJhbGciOiJIUzI1NiJ9.test',
      },
    }));
    expect(res).toBeTruthy();
    expect(res.headers.get('Cache-Control')).toBe('private, no-store');
    expect(res.headers.get('CDN-Cache-Control')).toBe('no-store');
    expect(res.headers.get('Vercel-CDN-Cache-Control')).toBe('no-store');
  });

  // B-9: Internal self-fetch does NOT forward caller cookies
  it('internal self-fetch (fetchIndexHtml) does not forward cookies', async () => {
    const calls = [];
    fetchSpy.mockImplementation((url, opts) => {
      calls.push({ url, opts });
      return Promise.resolve(new Response(
        '<!DOCTYPE html><html><head><title>T</title><meta name="robots" content="index, follow" /></head><body></body></html>',
        { status: 200, headers: { 'Content-Type': 'text/html; charset=utf-8' } }
      ));
    });
    // Request with a session cookie
    await middleware(makeRequest(`${ORIGIN}/abcd1234`, {
      headers: { cookie: 'sbc_xfer_abcd1234=token; sbc_cookie_consent=accepted' },
    }));
    // Find the internal self-fetch to /index.html
    const internalFetch = calls.find(c => c.url.includes('/index.html'));
    expect(internalFetch).toBeTruthy();
    const fwdCookie = internalFetch.opts?.headers?.get
      ? internalFetch.opts.headers.get('cookie')
      : internalFetch.opts?.headers?.['cookie'];
    expect(fwdCookie ?? null).toBeNull();
  });

  // B-10: Markdown self-fetch does NOT forward cookies to static target
  it('serveMarkdownForRequest does not forward cookies into self-fetch', async () => {
    const calls = [];
    fetchSpy.mockImplementation((url, opts) => {
      calls.push({ url, opts });
      return Promise.resolve(new Response(
        '<html><head><title>About</title></head><body><p>text</p></body></html>',
        { status: 200, headers: { 'Content-Type': 'text/html; charset=utf-8' } }
      ));
    });
    await middleware(makeRequest(`${ORIGIN}/about`, {
      headers: {
        Accept: 'text/markdown',
        cookie: 'sbc_xfer_about=token',
      },
    }));
    // The self-fetch to /about (HTML)
    const selfFetch = calls.find(c => !c.url.includes('/index.html') && !c.url.includes('/index.md'));
    expect(selfFetch).toBeTruthy();
    const cookie = selfFetch?.opts?.headers?.get
      ? selfFetch.opts.headers.get('cookie')
      : selfFetch?.opts?.headers?.['cookie'];
    expect(cookie ?? null).toBeNull();
  });

  // B-11: Off-origin redirect in markdown self-fetch is blocked
  it('off-origin redirect in markdown self-fetch is blocked', async () => {
    fetchSpy.mockImplementation((url) => {
      if (url.includes('/about')) {
        return Promise.resolve(new Response(null, {
          status: 302,
          headers: { Location: 'https://evil.example.com/phish' },
        }));
      }
      return Promise.resolve(new Response('<html></html>', {
        status: 200,
        headers: { 'Content-Type': 'text/html' },
      }));
    });
    const res = await middleware(makeRequest(`${ORIGIN}/about`, {
      headers: { Accept: 'text/markdown' },
    }));
    // Should return an error/unavailable response, not follow the external redirect
    expect(res).toBeTruthy();
    expect(res.status).toBe(400);
  });

  // B-12: CDN headers cannot override private caching on account page
  it('account page — CDN-Cache-Control and Vercel-CDN-Cache-Control are set to no-store', async () => {
    const res = await middleware(makeRequest(`${ORIGIN}/my-account`));
    expect(res.headers.get('CDN-Cache-Control')).toBe('no-store');
    expect(res.headers.get('Vercel-CDN-Cache-Control')).toBe('no-store');
  });

  // B-13: SEC-17 regression — external skip header still blocked
  it('SEC-17 bypass is still blocked', async () => {
    const res = await middleware(makeRequest(`${ORIGIN}/abcd1234`, {
      headers: { [SKIP_HEADER]: '1' },
    }));
    expect(res).toBeTruthy();
    expect(res.headers.get('X-Frame-Options')).toBe('SAMEORIGIN');
  });

  // B-14: SEC-18 regression — transfer slug still gets noindex
  it('SEC-18 regression — transfer slug has X-Robots-Tag: noindex', async () => {
    const res = await middleware(makeRequest(`${ORIGIN}/abcd1234`));
    expect(res.headers.get('X-Robots-Tag')).toBe('noindex, nofollow');
  });

  // B-15: Existing Vary: Accept preserved on public markdown response
  it('public markdown response preserves Vary: Accept', async () => {
    fetchSpy.mockImplementation(() =>
      Promise.resolve(new Response(
        '<html><head><title>T</title></head><body><p>x</p></body></html>',
        { status: 200, headers: { 'Content-Type': 'text/html; charset=utf-8' } }
      ))
    );
    const res = await middleware(makeRequest(`${ORIGIN}/about`, {
      headers: { Accept: 'text/markdown' },
    }));
    expect(res?.headers.get('Vary')).toMatch(/Accept/i);
  });
});
