import { fetchTransferFileBlob } from './fetchTransferFile';
import {
    fetchCredentialedTransferResponse,
    handleTransferAccessSideEffect,
    TransferAccessError,
} from './fetchCredentialedTransferMedia';
import { isTrustedTransferBackendRequestUrl } from './isTrustedStreamRequestUrl';
import { isSpreadsheetPreviewOversized } from './spreadsheetPreviewLimits';

function rejectOversized(byteLength) {
  if (isSpreadsheetPreviewOversized(byteLength)) {
    throw new Error('SPREADSHEET_PREVIEW_OVERSIZED');
  }
}

/**
 * Credentialed transfer fetch with SEC-07 preview byte cap (preview-only).
 */
export async function loadSpreadsheetPreviewArrayBuffer(url, { signal, onTransferAccessLost } = {}) {
    if (!url) throw new Error('Missing url');

    try {
        const blob = await fetchTransferFileBlob(url);
        if (blob) {
            rejectOversized(blob.size);
            return blob.arrayBuffer();
        }
    } catch (err) {
        if (err instanceof TransferAccessError) {
            handleTransferAccessSideEffect(err.kind, onTransferAccessLost);
        }
        if (err?.message === 'SPREADSHEET_PREVIEW_OVERSIZED') throw err;
        throw err;
    }

    if (isTrustedTransferBackendRequestUrl(url)) {
        const res = await fetchCredentialedTransferResponse(url, { signal });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const contentLength = res.headers.get('Content-Length');
        if (contentLength) {
            const len = Number(contentLength);
            if (Number.isFinite(len)) rejectOversized(len);
        }
        const buffer = await res.arrayBuffer();
        rejectOversized(buffer.byteLength);
        return buffer;
    }

    const res = await fetch(url, { credentials: 'omit', mode: 'cors', signal });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const contentLength = res.headers.get('Content-Length');
    if (contentLength) {
        const len = Number(contentLength);
        if (Number.isFinite(len)) rejectOversized(len);
    }
    const buffer = await res.arrayBuffer();
    rejectOversized(buffer.byteLength);
    return buffer;
}