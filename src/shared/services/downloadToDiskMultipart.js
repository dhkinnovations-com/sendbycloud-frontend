/**
 * downloadToDiskMultipart
 *
 * High-throughput multipart downloader. Saturates available bandwidth by:
 *  1. Pre-fetching signed URLs N parts ahead ("URL pipeline") so workers
 *     are never idle waiting for your backend.
 *  2. Downloading parts concurrently with adaptive chunk/concurrency tuning.
 *  3. Streaming chunks to a Blob in memory, then triggering a native save.
 *
 * Zero idle time model:
 *   URL prefetcher runs independently of download workers.
 *   Workers pull from a pre-filled URL pool — no sign latency on the hot path.
 */
export async function downloadToDiskMultipart({
    shortId,
    file,
    password,
    onProgress,
    signal,
    downloadPart
}) {
    const totalSize = file.size || 0;
    const fileName = file.fileName || file.name || 'download';

    if (totalSize === 0) {
        throw new Error('File size is 0 or unknown — cannot use multipart download.');
    }

    // ─── Adaptive sizing ──────────────────────────────────────────────────────

    const isMobile = typeof window !== 'undefined' ? window.innerWidth < 640 : false;
    const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

    const measureDownloadSpeed = () => {
        try {
            const conn =
                navigator?.connection ||
                navigator?.mozConnection ||
                navigator?.webkitConnection;

            const downlinkMbps = conn?.downlink || null;

            const MIN_CHUNK = isMobile ? 2 * 1024 * 1024 : 8 * 1024 * 1024;
            const MAX_CHUNK = isMobile ? 4 * 1024 * 1024 : 32 * 1024 * 1024;

            if (isMobile) {
                return { speedBps: null, chunkSize: 3 * 1024 * 1024, concurrencyLimit: 3, prefetchAhead: 4 };
            }

            if (!downlinkMbps) {
                return { speedBps: null, chunkSize: 16 * 1024 * 1024, concurrencyLimit: 10, prefetchAhead: 16 };
            }

            const speedBps = (downlinkMbps * 1024 * 1024) / 8;
            let chunkSize, concurrencyLimit, prefetchAhead;

            if (speedBps >= 90 * 1024 * 1024) {           // >720 Mbps
                chunkSize = clamp(speedBps / 3.5, MIN_CHUNK, MAX_CHUNK);
                concurrencyLimit = 14;
                prefetchAhead = 20;
            } else if (speedBps >= 50 * 1024 * 1024) {    // >400 Mbps
                chunkSize = clamp(speedBps / 4, MIN_CHUNK, MAX_CHUNK);
                concurrencyLimit = 12;
                prefetchAhead = 18;
            } else if (speedBps >= 25 * 1024 * 1024) {    // >200 Mbps
                chunkSize = clamp(speedBps / 5, MIN_CHUNK, MAX_CHUNK);
                concurrencyLimit = 10;
                prefetchAhead = 14;
            } else if (speedBps >= 10 * 1024 * 1024) {    // >80 Mbps
                chunkSize = clamp(speedBps / 5, MIN_CHUNK, MAX_CHUNK);
                concurrencyLimit = 8;
                prefetchAhead = 12;
            } else if (speedBps >= 5 * 1024 * 1024) {     // >40 Mbps
                chunkSize = clamp(speedBps / 5, MIN_CHUNK, MAX_CHUNK);
                concurrencyLimit = 6;
                prefetchAhead = 8;
            } else {
                chunkSize = clamp(speedBps / 5, MIN_CHUNK, MAX_CHUNK);
                concurrencyLimit = 4;
                prefetchAhead = 6;
            }

            return { speedBps, chunkSize: Math.round(chunkSize), concurrencyLimit, prefetchAhead };
        } catch {
            return {
                speedBps: null,
                chunkSize: isMobile ? 3 * 1024 * 1024 : 16 * 1024 * 1024,
                concurrencyLimit: isMobile ? 3 : 10,
                prefetchAhead: isMobile ? 4 : 14
            };
        }
    };

    const adaptive = measureDownloadSpeed();
    const PART_SIZE = adaptive.chunkSize;
    const CONCURRENCY_LIMIT = adaptive.concurrencyLimit;
    const PREFETCH_AHEAD = adaptive.prefetchAhead;

    const numParts = Math.ceil(totalSize / PART_SIZE);

    console.log({
        speedMbps: adaptive.speedBps ? (adaptive.speedBps * 8 / (1024 * 1024)).toFixed(1) : 'unknown',
        partSizeMB: (PART_SIZE / (1024 * 1024)).toFixed(1),
        concurrency: CONCURRENCY_LIMIT,
        prefetchAhead: PREFETCH_AHEAD,
        numParts,
        totalSizeMB: (totalSize / (1024 * 1024)).toFixed(1)
    });

    // ─── URL Pipeline (Prefetch Pool) ─────────────────────────────────────────
    //
    // urlPool[partIdx] = Promise<{ url, range }> | null
    //
    // The prefetcher runs ahead of the download workers.
    // Each worker reads urlPool[i] — already settling in the background.
    // This eliminates the sign roundtrip from the hot download path entirely.

    const urlPool = new Array(numParts).fill(null);
    let prefetchHead = 0;          // next part index to schedule for prefetch
    let isCancelled = false;

    const signPart = (partIdx) => {
        if (urlPool[partIdx] !== null) return;  // already scheduled

        const objectKey = file.objectKey || file.key || file.fileKey;
        const start = partIdx * PART_SIZE;
        const end = Math.min(start + PART_SIZE, totalSize);
        const actualPartSize = end - start;

        urlPool[partIdx] = downloadPart({
            id: shortId,
            key: objectKey,
            partNumber: partIdx + 1,
            partSize: actualPartSize,
            password
        })
            .unwrap()
            .catch(err => {
                // Clear slot so retry logic can re-sign it
                urlPool[partIdx] = null;
                throw err;
            });
    };

    /**
     * Called by workers as they make progress — ensures the prefetch window
     * stays PREFETCH_AHEAD parts ahead of the slowest active worker.
     */
    const advancePrefetch = (activePartIdx) => {
        const target = Math.min(activePartIdx + PREFETCH_AHEAD, numParts);
        while (prefetchHead < target) {
            signPart(prefetchHead);
            prefetchHead++;
        }
    };

    // Kick off the initial prefetch burst immediately
    advancePrefetch(-1);

    // ─── Progress tracking ────────────────────────────────────────────────────

    const chunks = new Array(numParts);
    let downloadedBytes = 0;
    const startTime = performance.now();
    let lastProgressEmit = 0;

    const emitProgress = (force = false) => {
        if (!onProgress) return;
        const now = performance.now();
        if (!force && now - lastProgressEmit < 150 && downloadedBytes < totalSize) return;
        lastProgressEmit = now;

        const elapsed = (now - startTime) / 1000;
        const speed = elapsed > 0 ? downloadedBytes / elapsed : 0;

        onProgress({
            downloadedBytes,
            totalBytes: totalSize,
            progress: Math.min(100, (downloadedBytes / totalSize) * 100),
            speedBytesPerSecond: speed
        });
    };

    // ─── Part downloader with retry ───────────────────────────────────────────

    const fetchPart = async (partIdx, retryCount = 0) => {
        if (signal?.aborted || isCancelled) {
            const e = new Error('Download aborted');
            e.name = 'AbortError';
            throw e;
        }

        // Advance prefetch window relative to this worker's current position
        advancePrefetch(partIdx);

        try {
            // Await the pre-scheduled URL promise (usually already resolved)
            const signStart = performance.now();
            const response = await urlPool[partIdx];
            console.log(`  part ${partIdx + 1} sign wait: ${(performance.now() - signStart).toFixed(1)}ms`);

            if (!response?.status || !response?.url) {
                urlPool[partIdx] = null;    // clear so we can retry
                throw new Error(`No URL returned for part ${partIdx + 1}`);
            }

            const fetchOptions = { signal };
            if (response.range) {
                fetchOptions.headers = {
                    Range: `bytes=${response.range.start}-${response.range.end}`
                };
            }

            const fetchStart = performance.now();
            const partResponse = await fetch(response.url, fetchOptions);

            if (!partResponse.ok) {
                urlPool[partIdx] = null;    // force re-sign on retry
                throw new Error(`HTTP ${partResponse.status} fetching part ${partIdx + 1}`);
            }

            if (!partResponse.body) {
                throw new Error(`No readable stream for part ${partIdx + 1}`);
            }

            const reader = partResponse.body.getReader();
            const partChunks = [];

            while (true) {
                const { done, value } = await reader.read();
                if (done) break;
                partChunks.push(value);
                downloadedBytes += value.byteLength;
                emitProgress();
            }

            console.log(`  part ${partIdx + 1} fetch: ${(performance.now() - fetchStart).toFixed(1)}ms`);
            chunks[partIdx] = partChunks;

        } catch (err) {
            if (err?.name === 'AbortError') throw err;

            if (retryCount < 3) {
                // Exponential backoff: 300ms, 600ms, 1200ms
                await new Promise(r => setTimeout(r, 300 * Math.pow(2, retryCount)));
                // Re-sign if slot was cleared above, then retry download
                signPart(partIdx);
                return fetchPart(partIdx, retryCount + 1);
            }

            throw err;
        }
    };

    // ─── Worker pool ──────────────────────────────────────────────────────────

    const queue = Array.from({ length: numParts }, (_, i) => i);

    const worker = async () => {
        while (queue.length > 0 && !signal?.aborted && !isCancelled) {
            const partIdx = queue.shift();
            if (typeof partIdx !== 'number') return;
            await fetchPart(partIdx);
        }
    };

    const workers = Array.from(
        { length: Math.min(CONCURRENCY_LIMIT, numParts) },
        () => worker()
    );

    await Promise.all(workers);

    if (signal?.aborted || isCancelled) {
        isCancelled = true;
        const e = new Error('Download aborted');
        e.name = 'AbortError';
        throw e;
    }

    emitProgress(true);

    // ─── Assemble & trigger save ───────────────────────────────────────────────

    const finalParts = [];
    for (const part of chunks) {
        if (part) finalParts.push(...part);
    }

    const finalBlob = new Blob(finalParts, {
        type: file.contentType || 'application/octet-stream'
    });

    const blobUrl = URL.createObjectURL(finalBlob);
    const link = document.createElement('a');
    link.href = blobUrl;
    link.download = fileName;
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(blobUrl), 1000);

    return { success: true, method: 'multipart' };
}