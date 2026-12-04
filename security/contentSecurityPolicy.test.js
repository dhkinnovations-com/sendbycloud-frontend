// @vitest-environment node
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import vercel from '../vercel.json';
import { inlineScriptHashes } from '../scripts/cspInlineScripts.mjs';
import {
    CSP_REPORT_ONLY_HEADER,
    FRONTEND_CSP_ENVIRONMENTS,
    FRONTEND_CSP_REPORT_ONLY,
    INLINE_SCRIPT_HASHES,
    buildFrontendCsp,
    frontendCspFor,
} from './contentSecurityPolicy.js';

const root = new URL('..', import.meta.url);
const read = (path) => readFileSync(new URL(path, root), 'utf8');
const KNOWN_DIRECTIVES = new Set([
    'default-src', 'script-src', 'style-src', 'img-src', 'media-src', 'font-src', 'connect-src',
    'frame-src', 'worker-src', 'child-src', 'manifest-src', 'object-src', 'base-uri',
    'form-action', 'frame-ancestors',
]);
const SOURCE = /^(?:'(?:self|none|unsafe-inline|sha256-[A-Za-z0-9+/]{43}=)'|data:|blob:|(?:https|wss):\/\/[a-z0-9.-]+(?::\d+)?(?:\/[A-Za-z0-9/._-]*)?|(?:http|ws):\/\/(?:localhost|127\.0\.0\.1)(?::\d+)?)$/;

function parse(policy) {
    const directives = new Map();
    for (const part of policy.split(';')) {
        const [name, ...sources] = part.trim().split(/\s+/);
        expect(directives.has(name), `duplicate directive ${name}`).toBe(false);
        directives.set(name, sources);
    }
    return directives;
}
const production = parse(FRONTEND_CSP_REPORT_ONLY);
const sources = (name) => production.get(name);

describe('frontend CSP syntax', () => {
    it.each(['production', 'local'])('the %s policy uses only known directives and valid sources', (env) => {
        const policy = frontendCspFor(env);
        expect(policy).not.toMatch(/[\r\n,]/);
        for (const [name, list] of parse(policy)) {
            expect(KNOWN_DIRECTIVES.has(name), name).toBe(true);
            expect(list.length, name).toBeGreaterThan(0);
            expect(new Set(list).size, `duplicate source in ${name}`).toBe(list.length);
            for (const source of list) expect(source, `${name} ${source}`).toMatch(SOURCE);
        }
    });

    it('never weakens script execution or adds unrestricted sources', () => {
        for (const [, list] of production) {
            for (const banned of ['*', "'unsafe-eval'", 'https:', 'http:', 'wss:', "'strict-dynamic'"]) {
                expect(list).not.toContain(banned);
            }
            expect(list.some((source) => source.includes('*'))).toBe(false);
        }
        expect(sources('script-src')).not.toContain("'unsafe-inline'");
        expect(sources('script-src')).not.toContain('data:');
        expect(sources('script-src')).not.toContain('blob:');
        expect(sources('object-src')).toEqual(["'none'"]);
        expect(sources('base-uri')).toEqual(["'self'"]);
        expect(sources('frame-ancestors')).toEqual(["'self'"]);
    });
});

