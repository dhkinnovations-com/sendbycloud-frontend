import * as fflate from 'fflate';
import streamSaver from 'streamsaver';

// Self-host the MITM to prevent Brave Browser from blocking 3rd-party Service Workers
streamSaver.mitm = '/mitm.html';

/**
 * Downloads files into a ZIP, streaming directly to disk.
 *
 * Architecture:
 *  - Sequential-order ZIP assembly with PIPELINED range fetches: while chunk N
 *    is being pushed to fflate, chunk N+1 is already downloading. This removes
 *    the dead air (round-trip + TCP slow-start) between 100 MB chunks that
 *    caused speed to drop to 0 between requests.
 *  - Event-based backpressure with a narrow hysteresis band (pause at 64 MB,
 *    resume at 48 MB) so the network never stalls for seconds at a time.
 *  - Batched disk writes: coalesces small fflate output into 16 MB blocks
 *    (critical on Windows where Defender intercepts every write).
 *  - Native File System Access API by default (direct disk writes), with
 *    StreamSaver as fallback only. User cancel = cancel, not fallback.
 *
 * @param {Array<{name:string, url:string, size?:number, isRemote?:boolean, content?:string}>} files
 * @param {string} zipName
 * @returns {Promise<{success:boolean, failedFiles:string[]}>}
 */
export async function prepareZipWriter(zipName) {
  const fs = streamSaver.createWriteStream(zipName);
  return { writer: fs.getWriter(), useNativeFS: false };
}

