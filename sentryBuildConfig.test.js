// @vitest-environment node
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it } from 'vitest';
import viteConfig from './vite.config.js';
import pkg from './package.json';
import { SOURCEMAP_GLOB, sentryPluginOptions, sentryUploadRequested } from './sentryBuildConfig.js';
import { findPublicSourceMaps } from './scripts/check-no-public-sourcemaps.mjs';

const FAKE_TOKEN = 'sntrys_fixture-token-value';

describe('SEC-09 Sentry source-map build options', () => {
    it('builds hidden source maps and wires the Sentry plugin', () => {
        const config = viteConfig({ mode: 'production', command: 'build' });
        expect(config.build.sourcemap).toBe('hidden');
        const names = config.plugins.flat(Infinity).filter(Boolean).map((plugin) => plugin.name);
        expect(names.some((name) => /^sentry-/.test(name))).toBe(true);
    });

    it.each([
        ['no configuration', {}],
        ['a token alone (local .env)', { SENTRY_AUTH_TOKEN: FAKE_TOKEN }],
        ['a non-true flag', { SENTRY_UPLOAD_SOURCEMAPS: '1', SENTRY_AUTH_TOKEN: FAKE_TOKEN }],
    ])('does not upload with %s, but still deletes maps and keeps Debug IDs', (_label, env) => {
        const options = sentryPluginOptions(env);
        expect(sentryUploadRequested(env)).toBe(false);
        expect(options.sourcemaps.disable).toBe('disable-upload'); // still stamps Debug IDs
        expect(options.sourcemaps.filesToDeleteAfterUpload).toEqual([SOURCEMAP_GLOB]);
        expect(options).not.toHaveProperty('authToken');
        expect(options.release).toEqual({ create: false, finalize: false });
        expect(options.errorHandler).toBeUndefined();
        expect(options.telemetry).toBe(false);
        expect(JSON.stringify(options)).not.toContain(FAKE_TOKEN);
    });

    it('uploads only on explicit opt-in, then deletes the maps', () => {
        const options = sentryPluginOptions({ SENTRY_UPLOAD_SOURCEMAPS: 'true', SENTRY_AUTH_TOKEN: FAKE_TOKEN });
        expect(options.sourcemaps.disable).toBe(false);
        expect(options.sourcemaps.filesToDeleteAfterUpload).toEqual([SOURCEMAP_GLOB]);
        expect(options.authToken).toBe(FAKE_TOKEN);
        expect(options).toMatchObject({ org: 'sendbycloud', project: 'sbc-frontend' });
    });

    it('fails clearly, without the token, when upload is requested but the token is missing', () => {
        for (const token of [undefined, '', '   ']) {
            expect(() => sentryPluginOptions({ SENTRY_UPLOAD_SOURCEMAPS: 'true', SENTRY_AUTH_TOKEN: token }))
                .toThrow(/SENTRY_UPLOAD_SOURCEMAPS=true but SENTRY_AUTH_TOKEN is not set/);
        }
    });

    it('turns an upload failure into a build failure and redacts the token', () => {
        const { errorHandler } = sentryPluginOptions({ SENTRY_UPLOAD_SOURCEMAPS: 'TRUE', SENTRY_AUTH_TOKEN: FAKE_TOKEN });
        let thrown;
        try {
            errorHandler(new Error(`401 for token ${FAKE_TOKEN}`));
        } catch (error) {
            thrown = error;
        }
        expect(thrown?.message).toMatch(/Sentry source-map upload failed; release build stopped/);
        expect(thrown.message).not.toContain(FAKE_TOKEN);
        expect(thrown.message).toContain('[redacted]');
    });

    it('runs the guard as the last build step', () => {
        expect(pkg.scripts.build.split('&&').at(-1).trim()).toBe('node scripts/check-no-public-sourcemaps.mjs');
    });
});

describe('SEC-09 public source-map guard', () => {
    const dirs = [];
    const dist = (files) => {
        const dir = mkdtempSync(join(tmpdir(), 'sbc-sec09-'));
        dirs.push(dir);
        for (const [name, body] of Object.entries(files)) {
            mkdirSync(join(dir, name, '..'), { recursive: true });
            writeFileSync(join(dir, name), body);
        }
        return dir;
    };
    afterEach(() => dirs.splice(0).forEach((dir) => rmSync(dir, { recursive: true, force: true })));

    it('accepts a clean build with Sentry debugId comments and map-related string literals', () => {
        const dir = dist({
            'index.html': '<script type="module" src="/assets/index.js"></script>',
            'assets/index.js': 'console.log(1);\n//# debugId=0b1e3d4c-aaaa-bbbb-cccc-000000000000\n',
            'assets/lib.js': 'const s="//# sourceMappingURL=";const t=/sourceMappingURL=/;',
            'assets/index.css': 'body{color:red}',
        });
        expect(findPublicSourceMaps(dir)).toEqual([]);
    });

    it.each([
        ['a .map file', { 'assets/index.js.map': '{}' }, /source map file: assets\/index\.js\.map/],
        ['a nested CSS map', { 'blog/x.css.map': '{}' }, /source map file/],
        ['a JS reference', { 'assets/a.js': 'x()\n//# sourceMappingURL=a.js.map' }, /reference: assets\/a\.js/],
        ['an .mjs worker reference', { 'assets/w.mjs': 'x()\n//@ sourceMappingURL=w.mjs.map' }, /reference/],
        ['a CSS reference', { 'assets/a.css': 'a{}\n/*# sourceMappingURL=a.css.map */' }, /reference/],
        ['an inline data-URI map', { 'assets/b.js': 'x()\n//# sourceMappingURL=data:application/json;base64,e30=' }, /reference/],
        ['an HTML reference', { 'p.html': '<script>\n//# sourceMappingURL=p.js.map\n</script>' }, /reference/],
    ])('rejects %s', (_label, files, problem) => {
        expect(findPublicSourceMaps(dist(files)).join('\n')).toMatch(problem);
    });

    it('fails the CLI with a non-zero exit code', () => {
        const script = fileURLToPath(new URL('./scripts/check-no-public-sourcemaps.mjs', import.meta.url));
        const bad = dist({ 'assets/a.js.map': '{}' });
        expect(() => execFileSync(process.execPath, [script, bad], { stdio: 'pipe' })).toThrow();
        const good = dist({ 'assets/a.js': 'x()' });
        expect(execFileSync(process.execPath, [script, good], { encoding: 'utf8' })).toMatch(/No public source maps/);
    });
});
