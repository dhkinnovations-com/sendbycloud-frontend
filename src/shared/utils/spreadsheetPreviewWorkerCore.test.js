import { describe, expect, it } from 'vitest';
import * as XLSX from 'xlsx';
import { parseSpreadsheetBuffer, parseSpreadsheetWorkbook } from './spreadsheetPreviewWorkerCore';
import { SPREADSHEET_PREVIEW_LIMITS } from './spreadsheetPreviewLimits';

function writeWorkbookArrayBuffer(wb) {
    const out = XLSX.write(wb, { bookType: 'xlsx', type: 'buffer' });
    const view = new Uint8Array(out.buffer, out.byteOffset, out.length);
    return view.slice().buffer;
}

describe('spreadsheetPreviewWorkerCore', () => {
    it('parses normal XLSX (first sheet only)', () => {
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(
            wb,
            XLSX.utils.aoa_to_sheet([
                ['A', 'B'],
                ['1', '2'],
            ]),
            'First',
        );
        XLSX.utils.book_append_sheet(
            wb,
            XLSX.utils.aoa_to_sheet([['Secret', 'Sheet2']]),
            'Second',
        );
        const buf = writeWorkbookArrayBuffer(wb);

        const { rows, empty } = parseSpreadsheetBuffer(buf, 'sample.xlsx', SPREADSHEET_PREVIEW_LIMITS, XLSX);
        expect(empty).toBe(false);
        expect(rows[0][0]).toBe('A');
        expect(rows[1][1]).toBe('2');
        expect(rows.flat().join(' ')).not.toContain('Secret');
    });

    it('parses legacy XLS', () => {
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([['legacy', 'xls']]), 'S');
        const out = XLSX.write(wb, { bookType: 'xls', type: 'buffer' });
        const view = new Uint8Array(out.buffer, out.byteOffset, out.length);
        const buf = view.slice().buffer;
        const { rows } = parseSpreadsheetBuffer(buf, 'legacy.xls', SPREADSHEET_PREVIEW_LIMITS, XLSX);
        expect(rows[0][0]).toBe('legacy');
    });

    it('parses CSV with quoted delimiters', () => {
        const csv = '"name","value"\n"item","a,b"\n';
        const buf = new TextEncoder().encode(csv).buffer;
        const { rows } = parseSpreadsheetBuffer(buf, 'sample.csv', SPREADSHEET_PREVIEW_LIMITS, XLSX);
        expect(rows[0][0]).toBe('name');
        expect(rows[1][1]).toBe('a,b');
    });

    it('preserves Unicode via XLSX', () => {
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([['日本語', 'emoji 🎉']]), 'U');
        const buf = writeWorkbookArrayBuffer(wb);
        const { rows } = parseSpreadsheetBuffer(buf, 'unicode.xlsx', SPREADSHEET_PREVIEW_LIMITS, XLSX);
        expect(rows[0][0]).toBe('日本語');
        expect(rows[0][1]).toBe('emoji 🎉');
    });

    it('handles empty workbook', () => {
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([[]]), 'Empty');
        const buf = writeWorkbookArrayBuffer(wb);
        const { rows } = parseSpreadsheetBuffer(buf, 'empty.xlsx', SPREADSHEET_PREVIEW_LIMITS, XLSX);
        expect(rows.length).toBeGreaterThanOrEqual(1);
        expect(rows[0]?.every((cell) => cell === '')).toBe(true);
    });

    it('rejects missing spreadsheet data', () => {
        expect(() =>
            parseSpreadsheetBuffer(null, 'bad.xlsx', SPREADSHEET_PREVIEW_LIMITS, XLSX),
        ).toThrow(/Missing spreadsheet data/);
    });

    it('rejects malformed worksheet dimensions', () => {
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, { '!ref': 'A1:ZZ5000000' }, 'Huge');
        expect(() =>
            parseSpreadsheetWorkbook(wb, SPREADSHEET_PREVIEW_LIMITS, XLSX),
        ).toThrow(/dimensions/);
    });

    it('applies row and column limits via bounding', () => {
        const data = [];
        for (let r = 0; r < 20; r++) {
            data.push(Array.from({ length: 20 }, (_, c) => `${r}-${c}`));
        }
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(data), 'Big');
        const buffer = writeWorkbookArrayBuffer(wb);
        const tight = {
            ...SPREADSHEET_PREVIEW_LIMITS,
            maxRows: 5,
            maxCols: 5,
            maxCells: 25,
        };
        const { rows } = parseSpreadsheetBuffer(buffer, 'big.xlsx', tight, XLSX);
        expect(rows.length).toBe(5);
        expect(rows[0].length).toBe(5);
        expect(rows.flat()).toContain('0-0');
        expect(rows.flat()).not.toContain('19-19');
    });

    it('shows formula cached values without executing', () => {
        const ws = {};
        ws.A1 = { t: 'n', f: '1+1', v: 2, w: '2' };
        ws['!ref'] = 'A1:A1';
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, 'F');
        const buf = writeWorkbookArrayBuffer(wb);
        const { rows } = parseSpreadsheetBuffer(buf, 'formula.xlsx', SPREADSHEET_PREVIEW_LIMITS, XLSX);
        expect(rows[0][0]).toBe('2');
    });
});