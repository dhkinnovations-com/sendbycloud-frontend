import * as fflate from 'fflate';
import streamSaver from 'streamsaver';

/**
 * Downloads a list of files from signed URLs, streams them into a ZIP archive,
 * and saves the ZIP directly to disk — supporting files up to 10GB+.
 *
 * Architecture:
 *  - Opens up to MAX_PARALLEL HTTP connections to R2 simultaneously to saturate bandwidth.
 *  - Pipes each file's data directly from the network stream → fflate → disk writer
 *    without buffering the full file in RAM (only one file's in-flight chunks in JS heap).
 *  - Future files download in parallel in the browser's own network stack buffers,
 *    so when the current file finishes, the next one starts instantly at full speed.
 *  - Disk writes are batched into large (~8MB) chunks to prevent IPC overhead from
 *    throttling high-speed connections.
 *
 * @param {Array<{name: string, url: string, size?: number, isRemote?: boolean, content?: string}>} files
 * @param {string} zipName
 */
export async function downloadZipClientSide(files, zipName) {
  let writer;
  let useNativeFS = false;

  const dontAsk =
    typeof window !== 'undefined' &&
    localStorage.getItem('sbc_dont_ask_download') !== 'false';

  // ── 1. Destination stream ───────────────────────────────────────────────────
  if ('showSaveFilePicker' in window && !dontAsk) {
    try {
      const handle = await window.showSaveFilePicker({
        suggestedName: zipName,
        types: [{ description: 'ZIP Archive', accept: { 'application/zip': ['.zip'] } }],
      });
      writer = await handle.createWritable();
      useNativeFS = true;
    } catch (err) {
      console.warn('[Client ZIP] Save picker cancelled, falling back to StreamSaver:', err);
    }
  }

  if (!useNativeFS) {
    const fileStream = streamSaver.createWriteStream(zipName);
    writer = fileStream.getWriter();
  }

  // ── 2. Batched disk-write queue ─────────────────────────────────────────────
  // Calling writer.write() thousands of times for tiny chunks kills throughput.
  // We coalesce chunks into 8MB blocks before hitting the disk API.
  const writeQueue = [];
  let isWriting = false;

  const flushQueue = async () => {
    if (isWriting || writeQueue.length === 0) return;
    isWriting = true;

    while (writeQueue.length > 0) {
      let totalSize = 0;
      const batch = [];
      const resolves = [];
      const rejects = [];

      // Collect up to 8 MB worth of chunks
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
          let offset = 0;
          for (const chunk of batch) {
            merged.set(chunk, offset);
            offset += chunk.byteLength;
          }
          await writer.write(merged);
        }
        for (const res of resolves) res();
      } catch (err) {
        for (const rej of rejects) rej(err);
      }
    }
    isWriting = false;
  };

  const queueWrite = (chunk) =>
    new Promise((resolve, reject) => {
      writeQueue.push({ chunk, resolve, reject });
      flushQueue();
    });

  const waitForQueueDrain = () =>
    new Promise((resolve) => {
      const poll = setInterval(() => {
        if (writeQueue.length === 0 && !isWriting) {
          clearInterval(poll);
          resolve();
        }
      }, 20);
    });

  const closeStream = async () => {
    await waitForQueueDrain();
    await writer.close();
  };

  const abortStream = async (err) => {
    try { await writer.abort(err); } catch (_) { /* noop */ }
  };

  // ── 3. fflate ZIP pipeline ──────────────────────────────────────────────────
  let zipFinalized = false;
  const zip = new fflate.Zip((err, dat, final) => {
    if (err) {
      console.error('[Client ZIP] fflate error:', err);
      abortStream(err);
      return;
    }
    queueWrite(dat).catch((e) => console.error('[Client ZIP] write error:', e));
    if (final) {
      zipFinalized = true;
    }
  });

  // ── 4. Parallel prefetch — open N connections simultaneously ────────────────
  //
  // Key insight: fetch() opens a TCP connection immediately and starts buffering
  // data in the *browser's network stack* (not JS heap). By calling fetch() for
  // the next N files before we need them, we ensure:
  //   • Multiple TCP streams are active at once → full bandwidth saturation.
  //   • When we finish streaming file[i], file[i+1] is already mid-download.
  //   • Only the *current* file's chunks are in the JS heap at any time → RAM safe.
  //
  const MAX_PREFETCH = 6; // concurrent R2 connections

  // Start fetch for a file immediately (opens TCP, starts download in network layer)
  const startFetch = (file) => {
    if (file.isRemote && file.content) return Promise.resolve({ isShortcut: true, file });
    return fetch(file.url)
      .then((response) => ({ isShortcut: false, file, response }))
      .catch((err) => ({ isShortcut: false, file, error: err }));
  };

  // Pre-open connections for the first N files before we start processing
  const pendingFetches = files
    .slice(0, MAX_PREFETCH)
    .map((file) => startFetch(file));
  let nextFetchIndex = Math.min(MAX_PREFETCH, files.length);

  try {
    for (let i = 0; i < files.length; i++) {
      // Kick off the next prefetch as soon as we start processing this file
      if (nextFetchIndex < files.length) {
        pendingFetches.push(startFetch(files[nextFetchIndex]));
        nextFetchIndex++;
      }

      // Wait for this file's fetch to resolve (it may already be done)
      const { isShortcut, file, response, error } = await pendingFetches[i];

      const deflater = new fflate.ZipPassThrough(file.name);
      zip.add(deflater);

      // ── Shortcut / remote link file ─────────────────────────────────────
      if (isShortcut) {
        const encoded = new TextEncoder().encode(file.content);
        deflater.push(encoded, true);
        continue;
      }

      // ── Fetch error ──────────────────────────────────────────────────────
      if (error || !response?.ok) {
        console.error(`[Client ZIP] Failed to fetch ${file.name}:`, error || response?.statusText);
        deflater.push(new Uint8Array(0), true);
        continue;
      }

      // ── Stream directly from network → fflate → disk ────────────────────
      // At no point is the full file held in JS memory.
      // Backpressure: pause reading if the write queue is getting too deep,
      // preventing memory from ballooning on very fast connections.
      const reader = response.body.getReader();

      while (true) {
        // Backpressure: wait if disk writes are falling behind
        if (writeQueue.length > 40) {
          await new Promise((resolve) => {
            const check = setInterval(() => {
              if (writeQueue.length < 15) { clearInterval(check); resolve(); }
            }, 10);
          });
        }

        const { done, value } = await reader.read();

        if (done) {
          deflater.push(new Uint8Array(0), true);
          break;
        }
        if (value) {
          deflater.push(value, false);
        }
      }
    }

    // ── 5. Finalize ZIP and close stream ────────────────────────────────────
    zip.end();

    // Wait for fflate to emit the final chunk, then drain the write queue
    await new Promise((resolve) => {
      const poll = setInterval(() => {
        if (zipFinalized) { clearInterval(poll); resolve(); }
      }, 20);
    });

    await closeStream();
    return { success: true };

  } catch (error) {
    console.error('[Client ZIP] Fatal error:', error);
    await abortStream(error);
    throw error;
  }
}
