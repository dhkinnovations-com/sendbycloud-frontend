export async function downloadToDiskMultipart({
    shortId, file, password, onProgress, signal, downloadPart
}) {
    const totalSize = file.size || 0;
    const fileName = file.fileName || file.name || 'download';

    if (totalSize === 0) throw new Error('File size unknown — cannot multipart download.');

    const isMobile = typeof window !== 'undefined' ? window.innerWidth < 640 : false;

    const PART_SIZE       = isMobile ? 4 * 1024 * 1024 : 8 * 1024 * 1024;
    const INITIAL_WORKERS = isMobile ? 2 : 4;  
    const MAX_WORKERS     = isMobile ? 4 : 8; 
    const PREFETCH_AHEAD  = INITIAL_WORKERS * 2;

    const numParts = Math.ceil(totalSize / PART_SIZE);
    let concurrencyLimit = Math.min(INITIAL_WORKERS, numParts);

    const directUrl = file.url || null;
    const useDirectMode = !!directUrl && file.isDirectUrl === true;

    console.log(`[download] ${(totalSize/1024/1024).toFixed(1)}MB | ${numParts} parts | direct=${useDirectMode}`);

    // ─── File System Access API ───────────────────────────────────────────────
    const canUseFS = typeof window !== 'undefined' && !!window.showSaveFilePicker;
    let writable = null;
    let chunks = null;

    if (canUseFS) {
        try {
            const fileHandle = await window.showSaveFilePicker({ suggestedName: fileName });
            writable = await fileHandle.createWritable();
            console.log('[download] using File System Access API');
        } catch (e) {
            console.warn('[download] showSaveFilePicker failed, using Blob mode:', e.message);
        }
    }

    if (!writable) chunks = new Array(numParts);

    // ─── Writer loop ──────────────────────────────────────────────────────────
    let writeHead = 0;
    const pendingWrites = {};
    let writerCancelled = false;
    let writerWakeup = null;

    const notifyWriter = () => {
        if (writerWakeup) {
            const wake = writerWakeup;
            writerWakeup = null;
            wake();
        }
    };

    const writerLoop = writable ? (async () => {
        while (writeHead < numParts && !writerCancelled) {
            if (pendingWrites[writeHead] !== undefined) {
                try {
                    for (const chunk of pendingWrites[writeHead]) {
                        await writable.write(chunk);
                    }
                } catch (writeErr) {
                    console.error(`[writer] disk write failed on part ${writeHead}:`, writeErr);
                    writerCancelled = true;
                    break;
                }
                delete pendingWrites[writeHead];
                writeHead++;
                continue; // immediately check next part
            }
            // Sleep until next part arrives
            await new Promise(r => { writerWakeup = r; });
        }
        console.log(`[writer] finished at writeHead=${writeHead}/${numParts}`);
    })() : Promise.resolve();

    // ─── Progress ─────────────────────────────────────────────────────────────
    let downloadedBytes = 0;
    const startTime = performance.now();
    let lastProgressEmit = 0;
    const speedWindow = [];

    const emitProgress = (force = false) => {
        if (!onProgress) return;
        const now = performance.now();
        if (!force && now - lastProgressEmit < 150) return;
        lastProgressEmit = now;

        speedWindow.push({ time: now, bytes: downloadedBytes });
        while (speedWindow.length > 2 && now - speedWindow[0].time > 3000) speedWindow.shift();

        let speed = 0;
        if (speedWindow.length >= 2) {
            const f = speedWindow[0], l = speedWindow[speedWindow.length - 1];
            const dt = (l.time - f.time) / 1000;
            if (dt > 0.05) speed = (l.bytes - f.bytes) / dt;
        } else {
            const dt = (now - startTime) / 1000;
            if (dt > 0) speed = downloadedBytes / dt;
        }

        onProgress({
            downloadedBytes,
            totalBytes: totalSize,
            progress: Math.min(100, (downloadedBytes / totalSize) * 100),
            speedBytesPerSecond: speed
        });
    };

    // ─── Stall watchdog ───────────────────────────────────────────────────────
    let lastWatchdogBytes = 0;
    let isCancelled = false;

    const stallWatchdog = setInterval(() => {
        if (downloadedBytes === lastWatchdogBytes && downloadedBytes < totalSize && !isCancelled) {
            console.error(`[download] STALL — no progress for 15s, stuck at ${(downloadedBytes/1024/1024).toFixed(1)}MB`);
            isCancelled = true;
            writerCancelled = true;
            notifyWriter();
        }
        lastWatchdogBytes = downloadedBytes;
    }, 15000);

    // ─── Legacy URL pool ──────────────────────────────────────────────────────
    const urlPool = new Array(numParts).fill(null);
    let prefetchHead = 0;
    const objectKey = file.objectKey || file.key || file.fileKey;

    const signPart = (partIdx) => {
        if (useDirectMode || urlPool[partIdx] !== null) return;
        const start = partIdx * PART_SIZE;
        const end = Math.min(start + PART_SIZE, totalSize) - 1;
        urlPool[partIdx] = downloadPart({
            id: shortId, key: objectKey,
            partNumber: partIdx + 1,
            partSize: end - start + 1,
            password
        }).unwrap().catch(err => { urlPool[partIdx] = null; throw err; });
    };

    const advancePrefetch = (fromIdx) => {
        if (useDirectMode) return;
        const target = Math.min(fromIdx + PREFETCH_AHEAD, numParts);
        while (prefetchHead < target) signPart(prefetchHead++);
    };

    if (!useDirectMode) advancePrefetch(0);

    // ─── Part fetcher ─────────────────────────────────────────────────────────
    const fetchPart = async (partIdx, retryCount = 0) => {
        if (signal?.aborted || isCancelled) {
            const e = new Error('Aborted'); e.name = 'AbortError'; throw e;
        }

        const start = partIdx * PART_SIZE;
        const end = Math.min(start + PART_SIZE, totalSize) - 1;
        let url, headers = {};

        if (useDirectMode) {
            url = directUrl;
            headers = { Range: `bytes=${start}-${end}` };
        } else {
            advancePrefetch(partIdx + 1);
            const response = await urlPool[partIdx];
            if (!response?.status || !response?.url)
                throw new Error(`No URL for part ${partIdx + 1}`);
            url = response.url;
            headers = { 
                Range: response.range 
                    ? `bytes=${response.range.start}-${response.range.end}`
                    : `bytes=${start}-${end}`
            };
        }

        try {
            // ── Per-fetch timeout — kills hanging fetches after 30s ──────────
            const fetchController = new AbortController();
            const timeoutId = setTimeout(() => {
                console.warn(`[fetch] part ${partIdx + 1} timed out after 30s, aborting`);
                fetchController.abort();
            }, 30000);

            // Combine caller signal + timeout signal
            const combinedSignal = signal
                ? AbortSignal.any
                    ? AbortSignal.any([signal, fetchController.signal])
                    : fetchController.signal  // fallback if AbortSignal.any not available
                : fetchController.signal;

            const res = await fetch(url, { headers, signal: combinedSignal });
            clearTimeout(timeoutId);

            if (res.status !== 200 && res.status !== 206)
                throw new Error(`HTTP ${res.status} on part ${partIdx + 1}`);

            const reader = res.body.getReader();
            const partChunks = [];
            let partBytes = 0;

            while (true) {
                const { done, value } = await reader.read();
                if (done) break;
                if (fetchController.signal.aborted) throw new Error('Part fetch timed out');
                partChunks.push(value);
                partBytes += value.byteLength;
                downloadedBytes += value.byteLength;
                emitProgress();
            }

            clearTimeout(timeoutId);
            console.log(`[fetch] ✓ part ${partIdx + 1}/${numParts} | ${(partBytes/1024/1024).toFixed(1)}MB`);

            if (writable) {
                pendingWrites[partIdx] = partChunks;
                notifyWriter();
            } else {
                chunks[partIdx] = partChunks;
            }

        } catch (err) {
            if (err?.name === 'AbortError' && isCancelled) throw err;
            if (retryCount < 3) {
                console.warn(`[fetch] part ${partIdx + 1} failed (attempt ${retryCount + 1}):`, err.message);
                await new Promise(r => setTimeout(r, 300 * Math.pow(2, retryCount)));
                if (!useDirectMode) signPart(partIdx);
                return fetchPart(partIdx, retryCount + 1);
            }
            throw err;
        }
    };

    // ─── Worker pool ──────────────────────────────────────────────────────────
    const queue = Array.from({ length: numParts }, (_, i) => i);
    let activeWorkers = 0;
    let trySpawnMore;

    await new Promise((resolve, reject) => {
        let failed = false;

        const failOnce = (err) => {
            if (failed) return;
            failed = true; isCancelled = true; writerCancelled = true;
            notifyWriter();
            reject(err);
        };

        let lastAdaptTime = performance.now();
        let lastAdaptBytes = 0;

        const maybeAdapt = () => {
            const now = performance.now();
            if (now - lastAdaptTime < 2000) return;
            const dt = (now - lastAdaptTime) / 1000;
            const speed = (downloadedBytes - lastAdaptBytes) / dt;
            lastAdaptTime = now; lastAdaptBytes = downloadedBytes;
            if (speed > concurrencyLimit * PART_SIZE * 0.6 && concurrencyLimit < MAX_WORKERS && queue.length > 0) {
                concurrencyLimit = Math.min(concurrencyLimit + 2, MAX_WORKERS);
                console.log(`[download] scaling workers to ${concurrencyLimit}`);
                trySpawnMore();
            }
        };

        trySpawnMore = () => {
            if (failed || signal?.aborted) return;
            maybeAdapt();
            while (activeWorkers < concurrencyLimit && queue.length > 0) {
                const partIdx = queue.shift();
                activeWorkers++;
                fetchPart(partIdx)
                    .then(() => {
                        activeWorkers--;
                        if (queue.length === 0 && activeWorkers === 0) {
                            notifyWriter(); // wake writer for final parts
                            resolve();
                        } else {
                            trySpawnMore();
                        }
                    })
                    .catch(err => { activeWorkers--; failOnce(err); });
            }
        };

        trySpawnMore();
    });

    clearInterval(stallWatchdog);
    notifyWriter();
    await writerLoop;
    emitProgress(true);

    if (writable) {
        await writable.close();
    } else {
        const finalParts = [];
        for (const part of chunks) { if (part) finalParts.push(...part); }
        const blob = new Blob(finalParts, { type: file.contentType || 'application/octet-stream' });
        const blobUrl = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = blobUrl; link.download = fileName;
        link.style.display = 'none';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        setTimeout(() => URL.revokeObjectURL(blobUrl), 1000);
    }

    const elapsed = (performance.now() - startTime) / 1000;
    console.log(`[download] ✓ Done ${(totalSize/1024/1024).toFixed(1)}MB in ${elapsed.toFixed(1)}s | avg ${((totalSize * 8) / (elapsed * 1024 * 1024)).toFixed(0)} Mbps`);

    return { success: true };
}