export async function downloadZipClientSide(files, zipName, existingWriter = null) {
  let writer = existingWriter;
  let useNativeFS = false;

  if (!writer) {
    try {
      const res = await prepareZipWriter(zipName);
      writer = res.writer;
      useNativeFS = res.useNativeFS;
    } catch (err) {
      if (err.message === 'USER_CANCELLED') {
        return { success: false, failedFiles: [], cancelled: true };
      }
    }
  }

  // ── 2. Batched write queue with event-based backpressure ───────────────────
  // fflate emits thousands of tiny chunks. Batching into 16 MB blocks keeps
  // the number of writer.write() calls low (each one is expensive, especially
  // through StreamSaver's service worker or under Windows Defender scanning).
  //
  // Backpressure: producers call waitForCapacity() and are resumed via
  // resolver callbacks the moment the queue drains below LOW_WATER — no
  // polling intervals, no multi-second stalls.
  const HIGH_WATER = 64 * 1024 * 1024;   // 64 MB
  const LOW_WATER = 32 * 1024 * 1024;   // 32 MB 
  const BATCH_SIZE = 2 * 1024 * 1024;    // 2 MB batches for smooth Chrome speed graph

  const writeQueue = [];
  let isWriting = false;
  let queuedBytes = 0;
  let capacityWaiters = [];

  const releaseWaiters = () => {
    if (queuedBytes < LOW_WATER && capacityWaiters.length > 0) {
      const waiters = capacityWaiters;
      capacityWaiters = [];
      for (const w of waiters) w();
    }
  };

  const waitForCapacity = () => {
    if (queuedBytes <= HIGH_WATER) return Promise.resolve();
    return new Promise((resolve) => capacityWaiters.push(resolve));
  };

  const flushQueue = async () => {
    if (isWriting || writeQueue.length === 0) return;
    isWriting = true;
    while (writeQueue.length > 0) {
      let totalSize = 0;
      const batch = [], resolves = [], rejects = [];
      while (writeQueue.length > 0 && totalSize < BATCH_SIZE) {
        const item = writeQueue.shift();
        queuedBytes -= item.chunk.byteLength;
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
      // Wake any producers waiting on backpressure as soon as space frees up.
      releaseWaiters();
    }
    isWriting = false;
    releaseWaiters();
  };

  const queueWrite = (chunk) =>
    new Promise((resolve, reject) => {
      queuedBytes += chunk.byteLength;
      writeQueue.push({ chunk, resolve, reject });
      flushQueue();
    });

  // Event-based drain: resolves when every queued write has hit disk.
  const waitDrain = () => {
    if (writeQueue.length === 0 && !isWriting) return Promise.resolve();
    return new Promise((resolve) => {
      const check = () => {
        if (writeQueue.length === 0 && !isWriting) resolve();
        else setTimeout(check, 5);
      };
      check();
    });
  };

  // ── 3. fflate ZIP pipeline ──────────────────────────────────────────────────
  let onZipDone, onZipError;
  const zipDone = new Promise((res, rej) => { onZipDone = res; onZipError = rej; });

  const zip = new fflate.Zip((err, dat, final) => {
    if (err) { console.error('[ZIP] fflate error:', err); onZipError(err); return; }
    queueWrite(dat).catch(onZipError);
    if (final) {
      waitDrain().then(() => writer.close()).then(onZipDone).catch(onZipError);
    }
  });

  const abortStream = async (err) => {
    try { await writer.abort(err); } catch (_) { /* noop */ }
  };

  // ── 4. Multi-Connection Range Fetcher ───────────────────────────────────────
  // To saturate a connection without causing Bufferbloat on Home WiFi routers,
  // we use 2 concurrent connections. 5 connections works great on a datacenter VM,
  // but it overwhelms the packet buffers on home routers, causing massive fluctuations.
  const CHUNK_SIZE = 25 * 1024 * 1024;
  const MAX_CONCURRENT = 2;

  const fetchRange = (url, start, end) =>
    fetch(url, { headers: { Range: `bytes=${start}-${end}` } });

  const pumpBodyToDeflater = async (res, deflater) => {
    const reader = res.body.getReader();
    while (true) {
      await waitForCapacity();
      const { done, value } = await reader.read();
      if (done) break;
      if (value) deflater.push(value, false);
    }
  };

  const streamFileToDeflater = async (file, deflater) => {
    if (file.isRemote && file.content) {
      deflater.push(new TextEncoder().encode(file.content), true);
      return;
    }

    const size = file.size || 0;

    if (size < CHUNK_SIZE) {
      try {
        const res = await fetch(file.url);
        if (!res.ok) throw new Error(`HTTP ${res.status} for ${file.name}`);
        await pumpBodyToDeflater(res, deflater);
      } catch (error) {
        console.error(`[ZIP] Network error fetching ${file.name}:`, error);
        throw error;
      }
      deflater.push(new Uint8Array(0), true);
      return;
    }

    let nextStart = 0;
    const fetchQueue = [];
    let activeCount = 0;
    const MAX_BUFFERED_CHUNKS = 4;
    let hasError = false;

    const maintainDownloads = () => {
      if (hasError) return; // 🛑 STOP spawning if we failed!
      const completedCount = fetchQueue.length - activeCount;

      if (completedCount >= MAX_BUFFERED_CHUNKS) return;

      while (activeCount < MAX_CONCURRENT && nextStart < size && !hasError) {
        const start = nextStart;
        const end = Math.min(start + CHUNK_SIZE - 1, size - 1);
        nextStart = end + 1;

        activeCount++;
        // We attach a dummy .catch to prevent Uncaught Promise Rejection in the console
        // if the promise rejects BEFORE we await it in the main loop.
        const p = fetchRange(file.url, start, end)
          .then(async res => {
            if (!res.ok) {
                if (res.status === 416 && start === 0) {
                    // The DB size is mismatched with R2 (likely a 0-byte corrupted upload).
                    // Fallback to fetching whatever actually exists without a Range header.
                    console.warn(`[ZIP] DB size mismatch for ${file.name}. Falling back to full fetch.`);
                    const fallbackRes = await fetch(file.url);
                    if (!fallbackRes.ok) throw new Error(`Fallback fetch HTTP ${fallbackRes.status}`);
                    return fallbackRes.arrayBuffer();
                }
                throw new Error(`Range fetch HTTP ${res.status} for ${file.name}`);
            }
            return res.arrayBuffer();
          })
          .finally(() => {
            activeCount--;
            maintainDownloads(); // 🚀 INSTANTLY start next chunk the millisecond this one finishes
          });
          
        p.catch(() => {}); // Prevent Uncaught (in promise)
        fetchQueue.push(p);
      }
    };

    maintainDownloads();

    while (fetchQueue.length > 0) {
      const p = fetchQueue.shift();
      try {
        const buffer = await p;
        await waitForCapacity();
        deflater.push(new Uint8Array(buffer), false);
      } catch (err) {
        hasError = true; // 🛑 Flag error to stop loop
        throw err;
      }
      maintainDownloads();
    }

    deflater.push(new Uint8Array(0), true);
  };

  const failedFiles = [];

  try {
    for (const file of files) {
      const entry = new fflate.ZipPassThrough(file.name);
      zip.add(entry);

      try {
        await streamFileToDeflater(file, entry);
      } catch (err) {
        console.error(`[ZIP] Failed to stream ${file.name}:`, err);
        failedFiles.push(file.name);
        entry.push(new Uint8Array(0), true);
      }
    }

    zip.end();
    await zipDone;
    return { success: failedFiles.length === 0, failedFiles };

  } catch (error) {
    console.error('[ZIP] Fatal error:', error);
    await abortStream(error);
    throw error;
  }

}