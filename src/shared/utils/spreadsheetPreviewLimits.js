/** SEC-07: Preview-only limits (upload/download unchanged). */

export const SPREADSHEET_PREVIEW_MAX_BYTES = 20 * 1024 * 1024;
export const SPREADSHEET_PREVIEW_MAX_ROWS = 5000;
export const SPREADSHEET_PREVIEW_MAX_COLS = 100;
export const SPREADSHEET_PREVIEW_MAX_CELLS = 100_000;
export const SPREADSHEET_PREVIEW_MAX_PARSE_MS = 20_000;
export const SPREADSHEET_PREVIEW_MAX_CELL_CHARS = 8192;
export const SPREADSHEET_PREVIEW_UI_CHUNK = 100;

export const SPREADSHEET_PREVIEW_LIMITS = Object.freeze({
    maxBytes: SPREADSHEET_PREVIEW_MAX_BYTES,
    maxRows: SPREADSHEET_PREVIEW_MAX_ROWS,
    maxCols: SPREADSHEET_PREVIEW_MAX_COLS,
    maxCells: SPREADSHEET_PREVIEW_MAX_CELLS,
    maxCellChars: SPREADSHEET_PREVIEW_MAX_CELL_CHARS,
});

export function isSpreadsheetPreviewOversized(byteLength) {
    return (
        typeof byteLength === 'number' &&
        Number.isFinite(byteLength) &&
        byteLength > SPREADSHEET_PREVIEW_MAX_BYTES
    );
}

export const SPREADSHEET_PREVIEW_OVERSIZED_MSG =
    'This spreadsheet is too large to preview. You can download it if your access allows.';

export const SPREADSHEET_PREVIEW_FAILED_MSG = 'Failed to load spreadsheet preview.';

export const SPREADSHEET_PREVIEW_PARSE_TIMEOUT_MSG =
    'Spreadsheet preview timed out. Try downloading the file or using a smaller export.';

export const SPREADSHEET_PREVIEW_WORKER_UNAVAILABLE_MSG =
    'Spreadsheet preview is unavailable in this browser. Try downloading the file.';