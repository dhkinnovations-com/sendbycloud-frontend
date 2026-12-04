import { describe, expect, it } from 'vitest';
import { BASE_URL } from '../../app/constant';
import {
  resolveNavigationUrl,
  resolveDownloadNavigateUrl,
  resolvePreviewFetchUrl,
  resolveMediaPlaybackUrl,
  resolveRemoteFileUrl,
  isStorageDownloadUrl,
  resolveRasterDataImageUrl,
  isAllowedDeepLink,
} from './safeUrlPolicy';
import { prepareDownloadNavigateUrl } from './resolveBrowserDownloadUrl';

const R2 = 'https://abc123.r2.cloudflarestorage.com/bucket/obj.mp4';
const EVIL = 'https://evil.example/steal?X-Amz-Algorithm=AWS4-HMAC-SHA256';

describe('safeUrlPolicy SEC-23', () => {
  it('allows valid HTTPS CTA and bare domain normalization', () => {
    expect(resolveNavigationUrl('https://example.com/path')).toBe('https://example.com/path');
    expect(resolveNavigationUrl('example.com')).toBe('https://example.com/');
    expect(resolveNavigationUrl('mailto:user@example.com')).toBe('mailto:user@example.com');
  });

  it('rejects javascript and encoded dangerous schemes for navigation', () => {
    expect(resolveNavigationUrl('javascript:alert(1)')).toBeNull();
    expect(resolveNavigationUrl('JaVaScRiPt:alert(1)')).toBeNull();
    expect(resolveNavigationUrl('javascript%3Aalert(1)')).toBeNull();
    expect(resolveNavigationUrl('vbscript:msgbox(1)')).toBeNull();
    expect(resolveNavigationUrl('file:///etc/passwd')).toBeNull();
  });

  it('rejects data URLs for navigation', () => {
    expect(resolveNavigationUrl('data:text/html,<script>alert(1)</script>')).toBeNull();
  });

  it('rejects embedded credentials', () => {
    expect(
      resolveDownloadNavigateUrl('https://user:pass@abc123.r2.cloudflarestorage.com/x'),
    ).toBeNull();
  });

  it('allows storage hostnames without trusting query params alone', () => {
    expect(isStorageDownloadUrl(R2)).toBe(true);
    expect(isStorageDownloadUrl(EVIL)).toBe(false);
  });

  it('allows trusted backend download paths', () => {
    expect(resolveDownloadNavigateUrl(`${BASE_URL}/api/download/abc123`, BASE_URL)).toContain(
      '/api/download/',
    );
  });

  it('allows legitimate remote https (Drive-style)', () => {
    const drive = 'https://drive.google.com/file/d/abc/view';
    expect(resolveRemoteFileUrl(drive)).toBe(drive);
    expect(resolveDownloadNavigateUrl(drive)).toBe(drive);
  });

  it('rejects non-https remote files', () => {
    expect(resolveRemoteFileUrl('http://drive.google.com/x')).toBeNull();
  });

  it('allows app blob only via explicit helper paths', () => {
    expect(resolvePreviewFetchUrl('blob:abc-123')).toBe('blob:abc-123');
    expect(resolveDownloadNavigateUrl('blob:abc-123')).toBe('blob:abc-123');
  });

  it('allows raster data images only', () => {
    const ok = 'data:image/png;base64,iVBORw0KGgo=';
    expect(resolveRasterDataImageUrl(ok)).toBe(ok);
    expect(resolveRasterDataImageUrl('data:text/html;base64,PHNjcmlwdD4=')).toBeNull();
    expect(resolveRasterDataImageUrl('data:image/svg+xml;base64,PHN2Zz4=')).toBeNull();
  });

  it('rejects unsafe HLS manifest origins', () => {
    expect(
      resolveMediaPlaybackUrl('https://evil.example/master.m3u8'),
    ).toBeNull();
  });

  it('allows deep links separately from download policy', () => {
    expect(isAllowedDeepLink('sbc://download?transferId=abc')).toBe(true);
    expect(resolveDownloadNavigateUrl('sbc://download?transferId=abc')).toBeNull();
  });

  it('preserves CDN-to-stream rewrite via prepareDownloadNavigateUrl', () => {
    const transferId = 'abc12345';
    const objectKey = 'sbc-v2/u/transfers/abc12345/file.mov';
    const href = prepareDownloadNavigateUrl(
      `https://cdn.sendbycloud.com/${objectKey}`,
      { transferId, objectKey },
    );
    expect(href).toContain('/api/transfer/stream/');
    expect(href.startsWith(BASE_URL)).toBe(true);
  });

  it('rejects javascript URLs in download pipeline', () => {
    expect(resolveDownloadNavigateUrl('javascript:alert(1)')).toBeNull();
    expect(prepareDownloadNavigateUrl('javascript:alert(1)')).toBeNull();
  });
});