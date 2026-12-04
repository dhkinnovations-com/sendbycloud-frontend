import { describe, it, expect } from 'vitest';
import {
    applyTrustedStreamXhrAuth,
    getTrustedApiOrigin,
    isTrustedStreamRequestUrl,
    isTrustedTransferBackendRequestUrl,
    parseStreamRequestUrl,
} from './isTrustedStreamRequestUrl';

const SYNTH_JWT = 'eyJhbG.canary.jwt-SEC21';

function mockXhr() {
    const headers = {};
    return {
        withCredentials: false,
        setRequestHeader(name, value) {
            headers[name] = value;
        },
        headers,
    };
}

describe('isTrustedStreamRequestUrl', () => {
    const origin = getTrustedApiOrigin();
    const base = origin
        ? `${origin.protocol}//${origin.hostname}${origin.port && origin.port !== '80' && origin.port !== '443' ? `:${origin.port}` : ''}`
        : 'http://localhost:3000';

    it('accepts valid stream URLs on configured API origin', () => {
        expect(
            isTrustedStreamRequestUrl(
                `${base}/api/transfer/stream/abc?key=path%2Fmaster.m3u8`,
            ),
        ).toBe(true);
        expect(
            isTrustedStreamRequestUrl(`/api/transfer/stream/x?key=y.m3u8`),
        ).toBe(true);
    });

    it('rejects unauthorized origins with matching path', () => {
        expect(
            isTrustedStreamRequestUrl(
                'https://evil-attacker.example/api/transfer/stream/abc?key=x',
            ),
        ).toBe(false);
    });

    it('rejects lookalike domains', () => {
        expect(
            isTrustedStreamRequestUrl(
                'https://transfer.sendbycloud.com.evil.net/api/transfer/stream/x?key=y',
            ),
        ).toBe(false);
    });

    it('rejects stream path only in query string', () => {
        expect(
            isTrustedStreamRequestUrl(
                'https://evil.com/fetch?path=%2Fapi%2Ftransfer%2Fstream%2Fx',
            ),
        ).toBe(false);
    });

    it('rejects stream-image and wrong prefixes', () => {
        expect(
            isTrustedStreamRequestUrl(
                `${base}/api/transfer/stream-image/x?key=y`,
            ),
        ).toBe(false);
        expect(
            isTrustedStreamRequestUrl(`${base}/api/transfer/other/x`),
        ).toBe(false);
    });

    it('rejects embedded credentials', () => {
        expect(
            isTrustedStreamRequestUrl(
                `https://user:pass@${origin?.hostname || 'localhost'}/api/transfer/stream/x?key=y`,
            ),
        ).toBe(false);
    });

    it('rejects malformed URLs', () => {
        expect(isTrustedStreamRequestUrl('not a url !!!')).toBe(false);
        expect(isTrustedStreamRequestUrl('')).toBe(false);
    });

    it('rejects signed R2 URLs', () => {
        expect(
            isTrustedStreamRequestUrl(
                'https://account.r2.cloudflarestorage.com/bucket/seg.ts?X-Amz-Signature=abc',
            ),
        ).toBe(false);
    });

    it('accepts download API on same origin via transfer backend helper', () => {
        expect(
            isTrustedTransferBackendRequestUrl(`${base}/api/download/abc`),
        ).toBe(true);
        expect(
            isTrustedTransferBackendRequestUrl(
                'https://evil.com/api/download/abc',
            ),
        ).toBe(false);
    });

    it('parses protocol-relative URLs against trusted protocol', () => {
        const parsed = parseStreamRequestUrl(
            `//${origin?.hostname || 'localhost'}/api/transfer/stream/t?key=k`,
        );
        expect(parsed?.pathname.startsWith('/api/transfer/stream/')).toBe(true);
    });
});

describe('applyTrustedStreamXhrAuth', () => {
    it('attaches credentials only for trusted stream URLs', () => {
        const origin = getTrustedApiOrigin();
        const base = origin
            ? `${origin.protocol}//${origin.hostname}${origin.port && origin.port !== '80' && origin.port !== '443' ? `:${origin.port}` : ''}`
            : 'http://localhost:3000';

        const trusted = mockXhr();
        applyTrustedStreamXhrAuth(
            trusted,
            `${base}/api/transfer/stream/id?key=master.m3u8`,
            SYNTH_JWT,
        );
        expect(trusted.withCredentials).toBe(true);
        expect(trusted.headers.Authorization).toBe(`Bearer ${SYNTH_JWT}`);
        expect(trusted.headers['X-Sbc-Stream-Auth']).toBe('true');

        const evil = mockXhr();
        applyTrustedStreamXhrAuth(
            evil,
            'https://evil-attacker.example/api/transfer/stream/id?key=x',
            SYNTH_JWT,
        );
        expect(evil.withCredentials).toBe(false);
        expect(evil.headers.Authorization).toBeUndefined();
        expect(evil.headers['X-Sbc-Stream-Auth']).toBeUndefined();
    });

    it('does not attach JWT to R2 presigned segment URLs', () => {
        const xhr = mockXhr();
        applyTrustedStreamXhrAuth(
            xhr,
            'https://abc.r2.cloudflarestorage.com/obj/seg.ts?X-Amz-Signature=x',
            SYNTH_JWT,
        );
        expect(xhr.withCredentials).toBe(false);
        expect(xhr.headers.Authorization).toBeUndefined();
    });
});

describe('redirect security (synthetic)', () => {
    it('manual redirect probe does not attach Authorization to second hop URL', async () => {
        const origin = getTrustedApiOrigin();
        const trustedBase = origin
            ? `${origin.protocol}//${origin.hostname}${origin.port && !['80', '443'].includes(origin.port) ? `:${origin.port}` : ''}`
            : 'http://localhost:3000';

        const trustedUrl = `${trustedBase}/api/transfer/stream/x?key=seg.ts`;
        const r2Url =
            'https://fake-r2.test/bucket/segment.ts?X-Amz-Signature=synthetic';

        expect(isTrustedStreamRequestUrl(trustedUrl)).toBe(true);
        expect(isTrustedStreamRequestUrl(r2Url)).toBe(false);

        const firstHop = mockXhr();
        applyTrustedStreamXhrAuth(firstHop, trustedUrl, SYNTH_JWT);
        expect(firstHop.headers.Authorization).toBeDefined();

        const redirectHop = mockXhr();
        applyTrustedStreamXhrAuth(redirectHop, r2Url, SYNTH_JWT);
        expect(redirectHop.headers.Authorization).toBeUndefined();
    });
});