describe('frontend CSP resource origins', () => {
    const cfg = FRONTEND_CSP_ENVIRONMENTS.production;
    it.each([
        ['API (uploads, downloads, HLS, native download iframe)', ['connect-src', 'media-src', 'img-src', 'frame-src'], cfg.apiOrigins[0]],
        ['SBC CDN (backgrounds, previews, downloads)', ['connect-src', 'media-src', 'img-src', 'frame-src'], 'https://cdn.sendbycloud.com'],
        ['R2 presigned storage', ['connect-src', 'media-src', 'img-src', 'frame-src'], cfg.storageOrigins[0]],
        ['Firebase auth helper iframe', ['frame-src'], 'https://auth.sendbycloud.com'],
        ['Firebase auth APIs', ['connect-src'], 'https://identitytoolkit.googleapis.com'],
        ['Firebase token refresh', ['connect-src'], 'https://securetoken.googleapis.com'],
        ['gapi (Firebase popup + Drive Picker)', ['script-src'], 'https://apis.google.com'],
        ['Google Identity Services script', ['script-src'], 'https://accounts.google.com/gsi/client'],
        ['Google Identity Services iframe', ['frame-src', 'connect-src'], 'https://accounts.google.com/gsi/'],
        ['Google Identity Services styles', ['style-src'], 'https://accounts.google.com/gsi/style'],
        ['Drive Picker', ['frame-src'], 'https://docs.google.com'],
        ['Sentry ingest', ['connect-src'], 'https://o4512349396008960.ingest.us.sentry.io'],
        ['consented analytics loader', ['script-src'], 'https://www.googletagmanager.com'],
        ['consented analytics collection', ['connect-src'], 'https://region1.google-analytics.com'],
        ['desktop bridge', ['connect-src'], 'http://127.0.0.1:19999'],
        ['Google profile photos', ['img-src'], 'https://lh3.googleusercontent.com'],
    ])('allows %s', (_label, directives, origin) => {
        for (const directive of directives) expect(sources(directive), directive).toContain(origin);
    });

    it('allows the same-origin helpers, workers and generated media the app relies on', () => {
        expect(sources('worker-src')).toEqual(["'self'", 'blob:']); // sw.js, spreadsheet/PDF workers, hls.js
        expect(sources('frame-src')).toEqual(expect.arrayContaining(["'self'", 'blob:'])); // mitm.html, PDF
        expect(sources('media-src')).toContain('blob:'); // HLS MediaSource, local previews
        expect(sources('img-src')).toEqual(expect.arrayContaining(['data:', 'blob:'])); // DOCX images, thumbnails
        expect(sources('font-src')).toEqual(["'self'", 'data:']);
        expect(sources('script-src')).toContain(INLINE_SCRIPT_HASHES.streamSaverMitm);
        expect(read('src/shared/services/downloadToDiskMultipart.js')).toContain("streamSaver.mitm = '/mitm.html'");
        expect(read('public/mitm.html')).toContain("navigator.serviceWorker.register('sw.js'");
    });

    it('confines data: and blob: to non-script directives', () => {
        for (const [name, list] of production) {
            if (list.includes('data:')) expect(['img-src', 'font-src']).toContain(name);
            if (list.includes('blob:')) {
                expect(['img-src', 'media-src', 'frame-src', 'worker-src', 'child-src']).toContain(name);
            }
        }
    });
});

