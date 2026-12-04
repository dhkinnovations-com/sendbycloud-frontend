/**
 * SEC-20 — build-time HTML attribute escaping (static).
 */
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { buildRouteTitleTag } from '../../../generateHelmetMetadata.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '../../..');

describe('SEC-20 prerender metadata escaping', () => {
  it('escapes HTML in title tags', () => {
    const tag = buildRouteTitleTag({ title: 'Test <script>alert(1)</script>' });
    expect(tag).not.toContain('<script>');
    expect(tag).toContain('&lt;script&gt;');
  });

  it('generateHelmetMetadata uses escapeAttr for injected attributes', () => {
    const src = readFileSync(join(root, 'generateHelmetMetadata.js'), 'utf8');
    expect(src).toMatch(/function escapeAttr/);
    expect(src).toMatch(/escapeAttr\(meta\.title\)/);
    expect(src).toMatch(/JSON\.stringify\(schema\)/);
  });

  it('blog prerender inject uses escaped metadata helper', () => {
    const blog = readFileSync(join(root, 'prerender.js'), 'utf8');
    expect(blog).toMatch(/generateHelmetMetadata/);
    const landing = readFileSync(join(root, 'prerender_landing_pages.js'), 'utf8');
    expect(landing).toMatch(/markManagedHeadTags/);
  });
});