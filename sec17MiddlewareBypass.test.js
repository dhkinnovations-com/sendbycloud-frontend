/**
 * SEC-17 — Edge Middleware Bypass via x-markdown-skip
 *
 * Behavioral tests for the shared env-var secret fix.
 * All tests use mocked fetch; no network calls are made.
 *
 * Environment variable under test: MARKDOWN_INTERNAL_SECRET
 * (server-only; never VITE_* prefixed)
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { SKIP_HEADER } from './markdownNegotiation.js';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const ORIGIN = 'https://www.sendbycloud.com';
const TEST_SECRET = 'test-secret-consistent-across-instances';
const FAKE_HTML = '<!DOCTYPE html><html><head><title>T</title></head><body></body></html>';

function makeRequest(url, { headers = {} } = {}) {
  return new Request(url, { headers });
}

function okFetch(html = FAKE_HTML) {
  return vi.fn().mockImplementation(() =>
    Promise.resolve(
      new Response(html, {
        status: 200,
        headers: { 'Content-Type': 'text/html; charset=utf-8' },
      })
    )
  );
}

async function loadMiddleware() {
  const mod = await import('./middleware.js');
  return mod.default;
}

// ---------------------------------------------------------------------------
// Suite A — Original 12 tests (env var configured)
// ---------------------------------------------------------------------------

describe('SEC-17 A: bypass prevention with configured secret', () => {
  let middleware;
  let fetchSpy;

  beforeEach(async () => {
    vi.resetModules();
    process.env.MARKDOWN_INTERNAL_SECRET = TEST_SECRET;
    fetchSpy = okFetch();
    vi.stubGlobal('fetch', fetchSpy);
    middleware = await loadMiddleware();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.resetModules();
    delete process.env.MARKDOWN_INTERNAL_SECRET;
  });

  // A-1
  it('external x-markdown-skip:1 on a transfer slug path gets security headers', async () => {
    const req = makeRequest(`${ORIGIN}/abcd1234`, { headers: { [SKIP_HEADER]: '1' } });
    const res = await middleware(req);
    expect(res, 'middleware should produce a response').toBeTruthy();
    expect(res.headers.get('X-Frame-Options')).toBe('SAMEORIGIN');
    expect(res.headers.get('X-Content-Type-Options')).toBe('nosniff');
    expect(res.headers.get('Permissions-Policy')).toBeTruthy();
  });

  // A-2
  it('external x-markdown-skip with any arbitrary static value is ignored', async () => {
    const req = makeRequest(`${ORIGIN}/abcd1234`, { headers: { [SKIP_HEADER]: 'bypass-attempt' } });
    const res = await middleware(req);
    expect(res).toBeTruthy();
    expect(res.headers.get('X-Frame-Options')).toBe('SAMEORIGIN');
  });

  // A-3
  it('markdown Accept request gets security headers', async () => {
    fetchSpy.mockImplementation(() =>
      Promise.resolve(new Response(
        '<html><head><title>About</title></head><body><h1>About</h1></body></html>',
        { status: 200, headers: { 'Content-Type': 'text/html; charset=utf-8' } }
      ))
    );
    const req = makeRequest(`${ORIGIN}/about.md`, { headers: { Accept: 'text/markdown' } });
    const res = await middleware(req);
    expect(res).toBeTruthy();
    expect(res.headers.get('X-Frame-Options')).toBe('SAMEORIGIN');
    expect(res.headers.get('X-Content-Type-Options')).toBe('nosniff');
    expect(res.headers.get('Referrer-Policy')).toBeTruthy();
  });

  // A-4
  it('trailing-slash redirect gets security headers', async () => {
    const req = makeRequest(`${ORIGIN}/about/`);
    const res = await middleware(req);
    expect(res).toBeTruthy();
    expect(res.status).toBe(301);
    expect(res.headers.get('X-Frame-Options')).toBe('SAMEORIGIN');
  });

  // A-5
  it('unknown short path serves custom 404 HTML with security headers', async () => {
    const req = makeRequest(`${ORIGIN}/xyz`);
    const res = await middleware(req);
    expect(res).toBeTruthy();
    expect(res.status).toBe(404);
    expect(res.headers.get('X-Frame-Options')).toBe('SAMEORIGIN');
    expect(res.headers.get('X-Content-Type-Options')).toBe('nosniff');
  });

  // A-6
  it('internal self-fetches use a non-"1" skip header value', async () => {
    const req = makeRequest(`${ORIGIN}/abcd1234`);
    await middleware(req);
    const skipCalls = fetchSpy.mock.calls.filter(
      ([, opts]) => opts?.headers?.[SKIP_HEADER] !== undefined
    );
    expect(skipCalls.length).toBeGreaterThan(0);
    for (const [, opts] of skipCalls) {
      expect(opts.headers[SKIP_HEADER]).not.toBe('1');
    }
  });

  // A-7
  it('internal self-fetches use the same secret value within one process', async () => {
    fetchSpy.mockImplementation(() =>
      Promise.resolve(new Response(
        '<html><head><title>T</title></head><body><p>hi</p></body></html>',
        { status: 200, headers: { 'Content-Type': 'text/html; charset=utf-8' } }
      ))
    );
    await middleware(makeRequest(`${ORIGIN}/abcd1234`));
    await middleware(makeRequest(`${ORIGIN}/about`, { headers: { Accept: 'text/markdown, */*;q=0.5' } }));
    const secrets = fetchSpy.mock.calls
      .map(([, opts]) => opts?.headers?.[SKIP_HEADER])
      .filter(Boolean);
    expect([...new Set(secrets)]).toHaveLength(1);
  });

  // A-8
  it('markdown path completes without runaway fetch calls', async () => {
    fetchSpy.mockImplementation(() =>
      Promise.resolve(new Response(
        '<html><head><title>T</title></head><body><p>content</p></body></html>',
        { status: 200, headers: { 'Content-Type': 'text/html; charset=utf-8' } }
      ))
    );
    await middleware(makeRequest(`${ORIGIN}/about`, { headers: { Accept: 'text/markdown, */*;q=0.5' } }));
    expect(fetchSpy.mock.calls.length).toBeLessThanOrEqual(3);
  });

  // A-9
  it('markdown response contains converted content and correct content-type', async () => {
    fetchSpy.mockImplementation(() =>
      Promise.resolve(new Response(
        '<html><head><title>About</title></head><body><h1>About</h1><p>We share files.</p></body></html>',
        { status: 200, headers: { 'Content-Type': 'text/html; charset=utf-8' } }
      ))
    );
    const req = makeRequest(`${ORIGIN}/about`, { headers: { Accept: 'text/markdown, */*;q=0.5' } });
    const res = await middleware(req);
    expect(res).toBeTruthy();
    expect(res.headers.get('Content-Type') ?? '').toMatch(/text\/markdown/);
    expect(await res.text()).toMatch(/About/);
  });

  // A-10
  it('transfer slug response includes injected OG title meta tag', async () => {
    const req = makeRequest(`${ORIGIN}/abcd1234`);
    const res = await middleware(req);
    expect(res).toBeTruthy();
    expect(await res.text()).toMatch(/og:title/i);
  });

  // A-11
  it('middleware.js guard no longer checks for static value "1"', async () => {
    const { readFileSync } = await import('fs');
    const { resolve } = await import('path');
    const src = readFileSync(resolve(import.meta.dirname, 'middleware.js'), 'utf-8');
    expect(src).not.toMatch(/SKIP_HEADER.*===.*'1'/);
    expect(src).not.toMatch(/=== '1'/);
    expect(src).toMatch(/INTERNAL_SKIP_SECRET && request\.headers\.get\(SKIP_HEADER\) === INTERNAL_SKIP_SECRET/);
  });

  // A-12
  it('all five internal self-fetch call sites use INTERNAL_SKIP_SECRET', async () => {
    const { readFileSync } = await import('fs');
    const { resolve } = await import('path');
    const src = readFileSync(resolve(import.meta.dirname, 'middleware.js'), 'utf-8');
    const matches = src.match(/SKIP_HEADER.*INTERNAL_SKIP_SECRET/g) ?? [];
    expect(matches.length).toBeGreaterThanOrEqual(5);
    expect(src).not.toMatch(/\[SKIP_HEADER\]:\s*'1'/);
    expect(src).not.toMatch(/\.set\(SKIP_HEADER,\s*'1'\)/);
  });
});

