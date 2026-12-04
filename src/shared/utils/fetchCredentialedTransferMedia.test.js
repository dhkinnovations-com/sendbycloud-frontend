import { describe, expect, test, vi, beforeEach, afterEach } from 'vitest';
import {
  fetchCredentialedTransferBlob,
  TransferAccessError,
} from './fetchCredentialedTransferMedia';

describe('fetchCredentialedTransferMedia', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn());
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  test('external URLs never send credentials', async () => {
    const fetchMock = vi.mocked(fetch);
    fetchMock.mockResolvedValue({
      ok: true,
      status: 200,
      blob: async () => new Blob(['x']),
    });
    await fetchCredentialedTransferBlob('https://cdn.example.com/file.jpg');
    expect(fetchMock).toHaveBeenCalledWith(
      'https://cdn.example.com/file.jpg',
      expect.objectContaining({ credentials: 'omit' }),
    );
  });

  test('trusted API 401 throws TransferAccessError', async () => {
    const fetchMock = vi.mocked(fetch);
    fetchMock.mockResolvedValue({
      ok: false,
      status: 401,
      clone: () => ({
        json: async () => ({ msg: 'Invalid password for this transfer' }),
      }),
    });
    await expect(
      fetchCredentialedTransferBlob('http://localhost:3000/api/transfer/stream-image/x?key=k'),
    ).rejects.toBeInstanceOf(TransferAccessError);
  });
});