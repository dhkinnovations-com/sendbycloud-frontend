import { describe, expect, test } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const previewModalPath = resolve(
  process.cwd(),
  'src/shared/components/PreviewModal.jsx',
);

describe('SEC-05 external document viewers', () => {
  test('PreviewModal does not embed Google Docs Viewer', () => {
    const source = readFileSync(previewModalPath, 'utf8');
    expect(source).not.toMatch(/docs\.google\.com\/gview/i);
    expect(source).not.toMatch(/gview\?url=/i);
  });
});