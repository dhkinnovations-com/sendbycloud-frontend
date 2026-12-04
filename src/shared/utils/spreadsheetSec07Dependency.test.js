import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const root = process.cwd();

describe('SEC-07 SheetJS dependency', () => {
    it('pins xlsx 0.20.3 from official SheetJS CDN tarball', () => {
        const pkg = JSON.parse(readFileSync(resolve(root, 'package.json'), 'utf8'));
        expect(pkg.dependencies.xlsx).toBe('https://cdn.sheetjs.com/xlsx-0.20.3/xlsx-0.20.3.tgz');

        const lock = JSON.parse(readFileSync(resolve(root, 'package-lock.json'), 'utf8'));
        const resolved = lock.packages?.['node_modules/xlsx'];
        expect(resolved?.version).toBe('0.20.3');
        expect(resolved?.resolved).toContain('cdn.sheetjs.com/xlsx-0.20.3');
    });

    it('does not import xlsx on the main Excel viewer module', () => {
        const source = readFileSync(resolve(root, 'src/shared/components/DocumentViewers.jsx'), 'utf8');
        expect(source).not.toMatch(/import\s+.*\s+from\s+['"]xlsx['"]/);
        expect(source).not.toMatch(/import\(\s*['"]xlsx['"]\s*\)/);
        expect(source).toMatch(/spreadsheetPreviewClient/);
        expect(source).toMatch(/loadSpreadsheetPreviewArrayBuffer/);
    });
});