describe('frontend CSP environments and configuration', () => {
    it('adds the local API only to the local policy', () => {
        expect(frontendCspFor('local')).toContain('http://localhost:3000');
        expect(FRONTEND_CSP_REPORT_ONLY).not.toContain('localhost');
        expect(() => frontendCspFor('staging')).toThrow(/Unknown CSP environment/);
    });

    const base = FRONTEND_CSP_ENVIRONMENTS.production;
    it.each([
        ['missing list', { apiOrigins: undefined }, /apiOrigins" is missing/],
        ['empty list', { storageOrigins: [] }, /storageOrigins" is missing/],
        ['missing value', { sentryIngestOrigin: '' }, /sentryIngestOrigin" is missing/],
        ['unresolved Vite placeholder', { cdnOrigins: ['https://%VITE_CDN%'] }, /not a valid URL|concrete/],
        ['template placeholder', { cdnOrigins: ['https://${CDN_HOST}'] }, /concrete origin/],
        ['undefined interpolation', { apiOrigins: ['https://undefined'] }, /concrete origin/],
        ['wildcard host', { storageOrigins: ['https://*.r2.cloudflarestorage.com'] }, /concrete origin/],
        ['path or query', { apiOrigins: ['https://transfer.sendbycloud.com/api?x=1'] }, /bare origin/],
        ['credentials', { apiOrigins: ['https://user:pass@transfer.sendbycloud.com'] }, /bare origin/],
        ['plain http for a public host', { cdnOrigins: ['http://cdn.sendbycloud.com'] }, /https/],
    ])('rejects a %s', (_label, override, error) => {
        expect(() => buildFrontendCsp({ ...base, ...override })).toThrow(error);
    });

    it('fails without any config', () => {
        expect(() => buildFrontendCsp()).toThrow(/missing/);
    });
});

describe('frontend CSP privacy', () => {
    it('sends no reports anywhere', () => {
        for (const env of ['production', 'local']) {
            expect(frontendCspFor(env)).not.toMatch(/report-uri|report-to|report-sample/);
        }
        expect(JSON.stringify(vercel)).not.toMatch(/Report-To|Reporting-Endpoints|NEL/);
    });

    it('carries no credentials, keys, tokens or query strings', () => {
        expect(FRONTEND_CSP_REPORT_ONLY).not.toMatch(/[@?#&]|eyJ[A-Za-z0-9_-]{10,}|access_?token|apikey|secret|password|X-Amz-/i);
        const sentryDsnKey = /https:\/\/([^@]+)@/.exec(read('.env.example') + (existsSync(new URL('.env', root)) ? read('.env') : ''))?.[1];
        if (sentryDsnKey) expect(FRONTEND_CSP_REPORT_ONLY).not.toContain(sentryDsnKey);
    });

    it('does not forward CSP violation events to Sentry or any logger', () => {
        const files = [];
        (function walk(dir) {
            for (const name of readdirSync(dir)) {
                const path = join(dir, name);
                if (statSync(path).isDirectory()) walk(path);
                else if (/\.(jsx?|mjs)$/.test(name) && !/\.test\./.test(name)) files.push(path);
            }
        })(fileURLToPath(new URL('../src', import.meta.url)));
        for (const file of files) {
            expect(readFileSync(file, 'utf8'), file).not.toMatch(/securitypolicyviolation|ReportingObserver/i);
        }
    });
});

describe('frontend CSP coverage', () => {
    it('keeps vercel.json in step with the generator', () => {
        const script = fileURLToPath(new URL('../scripts/sync-csp-headers.mjs', import.meta.url));
        expect(() => execFileSync(process.execPath, [script, '--check'], { stdio: 'pipe' })).not.toThrow();
        const rules = vercel.headers.flatMap((rule) => rule.headers.map((h) => [rule.source, h.key.toLowerCase(), h.value]));
        const reportOnly = rules.filter(([, key]) => key === CSP_REPORT_ONLY_HEADER.toLowerCase());
        expect(reportOnly).toEqual([['/(.*)', CSP_REPORT_ONLY_HEADER.toLowerCase(), FRONTEND_CSP_REPORT_ONLY]]);
        expect(rules.some(([, key]) => key === 'content-security-policy')).toBe(false);
    });

    it('hashes every inline script in the HTML shell and StreamSaver helper', () => {
        const allowed = new Set(Object.values(INLINE_SCRIPT_HASHES));
        const shell = inlineScriptHashes(read('index.html'));
        expect(shell).toEqual([INLINE_SCRIPT_HASHES.sessionBoot, INLINE_SCRIPT_HASHES.themeBoot]);
        expect(inlineScriptHashes(read('public/mitm.html'))).toEqual([INLINE_SCRIPT_HASHES.streamSaverMitm]);
        for (const hash of [...shell]) expect(allowed.has(hash)).toBe(true);
    });

    it('ignores JSON-LD data blocks and external scripts when hashing', () => {
        const html = '<script type="application/ld+json">{"a":1}</script><script src="/x.js"></script><script>1</script>';
        expect(inlineScriptHashes(html)).toHaveLength(1);
    });

    const dist = new URL('../dist/', import.meta.url);
    it.skipIf(!existsSync(dist))('hashes every inline script in the prerendered build output', () => {
        const allowed = new Set(Object.values(INLINE_SCRIPT_HASHES));
        const pages = [];
        (function walk(dir) {
            for (const name of readdirSync(dir)) {
                const path = join(dir, name);
                if (statSync(path).isDirectory()) walk(path);
                else if (name.endsWith('.html')) pages.push(path);
            }
        })(fileURLToPath(dist));
        expect(pages.length).toBeGreaterThan(1);
        for (const page of pages) {
            const html = readFileSync(page, 'utf8');
            for (const hash of inlineScriptHashes(html)) expect(allowed.has(hash), page).toBe(true);
            expect(html, page).not.toMatch(/\son[a-z]+\s*=\s*["']/i);
            expect(html, page).not.toMatch(/(?:href|src)\s*=\s*["']javascript:/i);
            expect(html, page).not.toMatch(/http-equiv=["']Content-Security-Policy/i);
        }
    });
});
