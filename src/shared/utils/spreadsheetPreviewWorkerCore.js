import {
    boundSpreadsheetRows,
    sanitizeSpreadsheetCellValue,
} from './spreadsheetPreviewParseCore.js';
import { SPREADSHEET_PREVIEW_LIMITS } from './spreadsheetPreviewLimits.js';

function columnLettersToIndex(letters) {
    let index = 0;
    const text = String(letters || '').toUpperCase();
    for (let i = 0; i < text.length; i += 1) {
        const code = text.charCodeAt(i);
        if (code < 65 || code > 90) return NaN;
        index = index * 26 + (code - 64);
    }
    return index - 1;
}

function worksheetRefExceedsPreviewLimits(ref, limits) {
    if (!ref || typeof ref !== 'string') return false;
    const match = ref.match(/:([A-Za-z]+)(\d+)\s*$/);
    if (!match) return false;
    const endCol = columnLettersToIndex(match[1]);
    const endRow = Number.parseInt(match[2], 10) - 1;
    if (!Number.isFinite(endCol) || !Number.isFinite(endRow)) return false;
    if (endRow > 1_000_000 || endCol > 50_000) return true;
    return false;
}

/**
 * Parse an already-loaded workbook (first sheet only).
 */
export function parseSpreadsheetWorkbook(workbook, limits, XLSX) {
    const applied = limits || SPREADSHEET_PREVIEW_LIMITS;

    if (!workbook.SheetNames?.length) {
        return { rows: [[]], truncated: false, empty: true };
    }

    const worksheet = workbook.Sheets[workbook.SheetNames[0]];
    if (!worksheet) {
        return { rows: [[]], truncated: false, empty: true };
    }

    const ref = worksheet['!ref'];
    if (worksheetRefExceedsPreviewLimits(ref, applied)) {
        throw new Error('Worksheet dimensions exceed preview limits');
    }

    const rawRows = [];
    let cells = 0;
    const { maxRows, maxCols, maxCells, maxCellChars } = applied;

    for (let r = 0; r < maxRows; r++) {
        const row = [];
        let rowHasData = false;
        for (let c = 0; c < maxCols; c++) {
            if (cells >= maxCells) break;
            const addr = XLSX.utils.encode_cell({ r, c });
            const cell = worksheet[addr];
            if (!cell) {
                row.push('');
                continue;
            }
            const display =
                cell.w != null && cell.w !== ''
                    ? cell.w
                    : cell.v != null
                      ? cell.v
                      : '';
            row.push(sanitizeSpreadsheetCellValue(display, maxCellChars));
            rowHasData = true;
            cells += 1;
        }
        if (rowHasData || r === 0) {
            rawRows.push(row);
        } else if (rawRows.length > 0) {
            break;
        }
        if (cells >= maxCells) break;
    }

    if (rawRows.length === 0) {
        const fallback = XLSX.utils.sheet_to_json(worksheet, {
            header: 1,
            raw: false,
            defval: '',
        });
        return boundSpreadsheetRows(fallback, applied);
    }

    return boundSpreadsheetRows(rawRows, applied);
}

/**
 * Spreadsheet parse suitable for Web Worker or Node tests (injects SheetJS).
 */
function toExactArrayBuffer(buffer) {
    if (buffer instanceof ArrayBuffer) return buffer;
    if (ArrayBuffer.isView(buffer)) {
        const view = new Uint8Array(buffer.buffer, buffer.byteOffset, buffer.byteLength);
        return view.slice().buffer;
    }
    return buffer;
}

export function parseSpreadsheetBuffer(buffer, fileName, limits, XLSX) {
    const applied = limits || SPREADSHEET_PREVIEW_LIMITS;
    if (!buffer || !XLSX?.read) {
        throw new Error('Missing spreadsheet data');
    }

    const exactBuffer = toExactArrayBuffer(buffer);

    const readOptions = {
        type: 'array',
        sheetRows: applied.maxRows + 1,
        bookVBA: false,
        cellDates: true,
        dense: false,
    };

    let workbook;
    try {
        workbook = XLSX.read(exactBuffer, readOptions);
    } catch (err) {
        throw new Error(err?.message || 'Spreadsheet parse failed');
    }

    return parseSpreadsheetWorkbook(workbook, applied, XLSX);
}