// ---------------------------------------------------------------------------
// Suite B — New tests: distributed instances, missing config, secret leakage
// ---------------------------------------------------------------------------

describe('SEC-17 B: distributed-instance and configuration safety', () => {
  let fetchSpy;

  beforeEach(() => {
    fetchSpy = okFetch();
    vi.stubGlobal('fetch', fetchSpy);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.resetModules();
    delete process.env.MARKDOWN_INTERNAL_SECRET;
  });

  // B-1: Same secret across two independently loaded instances (simulates two edge workers)
  it('two separately loaded instances use the same env-var secret', async () => {
    process.env.MARKDOWN_INTERNAL_SECRET = TEST_SECRET;

    vi.resetModules();
    const middlewareA = await loadMiddleware();

    vi.resetModules();
    const middlewareB = await loadMiddleware();

    // Trigger a self-fetch on instance A
    await middlewareA(makeRequest(`${ORIGIN}/abcd1234`));
    const secretsA = fetchSpy.mock.calls
      .map(([, opts]) => opts?.headers?.[SKIP_HEADER])
      .filter(Boolean);

    fetchSpy.mockClear();

    // Trigger a self-fetch on instance B
    await middlewareB(makeRequest(`${ORIGIN}/abcd1234`));
    const secretsB = fetchSpy.mock.calls
      .map(([, opts]) => opts?.headers?.[SKIP_HEADER])
      .filter(Boolean);

    // Both instances must use the same env-var value — no per-process randomness
    expect(secretsA[0]).toBe(TEST_SECRET);
    expect(secretsB[0]).toBe(TEST_SECRET);
    expect(secretsA[0]).toBe(secretsB[0]);
  });

  // B-2: Missing secret — external bypass still blocked
  it('external x-markdown-skip:1 is blocked even when MARKDOWN_INTERNAL_SECRET is not set', async () => {
    delete process.env.MARKDOWN_INTERNAL_SECRET;
    vi.resetModules();
    const middleware = await loadMiddleware();

    const req = makeRequest(`${ORIGIN}/abcd1234`, { headers: { [SKIP_HEADER]: '1' } });
    const res = await middleware(req);
    expect(res).toBeTruthy();
    expect(res.headers.get('X-Frame-Options')).toBe('SAMEORIGIN');
    expect(res.headers.get('X-Content-Type-Options')).toBe('nosniff');
  });

  // B-3: Missing secret — guard never fires (empty value cannot match)
  it('x-markdown-skip with empty-string value does not trigger bypass when secret is unset', async () => {
    delete process.env.MARKDOWN_INTERNAL_SECRET;
    vi.resetModules();
    const middleware = await loadMiddleware();

    const req = makeRequest(`${ORIGIN}/abcd1234`, { headers: { [SKIP_HEADER]: '' } });
    const res = await middleware(req);
    expect(res).toBeTruthy();
    expect(res.headers.get('X-Frame-Options')).toBe('SAMEORIGIN');
  });

  // B-4: Missing secret — markdown path works (no infinite loop via /index.md)
  it('homepage markdown request completes without infinite loop when secret is unset', async () => {
    delete process.env.MARKDOWN_INTERNAL_SECRET;
    vi.resetModules();
    const middleware = await loadMiddleware();

    fetchSpy.mockImplementation(() =>
      Promise.resolve(new Response(
        '<html><head><title>Home</title></head><body><h1>Home</h1></body></html>',
        { status: 200, headers: { 'Content-Type': 'text/html; charset=utf-8' } }
      ))
    );

    const req = makeRequest(`${ORIGIN}/`, { headers: { Accept: 'text/markdown, */*;q=0.5' } });
    const res = await middleware(req);
    expect(res).toBeTruthy();
    // Markdown response or pass-through — either way no timeout/recursion
    const calls = fetchSpy.mock.calls.length;
    expect(calls).toBeLessThanOrEqual(5);
  });

  // B-5: Missing secret — /index.md does not loop
  it('/index.md request completes without infinite loop when secret is unset', async () => {
    delete process.env.MARKDOWN_INTERNAL_SECRET;
    vi.resetModules();
    const middleware = await loadMiddleware();

    fetchSpy.mockImplementation(() =>
      Promise.resolve(new Response(
        '<html><head><title>Home</title></head><body><h1>Home</h1></body></html>',
        { status: 200, headers: { 'Content-Type': 'text/html; charset=utf-8' } }
      ))
    );

    const req = makeRequest(`${ORIGIN}/index.md`, { headers: { Accept: 'text/markdown' } });
    const res = await middleware(req);
    // No throw / timeout = no infinite loop
    expect(fetchSpy.mock.calls.length).toBeLessThanOrEqual(5);
    // If a response is produced it should still have security headers
    if (res) {
      expect(res.headers.get('X-Frame-Options')).toBe('SAMEORIGIN');
    }
  });

  // B-6: Secret does not appear in self-fetch target URLs (no query-string leak)
  it('INTERNAL_SKIP_SECRET is never appended to self-fetch URLs', async () => {
    process.env.MARKDOWN_INTERNAL_SECRET = TEST_SECRET;
    vi.resetModules();
    const middleware = await loadMiddleware();

    await middleware(makeRequest(`${ORIGIN}/abcd1234`));
    for (const [url] of fetchSpy.mock.calls) {
      expect(url).not.toContain(TEST_SECRET);
    }
  });

  // B-7: Secret is not set on the redirect-follow retry fetch in serveMarkdownForRequest
  it('redirect-follow retry fetch in serveMarkdownForRequest does not carry the skip header', async () => {
    process.env.MARKDOWN_INTERNAL_SECRET = TEST_SECRET;
    vi.resetModules();
    const middleware = await loadMiddleware();

    let callIndex = 0;
    fetchSpy.mockImplementation(() => {
      callIndex++;
      if (callIndex === 1) {
        // First call: the HTML self-fetch returns a redirect to exercise the retry path
        return Promise.resolve(new Response(null, {
          status: 301,
          headers: { Location: `${ORIGIN}/about` },
        }));
      }
      return Promise.resolve(new Response(
        '<html><head><title>About</title></head><body><h1>About</h1></body></html>',
        { status: 200, headers: { 'Content-Type': 'text/html; charset=utf-8' } }
      ));
    });

    const req = makeRequest(`${ORIGIN}/about`, { headers: { Accept: 'text/markdown, */*;q=0.5' } });
    await middleware(req);

    // Find calls where redirect:'follow' is set — these are retry calls
    const retryCalls = fetchSpy.mock.calls.filter(([, opts]) => opts?.redirect === 'follow');
    expect(retryCalls.length).toBeGreaterThan(0);

    for (const [, opts] of retryCalls) {
      // The retry Headers object is a fresh Headers instance; check .get() not bracket notation
      const headerObj = opts?.headers;
      let val;
      if (headerObj instanceof Headers) {
        val = headerObj.get(SKIP_HEADER);
      } else {
        val = headerObj?.[SKIP_HEADER];
      }
      expect(val).toBeFalsy();
    }
  });

  // B-8: All self-fetch calls use redirect:'manual' (prevents secret from leaking via redirects)
  it('source: all five SKIP_HEADER self-fetch calls include redirect:manual', async () => {
    const { readFileSync } = await import('fs');
    const { resolve } = await import('path');
    const src = readFileSync(resolve(import.meta.dirname, 'middleware.js'), 'utf-8');
    // Count redirect:'manual' occurrences — must cover all five self-fetches.
    const manualCount = (src.match(/redirect:\s*['"]manual['"]/g) ?? []).length;
    expect(manualCount).toBeGreaterThanOrEqual(5);
    // The redirect-follow retry must NOT carry the skip header (new Headers object).
    // Verify it appears as a separate variable, not reusing the headers with the secret.
    expect(src).toMatch(/retryHeaders/);
    // No redirect:'follow' call should use the same headers object as the skip-header fetch.
    // The retry must use retryHeaders, not `headers`.
    expect(src).toMatch(/fetch\(redirected\.toString\(\),\s*\{[^}]*headers:\s*retryHeaders/s);
  });

  // B-9: Legitimate internal self-fetch (correct secret) triggers bypass
  it('internal self-fetch with the correct secret triggers the loop-prevention guard', async () => {
    process.env.MARKDOWN_INTERNAL_SECRET = TEST_SECRET;
    vi.resetModules();
    // Import routeRequest indirectly by testing that a re-entered request
    // (carrying the correct secret) causes middleware to return undefined (pass-through).
    // We simulate this by making a request with the secret value as the skip header.
    const middleware = await loadMiddleware();
    const req = makeRequest(`${ORIGIN}/abcd1234`, { headers: { [SKIP_HEADER]: TEST_SECRET } });
    const res = await middleware(req);
    // Guard fires → routeRequest returns undefined → middleware returns undefined
    expect(res).toBeUndefined();
  });

  // B-10: Security headers are on the outer client-visible response, not consumed intermediates
  it('the external client response carries all five SEC-08 security headers', async () => {
    process.env.MARKDOWN_INTERNAL_SECRET = TEST_SECRET;
    vi.resetModules();
    const middleware = await loadMiddleware();

    fetchSpy.mockImplementation(() =>
      Promise.resolve(new Response(FAKE_HTML, {
        status: 200,
        headers: { 'Content-Type': 'text/html; charset=utf-8' },
      }))
    );

    const req = makeRequest(`${ORIGIN}/abcd1234`);
    const res = await middleware(req);
    expect(res).toBeTruthy();
    expect(res.headers.get('X-Frame-Options')).toBe('SAMEORIGIN');
    expect(res.headers.get('X-Content-Type-Options')).toBe('nosniff');
    expect(res.headers.get('Permissions-Policy')).toBeTruthy();
    expect(res.headers.get('Referrer-Policy')).toBeTruthy();
    expect(res.headers.get('Content-Security-Policy-Report-Only')).toBeTruthy();
  });

  // B-11: Path-specific Referrer-Policy is applied on the outer response
  it('path-specific Referrer-Policy is set on markdown responses', async () => {
    process.env.MARKDOWN_INTERNAL_SECRET = TEST_SECRET;
    vi.resetModules();
    const middleware = await loadMiddleware();

    fetchSpy.mockImplementation(() =>
      Promise.resolve(new Response(
        '<html><head><title>About</title></head><body><p>text</p></body></html>',
        { status: 200, headers: { 'Content-Type': 'text/html; charset=utf-8' } }
      ))
    );

    const req = makeRequest(`${ORIGIN}/about`, { headers: { Accept: 'text/markdown, */*;q=0.5' } });
    const res = await middleware(req);
    expect(res).toBeTruthy();
    expect(res.headers.get('Referrer-Policy')).toBeTruthy();
  });

  // B-12: MARKDOWN_INTERNAL_SECRET must not appear in env prefix VITE_ (source check)
  it('source: MARKDOWN_INTERNAL_SECRET does not use the VITE_ prefix', async () => {
    const { readFileSync } = await import('fs');
    const { resolve } = await import('path');
    const src = readFileSync(resolve(import.meta.dirname, 'middleware.js'), 'utf-8');
    expect(src).not.toMatch(/VITE_MARKDOWN_INTERNAL_SECRET/);
    expect(src).toMatch(/process\.env\.MARKDOWN_INTERNAL_SECRET/);
  });
});
