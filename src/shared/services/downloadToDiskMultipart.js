
export async function downloadToDiskMultipart({
    shortId,
    file,
    password,
    onProgress,
    signal,
    downloadPart  // kept for fallback only
}) {
    const totalSize = file.size || 0;
    const fileName = file.fileName || file.name || 'download';

    if (totalSize === 0) {
        throw new Error('File size is 0 or unknown — cannot use multipart download.');
    }

    const isMobile = typeof window !== 'undefined' ? window.innerWidth < 640 : false;

    const directUrl = file.url || null;
    const isProxy = directUrl && (
        directUrl.includes('proxy') ||
        directUrl.includes('DOWNLOAD_PROXY_URL') ||
        // Proxy URLs typically look like your backend URL, not R2/Cloudflare
        directUrl.startsWith(window?.location?.origin || '')
    );
    const useDirectMode = !!directUrl && !isProxy;

    console.log(`[download] Mode: ${useDirectMode ? 'DIRECT (range requests → R2)' : 'LEGACY (download-part API)'}`);

    // ─── Chunk sizing — start at maximum, no navigator.connection guessing ────
    //
    // navigator.connection.downlink is HARDCAPPED at 10 Mbps in Chrome.
    // Never use it. Start at maximum; direct R2 range requests are cheap.

    const PART_SIZE        = isMobile ? 4 * 1024 * 1024 : 32 * 1024 * 1024;
    const INITIAL_WORKERS  = isMobile ? 4 : 32;   // more workers = higher R2 throughput
    const PREFETCH_AHEAD   = useDirectMode ? 0 : (isMobile ? 4 : 28);  // no prefetch needed in direct mode

    const numParts = Math.ceil(totalSize / PART_SIZE);
    let concurrencyLimit = Math.min(INITIAL_WORKERS, numParts);

    console.log(`[download] ${(totalSize / 1024 / 1024).toFixed(1)} MB | ` +
        `${numParts} parts × ${(PART_SIZE / 1024 / 1024).toFixed(0)} MB | ` +
        `${concurrencyLimit} workers`);

    // Always use Blob mode — downloads go to the browser's default Downloads
    // folder with no save dialog. No showSaveFilePicker ever called.
    const chunks = new Array(numParts);

    // ─── Progress tracking with sliding window ────────────────────────────────
    let downloadedBytes = 0;
    const startTime = performance.now();
    let lastProgressEmit = 0;
    const speedWindow = [];

    const emitProgress = (force = false) => {
        if (!onProgress) return;
        const now = performance.now();
        if (!force && now - lastProgressEmit < 100 && downloadedBytes < totalSize) return;
        lastProgressEmit = now;

        speedWindow.push({ time: now, bytes: downloadedBytes });
        while (speedWindow.length > 2 && now - speedWindow[0].time > 3000) speedWindow.shift();

        let speed = 0;
        if (speedWindow.length >= 2) {
            const f = speedWindow[0], l = speedWindow[speedWindow.length - 1];
            const dt = (l.time - f.time) / 1000;
            if (dt > 0.05) speed = (l.bytes - f.bytes) / dt;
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

    // ─── URL prefetch pool (LEGACY mode only) ─────────────────────────────────
    const urlPool = new Array(numParts).fill(null);
    let prefetchHead = 0;
    const objectKey = file.objectKey || file.key || file.fileKey;

    const signPart = (partIdx) => {
        if (useDirectMode || urlPool[partIdx] !== null) return;
        const start = partIdx * PART_SIZE;
        const end = Math.min(start + PART_SIZE, totalSize);
        urlPool[partIdx] = downloadPart({
            id: shortId, key: objectKey,
            partNumber: partIdx + 1, partSize: end - start, password
        }).unwrap().catch(err => { urlPool[partIdx] = null; throw err; });
    };

    const advancePrefetch = (fromIdx) => {
        if (useDirectMode) return;
        const target = Math.min(fromIdx + PREFETCH_AHEAD, numParts);
        while (prefetchHead < target) { signPart(prefetchHead++); }
    };

    if (!useDirectMode) advancePrefetch(0);

    // ─── Part fetcher ─────────────────────────────────────────────────────────
    let isCancelled = false;

    const fetchPart = async (partIdx, retryCount = 0) => {
        if (signal?.aborted || isCancelled) {
            const e = new Error('Download aborted'); e.name = 'AbortError'; throw e;
        }

        const start = partIdx * PART_SIZE;
        const end = Math.min(start + PART_SIZE, totalSize) - 1;

        let url, headers = {};

        if (useDirectMode) {
            // ─── DIRECT: use full-file presigned URL + Range header ───────────
            // Zero backend calls. R2 returns the requested byte range directly.
            url = directUrl;
            headers = { Range: `bytes=${start}-${end}` };
        } else {
            // ─── LEGACY: sign via backend download-part API ───────────────────
            advancePrefetch(partIdx + 1);
            const response = await urlPool[partIdx];
            if (!response?.status || !response?.url) {
                urlPool[partIdx] = null;
                throw new Error(`No URL for part ${partIdx + 1}`);
            }
            url = response.url;
            if (response.range) headers = { Range: `bytes=${response.range.start}-${response.range.end}` };
        }

        try {
            const partResponse = await fetch(url, { headers, signal });

            // 206 = range accepted. 200 = full file (no range support — shouldn't happen with R2)
            if (!partResponse.ok && partResponse.status !== 206) {
                if (!useDirectMode) urlPool[partIdx] = null;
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
                emitProgress();
            }

            chunks[partIdx] = partChunks;

            console.log(`[download] ✓ part ${partIdx + 1}/${numParts} | ` +
                `${(partBytes / 1024 / 1024).toFixed(1)} MB | ` +
                `${((downloadedBytes * 8) / ((performance.now() - startTime) / 1000) / 1024 / 1024).toFixed(0)} Mbps avg`);

        } catch (err) {
            if (err?.name === 'AbortError') throw err;
            if (retryCount < 3) {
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

    await new Promise((resolve, reject) => {
        let failed = false;
        const failOnce = (err) => {
            if (failed) return;
            failed = true; isCancelled = true; reject(err);
        };

        const trySpawnMore = () => {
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

    if (signal?.aborted) {
        const e = new Error('Download aborted'); e.name = 'AbortError'; throw e;
    }

    emitProgress(true);

    // ─── Finalize — native browser download, no dialog ────────────────────────
    const finalParts = [];
    for (const part of chunks) { if (part) finalParts.push(...part); }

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

    const elapsed = (performance.now() - startTime) / 1000;
    console.log(`[download] ✓ Done ${(totalSize / 1024 / 1024).toFixed(1)} MB in ${elapsed.toFixed(1)}s | ` +
        `avg ${((totalSize * 8) / (elapsed * 1024 * 1024)).toFixed(0)} Mbps | ` +
        `mode: ${useDirectMode ? 'direct-range' : 'legacy-sign'}`);

    return { success: true, method: useDirectMode ? 'direct-range' : 'legacy-sign' };
}