import { SPREADSHEET_PREVIEW_LIMITS } from './spreadsheetPreviewLimits.js';

/**
 * Plain-text cell value for preview (formula cached values only; no HTML).
 */
export function sanitizeSpreadsheetCellValue(value, maxChars = SPREADSHEET_PREVIEW_LIMITS.maxCellChars) {
    if (value == null || value === '') return '';
    if (value instanceof Date) {
        return value.toISOString().slice(0, maxChars);
    }
    if (typeof value === 'object') {
        if (typeof value.text === 'string') return value.text.slice(0, maxChars);
        return String(value).slice(0, maxChars);
    }
    const asString = String(value);
    if (asString.includes('<') && asString.includes('>')) {
        return asString.slice(0, maxChars);
    }
    return asString.slice(0, maxChars);
}

/**
 * Apply row/column/cell caps without retaining unbounded arrays.
 */
export function boundSpreadsheetRows(rawRows, limits = SPREADSHEET_PREVIEW_LIMITS) {
    const maxRows = limits.maxRows;
    const maxCols = limits.maxCols;
    const maxCells = limits.maxCells;
    const maxCellChars = limits.maxCellChars;

    const rows = [];
    let cellCount = 0;
    let truncated = false;
    const sourceRows = Array.isArray(rawRows) ? rawRows : [];

    if (sourceRows.length > maxRows) truncated = true;

    for (let r = 0; r < sourceRows.length && r < maxRows; r++) {
        const sourceRow = sourceRows[r];
        const row = [];
        const cols = Array.isArray(sourceRow) ? sourceRow : [sourceRow];

        if (cols.length > maxCols) truncated = true;

        for (let c = 0; c < cols.length && c < maxCols; c++) {
            if (cellCount >= maxCells) {
                truncated = true;
                break;
            }
            const raw = cols[c];
            if (typeof raw === 'string' && raw.length > maxCellChars) truncated = true;
            row.push(sanitizeSpreadsheetCellValue(raw, maxCellChars));
            cellCount += 1;
        }

        rows.push(row);
        if (cellCount >= maxCells) break;
    }

    if (rows.length === 0) {
        return { rows: [[]], truncated: false, empty: true };
    }

    return { rows, truncated, empty: false };
}
