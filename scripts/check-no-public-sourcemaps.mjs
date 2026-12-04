#!/usr/bin/env node
/**
 * SEC-09 post-build guard: fail if dist would publish source maps.
 *
 * Fails on any *.map file, or on a sourceMappingURL comment in a JS/CSS/HTML file
 * (`//# sourceMappingURL=…` or `/*# sourceMappingURL=…`). Sentry `//# debugId=` comments
 * are allowed: they reveal nothing without the uploaded maps.
 *
 *   node scripts/check-no-public-sourcemaps.mjs [dir=dist]
 */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const TEXT_ASSET = /\.(?:m?js|cjs|css|html?)$/i;
// Comment at the start of a line, as bundlers emit it; avoids matching string literals.
const MAP_REFERENCE = /(?:^|[\r\n])[ \t]*(?:\/\/|\/\*)[#@][ \t]*sourceMappingURL[ \t]*=/;

function walk(dir) {
    return readdirSync(dir).flatMap((name) => {
        const path = join(dir, name);
        return statSync(path).isDirectory() ? walk(path) : [path];
    });
}

export function findPublicSourceMaps(dir) {
    const problems = [];
    for (const file of walk(dir)) {
        const rel = relative(dir, file);
        if (/\.map$/i.test(file)) problems.push(`source map file: ${rel}`);
        else if (TEXT_ASSET.test(file) && MAP_REFERENCE.test(readFileSync(file, 'utf8'))) {
            problems.push(`sourceMappingURL reference: ${rel}`);
        }
    }
    return problems;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
    const dir = resolve(process.argv[2] || 'dist');
    let problems;
    try {
        problems = findPublicSourceMaps(dir);
    } catch (error) {
        console.error(`[SEC-09] Cannot inspect ${dir}: ${error.message}`);
        process.exit(1);
    }
    if (problems.length) {
        console.error(`[SEC-09] Public source maps found in ${dir} — build stopped:`);
        for (const problem of problems) console.error(`  - ${problem}`);
        process.exit(1);
    }
    console.log(`[SEC-09] No public source maps in ${dir}.`);
}
