import { describe, expect, it, vi, beforeEach } from 'vitest';
import { loadSpreadsheetPreviewArrayBuffer } from './spreadsheetPreviewFetch';
import { SPREADSHEET_PREVIEW_MAX_BYTES } from './spreadsheetPreviewLimits';

vi.mock('./fetchTransferFile', () => ({
    fetchTransferFileBlob: vi.fn(),
}));

vi.mock('./fetchCredentialedTransferMedia', () => ({
    fetchCredentialedTransferResponse: vi.fn(),
    handleTransferAccessSideEffect: vi.fn(),
    TransferAccessError: class TransferAccessError extends Error {},
}));

vi.mock('./isTrustedStreamRequestUrl', () => ({
    isTrustedTransferBackendRequestUrl: vi.fn(() => false),
}));

import { fetchTransferFileBlob } from './fetchTransferFile';

describe('loadSpreadsheetPreviewArrayBuffer', () => {
    beforeEach(() => {
        vi.mocked(fetchTransferFileBlob).mockReset();
    });

    it('rejects oversized blob before arrayBuffer()', async () => {
        vi.mocked(fetchTransferFileBlob).mockResolvedValue({
            size: SPREADSHEET_PREVIEW_MAX_BYTES + 1,
            arrayBuffer: async () => new ArrayBuffer(8),
        });
        await expect(loadSpreadsheetPreviewArrayBuffer('https://cdn.example/file.xlsx')).rejects.toThrow(
            'SPREADSHEET_PREVIEW_OVERSIZED',
        );
    });

    it('returns buffer when within preview limit', async () => {
        const data = new Uint8Array([1, 2, 3]);
        vi.mocked(fetchTransferFileBlob).mockResolvedValue({
            size: data.byteLength,
            arrayBuffer: async () => data.buffer,
        });
        const buf = await loadSpreadsheetPreviewArrayBuffer('blob:preview');
        expect(buf.byteLength).toBe(3);
    });
});