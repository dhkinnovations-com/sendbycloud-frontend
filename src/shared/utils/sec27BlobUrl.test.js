/**
 * SEC-27 — blob URL lifecycle (static).
 */
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');

describe('SEC-27 object URL cleanup', () => {
  it('useObjectUrl hook revokes on unmount', () => {
    const src = readFileSync(join(root, 'shared/hooks/useObjectUrl.js'), 'utf8');
    expect(src).toMatch(/URL\.revokeObjectURL/);
  });

  it('PreviewModal revokes local preview URLs on file set change', () => {
    const src = readFileSync(join(root, 'shared/components/PreviewModal.jsx'), 'utf8');
    const block = src.slice(src.indexOf('setLocalPreviewUrls'), src.indexOf('processedHeicUrls'));
    expect(block).toMatch(/revokeObjectURL/);
  });

  it('BackgroundsTab uses useObjectUrl for image preview', () => {
    const src = readFileSync(join(root, 'features/myAccount/components/BackgroundsTab.jsx'), 'utf8');
    expect(src).toMatch(/useObjectUrl/);
    expect(src).not.toMatch(/src=\{URL\.createObjectURL\(newBgFile\)\}/);
  });

  it('download helpers defer revoke after click', () => {
    const src = readFileSync(join(root, 'shared/services/downloadToDisk.js'), 'utf8');
    expect(src).toMatch(/setTimeout\(\(\) => URL\.revokeObjectURL/);
  });
});