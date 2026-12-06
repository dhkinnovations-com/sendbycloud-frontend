import { describe, expect, test } from 'vitest';
import {
    buildTransferStreamDownloadUrl,
    resolveBrowserDownloadUrl,
    prepareDownloadNavigateUrl,
    isUnreliableDirectDownloadUrl,
    absolutizeTransferApiUrl,
} from './resolveBrowserDownloadUrl';
import { BASE_URL } from '../../app/constant';

describe('resolveBrowserDownloadUrl', () => {
    const transferId = 'm2TIOz8V';
    const objectKey = 'sbc-v2/users/xNvBlJZqFJsx/transfers/m2TIOz8V/IMG_0764.mov';

    test('buildTransferStreamDownloadUrl encodes slashes in key', () => {
        const url = buildTransferStreamDownloadUrl({ transferId, objectKey });
        expect(url).toContain(new URL(BASE_URL).host);
        expect(url).toContain('key=sbc-v2%2Fusers%2FxNvBlJZqFJsx%2Ftransfers%2Fm2TIOz8V%2FIMG_0764.mov');
        expect(url).not.toMatch(/\/stream\/m2TIOz8V\/sbc-v2\//);
    });

    test('replaces unreliable CDN url with API stream url', () => {
        const url = resolveBrowserDownloadUrl({
            url: `https://cdn.sendbycloud.com/${objectKey}`,
            transferId,
            objectKey,
            fileName: 'IMG_0764.mov',
        });
        expect(url).toContain('/api/transfer/stream/');
        expect(url).toContain('key=sbc-v2%2F');
    });

    test('absolutizes relative stream paths onto API host', () => {
        const url = resolveBrowserDownloadUrl({
            url: `/api/transfer/stream/${transferId}?key=${objectKey}`,
            transferId,
            objectKey,
            fileName: 'IMG_0764.mov',
        });
        expect(url.startsWith(BASE_URL)).toBe(true);
        expect(url).toContain('key=sbc-v2%2F');
    });

    test('prepareDownloadNavigateUrl fixes malformed href before click', () => {
        const href = prepareDownloadNavigateUrl(
            `/api/transfer/stream/${transferId}?key=${objectKey}`,
            { transferId, objectKey }
        );
        expect(href.startsWith(BASE_URL)).toBe(true);
        expect(href).toContain('key=sbc-v2%2F');
    });
});

// ARCH-07: strategy-selection invariants — verify the routing branches in
// resolveBrowserDownloadUrl so changes to the selection logic are caught immediately.
describe('download strategy selection', () => {
    const transferId = 'abc123';
    const objectKey = 'sbc-v2/users/u1/transfers/abc123/file.mp4';

    describe('isUnreliableDirectDownloadUrl', () => {
        test('flags cdn.sendbycloud.com as unreliable', () => {
            expect(isUnreliableDirectDownloadUrl('https://cdn.sendbycloud.com/file.mp4')).toBe(true);
        });
        test('does not flag API origin as unreliable', () => {
            expect(isUnreliableDirectDownloadUrl(`${BASE_URL}/api/transfer/stream/abc123`)).toBe(false);
        });
        test('returns false for null/undefined', () => {
            expect(isUnreliableDirectDownloadUrl(null)).toBe(false);
            expect(isUnreliableDirectDownloadUrl(undefined)).toBe(false);
        });
    });

    describe('absolutizeTransferApiUrl', () => {
        test('leaves absolute URLs unchanged', () => {
            const abs = `${BASE_URL}/api/transfer/stream/abc`;
            expect(absolutizeTransferApiUrl(abs)).toBe(abs);
        });
        test('prefixes relative paths with BASE_URL', () => {
            expect(absolutizeTransferApiUrl('/api/transfer/stream/abc')).toBe(`${BASE_URL}/api/transfer/stream/abc`);
        });
        test('returns non-string input as-is', () => {
            expect(absolutizeTransferApiUrl(null)).toBe(null);
        });
    });

    describe('resolveBrowserDownloadUrl — strategy routing', () => {
        test('falls back to stream URL when no url and transferId+objectKey present', () => {
            const url = resolveBrowserDownloadUrl({ transferId, objectKey });
            expect(url).toContain('/stream/');
            expect(url).toContain(transferId);
        });

        test('video file without URL triggers stream proxy', () => {
            const url = resolveBrowserDownloadUrl({
                fileName: 'clip.mp4',
                transferId,
                objectKey,
            });
            expect(url).toContain('/stream/');
        });

        test('HLS stream URL is never used as download target', () => {
            // m3u8 manifests are for streaming playback only; the resolver must
            // skip them and fall through to the transferId+storageKey fallback.
            const url = resolveBrowserDownloadUrl({
                url: null,
                streamUrl: `${BASE_URL}/api/transfer/stream/abc123.m3u8`,
                transferId,
                objectKey,
            });
            expect(url).not.toMatch(/\.m3u8/);
        });

        test('returns null when no resolvable coordinates given', () => {
            const url = resolveBrowserDownloadUrl({});
            expect(url).toBeNull();
        });
    });
});
