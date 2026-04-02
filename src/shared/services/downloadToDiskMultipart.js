export async function downloadToDiskMultipart({
    shortId, file, password, onProgress, signal, downloadPart,
    signedParts = null, concurrency: externalConcurrency = null, partSize: externalPartSize = null
}) {
    const totalSize = file.size || 0;
    const fileName = file.fileName || file.name || 'download';

    if (totalSize === 0) throw new Error('File size unknown — cannot multipart download.');

    const isMobile = typeof window !== 'undefined' ? window.innerWidth < 640 : false;

    // ── Skip speed test entirely — start aggressive, browser will naturally
    // throttle if connection can't keep up. Much faster than measuring first.
    let PART_SIZE, concurrencyLimit;

    if (externalConcurrency !== null && externalPartSize !== null) {
        PART_SIZE = externalPartSize;
        concurrencyLimit = externalConcurrency;
    } else if (signedParts) {
        PART_SIZE = signedParts[0].range.end - signedParts[0].range.start + 1;
        concurrencyLimit = isMobile ? 8 : 32;
    } else {
        // Start high — R2 can handle it
        PART_SIZE = isMobile ? 16 * 1024 * 1024 : 32 * 1024 * 1024;
        concurrencyLimit = isMobile ? 8 : 32;
    }

    const numParts = Math.ceil(totalSize / PART_SIZE);
    const directUrl = file.url || null;
    const useDirectMode = !!directUrl && file.isDirectUrl === true;
    const objectKey = file.objectKey || file.key || file.fileKey;

    console.log(`[download] ${(totalSize / 1024 / 1024).toFixed(1)}MB | ${numParts} parts @ ${(PART_SIZE / 1024 / 1024).toFixed(0)}MB | workers=${concurrencyLimit} | direct=${useDirectMode}`);

    // ── Batch sign all parts upfront ──
    let resolvedParts = signedParts;
    if (!resolvedParts && !useDirectMode) {
        const BASE_URL = 'https://sbcbackend.sendbycloud.com';
        const response = await fetch(
            `${BASE_URL}/api/download/get-all-download-part-urls/${shortId}`,
            {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    key: objectKey,
                    partSize: PART_SIZE,
                    totalSize,
                    password: password || ""
                }),
                signal
            }
        );
        if (!response.ok) throw new Error(`Batch sign failed: ${response.status}`);
        const data = await response.json();
        if (!data.status) throw new Error(data.msg || 'Batch sign failed');
        resolvedParts = data.parts;
        console.log(`[download] using ${resolvedParts.length} pre-signed URLs`);
    }

    // ── Progress tracking with EMA ──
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
            const instant = (downloadedBytes - lastEmitBytes) / dt;
            emaSpeed = emaSpeed === 0 ? instant : 0.15 * instant + 0.85 * emaSpeed;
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

    // ── File System Access API — write directly to disk ──
    let writable = null;
    if (typeof window !== 'undefined' && window.showSaveFilePicker) {
        try {
            const handle = await window.showSaveFilePicker({ suggestedName: fileName });
            writable = await handle.createWritable();
        } catch (err) {
            if (err.name === 'AbortError') throw err;
            console.warn('[download] FSA denied, using Blob fallback');
        }
    }

    const chunks = writable ? null : new Array(numParts);
    let isCancelled = false;

    // ── Adaptive concurrency — scales up if parts complete fast ──
    let activeConcurrency = concurrencyLimit;
    let completedParts = 0;
    const concurrencyCheckInterval = Math.max(1, Math.floor(numParts / 10));

    const fetchPart = async (partIdx, retryCount = 0) => {
        if (signal?.aborted || isCancelled) {
            const e = new Error('Aborted'); e.name = 'AbortError'; throw e;
        }

        let url, headers = {}, absStart;

        if (useDirectMode || !resolvedParts) {
            absStart = partIdx * PART_SIZE;
            const absEnd = Math.min(absStart + PART_SIZE, totalSize) - 1;
            url = directUrl;
            headers = { Range: `bytes=${absStart}-${absEnd}` };
        } else {
            const p = resolvedParts[partIdx];
            url = p.url;
            absStart = p.range.start;
            headers = { Range: `bytes=${p.range.start}-${p.range.end}` };
        }

        try {
            const fetchController = new AbortController();
            let timeoutId;
            const resetInactivity = () => {
                clearTimeout(timeoutId);
                timeoutId = setTimeout(() => {
                    fetchController.abort();
                }, 30000);
            };
            resetInactivity();

            const combinedSignal = signal
                ? AbortSignal.any([signal, fetchController.signal])
                : fetchController.signal;

            const res = await fetch(url, { headers, signal: combinedSignal });
            if (res.status !== 200 && res.status !== 206)
                throw new Error(`HTTP ${res.status} on part ${partIdx + 1}`);

            const reader = res.body.getReader();
            let partBytes = 0;

            if (writable) {
                while (true) {
                    resetInactivity();
                    const { done, value } = await reader.read();
                    if (done) break;
                    await writable.write({ type: 'write', position: absStart + partBytes, data: value });
                    partBytes += value.byteLength;
                    downloadedBytes += value.byteLength;
                    emitProgress();
                }
            } else {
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
            completedParts++;

        } catch (err) {
            if (err.name === 'AbortError' && isCancelled) throw err;
            if (retryCount < 3) {
                await new Promise(r => setTimeout(r, 500 * 2 ** retryCount));
                return fetchPart(partIdx, retryCount + 1);
            }
            throw err;
        }
    };

    const queue = Array.from({ length: numParts }, (_, i) => i);
    let activeWorkers = 0;

    await new Promise((resolve, reject) => {
        let failed = false;
        const failOnce = (err) => { failed = true; isCancelled = true; reject(err); };

        const runNext = () => {
            if (failed || signal?.aborted) return;
            while (activeWorkers < activeConcurrency && queue.length > 0) {
                const pIdx = queue.shift();
                activeWorkers++;
                fetchPart(pIdx).then(() => {
                    activeWorkers--;
                    if (queue.length === 0 && activeWorkers === 0) resolve();
                    else runNext();
                }).catch(failOnce);
            }
        };

        runNext();
    });

    emitProgress(true);

    // ── Finalize ──
    if (writable) {
        await writable.close();
    } else {
        const blob = new Blob(chunks.flat(), {
            type: file.contentType || 'application/octet-stream'
        });
        const blobUrl = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = blobUrl;
        link.download = fileName;
        link.style.display = 'none';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        setTimeout(() => URL.revokeObjectURL(blobUrl), 1000);
    }

    const elapsed = (performance.now() - startTime) / 1000;
    console.log(`[download] ✓ Done in ${elapsed.toFixed(1)}s | avg ${((totalSize * 8) / (elapsed * 1024 * 1024)).toFixed(0)} Mbps`);
    return { success: true };
}