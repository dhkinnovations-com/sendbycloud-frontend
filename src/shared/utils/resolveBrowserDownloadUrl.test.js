import { describe, expect, test } from 'vitest';
import {
    buildTransferStreamDownloadUrl,
    resolveBrowserDownloadUrl,
    prepareDownloadNavigateUrl,
} from './resolveBrowserDownloadUrl';

describe('resolveBrowserDownloadUrl', () => {
    const transferId = 'm2TIOz8V';
    const objectKey = 'sbc-v2/users/xNvBlJZqFJsx/transfers/m2TIOz8V/IMG_0764.mov';

    test('buildTransferStreamDownloadUrl encodes slashes in key', () => {
        const url = buildTransferStreamDownloadUrl({ transferId, objectKey });
        expect(url).toContain('transfer.sendbycloud.com');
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
        expect(url.startsWith('https://transfer.sendbycloud.com')).toBe(true);
        expect(url).toContain('key=sbc-v2%2F');
    });

    test('prepareDownloadNavigateUrl fixes malformed href before click', () => {
        const href = prepareDownloadNavigateUrl(
            `/api/transfer/stream/${transferId}?key=${objectKey}`,
            { transferId, objectKey }
        );
        expect(href.startsWith('https://transfer.sendbycloud.com')).toBe(true);
        expect(href).toContain('key=sbc-v2%2F');
    });
});
