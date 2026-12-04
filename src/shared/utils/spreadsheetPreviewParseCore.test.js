import { describe, expect, it } from 'vitest';
import {
    boundSpreadsheetRows,
    sanitizeSpreadsheetCellValue,
} from './spreadsheetPreviewParseCore';

describe('spreadsheetPreviewParseCore', () => {
    it('renders HTML-like strings as plain text', () => {
        const raw = '<script>alert(1)</script>';
        expect(sanitizeSpreadsheetCellValue(raw)).toBe(raw);
        expect(sanitizeSpreadsheetCellValue(raw)).not.toContain('innerHTML');
    });

    it('does not treat hyperlinks as navigation targets', () => {
        const url = '=HYPERLINK("http://evil.example","click")';
        expect(sanitizeSpreadsheetCellValue(url)).toBe(url);
    });

    it('bounds rows, columns, and cells', () => {
        const raw = [];
        for (let r = 0; r < 10; r++) {
            raw.push(Array.from({ length: 10 }, (_, c) => `r${r}c${c}`));
        }
        const { rows, truncated } = boundSpreadsheetRows(raw, {
            maxRows: 3,
            maxCols: 4,
            maxCells: 20,
            maxCellChars: 100,
        });
        expect(truncated).toBe(true);
        expect(rows.length).toBe(3);
        expect(rows[0].length).toBe(4);
    });

    it('handles empty workbook matrix', () => {
        const { rows, empty } = boundSpreadsheetRows([], {
            maxRows: 5,
            maxCols: 5,
            maxCells: 25,
            maxCellChars: 100,
        });
        expect(empty).toBe(true);
        expect(rows).toEqual([[]]);
    });

    it('preserves Unicode', () => {
        const { rows } = boundSpreadsheetRows([['日本語', 'emoji 🎉']], {
            maxRows: 5,
            maxCols: 5,
            maxCells: 25,
            maxCellChars: 100,
        });
        expect(rows[0]).toEqual(['日本語', 'emoji 🎉']);
    });

    it('truncates excessively large cell values', () => {
        const huge = 'x'.repeat(20_000);
        const out = sanitizeSpreadsheetCellValue(huge, 100);
        expect(out.length).toBe(100);
    });
});