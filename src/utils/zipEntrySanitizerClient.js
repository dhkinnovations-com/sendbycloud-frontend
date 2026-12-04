/**
 * SEC-24: ZIP entry path sanitizer.
 *
 * Pure, runtime-compatible function with no Node.js-specific APIs.
 * Safe to copy verbatim into Cloudflare Worker modules.
 *
 * Handles:
 *  - Parent directory traversal (../ and ..\)
 *  - Absolute paths (/ and \)
 *  - Windows drive letters (C:\ C:/)
 *  - UNC paths (\\server\share or //server/share)
 *  - Windows alternate data stream separators (file.txt:Zone.Identifier)
 *  - Null bytes and C0/C1 control characters
 *  - Windows reserved filenames (CON, NUL, COM1–9, LPT1–9, etc.)
 *  - Unsafe trailing dots and spaces (Windows filesystem hazard)
 *  - Empty segments after normalization
 *  - Unicode NFC normalization (café.txt NFD → NFC)
 *
 * Preserves:
 *  - Legitimate nested paths (a/b/c.txt → a/b/c.txt)
 *  - Unicode filenames
 *  - Spaces within names
 *  - File extensions
 *  - Trailing slash (directory marker: a/b/ → a/b/)
 *
 * @param {string} name - Raw ZIP entry name from stored metadata or user input.
 * @returns {string} Sanitized ZIP entry name, never empty (falls back to 'file').
 */

const WINDOWS_RESERVED_RE = /^(con|prn|aux|nul|com[0-9]|lpt[0-9])(\..*)?$/i;

