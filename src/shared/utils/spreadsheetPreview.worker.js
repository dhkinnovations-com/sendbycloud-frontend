import * as XLSX from 'xlsx';
import { SPREADSHEET_PREVIEW_LIMITS } from './spreadsheetPreviewLimits.js';
import { parseSpreadsheetBuffer } from './spreadsheetPreviewWorkerCore.js';

self.onmessage = (event) => {
    const { requestId, buffer, fileName, limits } = event.data || {};
    const appliedLimits = limits || SPREADSHEET_PREVIEW_LIMITS;
    try {
        const result = parseSpreadsheetBuffer(buffer, fileName, appliedLimits, XLSX);
        self.postMessage({
            requestId,
            ok: true,
            rows: result.rows,
            truncated: result.truncated,
            empty: result.empty,
        });
    } catch (err) {
        self.postMessage({
            requestId,
            ok: false,
            error: err?.message || 'Spreadsheet parse failed',
        });
    }
};