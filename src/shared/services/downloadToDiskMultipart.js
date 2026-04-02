export async function downloadToDiskMultipart({
    shortId, file, password, onProgress, signal, downloadPart
}) {
    const totalSize = file.size || 0;
    const fileName = file.fileName || file.name || 'download';

    if (totalSize === 0) throw new Error('File size unknown — cannot multipart download.');

    const isMobile = typeof window !== 'undefined' ? window.innerWidth < 640 : false;
    const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

    const measureDownloadSpeed = async () => {
        console.log('[speedtest] file.url:', !!file.url, '| file.size:', file.size);
        try {
            const directUrl = file.url;
            if (!directUrl) throw new Error('No direct URL for speed test');

            const TEST_BYTES = 4 * 1024 * 1024;
            const testStart = file.size > TEST_BYTES ? 0 : 0;
            const testEnd = Math.min(TEST_BYTES, file.size) - 1;
            console.log('[speedtest] fetching bytes 0-', testEnd);
            const startTime = performance.now();
            const res = await fetch(directUrl, {
                headers: { Range: `bytes=${testStart}-${testEnd}` },
                signal
            });
            console.log('[speedtest] response status:', res.status);
            if (!res.ok) throw new Error(`Speed test fetch failed: ${res.status}`);

            const reader = res.body.getReader();
            let received = 0;
            while (true) {
                const { done, value } = await reader.read();
                if (done) break;
                received += value.byteLength;
            }

            const duration = (performance.now() - startTime) / 1000;
            const speedBps = received / duration; // bytes per second
            const speedMbps = (speedBps * 8) / (1024 * 1024);

            console.log(`[download] speed test: ${speedMbps.toFixed(0)} Mbps`);

            // Mirror upload logic exactly
            const MIN_PART = 8 * 1024 * 1024;
            const MAX_PART = isMobile ? 16 * 1024 * 1024 : 64 * 1024 * 1024;
            const partSize = Math.round(clamp(speedBps * 0.5, MIN_PART, MAX_PART));

            let initialWorkers, maxWorkers;
            if (speedBps < 10 * 1024 * 1024) {         // < 80 Mbps
                initialWorkers = isMobile ? 2 : 3;
                maxWorkers = isMobile ? 3 : 6;
            } else if (speedBps < 30 * 1024 * 1024) {  // < 240 Mbps
                initialWorkers = isMobile ? 2 : 6;
                maxWorkers = isMobile ? 4 : 10;
            } else if (speedBps < 80 * 1024 * 1024) {  // < 640 Mbps
                initialWorkers = isMobile ? 3 : 10;
                maxWorkers = isMobile ? 4 : 16;
            } else {                                     // 640 Mbps+
                initialWorkers = isMobile ? 4 : 14;
                maxWorkers = isMobile ? 6 : 24;
            }

            return { speedBps, partSize, initialWorkers, maxWorkers };
        } catch (err) {
            console.warn('[download] speed test failed, using defaults:', err.message);
            return {
                speedBps: null,
                partSize: isMobile ? 4 * 1024 * 1024 : 8 * 1024 * 1024,
                initialWorkers: isMobile ? 2 : 4,
                maxWorkers: isMobile ? 4 : 8
            };
        }
    };

    const { partSize, initialWorkers, maxWorkers } = await measureDownloadSpeed();

    const PART_SIZE = partSize;
    const INITIAL_WORKERS = initialWorkers;
    const MAX_WORKERS = maxWorkers;
    const PREFETCH_AHEAD = INITIAL_WORKERS * 2;
    const numParts = Math.ceil(totalSize / PART_SIZE);
    let concurrencyLimit = Math.min(INITIAL_WORKERS, numParts);

    const directUrl = file.url || null;
    const useDirectMode = !!directUrl && file.isDirectUrl === true;

    console.log(`[download] ${(totalSize / 1024 / 1024).toFixed(1)}MB | ${numParts} parts @ ${(PART_SIZE / 1024 / 1024).toFixed(0)}MB | workers ${INITIAL_WORKERS}→${MAX_WORKERS} | direct=${useDirectMode}`);

    let downloadedBytes = 0;
    const startTime = performance.now();
    let lastProgressEmit = 0;

    let emaSpeed = 0;
    let lastEmitBytes = 0;
    let lastEmitTime = performance.now();

    const emitProgress = (force = false) => {
        if (!onProgress) return;
        const now = performance.now();
        if (!force && now - lastProgressEmit < 150) return;
        lastProgressEmit = now;

        const dt = (now - lastEmitTime) / 1000;
        if (dt > 0) {
            const instantSpeed = (downloadedBytes - lastEmitBytes) / dt;
            const alpha = 0.15;
            emaSpeed = emaSpeed === 0
                ? instantSpeed
                : alpha * instantSpeed + (1 - alpha) * emaSpeed;
        }
        lastEmitBytes = downloadedBytes;
        lastEmitTime = now;

        onProgress({
            downloadedBytes,
            totalBytes: totalSize,
            progress: Math.min(100, Math.round((downloadedBytes / totalSize) * 100)),
            speedBytesPerSecond: emaSpeed
        });
    };

    // ✅ File System Access API setup
    let writable = null;
    const hasFileSystemAccess = typeof window !== 'undefined' && !!window.showSaveFilePicker;

    if (hasFileSystemAccess) {
        try {
            const handle = await window.showSaveFilePicker({ suggestedName: fileName });
            writable = await handle.createWritable();
        } catch (err) {
            console.warn('[download] File System Access denied or cancelled, falling back to Blob:', err.message);
        }
    }

    const chunks = writable ? null : new Array(numParts);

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
    let isCancelled = false;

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
            const fetchController = new AbortController();
            let timeoutId;

            const resetInactivity = () => {
                clearTimeout(timeoutId);
                timeoutId = setTimeout(() => {
                    console.warn(`[fetch] part ${partIdx + 1} timed out (30s inactivity)`);
                    fetchController.abort();
                }, 30000);
            };

            resetInactivity();

            const combinedSignal = signal
                ? AbortSignal.any
                    ? AbortSignal.any([signal, fetchController.signal])
                    : fetchController.signal
                : fetchController.signal;

            const res = await fetch(url, { headers, signal: combinedSignal });
            if (res.status !== 200 && res.status !== 206)
                throw new Error(`HTTP ${res.status} on part ${partIdx + 1}`);

            const reader = res.body.getReader();
            let partBytes = 0;

            if (writable) {
                // ✅ Stream directly to disk using seek() for parallel writes
                while (true) {
                    resetInactivity();
                    const { done, value } = await reader.read();
                    if (done) break;
                    
                    // Seek to the correct absolute position in the file
                    await writable.write({
                        type: 'write',
                        position: start + partBytes,
                        data: value
                    });

                    partBytes += value.byteLength;
                    downloadedBytes += value.byteLength;
                    emitProgress();
                }
            } else {
                // ❌ Fallback: Gather chunks in memory
                const partChunks = [];
                while (true) {
                    resetInactivity();
                    const { done, value } = await reader.read();
                    if (done) break;
                    partChunks.push(value);
                    partBytes += value.byteLength;
                    downloadedBytes += value.byteLength;
                    emitProgress();
                }
                chunks[partIdx] = partChunks;
            }

            clearTimeout(timeoutId);
            console.log(`[fetch] ✓ part ${partIdx + 1}/${numParts} | ${(partBytes / 1024 / 1024).toFixed(1)}MB`);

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

    const queue = Array.from({ length: numParts }, (_, i) => i);
    let activeWorkers = 0;
    let trySpawnMore;

    await new Promise((resolve, reject) => {
        let failed = false;
        const failOnce = (err) => {
            failed = true; isCancelled = true;
            reject(err);
        };

        trySpawnMore = () => {
            if (failed || signal?.aborted) return;
            while (activeWorkers < concurrencyLimit && queue.length > 0) {
                const partIdx = queue.shift();
                activeWorkers++;
                fetchPart(partIdx)
                    .then(() => {
                        activeWorkers--;
                        if (queue.length === 0 && activeWorkers === 0) resolve();
                        else trySpawnMore();
                    })
                    .catch(err => { activeWorkers--; failOnce(err); });
            }
        };

        trySpawnMore();
    });

    emitProgress(true);

    if (writable) {
        // ✅ Finalize disk stream
        await writable.close();
    } else {
        // ❌ Finalize memory blob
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
    console.log(`[download] ✓ Done ${(totalSize / 1024 / 1024).toFixed(1)}MB in ${elapsed.toFixed(1)}s | avg ${((totalSize * 8) / (elapsed * 1024 * 1024)).toFixed(0)} Mbps`);

    return { success: true };
}