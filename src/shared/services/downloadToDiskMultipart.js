function createSpeedTracker() {
    const samples = [];
    return function getSpeed(downloadedBytes) {
        const now = performance.now();
        samples.push({ time: now, bytes: downloadedBytes });
        while (samples.length > 2 && now - samples[0].time > 5000) samples.shift();
        if (samples.length < 2) return 0;
        const first = samples[0];
        const last = samples[samples.length - 1];
        const dt = (last.time - first.time) / 1000;
        return dt > 0 ? (last.bytes - first.bytes) / dt : 0;
    };
}

async function saveBlobFallback(blob, fileName) {
    const blobUrl = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = blobUrl;
    link.download = fileName;
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(blobUrl), 5000);
}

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
    if (totalSize === 0) throw new Error('File size is 0 or unknown.');

    const isMobile = typeof window !== 'undefined' ? window.innerWidth < 640 : false;

    // No blocking probe — start immediately at aggressive defaults.
    // 8 workers × 16MB = 128MB in-flight at once, saturates any connection.
    const PART_SIZE   = isMobile ?  5 * 1024 * 1024 : 16 * 1024 * 1024;
    const CONCURRENCY = isMobile ?  4               : 8;
    const PREFETCH    = 3;

    console.log(`downloadToDiskMultipart: partSize=${PART_SIZE / (1024 * 1024)}MB concurrency=${CONCURRENCY} parts=${Math.ceil(totalSize / PART_SIZE)}`);

    const numParts = Math.ceil(totalSize / PART_SIZE);
    const chunks   = new Array(numParts);

    // ── URL cache stores Promises OR resolved strings ─────────────────────
    // Storing the Promise means multiple workers hitting the same idx
    // await the SAME request — no duplicate API calls, no race conditions.
    const urlCache = {};

    const scheduleUrlFetch = (idx) => {
        if (idx >= numParts || idx < 0 || idx in urlCache) return;

        const start          = idx * PART_SIZE;
        const end            = Math.min(start + PART_SIZE, totalSize) - 1;
        const actualPartSize = end - start + 1;

        // Store Promise immediately — prevents duplicate scheduling
        urlCache[idx] = downloadPart({
            id: shortId,
            key: file.objectKey || file.key || file.fileKey,
            partNumber: idx + 1,
            partSize: actualPartSize,
            password
        })
            .unwrap()
            .then(res => {
                // BUG FIX: only check res.url, NOT res.status —
                // the API may not return a status field, causing every
                // cache-miss to throw and retry with exponential backoff.
                const url = res?.url || res?.presignedUrl || res?.signedUrl || res?.link;
                if (!url) throw new Error(`No URL in response for part ${idx + 1}: ${JSON.stringify(res)}`);
                urlCache[idx] = url;  // replace Promise with string
                return url;
            })
            .catch(err => {
                delete urlCache[idx];  // allow retry on next fetchPart call
                throw err;
            });
    };

    // Pre-warm first CONCURRENCY + PREFETCH slots before workers even start
    for (let i = 0; i < Math.min(CONCURRENCY + PREFETCH, numParts); i++) {
        scheduleUrlFetch(i);
    }

    // ── Progress ──────────────────────────────────────────────────────────
    let downloadedBytes = 0;
    let lastEmit        = 0;
    const getSpeed      = createSpeedTracker();

    const emitProgress = (force = false) => {
        if (!onProgress) return;
        const now = performance.now();
        if (!force && now - lastEmit < 50 && downloadedBytes < totalSize) return;
        lastEmit = now;
        onProgress({
            downloadedBytes,
            totalBytes: totalSize,
            progress: Math.min(100, (downloadedBytes / totalSize) * 100),
            speedBytesPerSecond: getSpeed(downloadedBytes)
        });
    };

    // ── Fetch one part ────────────────────────────────────────────────────
    const fetchPart = async (partIdx, retryCount = 0) => {
        if (signal?.aborted) throw Object.assign(new Error('Download aborted'), { name: 'AbortError' });

        const start          = partIdx * PART_SIZE;
        const end            = Math.min(start + PART_SIZE, totalSize) - 1;

        try {
            // Schedule next PREFETCH parts in background
            for (let i = 1; i <= PREFETCH; i++) scheduleUrlFetch(partIdx + i);

            // Ensure this part's URL is scheduled
            scheduleUrlFetch(partIdx);

            // Resolve URL — instant if already a string, awaits Promise if in-flight
            let partUrl = urlCache[partIdx];
            if (typeof partUrl !== 'string') {
                partUrl = await partUrl;   // await the shared in-flight Promise
            }
            delete urlCache[partIdx];

            return await new Promise((resolve, reject) => {
                const xhr = new XMLHttpRequest();
                let lastLoaded = 0;

                xhr.responseType = 'arraybuffer';

                xhr.addEventListener('progress', (event) => {
                    if (signal?.aborted) { xhr.abort(); return; }
                    const delta = event.loaded - lastLoaded;
                    lastLoaded  = event.loaded;
                    downloadedBytes += delta;
                    emitProgress();
                });

                xhr.onreadystatechange = () => {
                    if (xhr.readyState !== 4) return;
                    if (xhr.status === 200 || xhr.status === 206) {
                        resolve({ partIdx, buffer: xhr.response });
                    } else if (xhr.status !== 0) {
                        downloadedBytes -= lastLoaded;
                        reject(new Error(`Part ${partIdx + 1} HTTP ${xhr.status}`));
                    }
                };

                xhr.onerror = () => {
                    downloadedBytes -= lastLoaded;
                    reject(new Error('Network error'));
                };

                xhr.open('GET', partUrl, true);
                xhr.setRequestHeader('Range', `bytes=${start}-${end}`);
                xhr.send();

                signal?.addEventListener('abort', () => {
                    xhr.abort();
                    reject(Object.assign(new Error('Download aborted'), { name: 'AbortError' }));
                }, { once: true });
            });

        } catch (err) {
            if (err?.name === 'AbortError') throw err;
            if (retryCount < 3) {
                await new Promise(r => setTimeout(r, 300 * Math.pow(2, retryCount)));
                return fetchPart(partIdx, retryCount + 1);
            }
            throw err;
        }
    };

    // ── Worker pool ───────────────────────────────────────────────────────
    const queue = Array.from({ length: numParts }, (_, i) => i);

    const worker = async () => {
        while (queue.length > 0 && !signal?.aborted) {
            const partIdx = queue.shift();
            if (partIdx === undefined) return;

            const result = await fetchPart(partIdx);
            chunks[result.partIdx] = new Blob([result.buffer], {
                type: file.contentType || 'application/octet-stream'
            });
            emitProgress(true);
        }
    };

    await Promise.all(Array.from({ length: Math.min(CONCURRENCY, numParts) }, () => worker()));

    if (signal?.aborted) throw Object.assign(new Error('Download aborted'), { name: 'AbortError' });

    emitProgress(true);

    const finalBlob = new Blob(chunks, { type: file.contentType || 'application/octet-stream' });
    await saveBlobFallback(finalBlob, fileName);

    return { success: true, method: 'multipart' };
}