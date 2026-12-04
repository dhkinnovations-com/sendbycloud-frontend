/**
 * SEC-24: ZIP entry path traversal + file/dir collision — frontend tests (Vitest).
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { sanitizeZipEntryName, createEntryNameTracker } from './src/utils/zipEntrySanitizerClient.js';

// ── Suite A: sanitizeZipEntryName (client) ────────────────────────────────────

describe('SEC-24 sanitizeZipEntryName (client)', () => {

  it('A-1: clean filename preserved', () => expect(sanitizeZipEntryName('photo.jpg')).toBe('photo.jpg'));
  it('A-2: leading ../ stripped', () => expect(sanitizeZipEntryName('../secret.txt')).toBe('secret.txt'));
  it('A-3: embedded traversal neutralised', () => {
    const r = sanitizeZipEntryName('folder/../../../etc/passwd');
    expect(r).not.toContain('..');
    expect(r).toBe('folder/etc/passwd');
  });
  it('A-4: absolute path made relative', () => expect(sanitizeZipEntryName('/etc/shadow')).toBe('etc/shadow'));
  it('A-5: Windows drive letter stripped', () => expect(sanitizeZipEntryName('C:\\boot.ini')).toBe('boot.ini'));
  it('A-6: backslashes normalised', () => expect(sanitizeZipEntryName('a\\b\\c.txt')).toBe('a/b/c.txt'));
  it('A-7: null bytes removed', () => expect(sanitizeZipEntryName('file\x00.txt')).toBe('file.txt'));
  it('A-8: control characters removed', () => expect(sanitizeZipEntryName('fi\x1fle.txt')).toBe('file.txt'));
  it('A-9: Windows reserved name prefixed', () => {
    expect(sanitizeZipEntryName('CON')).toBe('_CON');
    expect(sanitizeZipEntryName('nul.txt')).toBe('_nul.txt');
  });
  it('A-10: ADS stripped', () => expect(sanitizeZipEntryName('file.txt:Zone.Identifier')).toBe('file.txt'));
  it('A-11: Unicode preserved', () => expect(sanitizeZipEntryName('日本語.pdf')).toBe('日本語.pdf'));
  it('A-12: null input → "file"', () => {
    expect(sanitizeZipEntryName(null)).toBe('file');
    expect(sanitizeZipEntryName(undefined)).toBe('file');
  });
  it('A-13: fully-traversal path → "file"', () => expect(sanitizeZipEntryName('../../..')).toBe('file'));
  it('A-14: trailing dots stripped', () => expect(sanitizeZipEntryName('file...')).not.toMatch(/\.$/));
  it('A-15: directory marker preserved', () => expect(sanitizeZipEntryName('docs/')).toBe('docs/'));
  it('A-16: NFC normalization applied (NFD → NFC)', () => {
    const nfd = 'cafe\u0301.txt';
    const result = sanitizeZipEntryName(nfd);
    expect(result).toBe(result.normalize('NFC'));
  });
});

// ── Suite B: createEntryNameTracker (client) ──────────────────────────────────

describe('SEC-24 createEntryNameTracker (client)', () => {

  it('B-1: first use unchanged', () => {
    const t = createEntryNameTracker();
    expect(t('file.txt')).toBe('file.txt');
  });

  it('B-2: duplicate file gets suffix', () => {
    const t = createEntryNameTracker();
    expect(t('photo.jpg')).toBe('photo.jpg');
    expect(t('photo.jpg')).toBe('photo_1.jpg');
    expect(t('photo.jpg')).toBe('photo_2.jpg');
  });

  it('B-3: case-insensitive dedup', () => {
    const t = createEntryNameTracker();
    expect(t('File.TXT')).toBe('File.TXT');
    expect(t('file.txt')).toBe('file_1.txt');
  });

  it('B-4: repeated dir entry returns null', () => {
    const t = createEntryNameTracker();
    expect(t('docs/')).toBe('docs/');
    expect(t('docs/')).toBeNull();
  });

  it('B-5: different names independent', () => {
    const t = createEntryNameTracker();
    expect(t('a.txt')).toBe('a.txt');
    expect(t('b.txt')).toBe('b.txt');
    expect(t('a.txt')).toBe('a_1.txt');
  });

  it('B-6: file then same-name dir → dir renamed, sub-entries redirected', () => {
    const t = createEntryNameTracker();
    expect(t('docs')).toBe('docs');
    const dir = t('docs/');
    expect(dir).not.toBeNull();
    expect(dir).not.toBe('docs/');
    expect(dir).toMatch(/\/$/);
    const sub = t('docs/report.pdf');
    expect(sub).toMatch(new RegExp('^' + dir.replace(/\/$/, '') + '/'));
  });

  it('B-7: dir then same-name file → file renamed', () => {
    const t = createEntryNameTracker();
    expect(t('docs/')).toBe('docs/');
    const file = t('docs');
    expect(file).not.toBe('docs');
    expect(file).not.toMatch(/\/$/);
    expect(t('docs/report.pdf')).toBe('docs/report.pdf');
  });

  it('B-8: ancestor conflict — entry redirected under renamed dir, not dropped or flattened', () => {
    const t = createEntryNameTracker();
    expect(t('docs')).toBe('docs');
    const sub = t('docs/report.pdf');
    expect(sub).not.toBeNull();
    expect(sub).not.toContain('..');
    // sub is redirected to a renamed dir (e.g. docs_1/report.pdf), not flattened
    expect(sub).toMatch(/\//);
    expect(sub).not.toMatch(/^docs\//);
    // subsequent entries under the same prefix go to the same renamed dir
    const sub2 = t('docs/other.pdf');
    expect(sub2.split('/')[0]).toBe(sub.split('/')[0]);
  });

  it('B-9: nested sub-entries follow dir rename', () => {
    const t = createEntryNameTracker();
    expect(t('folder')).toBe('folder');
    const dir = t('folder/');
    expect(dir).not.toBe('folder/');
    const sub = t('folder/file.txt');
    expect(sub).toMatch(new RegExp('^' + dir.replace(/\/$/, '') + '/'));
  });

  it('B-10: NFC collision (NFD vs NFC)', () => {
    const t = createEntryNameTracker();
    const r1 = t('caf\u00e9.txt');
    const r2 = t('cafe\u0301.txt');
    expect(r2).not.toBeNull();
    expect(r1.normalize('NFC').toLowerCase()).not.toBe(r2.normalize('NFC').toLowerCase());
  });

  it('B-11: file and dir with same base are now conflicting', () => {
    const t = createEntryNameTracker();
    const file = t('file.txt');
    const dir  = t('file.txt/');
    const fileBase = file.replace(/\/$/, '').toLowerCase();
    const dirBase  = dir ? dir.replace(/\/$/, '').toLowerCase() : null;
    expect(dirBase === null || fileBase !== dirBase).toBe(true);
  });

  it('B-12: no silent drops for files', () => {
    const t = createEntryNameTracker();
    const inputs = ['a.txt', 'a.txt', 'a.txt', 'b.txt', 'A.TXT'];
    const results = inputs.map(n => t(sanitizeZipEntryName(n)));
    expect(results.every(r => r !== null)).toBe(true);
    const lower = results.map(r => r.normalize('NFC').toLowerCase());
    expect(new Set(lower).size).toBe(lower.length);
  });
});

// ── Suite C: downloadZipClientSide integration ────────────────────────────────

describe('SEC-24 downloadZipClientSide applies sanitizer', () => {
  let fflateEntries;

  beforeEach(async () => {
    fflateEntries = [];
    vi.doMock('fflate', () => {
      class ZipPassThrough {
        constructor(name) { this.name = name; fflateEntries.push(name); }
        push() {}
      }
      class Zip {
        constructor(cb) { this._cb = cb; }
        add() {}
        end() { this._cb(null, new Uint8Array(0), true); }
      }
      return { ZipPassThrough, Zip };
    });
    vi.doMock('streamsaver', () => ({
      default: {
        mitm: '',
        createWriteStream: () => ({
          getWriter: () => ({
            write: () => Promise.resolve(),
            close: () => Promise.resolve(),
            abort: () => Promise.resolve(),
          }),
        }),
      },
    }));
  });

  it('C-1: clean filename passes to fflate unchanged', async () => {
    const { downloadZipClientSide } = await import('./src/shared/services/downloadZipClientSide.js');
    await downloadZipClientSide(
      [{ name: 'report.pdf', size: 0, isRemote: true, content: '' }], 'test.zip'
    ).catch(() => {});
    expect(fflateEntries).toContain('report.pdf');
  });

  it('C-2: traversal name sanitized before reaching fflate', async () => {
    const { downloadZipClientSide } = await import('./src/shared/services/downloadZipClientSide.js');
    await downloadZipClientSide(
      [{ name: '../etc/passwd', size: 0, isRemote: true, content: '' }], 'test.zip'
    ).catch(() => {});
    for (const e of fflateEntries) {
      expect(e).not.toMatch(/^\.\.\//);
      expect(e).not.toContain('..');
    }
  });

  it('C-3: embedded traversal sanitized', async () => {
    const { downloadZipClientSide } = await import('./src/shared/services/downloadZipClientSide.js');
    await downloadZipClientSide(
      [{ name: 'a/../../../etc/shadow', size: 0, isRemote: true, content: '' }], 'test.zip'
    ).catch(() => {});
    for (const e of fflateEntries) expect(e).not.toContain('..');
  });

  it('C-4: duplicate names produce unique fflate entries', async () => {
    const { downloadZipClientSide } = await import('./src/shared/services/downloadZipClientSide.js');
    await downloadZipClientSide([
      { name: 'img.png', size: 0, isRemote: true, content: '' },
      { name: 'img.png', size: 0, isRemote: true, content: '' },
    ], 'test.zip').catch(() => {});
    const lower = fflateEntries.map(n => n.toLowerCase());
    expect(new Set(lower).size).toBe(lower.length);
  });

  it('C-5: Windows reserved name prefixed', async () => {
    const { downloadZipClientSide } = await import('./src/shared/services/downloadZipClientSide.js');
    await downloadZipClientSide(
      [{ name: 'CON', size: 0, isRemote: true, content: '' }], 'test.zip'
    ).catch(() => {});
    expect(fflateEntries).toContain('_CON');
  });
});
