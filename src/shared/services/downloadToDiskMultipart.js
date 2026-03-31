/**
 * downloadToDiskMultipart — Maximum Bandwidth Edition
 *
 * navigator.connection.downlink is HARDCAPPED at 10 Mbps in Chrome.
 * On an 800 Mbps connection it returns 10, making the old code think
 * you have 1.25 MB/s and spawning only 4 workers.
 *
 * Strategy:
 *  1. Start with MAXIMUM settings (24 workers, 32 MB chunks).
 *  2. After the first 3 parts complete, measure actual throughput and
 *     compute the optimal concurrency. Scale down if needed — never up
 *     from max is the right call for a fast connection.
 *  3. URL pipeline: pre-sign PREFETCH_AHEAD parts ahead → 0ms sign wait.
 *  4. Stream to disk via File System Access API when available to keep
 *     RAM usage flat (no giant Blob needed). Falls back to Blob on
 *     Safari/Firefox.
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

    const isMobile = typeof window !== 'undefined' ? window.innerWidth < 640 : false;

    // ─── Start at maximums — do NOT use navigator.connection.downlink ──────────
    //
    // Chrome caps downlink at 10 Mbps. On an 800 Mbps line this evaluates to
    // speedBps = 1.25 MB/s → tier: "slow" → 4 workers. That IS your 200 Mbps cap.
    //
    // Instead: start HIGH, probe real speed after a few parts, scale if needed.

    const PART_SIZE         = isMobile ? 4  * 1024 * 1024 : 32 * 1024 * 1024; // 32 MB desktop
    const INITIAL_WORKERS   = isMobile ? 3  : 24;   // start at max, probe will tune down if needed
    const PREFETCH_AHEAD    = isMobile ? 4  : 28;   // keep sign pipeline full
    const PROBE_AFTER_PARTS = 3;                     // measure real speed after N completions

    const numParts = Math.ceil(totalSize / PART_SIZE);

    // ─── Live concurrency — updated by speed probe ────────────────────────────
    let concurrencyLimit = Math.min(INITIAL_WORKERS, numParts);

    console.log(`[download] Starting: ${(totalSize / 1024 / 1024).toFixed(1)} MB | ` +
        `${numParts} parts × ${(PART_SIZE / 1024 / 1024).toFixed(0)} MB | ` +
        `${concurrencyLimit} workers | ${PREFETCH_AHEAD} prefetch ahead`);

    // ─── Speed probe — runs after PROBE_AFTER_PARTS complete ─────────────────
    let probeComplete = false;
    let probeStartTime = performance.now();
    let probeBytes = 0;

    const maybeAdaptConcurrency = () => {
        if (probeComplete) return;
        if (completedParts < PROBE_AFTER_PARTS) return;

        probeComplete = true;
        const elapsed = (performance.now() - probeStartTime) / 1000;
        const measuredBps = elapsed > 0 ? probeBytes / elapsed : 0;
        const measuredMbps = (measuredBps * 8) / (1024 * 1024);

        // Ideal: each worker should have enough data in-flight to keep TCP pipes full.
        // At measured speed, one 32 MB part takes (PART_SIZE / measuredBps) seconds.
        // Throughput = workers × PART_SIZE / time_per_part = workers × measuredBps / 1.
        // So workers = 1 is already enough IF the pipe is saturated.
        // In reality, TCP slow start + latency per new connection means more workers help.
        // Formula: workers = roundUp(measuredMbps / 50) + 2, clamped to [2, 24]
        const idealWorkers = Math.min(24, Math.max(2, Math.ceil(measuredMbps / 50) + 2));

        console.log(`[download] Speed probe: ${measuredMbps.toFixed(0)} Mbps | ` +
            `Adjusting workers: ${concurrencyLimit} → ${idealWorkers}`);

        concurrencyLimit = idealWorkers;
    };

    // ─── URL prefetch pool ────────────────────────────────────────────────────
    const urlPool = new Array(numParts).fill(null);
    let prefetchHead = 0;
    let isCancelled = false;

    const objectKey = file.objectKey || file.key || file.fileKey;

    const signPart = (partIdx) => {
        if (urlPool[partIdx] !== null) return;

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
            .catch(err => { urlPool[partIdx] = null; throw err; });
    };

    const advancePrefetch = (fromPartIdx) => {
        const target = Math.min(fromPartIdx + PREFETCH_AHEAD, numParts);
        while (prefetchHead < target) {
            signPart(prefetchHead);
            prefetchHead++;
        }
    };

    // Fill prefetch pipeline before any worker starts
    advancePrefetch(0);

    // ─── File System Access API (stream to disk) ───────────────────────────────
    //
    // Avoids keeping the whole file in RAM. On an 800 Mbps connection you pull
    // data faster than GC can reclaim it, causing heap pressure that throttles
    // the JS event loop — this writes straight to disk chunk-by-chunk.
    //
    // Downside: parts must be written in ORDER. We maintain a writeHead that
    // advances as consecutive parts complete. Out-of-order completions park until
    // their predecessor is written.

    const canUseFS = typeof window !== 'undefined' && !!window.showSaveFilePicker;
    let writable = null;
    let writeHead = 0;                       // next part index expected to write
    const pendingWrites = {};                // partIdx → array of Uint8Array chunks
    const chunks = canUseFS ? null : new Array(numParts);

    if (canUseFS) {
        try {
            const fileHandle = await window.showSaveFilePicker({ suggestedName: fileName });
            writable = await fileHandle.createWritable();
        } catch (e) {
            // User dismissed picker or no FS access — fall through to Blob mode
            console.warn('[download] showSaveFilePicker failed, using Blob mode:', e.message);
        }
    }

    const flushWrites = async () => {
        if (!writable) return;
        while (pendingWrites[writeHead] !== undefined) {
            for (const chunk of pendingWrites[writeHead]) {
                await writable.write(chunk);
            }
            delete pendingWrites[writeHead];
            writeHead++;
        }
    };

    // ─── Progress tracking ────────────────────────────────────────────────────
    let downloadedBytes = 0;
    let completedParts = 0;
    const startTime = performance.now();
    let lastProgressEmit = 0;

    // Sliding window for accurate live speed (same 3-sec window as upload hook)
    const speedWindow = [];   // [{ time, bytes }]

    const emitProgress = (force = false) => {
        if (!onProgress) return;
        const now = performance.now();
        if (!force && now - lastProgressEmit < 100 && downloadedBytes < totalSize) return;
        lastProgressEmit = now;

        speedWindow.push({ time: now, bytes: downloadedBytes });
        while (speedWindow.length > 2 && now - speedWindow[0].time > 3000) speedWindow.shift();

        let speed = 0;
        if (speedWindow.length >= 2) {
            const first = speedWindow[0];
            const last = speedWindow[speedWindow.length - 1];
            const dt = (last.time - first.time) / 1000;
            if (dt > 0.05) speed = (last.bytes - first.bytes) / dt;
        } else {
            const elapsed = (now - startTime) / 1000;
            if (elapsed > 0) speed = downloadedBytes / elapsed;
        }

        onProgress({
            downloadedBytes,
            totalBytes: totalSize,
            progress: Math.min(100, (downloadedBytes / totalSize) * 100),
            speedBytesPerSecond: speed
        });
    };

    // ─── Part downloader ──────────────────────────────────────────────────────
    const fetchPart = async (partIdx, retryCount = 0) => {
        if (signal?.aborted || isCancelled) {
            const e = new Error('Download aborted'); e.name = 'AbortError'; throw e;
        }

        advancePrefetch(partIdx + 1);

        try {
            const response = await urlPool[partIdx];

            if (!response?.status || !response?.url) {
                urlPool[partIdx] = null;
                throw new Error(`No URL for part ${partIdx + 1}`);
            }

            const fetchOptions = { signal };
            if (response.range) {
                fetchOptions.headers = {
                    Range: `bytes=${response.range.start}-${response.range.end}`
                };
            }

            const partResponse = await fetch(response.url, fetchOptions);

            if (!partResponse.ok) {
                urlPool[partIdx] = null;
                throw new Error(`HTTP ${partResponse.status} on part ${partIdx + 1}`);
            }

            const reader = partResponse.body.getReader();
            const partChunks = [];
            let partBytes = 0;

            while (true) {
                const { done, value } = await reader.read();
                if (done) break;
                partChunks.push(value);
                partBytes += value.byteLength;
                downloadedBytes += value.byteLength;

                // Probe: accumulate bytes for speed measurement
                if (!probeComplete) probeBytes += value.byteLength;

                emitProgress();
            }

            // Store completion
            completedParts++;

            if (writable) {
                // FS mode: park and flush in order
                pendingWrites[partIdx] = partChunks;
                await flushWrites();
            } else {
                // Blob mode: keep in memory
                chunks[partIdx] = partChunks;
            }

            // Run speed probe after first N parts
            maybeAdaptConcurrency();

            console.log(`[download] Part ${partIdx + 1}/${numParts} done | ` +
                `${(partBytes / 1024 / 1024).toFixed(1)} MB`);

        } catch (err) {
            if (err?.name === 'AbortError') throw err;
            if (retryCount < 3) {
                await new Promise(r => setTimeout(r, 300 * Math.pow(2, retryCount)));
                signPart(partIdx);
                return fetchPart(partIdx, retryCount + 1);
            }
            throw err;
        }
    };

    // ─── Adaptive worker pool ─────────────────────────────────────────────────
    //
    // Workers read `concurrencyLimit` on every tick — so when the speed probe
    // reduces it, workers naturally drain without restart.

    const queue = Array.from({ length: numParts }, (_, i) => i);
    let activeWorkers = 0;

    await new Promise((resolve, reject) => {
        let failed = false;

        const failOnce = (err) => {
            if (failed) return;
            failed = true;
            isCancelled = true;
            reject(err);
        };

        const trySpawnMore = () => {
            if (failed || (signal?.aborted)) return;

            while (activeWorkers < concurrencyLimit && queue.length > 0) {
                const partIdx = queue.shift();
                activeWorkers++;

                fetchPart(partIdx)
                    .then(() => {
                        activeWorkers--;
                        if (queue.length === 0 && activeWorkers === 0) {
                            resolve();
                        } else {
                            trySpawnMore();      // slot freed — maybe spawn another
                        }
                    })
                    .catch(err => {
                        activeWorkers--;
                        failOnce(err);
                    });
            }
        };

        trySpawnMore();

        // Poll every 200ms — picks up concurrencyLimit increases from speed probe
        // and spawns extra workers if slots are free and queue has work
        const poll = setInterval(() => {
            if (failed || queue.length === 0) { clearInterval(poll); return; }
            trySpawnMore();
        }, 200);
    });

    if (signal?.aborted) {
        if (writable) await writable.abort().catch(() => {});
        const e = new Error('Download aborted'); e.name = 'AbortError'; throw e;
    }

    emitProgress(true);

    // ─── Finalize ─────────────────────────────────────────────────────────────
    if (writable) {
        await writable.close();
        console.log('[download] Written directly to disk via File System Access API');
    } else {
        // Blob mode — assemble all parts and trigger save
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

        console.log('[download] Saved via Blob fallback');
    }

    const totalElapsed = (performance.now() - startTime) / 1000;
    const avgMbps = ((totalSize * 8) / (totalElapsed * 1024 * 1024)).toFixed(1);
    console.log(`[download] Done in ${totalElapsed.toFixed(1)}s | avg ${avgMbps} Mbps`);

    return { success: true, method: writable ? 'streamed-to-disk' : 'multipart-blob' };
}