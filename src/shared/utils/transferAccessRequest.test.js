import { describe, expect, test } from 'vitest';
import {
  isSbcTransferApiRequestUrl,
  urlHasTransferPasswordQuery,
  handleTransferAccessHttpResponse,
} from './transferAccessRequest';
import {
  buildTransferStreamDownloadUrl,
  buildTransferStreamImageUrl,
  buildDownloadApiUrl,
} from './resolveBrowserDownloadUrl';

describe('SEC-04 transfer access URLs', () => {
  test('URL builders never include transfer password query', () => {
    const stream = buildTransferStreamDownloadUrl({
      transferId: 'abc',
      objectKey: 'file.jpg',
    });
    const image = buildTransferStreamImageUrl({
      transferId: 'abc',
      objectKey: 'file.jpg',
    });
    const dl = buildDownloadApiUrl('/api/download/abc', { key: 'k' });
    expect(urlHasTransferPasswordQuery(stream)).toBe(false);
    expect(urlHasTransferPasswordQuery(image)).toBe(false);
    expect(urlHasTransferPasswordQuery(dl)).toBe(false);
  });

  test('classifies transfer API routes', () => {
    expect(isSbcTransferApiRequestUrl('/api/download/foo')).toBe(true);
    expect(isSbcTransferApiRequestUrl('/api/transfer/stream/x')).toBe(true);
    expect(isSbcTransferApiRequestUrl('/api/user/login')).toBe(false);
  });

  test('handleTransferAccessHttpResponse triggers recovery only for session expiration', async () => {
    let called = 0;
    const onLost = () => { called += 1; };
    expect(await handleTransferAccessHttpResponse({ status: 200 }, onLost)).toBe(false);

    const expired = {
      status: 401,
      clone: () => ({ json: async () => ({ msg: 'Invalid password for this transfer' }) }),
    };
    expect(await handleTransferAccessHttpResponse(expired, onLost)).toBe(true);
    expect(called).toBe(1);

    const viewOnly = {
      status: 403,
      clone: () => ({ json: async () => ({ msg: 'Insufficient transfer access for this operation' }) }),
    };
    expect(await handleTransferAccessHttpResponse(viewOnly, onLost)).toBe(false);
    expect(called).toBe(1);
  });
});