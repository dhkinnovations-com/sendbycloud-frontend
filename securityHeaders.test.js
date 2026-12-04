// @vitest-environment node
import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import vercel from './vercel.json';
import { frontendReferrerPolicy } from './src/shared/utils/referrerPolicy.js';
import { FRONTEND_CSP_REPORT_ONLY } from './security/contentSecurityPolicy.js';
import multipartDownload from './src/shared/services/downloadToDiskMultipart.js?raw';
import zipDownload from './src/shared/services/downloadZipClientSide.js?raw';

const site = 'https://www.sendbycloud.com';
const policyHeaders = {
    'x-content-type-options': 'nosniff',
    'x-frame-options': 'SAMEORIGIN',
    'permissions-policy': 'camera=(), microphone=(), geolocation=()',
    // SEC-08 Phase B: observe-only policy; never the enforced header.
    'content-security-policy-report-only': FRONTEND_CSP_REPORT_ONLY,
};
const defaultReferrer = 'strict-origin-when-cross-origin';
const shell = '<html><head><title>Test page</title></head><body>Page</body></html>';
const mitm = readFileSync(new URL('./public/mitm.html', import.meta.url), 'utf8');
const serviceWorker = readFileSync(new URL('./public/sw.js', import.meta.url), 'utf8');

function matchedHeaders(path) {
    const url = new URL(path, site);
    const queryKeyExists = ({ type, key }) => type === 'query' && url.searchParams.has(key);
    return vercel.headers.filter((rule) =>
        new RegExp(`^${rule.source}$`).test(url.pathname) &&
        (!rule.has || rule.has.every(queryKeyExists)) &&
        (!rule.missing || !rule.missing.some(queryKeyExists))
    ).flatMap((rule) => rule.headers.map(({ key, value }) => [key.toLowerCase(), value]));
}

