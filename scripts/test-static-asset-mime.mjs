import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { test } from 'node:test';
import { fileURLToPath, pathToFileURL } from 'node:url';

// Run with node --test after building both apps.
const javascript = /^(?:text|application)\/(?:javascript|ecmascript)(?:;|$)/i;

for (const [app, root, workerPaths] of [
    ['frontend', new URL('../', import.meta.url), [/^pdf\.worker.*\.mjs$/, /^spreadsheetPreview\.worker.*\.js$/]],
    ['admin', new URL('../../sbc-admin/', import.meta.url), []],
]) {
    test(`${app} production assets use browser-compatible MIME types under nosniff`, async () => {
        const require = createRequire(new URL('package.json', root));
        const { preview } = await import(pathToFileURL(require.resolve('vite')).href);
        const server = await preview({
            configFile: false,
            root: fileURLToPath(root),
            preview: { host: '127.0.0.1', port: 0, headers: { 'X-Content-Type-Options': 'nosniff' } },
        });
        try {
            const origin = `http://127.0.0.1:${server.httpServer.address().port}`;
            const html = await readFile(new URL('dist/index.html', root), 'utf8');
            assert.doesNotMatch(html, /<meta\s+name="referrer"/i, 'The shared shell must honor response policy');
            const assets = await readdir(new URL('dist/assets/', root));
            const modulePath = html.match(/<script[^>]+src="(\/assets\/[^"]+\.js)"/)?.[1];
            const cssPath = html.match(/<link[^>]+href="(\/assets\/[^"]+\.css)"/)?.[1];
            assert.ok(modulePath && cssPath, 'Missing built entrypoint or stylesheet');
            const requests = [['/index.html', /^text\/html\b/], [modulePath, javascript], [cssPath, /^text\/css\b/]];
            if (app === 'frontend') {
                requests.push(['/mitm.html', /^text\/html\b/], ['/sw.js', javascript]);
                for (const pattern of workerPaths) {
                    const worker = assets.find((file) => pattern.test(file));
                    assert.ok(worker, `Missing built worker ${pattern}`);
                    requests.push([`/assets/${worker}`, javascript]);
                }
            }
            for (const [path, mime] of requests) {
                const response = await fetch(origin + path, { method: 'HEAD', signal: AbortSignal.timeout(5000) });
                assert.equal(response.status, 200, path);
                assert.match(response.headers.get('content-type') ?? '', mime, path);
                assert.equal(response.headers.get('x-content-type-options'), 'nosniff', path);
            }
        } finally {
            await new Promise((resolve, reject) => server.httpServer.close((error) => error ? reject(error) : resolve()));
        }
    });
}
