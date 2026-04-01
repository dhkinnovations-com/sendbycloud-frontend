export async function downloadToDiskMultipart({
    shortId, file, password, onProgress, signal, downloadPart
}) {
    const totalSize = file.size || 0;
    const fileName = file.fileName || file.name || 'download';

    if (totalSize === 0) throw new Error('File size unknown — cannot multipart download.');

    const isMobile = typeof window !== 'undefined' ? window.innerWidth < 640 : false;

    const PART_SIZE      = isMobile ? 4 * 1024 * 1024 : 8 * 1024 * 1024;
    const INITIAL_WORKERS = isMobile ? 3 : 6;
    const MAX_WORKERS    = isMobile ? 6 : 16; // room to grow on HTTP/2
    const PREFETCH_AHEAD = INITIAL_WORKERS * 2;

    const numParts = Math.ceil(totalSize / PART_SIZE);
    let concurrencyLimit = Math.min(INITIAL_WORKERS, numParts);

    const directUrl = file.url || null;
    const useDirectMode = !!directUrl && file.isDirectUrl === true;

    // ─── File System Access API ───────────────────────────────────────────────
    const canUseFS = typeof window !== 'undefined' && !!window.showSaveFilePicker;
    let writable = null;
    let chunks = null; // FIX 2: allocate after knowing if writable succeeded

    if (canUseFS) {
        try {
            const fileHandle = await window.showSaveFilePicker({ suggestedName: fileName });
            writable = await fileHandle.createWritable();
        } catch (e) {
            console.warn('[download] showSaveFilePicker failed, Blob mode:', e.message);
        }
    }

    if (!writable) chunks = new Array(numParts); // FIX 2

    // ─── Writer loop (decoupled from download workers) ────────────────────────
    let writeHead = 0;
    const pendingWrites = {};
    let writeResolve = null;
    let writerCancelled = false;    // FIX 3
    let pendingNotifications = 0;  // FIX 1

    const notifyWriter = () => {
        pendingNotifications++;
        if (writeResolve) { writeResolve(); writeResolve = null; }
    };

    const writerLoop = writable ? (async () => {
        while (writeHead < numParts && !writerCancelled) { // FIX 3
            if (pendingWrites[writeHead] !== undefined) {
                for (const chunk of pendingWrites[writeHead]) {
                    await writable.write(chunk);
                }
                delete pendingWrites[writeHead];
                writeHead++;
            } else {
                if (pendingNotifications > 0) { // FIX 1
                    pendingNotifications--;
                    continue;
                }
                await new Promise(r => { writeResolve = r; });
                pendingNotifications = Math.max(0, pendingNotifications - 1);
            }
        }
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
            if (response.range)
                headers = { Range: `bytes=${response.range.start}-${response.range.end}` };
        }

        try {
            const res = await fetch(url, { headers, signal });
            if (res.status !== 200 && res.status !== 206)
                throw new Error(`HTTP ${res.status} on part ${partIdx + 1}`);

            const reader = res.body.getReader();
            const partChunks = [];

            while (true) {
                const { done, value } = await reader.read();
                if (done) break;
                partChunks.push(value);
                downloadedBytes += value.byteLength;
                emitProgress();
            }

            if (writable) {
                pendingWrites[partIdx] = partChunks;
                notifyWriter();
            } else {
                chunks[partIdx] = partChunks;
            }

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

    // ─── Worker pool with adaptive concurrency ────────────────────────────────
    const queue = Array.from({ length: numParts }, (_, i) => i);
    let activeWorkers = 0;
    let trySpawnMore; // forward declaration for adaptive use

    await new Promise((resolve, reject) => {
        let failed = false;

        const failOnce = (err) => {
            if (failed) return;
            failed = true; isCancelled = true; writerCancelled = true; // FIX 3
            notifyWriter();
            reject(err);
        };

        // Adaptive concurrency — scale up every 2s if speed is good
        let lastAdaptTime = performance.now();
        let lastAdaptBytes = 0;

        const maybeAdapt = () => {
            const now = performance.now();
            if (now - lastAdaptTime < 2000) return;
            const dt = (now - lastAdaptTime) / 1000;
            const currentSpeed = (downloadedBytes - lastAdaptBytes) / dt;
            lastAdaptTime = now;
            lastAdaptBytes = downloadedBytes;

            // If throughput is high and we have headroom, add workers
            if (currentSpeed > concurrencyLimit * PART_SIZE * 0.6
                && concurrencyLimit < MAX_WORKERS
                && queue.length > 0) {
                concurrencyLimit = Math.min(concurrencyLimit + 2, MAX_WORKERS);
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
                        if (queue.length === 0 && activeWorkers === 0) resolve();
                        else trySpawnMore();
                    })
                    .catch(err => { activeWorkers--; failOnce(err); });
            }
        };

        trySpawnMore();
    });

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

    return { success: true };
}