describe('frontend Vercel baseline', () => {
    it.each([
        ['/', defaultReferrer], ['/about', defaultReferrer],
        ['/about/index.html', defaultReferrer], ['/blog/example', defaultReferrer],
        ['/transfer/TEST123', defaultReferrer], ['/my-account/settings', defaultReferrer],
        ['/not-found/index.html', defaultReferrer], ['/index.md', defaultReferrer],
        ['/mitm.html', defaultReferrer], ['/sw.js', defaultReferrer],
        ['/assets/index.js', defaultReferrer], ['/assets/index.css', defaultReferrer],
        ['/reset-password/', 'no-referrer'], ['/verify-email', 'no-referrer'],
        ['/VERIFY-EMAIL', 'no-referrer'], ['/reset-password.html', 'no-referrer'],
        ['/reset-password-not-a-route', defaultReferrer],
        ['/my-account?token=fixture', 'no-referrer'], ['/verify-email?token=', 'no-referrer'],
    ])('sets one value per baseline header on %s', (path, referrer) => {
        const headers = matchedHeaders(path);
        const asMap = Object.fromEntries(headers);
        expect(Object.keys(asMap)).toHaveLength(headers.length);
        expect(asMap).toMatchObject({ ...policyHeaders, 'referrer-policy': referrer });
        expect(frontendReferrerPolicy(new URL(path, site).pathname, new URL(path, site).search)).toBe(referrer);
        for (const name of ['strict-transport-security', 'content-security-policy',
            'cross-origin-opener-policy',
            'cross-origin-embedder-policy', 'cross-origin-resource-policy']) {
            expect(asMap).not.toHaveProperty(name);
        }
    });

    it('allows the same-origin StreamSaver iframe and Service Worker', () => {
        expect(multipartDownload).toContain("streamSaver.mitm = '/mitm.html'");
        expect(zipDownload).toContain("streamSaver.mitm = '/mitm.html'");
        expect(mitm).toContain("navigator.serviceWorker.register('sw.js', { scope: './' })");
        expect(serviceWorker).toContain("new Response(stream, { headers: responseHeaders })");
        expect(serviceWorker).toContain("'application/octet-stream; charset=utf-8'");
        expect(serviceWorker).toContain('"default-src \'none\'"');
        expect(Object.fromEntries(matchedHeaders('/mitm.html'))['x-frame-options']).toBe('SAMEORIGIN');
    });

    it('SEC-10: mitm.html validates origin before queuing and processing messages', () => {
        // early-queue guard: untrusted origins must be rejected
        expect(mitm).toContain('if (evt.origin !== TRUSTED_ORIGIN) return');
        // onMessage guard: untrusted origins must be rejected in the handler too
        expect(mitm).toContain('if (event.origin !== TRUSTED_ORIGIN)');
        // opener ready signal must not use wildcard target
        expect(mitm).not.toContain("postMessage('StreamSaver::loadedPopup', '*')");
        expect(mitm).toContain("postMessage('StreamSaver::loadedPopup', TRUSTED_ORIGIN)");
    });

    it('SEC-10: mitm.html validates event.source before processing messages', () => {
        expect(mitm).toContain('event.source !== window.opener');
        expect(mitm).toContain('event.source !== window.parent');
    });

    it('SEC-10: sw.js validates sender origin on every non-ping message', () => {
        expect(serviceWorker).toContain("event.origin !== swOrigin");
        expect(serviceWorker).toContain("Rejected message from untrusted origin");
    });

    it('SEC-10: sw.js rejects messages without a MessageChannel port', () => {
        expect(serviceWorker).toContain("Rejected message without a MessageChannel port");
    });

    it('SEC-10: sw.js enforces synthetic URL structure via isValidDownloadUrl', () => {
        expect(serviceWorker).toContain('function isValidDownloadUrl');
        expect(serviceWorker).toContain('!isValidDownloadUrl(downloadUrl, swOrigin)');
        expect(serviceWorker).toContain('Rejected invalid download URL');
    });

    it('SEC-10: sw.js validates event.source is a same-origin client', () => {
        expect(serviceWorker).toContain('event.source.url.startsWith(swOrigin');
        expect(serviceWorker).toContain('non-same-origin client source');
    });

    it('SEC-10: sw.js only passes through allowed headers (Content-Length, Content-Disposition)', () => {
        expect(serviceWorker).toContain("ALLOWED_PASSTHROUGH_HEADERS");
        expect(serviceWorker).toContain("'content-length'");
        expect(serviceWorker).toContain("'content-disposition'");
        // The old unchecked header copy pattern must be gone
        expect(serviceWorker).not.toContain("headers.has('Content-Length')");
        expect(serviceWorker).not.toContain("headers.has('Content-Disposition')");
    });

    it('SEC-10: sw.js response always sets Content-Type to octet-stream regardless of caller headers', () => {
        expect(serviceWorker).toContain("'application/octet-stream; charset=utf-8'");
        // Content-Type must be in the fixed header block, not in ALLOWED_PASSTHROUGH_HEADERS
        expect(serviceWorker).not.toContain("'content-type'");
    });

    it('SEC-10: sw.js Service-Worker-Allowed header is configured in vercel.json', () => {
        const rule = vercel.headers.find(h => h.source === '/sw.js');
        expect(rule).toBeDefined();
        const swa = rule.headers.find(h => h.key === 'Service-Worker-Allowed');
        expect(swa).toBeDefined();
        expect(swa.value).toBe('/');
        const cc = rule.headers.find(h => h.key === 'Cache-Control');
        expect(cc?.value).toBe('no-store');
    });
});

const PRIVATE_NO_STORE = 'private, no-store';
const shellFetch = () => vi.fn(async (url) => new URL(url).pathname === '/index.md'
    ? new Response('# Test', { headers: { 'Content-Type': 'text/markdown' } })
    : new Response(shell, { headers: { 'Content-Type': 'text/html' } }));

async function loadMiddleware() {
    const mod = await import('./middleware.js');
    return mod.default;
}

