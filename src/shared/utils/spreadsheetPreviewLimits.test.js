import { describe, expect, it } from 'vitest';
import {
    SPREADSHEET_PREVIEW_MAX_BYTES,
    SPREADSHEET_PREVIEW_MAX_CELLS,
    SPREADSHEET_PREVIEW_MAX_COLS,
    SPREADSHEET_PREVIEW_MAX_ROWS,
    isSpreadsheetPreviewOversized,
} from './spreadsheetPreviewLimits';

describe('spreadsheetPreviewLimits', () => {
    it('defines SEC-07 preview caps', () => {
        expect(SPREADSHEET_PREVIEW_MAX_BYTES).toBe(20 * 1024 * 1024);
        expect(SPREADSHEET_PREVIEW_MAX_ROWS).toBe(5000);
        expect(SPREADSHEET_PREVIEW_MAX_COLS).toBe(100);
        expect(SPREADSHEET_PREVIEW_MAX_CELLS).toBe(100_000);
    });

    it('rejects oversize buffers', () => {
        expect(isSpreadsheetPreviewOversized(SPREADSHEET_PREVIEW_MAX_BYTES + 1)).toBe(true);
        expect(isSpreadsheetPreviewOversized(SPREADSHEET_PREVIEW_MAX_BYTES)).toBe(false);
    });
});