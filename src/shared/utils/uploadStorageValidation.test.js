import { describe, it, expect } from 'vitest';
import {
    sumSelectedUploadBytes,
    resolveAccountStorageFromApi,
    isSelectionOverQuota,
    canSendTransfer,
    buildTransferReservationManifest,
    sumReservationManifestBytes,
    formatUploadStorageError,
} from './uploadStorageValidation.js';

const GB = 1024 * 1024 * 1024;

describe('uploadStorageValidation', () => {
    it('sums folder and file sizes in bytes', () => {
        const bytes = sumSelectedUploadBytes([
            { name: 'a.bin', size: 100 },
            {
                _isFolder: true,
                files: [{ size: 200 }, { size: 50 }],
            },
        ]);
        expect(bytes).toBe(350);
    });

    it('computes remaining as limit - used - reserved without double subtracting reserved', () => {
        const snap = resolveAccountStorageFromApi({
            limitBytes: 30 * GB,
            usedBytes: 28 * GB,
            reservedBytes: 1 * GB,
            remainingBytes: 1 * GB,
        });
        expect(snap.remainingBytes).toBe(1 * GB);
    });

    it('derives remaining when API omits remainingBytes', () => {
        const snap = resolveAccountStorageFromApi({
            limitBytes: 30 * GB,
            usedBytes: 28 * GB,
            reservedBytes: 2 * GB,
        });
        expect(snap.remainingBytes).toBe(0);
    });

    it('flags insufficient storage for 3GB on 2GB remaining', () => {
        expect(isSelectionOverQuota(3 * GB, 2 * GB)).toBe(true);
        expect(isSelectionOverQuota(2 * GB, 2 * GB)).toBe(false);
    });

    it('allows exact remaining capacity', () => {
        expect(
            canSendTransfer({
                hasFiles: true,
                isGuest: false,
                isStorageReady: true,
                isStorageError: false,
                selectedBytes: 2 * GB,
                remainingBytes: 2 * GB,
                guestLimitBytes: 7 * GB,
                guestExpiryBlocked: false,
            })
        ).toBe(true);
    });

    it('blocks send while storage is loading for registered users', () => {
        expect(
            canSendTransfer({
                hasFiles: true,
                isGuest: false,
                isStorageReady: false,
                isStorageError: false,
                selectedBytes: 1,
                remainingBytes: 30 * GB,
                guestLimitBytes: 7 * GB,
                guestExpiryBlocked: false,
            })
        ).toBe(false);
    });

    it('aggregates multiple files against one remaining quota', () => {
        const selected = sumSelectedUploadBytes([
            { size: 1 * GB },
            { size: 1.5 * GB },
            { size: 0.5 * GB },
        ]);
        expect(isSelectionOverQuota(selected, 2 * GB)).toBe(true);
        expect(isSelectionOverQuota(selected, 3 * GB)).toBe(false);
    });

    it('stale zero-used API data still computes remaining from used+reserved', () => {
        const snap = resolveAccountStorageFromApi(
            { limitBytes: 30 * GB, usedBytes: 28 * GB, reservedBytes: 0 },
            30 * GB
        );
        expect(snap.remainingBytes).toBe(2 * GB);
    });

    it('builds mixed local and remote manifest without double-count gaps', () => {
        const manifest = buildTransferReservationManifest(
            [{ name: 'a.bin', size: 1000 }],
            [{ name: 'remote.pdf', size: 2000, isRemote: true }]
        );
        expect(manifest).toHaveLength(2);
        expect(sumReservationManifestBytes(manifest)).toBe(3000);
    });

    it('formats quota API errors with remaining and requested bytes', () => {
        const msg = formatUploadStorageError(
            {
                data: {
                    code: 'STORAGE_QUOTA_EXCEEDED',
                    remainingBytes: 2 * GB,
                    requestedBytes: 3 * GB,
                },
            },
            { formatBytes: (n) => `${n}b` }
        );
        expect(msg).toContain('2');
        expect(msg).toContain('3');
    });

    it('preserves guest per-transfer cap', () => {
        expect(
            canSendTransfer({
                hasFiles: true,
                isGuest: true,
                isStorageReady: true,
                isStorageError: false,
                selectedBytes: 8 * GB,
                remainingBytes: null,
                guestLimitBytes: 7 * GB,
                guestExpiryBlocked: false,
            })
        ).toBe(false);
    });
});