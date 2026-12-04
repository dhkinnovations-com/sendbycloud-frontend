#!/usr/bin/env node
/**
 * SEC-08 Phase B: keep vercel.json's Report-Only CSP in step with security/contentSecurityPolicy.js.
 *
 *   node scripts/sync-csp-headers.mjs              write the production policy into vercel.json
 *   node scripts/sync-csp-headers.mjs --check      exit 1 if vercel.json is out of date
 *   node scripts/sync-csp-headers.mjs --print-hashes [dir]
 *                                                   list inline-script hashes in index.html,
 *                                                   public/mitm.html and every HTML file in dir
 *                                                   (e.g. dist), and flag any the policy lacks
 */
import { readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { inlineScriptHashes } from './cspInlineScripts.mjs';
import {
    CSP_REPORT_ONLY_HEADER,
    FRONTEND_CSP_REPORT_ONLY,
    INLINE_SCRIPT_HASHES,
} from '../security/contentSecurityPolicy.js';

const root = fileURLToPath(new URL('..', import.meta.url));
const vercelPath = join(root, 'vercel.json');

function htmlFiles(dir) {
    return readdirSync(dir).flatMap((name) => {
        const path = join(dir, name);
        if (statSync(path).isDirectory()) return htmlFiles(path);
        return path.endsWith('.html') ? [path] : [];
    });
}

function printHashes(dir) {
    const files = [join(root, 'index.html'), join(root, 'public/mitm.html')];
    if (dir) files.push(...htmlFiles(join(root, dir)));
    const known = new Set(Object.values(INLINE_SCRIPT_HASHES));
    let missing = 0;
    for (const file of files) {
        for (const hash of inlineScriptHashes(readFileSync(file, 'utf8'))) {
            const ok = known.has(hash);
            if (!ok) missing += 1;
            console.log(`${ok ? 'ok     ' : 'MISSING'} ${hash} ${file.slice(root.length)}`);
        }
    }
    process.exitCode = missing ? 1 : 0;
}

function syncVercel(check) {
    const original = readFileSync(vercelPath, 'utf8');
    const config = JSON.parse(original);
    const baseline = config.headers.find((rule) => rule.source === '/(.*)' && !rule.has && !rule.missing);
    if (!baseline) throw new Error('vercel.json has no catch-all header rule');
    const entry = { key: CSP_REPORT_ONLY_HEADER, value: FRONTEND_CSP_REPORT_ONLY };
    const index = baseline.headers.findIndex(({ key }) => key.toLowerCase() === entry.key.toLowerCase());
    if (index === -1) baseline.headers.push(entry);
    else baseline.headers[index] = entry;
    const updated = `${JSON.stringify(config, null, 2)}\n`;
    if (check) {
        if (updated !== original) {
            console.error('vercel.json CSP is out of date. Run: node scripts/sync-csp-headers.mjs');
            process.exitCode = 1;
        }
        return;
    }
    writeFileSync(vercelPath, updated);
    console.log('vercel.json Report-Only CSP updated');
}

const args = process.argv.slice(2);
if (args[0] === '--print-hashes') printHashes(args[1]);
else syncVercel(args.includes('--check'));