describe('frontend edge responses', () => {
    let middleware;

    afterEach(() => {
        vi.unstubAllGlobals();
        vi.resetModules();
        delete process.env.MARKDOWN_INTERNAL_SECRET;
    });

    beforeEach(async () => {
        vi.resetModules();
        vi.stubGlobal('fetch', shellFetch());
        middleware = await loadMiddleware();
    });

    it.each([
        ['/transfer/TEST123', 'text/html', 200, defaultReferrer, 'public, max-age=0, must-revalidate'],
        ['/my-account/settings', 'text/html', 200, defaultReferrer, 'private, no-cache, no-store, must-revalidate'],
        ['/example/unknown-page', 'text/html', 404, defaultReferrer, 'public, max-age=0, must-revalidate'],
    ])('keeps status and caching and adds the baseline on %s', async (path, accept, status, referrer, cache) => {
        const response = await middleware(new Request(site + path, { headers: { Accept: accept } }));
        expect(response.status).toBe(status);
        expect(response.headers.get('cache-control')).toBe(cache);
        expect(response.headers.get('referrer-policy')).toBe(referrer);
        for (const [key, value] of Object.entries(policyHeaders)) expect(response.headers.get(key)).toBe(value);
        expect(response.headers.get('content-security-policy')).toBeNull();
        expect(response.headers.get('content-type')).toContain(accept);
    });

    it('homepage markdown uses public max-age=3600 when MARKDOWN_INTERNAL_SECRET is configured', async () => {
        process.env.MARKDOWN_INTERNAL_SECRET = 'test-markdown-secret';
        vi.resetModules();
        vi.stubGlobal('fetch', shellFetch());
        middleware = await loadMiddleware();
        const response = await middleware(new Request(site + '/', { headers: { Accept: 'text/markdown' } }));
        expect(response.status).toBe(200);
        expect(response.headers.get('cache-control')).toBe('public, max-age=3600');
        expect(response.headers.get('referrer-policy')).toBe(defaultReferrer);
        expect(response.headers.get('link')).toContain('api-catalog');
        expect(response.headers.get('vary')).toContain('Accept');
    });

    it('homepage markdown uses public max-age=0 when MARKDOWN_INTERNAL_SECRET is not configured', async () => {
        delete process.env.MARKDOWN_INTERNAL_SECRET;
        vi.resetModules();
        vi.stubGlobal('fetch', vi.fn(async () => new Response(shell, {
            headers: { 'Content-Type': 'text/html; charset=utf-8' },
        })));
        middleware = await loadMiddleware();
        const response = await middleware(new Request(site + '/', { headers: { Accept: 'text/markdown' } }));
        expect(response.status).toBe(200);
        expect(response.headers.get('cache-control')).toBe('public, max-age=0, must-revalidate');
        expect(response.headers.get('referrer-policy')).toBe(defaultReferrer);
    });

    it('reset-password trailing-slash redirect is private no-store with CDN headers', async () => {
        const response = await middleware(new Request(site + '/reset-password/?token=fixture', {
            headers: { Accept: 'text/html' },
        }));
        expect(response.status).toBe(301);
        expect(response.headers.get('location')).toBe(site + '/reset-password?token=fixture');
        expect(response.headers.get('cache-control')).toBe(PRIVATE_NO_STORE);
        expect(response.headers.get('cdn-cache-control')).toBe('no-store');
        expect(response.headers.get('vercel-cdn-cache-control')).toBe('no-store');
        expect(response.headers.get('referrer-policy')).toBe('no-referrer');
        expect(response.headers.get('x-robots-tag')).toBe('noindex, nofollow');
    });

    it.each([
        ['/verify-email/?token=fixture', '/verify-email?token=fixture'],
        ['/verify-email/', '/verify-email'],
    ])('sensitive auth trailing-slash redirect %s → private no-store', async (from, to) => {
        const response = await middleware(new Request(site + from, { headers: { Accept: 'text/html' } }));
        expect(response.status).toBe(301);
        expect(response.headers.get('location')).toBe(site + to);
        expect(response.headers.get('cache-control')).toBe(PRIVATE_NO_STORE);
        expect(response.headers.get('cdn-cache-control')).toBe('no-store');
        expect(response.headers.get('vercel-cdn-cache-control')).toBe('no-store');
    });

    it('leaves static and prerendered responses to Vercel', async () => {
        for (const path of ['/about', '/verify-email?token=fixture', '/mitm.html', '/sw.js']) {
            expect(await middleware(new Request(site + path))).toBeUndefined();
        }
    });
});
