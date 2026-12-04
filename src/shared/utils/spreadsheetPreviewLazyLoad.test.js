import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

describe('spreadsheet preview lazy loading', () => {
    it('loads parser only via dedicated worker module', () => {
        const client = readFileSync(
            resolve(process.cwd(), 'src/shared/utils/spreadsheetPreviewClient.js'),
            'utf8',
        );
        expect(client).toMatch(/spreadsheetPreview\.worker\.js/);
        const worker = readFileSync(
            resolve(process.cwd(), 'src/shared/utils/spreadsheetPreview.worker.js'),
            'utf8',
        );
        expect(worker).toMatch(/from\s+['"]xlsx['"]/);
    });
});