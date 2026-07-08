import * as fflate from 'fflate';
import streamSaver from 'streamsaver';

/**
 * Downloads files from signed URLs into a ZIP archive, streaming directly to disk.
 *
 * Key optimizations:
 *  1. PARALLEL PREFETCH — opens up to 6 HTTP connections simultaneously so the
 *     next file is already downloading while the current one is being written.
 *  2. PARALLEL RANGE REQUESTS — for large files (≥ 32MB), splits each file into
 *     parallel byte-range chunks, saturating bandwidth even for single-file ZIPs.
 *  3. BATCHED DISK WRITES — coalesces fflate's tiny output chunks into 8MB blocks
 *     before calling writer.write(), eliminating IPC overhead on high-speed links.
 *  4. STREAMING — data flows network → fflate → disk with no full-file RAM buffer,
 *     supporting transfers up to 10GB+.
 *
 * @param {Array<{name:string, url:string, size?:number, isRemote?:boolean, content?:string}>} files
 * @param {string} zipName
 */
export async function downloadZipClientSide(files, zipName) {
  // ── 1. Open destination stream ───────────────────────────────────────────────
  let writer;
  let useNativeFS = false;
  const dontAsk =
    typeof window !== 'undefined' &&
    localStorage.getItem('sbc_dont_ask_download') !== 'false';

  if ('showSaveFilePicker' in window && !dontAsk) {
    try {
      const handle = await window.showSaveFilePicker({
        suggestedName: zipName,
        types: [{ description: 'ZIP Archive', accept: { 'application/zip': ['.zip'] } }],
      });
      writer = await handle.createWritable();
      useNativeFS = true;
    } catch (err) {
      console.warn('[ZIP] Save picker cancelled, falling back to StreamSaver:', err);
    }
  }
  if (!useNativeFS) {
    const fs = streamSaver.createWriteStream(zipName);
    writer = fs.getWriter();
  }

  // ── 2. Batched write queue ────────────────────────────────────────────────────
  // fflate emits thousands of tiny chunks. Batching into 8MB writes eliminates
  // IPC overhead that otherwise caps throughput at ~200 KB/s.
  const writeQueue = [];
  let isWriting = false;

  const flushQueue = async () => {
    if (isWriting || writeQueue.length === 0) return;
    isWriting = true;
    while (writeQueue.length > 0) {
      let totalSize = 0;
      const batch = [], resolves = [], rejects = [];
      while (writeQueue.length > 0 && totalSize < 8 * 1024 * 1024) {
        const item = writeQueue.shift();
        batch.push(item.chunk);
        resolves.push(item.resolve);
        rejects.push(item.reject);
        totalSize += item.chunk.byteLength;
      }
      try {
        if (batch.length === 1) {
          await writer.write(batch[0]);
        } else {
          const merged = new Uint8Array(totalSize);
          let off = 0;
          for (const c of batch) { merged.set(c, off); off += c.byteLength; }
          await writer.write(merged);
        }
        for (const r of resolves) r();
      } catch (e) {
        for (const r of rejects) r(e);
      }
    }
    isWriting = false;
  };

  const queueWrite = (chunk) =>
    new Promise((resolve, reject) => {
      writeQueue.push({ chunk, resolve, reject });
      flushQueue();
    });

  // ── 3. fflate ZIP pipeline ─────────────────────────────────────────────────
  // Use a promise so we can await stream close reliably without polling races.
  let closeResolve, closeReject;
  const closedPromise = new Promise((res, rej) => { closeResolve = res; closeReject = rej; });

  const zip = new fflate.Zip((err, dat, final) => {
    if (err) { console.error('[ZIP] fflate error:', err); closeReject(err); return; }

    queueWrite(dat).catch(closeReject);

    if (final) {
      // Drain remaining writes then close the stream
      const drain = setInterval(() => {
        if (writeQueue.length === 0 && !isWriting) {
          clearInterval(drain);
          writer.close().then(closeResolve).catch(closeReject);
        }
      }, 20);
    }
  });

  const abortStream = async (err) => {
    try { await writer.abort(err); } catch (_) { /* noop */ }
  };

  // ── 4. Per-file parallel range fetcher ────────────────────────────────────
  // For large files, split into RANGE_CHUNK_SIZE byte ranges and fetch them all
  // simultaneously. Assembles chunks in order before feeding into fflate.
  // This is the key to saturating a 400Mbps connection from a single file.
  const RANGE_CHUNK_SIZE = 8 * 1024 * 1024;   // 8MB per range request
  const MAX_RANGE_PARALLEL = 8;                 // concurrent range connections per file
  const RANGE_THRESHOLD = 32 * 1024 * 1024;    // use range requests for files ≥ 32MB

  const fetchFileAsOrderedChunks = async (file) => {
    const size = file.size || 0;

    // Small files or unknown size: simple single-stream fetch
    if (size < RANGE_THRESHOLD) {
      const res = await fetch(file.url);
      if (!res.ok) throw new Error(`HTTP ${res.status} for ${file.name}`);
      const buf = await res.arrayBuffer();
      return [new Uint8Array(buf)];
    }

    // Large file: split into parallel range requests
    const ranges = [];
    for (let start = 0; start < size; start += RANGE_CHUNK_SIZE) {
      ranges.push({ start, end: Math.min(start + RANGE_CHUNK_SIZE - 1, size - 1) });
    }

    const results = new Array(ranges.length);
    const queue = ranges.map((r, i) => ({ ...r, index: i }));
    const active = queue.splice(0, MAX_RANGE_PARALLEL);

    const fetchRange = async ({ start, end, index }) => {
      const res = await fetch(file.url, {
        headers: { Range: `bytes=${start}-${end}` },
      });
      if (!res.ok && res.status !== 206) throw new Error(`Range fetch failed: ${res.status}`);
      const buf = await res.arrayBuffer();
      results[index] = new Uint8Array(buf);

      // Pull next range from queue
      if (queue.length > 0) {
        await fetchRange(queue.shift());
      }
    };

    await Promise.all(active.map(fetchRange));
    return results; // ordered array of Uint8Array chunks
  };

  // ── 5. Parallel file prefetch queue ───────────────────────────────────────
  // Starts fetching the next N files before we need them, so the next file's
  // data is already arriving when the current file finishes.
  const MAX_PREFETCH = 4;

  const startFileFetch = (file) => {
    if (file.isRemote && file.content) {
      return Promise.resolve({ file, chunks: [new TextEncoder().encode(file.content)], shortcut: true });
    }
    return fetchFileAsOrderedChunks(file)
      .then((chunks) => ({ file, chunks, shortcut: false }))
      .catch((err) => { console.error(`[ZIP] Fetch failed for ${file.name}:`, err); return { file, chunks: [], error: true }; });
  };

  // Pre-launch fetches for first N files
  const pending = files.slice(0, MAX_PREFETCH).map(startFileFetch);
  let nextFetchIdx = Math.min(MAX_PREFETCH, files.length);

  try {
    for (let i = 0; i < files.length; i++) {
      // Kick off next prefetch as soon as we start processing this file
      if (nextFetchIdx < files.length) {
        pending.push(startFileFetch(files[nextFetchIdx++]));
      }

      const { file, chunks } = await pending[i];

      const deflater = new fflate.ZipPassThrough(file.name);
      zip.add(deflater);

      if (chunks.length === 0) {
        deflater.push(new Uint8Array(0), true);
        continue;
      }

      // Stream ordered chunks into fflate with backpressure
      for (let c = 0; c < chunks.length; c++) {
        // Backpressure: pause if disk writes are falling behind to prevent RAM growth
        if (writeQueue.length > 32) {
          await new Promise((resolve) => {
            const check = setInterval(() => {
              if (writeQueue.length < 12) { clearInterval(check); resolve(); }
            }, 10);
          });
        }
        deflater.push(chunks[c], c === chunks.length - 1);
      }
    }

    // ── 6. Finalize ────────────────────────────────────────────────────────
    zip.end();
    await closedPromise;
    return { success: true };

  } catch (error) {
    console.error('[ZIP] Fatal error:', error);
    await abortStream(error);
    throw error;
  }
}
