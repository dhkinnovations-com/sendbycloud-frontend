import {
    SPREADSHEET_PREVIEW_LIMITS,
    SPREADSHEET_PREVIEW_MAX_PARSE_MS,
    SPREADSHEET_PREVIEW_PARSE_TIMEOUT_MSG,
    SPREADSHEET_PREVIEW_WORKER_UNAVAILABLE_MSG,
    isSpreadsheetPreviewOversized,
} from './spreadsheetPreviewLimits.js';

let nextRequestId = 1;

/**
 * Parse spreadsheet off the main thread. No synchronous fallback.
 * @returns {Promise<{ rows: string[][], truncated: boolean, empty: boolean }>}
 */
export function parseSpreadsheetPreview(arrayBuffer, fileName, options = {}) {
    const {
        limits = SPREADSHEET_PREVIEW_LIMITS,
        parseTimeoutMs = SPREADSHEET_PREVIEW_MAX_PARSE_MS,
        signal,
        loadId,
        activeLoadIdRef,
    } = options;

    if (isSpreadsheetPreviewOversized(arrayBuffer?.byteLength)) {
        return Promise.reject(new Error('SPREADSHEET_PREVIEW_OVERSIZED'));
    }

    const requestId = nextRequestId++;

    return new Promise((resolve, reject) => {
        if (typeof Worker === 'undefined') {
            reject(new Error(SPREADSHEET_PREVIEW_WORKER_UNAVAILABLE_MSG));
            return;
        }

        let worker;
        try {
            worker = new Worker(new URL('./spreadsheetPreview.worker.js', import.meta.url), {
                type: 'module',
            });
        } catch {
            reject(new Error(SPREADSHEET_PREVIEW_WORKER_UNAVAILABLE_MSG));
            return;
        }

        let settled = false;
        const finish = (fn, value) => {
            if (settled) return;
            settled = true;
            clearTimeout(timer);
            if (signal) {
                signal.removeEventListener('abort', onAbort);
            }
            try {
                worker.terminate();
            } catch {
                /* ignore */
            }
            fn(value);
        };

        const onAbort = () => {
            finish(reject, new Error('SPREADSHEET_PREVIEW_ABORTED'));
        };

        if (signal) {
            if (signal.aborted) {
                try {
                    worker.terminate();
                } catch {
                    /* ignore */
                }
                reject(new Error('SPREADSHEET_PREVIEW_ABORTED'));
                return;
            }
            signal.addEventListener('abort', onAbort);
        }

        const timer = setTimeout(() => {
            finish(reject, new Error(SPREADSHEET_PREVIEW_PARSE_TIMEOUT_MSG));
        }, parseTimeoutMs);

        worker.onmessage = (event) => {
            const data = event.data || {};
            if (data.requestId !== requestId) return;
            if (
                loadId != null &&
                activeLoadIdRef?.current != null &&
                activeLoadIdRef.current !== loadId
            ) {
                finish(reject, new Error('SPREADSHEET_PREVIEW_STALE'));
                return;
            }
            if (!data.ok) {
                finish(reject, new Error(data.error || 'Spreadsheet parse failed'));
                return;
            }
            finish(resolve, {
                rows: data.rows || [[]],
                truncated: Boolean(data.truncated),
                empty: Boolean(data.empty),
            });
        };

        worker.onerror = () => {
            finish(reject, new Error(SPREADSHEET_PREVIEW_WORKER_UNAVAILABLE_MSG));
        };

        const payload = {
            requestId,
            buffer: arrayBuffer,
            fileName: fileName || '',
            limits,
        };
        try {
            worker.postMessage(payload, [arrayBuffer]);
        } catch {
            finish(reject, new Error(SPREADSHEET_PREVIEW_WORKER_UNAVAILABLE_MSG));
        }
    });
}