export function sanitizeZipEntryName(name) {
  if (name == null || typeof name !== 'string') return 'file';

  // 1. Remove null bytes and control characters (C0: 0x00–0x1F, DEL: 0x7F, C1: 0x80–0x9F)
  let s = name.replace(/[\x00-\x1f\x7f\x80-\x9f]/g, '');

  // 2. Normalise backslashes to forward slashes
  s = s.replace(/\\/g, '/');

  // 3. Strip Windows drive letters: C:/ or C: at the start
  s = s.replace(/^[a-zA-Z]:\//, '').replace(/^[a-zA-Z]:/, '');

  // 4. Strip UNC paths: //server/share or //server
  s = s.replace(/^\/\/[^/]*\//, '/').replace(/^\/\/[^/]*$/, '');

  // 5. Remove leading slashes (absolute path → relative)
  s = s.replace(/^\/+/, '');

  // Remember if the original was intended as a directory entry
  const isDir = s.endsWith('/');

  // 6. Split, clean each segment, discard empty / dot / dotdot
  const segments = s.split('/').map((seg) => {
    // 6a. Strip Windows alternate data stream (Zone.Identifier etc.)
    const adsIdx = seg.indexOf(':');
    if (adsIdx !== -1) seg = seg.slice(0, adsIdx);

    // 6b. Strip trailing dots and spaces (unsafe on Windows filesystems)
    seg = seg.replace(/[. ]+$/, '').trim();

    return seg;
  }).filter((seg) => seg !== '' && seg !== '.' && seg !== '..');

  // 7. Escape Windows reserved filenames by prefixing with underscore
  const safe = segments.map((seg) =>
    WINDOWS_RESERVED_RE.test(seg) ? `_${seg}` : seg
  );

  if (safe.length === 0) return 'file';

  // 8. NFC-normalize to canonical Unicode form before returning
  const result = safe.join('/');
  return isDir ? result.normalize('NFC') + '/' : result.normalize('NFC');
}

/**
 * Create a per-archive entry name collision tracker.
 *
 * Returns a resolver function. Call it once per entry with the sanitized name.
 * It returns a name guaranteed to be unique and free of file/directory conflicts:
 *
 *  File duplicates:
 *    First use: returned as-is.
 *    Subsequent uses: suffix _1, _2, … inserted before the file extension.
 *
 *  Directory duplicates / ancestor directories:
 *    Repeated identical directory entries are skipped (return null).
 *    A directory whose ancestor is already a file is skipped (return null).
 *
 *  File ↔ directory conflicts (same base name):
 *    If a file already owns the name: the directory is renamed (docs/ → docs_1/)
 *    and all subsequent entries under the original directory path are redirected.
 *    If a directory already owns the name: the file is renamed (docs → docs_1).
 *
 *  Ancestor conflicts (file blocks a sub-path):
 *    If a file named `docs` was added before `docs/report.pdf`, a renamed
 *    directory (e.g. `docs_1/`) is allocated and all subsequent entries under
 *    the original path are redirected there: `docs/report.pdf` → `docs_1/report.pdf`.
 *
 *  Collision detection:
 *    Case-insensitive and Unicode-NFC-normalized (matches Windows extractor
 *    behaviour; café.txt NFD and café.txt NFC are treated as the same name).
 *
 * @returns {(sanitizedName: string) => string | null}
 *   The unique, conflict-free name to use, or null if the entry must be skipped
 *   (repeated identical directory, or dir whose ancestor is a file).
 */
export function createEntryNameTracker() {
  // key: lowercased NFC name (without trailing slash) → 'file' | 'dir' | 'ancestor'
  const registry = new Map();
  // key: lowercased NFC original dir base → renamed NFC dir base.
  // Set when a directory is renamed to avoid a file/dir conflict; used to
  // redirect all subsequent entries that were under the old directory path.
  const dirRenames = new Map();

  function nfc(s) { return s.normalize('NFC'); }
  function lc(s) { return nfc(s).toLowerCase(); }

  function suffixed(base, n) {
    const dot = base.lastIndexOf('.');
    return dot > 0 ? `${base.slice(0, dot)}_${n}${base.slice(dot)}` : `${base}_${n}`;
  }

  // Find the first name not already in the registry, using _1, _2, … suffixes.
  function findUnique(prefix, name) {
    const full = (n) => prefix ? `${prefix}/${n}` : n;
    if (!registry.has(lc(full(name)))) return full(name);
    for (let n = 1; n < 10000; n++) {
      const c = full(suffixed(name, n));
      if (!registry.has(lc(c))) return c;
    }
    return full(suffixed(name, 0));
  }

  // Apply all recorded directory renames to `base`, recursively.
  // A single call can compose multiple renames (e.g. docs→docs_1, docs_1/sub→docs_1/sub_1).
  function applyRenames(base) {
    const parts = base.split('/');
    for (let i = 1; i <= parts.length; i++) {
      const prefix = parts.slice(0, i).join('/');
      const renamed = dirRenames.get(lc(prefix));
      if (renamed !== undefined) {
        const rest = i < parts.length ? '/' + parts.slice(i).join('/') : '';
        return applyRenames(renamed + rest);
      }
    }
    return base;
  }

  return function resolveUniqueName(sanitizedName) {
    if (!sanitizedName) return 'file';

    const isDir = sanitizedName.endsWith('/');
    const rawBase = nfc(isDir ? sanitizedName.slice(0, -1) : sanitizedName);
    const base = applyRenames(rawBase);

    // ── Directory entry ──────────────────────────────────────────────────────
    if (isDir) {
      const parts = base.split('/');

      // If any ancestor is already a file, this directory cannot be created.
      for (let i = 1; i < parts.length; i++) {
        if (registry.get(lc(parts.slice(0, i).join('/'))) === 'file') return null;
      }

      const k = lc(base);
      const existing = registry.get(k);

      // Already registered as a directory (explicit or implicit ancestor) — skip.
      if (existing === 'dir' || existing === 'ancestor') return null;

      if (existing === 'file') {
        // A file owns this name. Rename the directory and record the redirect so
        // sub-entries that arrive later are automatically rerouted.
        const dParts = base.split('/');
        const dName = dParts[dParts.length - 1];
        const dPrefix = dParts.length > 1 ? dParts.slice(0, -1).join('/') : null;
        const newFull = findUnique(dPrefix, dName);
        dirRenames.set(lc(base), newFull);
        if (lc(rawBase) !== lc(base)) dirRenames.set(lc(rawBase), newFull);
        registry.set(lc(newFull), 'dir');
        return newFull + '/';
      }

      registry.set(k, 'dir');
      return base + '/';
    }

    // ── File entry ───────────────────────────────────────────────────────────
    const parts = base.split('/');
    const resolved = [];

    // Validate / register each ancestor path component.
    for (let i = 0; i < parts.length - 1; i++) {
      const ancestorBase = [...resolved, parts[i]].join('/');
      const ancK = lc(ancestorBase);
      const ex = registry.get(ancK);

      if (ex === 'file') {
        // An ancestor is already a file. Allocate a renamed directory for it,
        // record the redirect, then recurse so this entry lands under the new dir.
        const aParts = ancestorBase.split('/');
        const aName = aParts[aParts.length - 1];
        const aPrefix = aParts.length > 1 ? aParts.slice(0, -1).join('/') : null;
        const newDirBase = findUnique(aPrefix, aName);
        dirRenames.set(lc(ancestorBase), newDirBase);
        registry.set(lc(newDirBase), 'dir');
        return resolveUniqueName(sanitizedName);
      }
      if (!ex) registry.set(ancK, 'ancestor');
      resolved.push(parts[i]);
    }

    const fname = parts[parts.length - 1];
    const prefix = resolved.length > 0 ? resolved.join('/') : null;
    const full = prefix ? `${prefix}/${fname}` : fname;
    const fk = lc(full);
    const ex = registry.get(fk);

    if (ex === 'dir' || ex === 'ancestor') {
      // The name is in use as a directory path component — rename the file.
      const result = findUnique(prefix, fname);
      registry.set(lc(result), 'file');
      return result;
    }

    if (!ex) {
      registry.set(fk, 'file');
      return full;
    }

    // Duplicate file — suffix until unique.
    let n = 1;
    let candidate;
    do {
      candidate = prefix ? `${prefix}/${suffixed(fname, n)}` : suffixed(fname, n);
      n++;
    } while (registry.has(lc(candidate)));
    registry.set(lc(candidate), 'file');
    return candidate;
  };
}
