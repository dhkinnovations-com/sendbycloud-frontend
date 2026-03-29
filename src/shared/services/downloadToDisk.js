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

function createSpeedTracker() {
    const samples = [];

    return function getSpeed(downloadedBytes) {
        const now = performance.now();
        samples.push({ time: now, bytes: downloadedBytes });

        // Use a 3-second window for responsive speed display
        while (samples.length > 2 && now - samples[0].time > 3000) {
            samples.shift();
        }

        if (samples.length < 2) return 0;

        const first = samples[0];
        const last = samples[samples.length - 1];
        const dt = (last.time - first.time) / 1000;
        return dt > 0 ? (last.bytes - first.bytes) / dt : 0;
    };
}

export async function downloadToDisk({
    url,
    fileName,
    onProgress,
    signal
}) {
    let writable = null;
    let chunks = [];
    const canStreamToDisk =
        typeof window !== 'undefined' && typeof window.showSaveFilePicker === 'function';

    try {
        const fetchPromise = fetch(url, { signal });

        if (canStreamToDisk) {
            const fileHandle = await window.showSaveFilePicker({ suggestedName: fileName });
            writable = await fileHandle.createWritable();
        }

        const response = await fetchPromise;
        if (!response.ok) throw new Error(`Fetch failed with status ${response.status}`);
        if (!response.body) throw new Error('Response body is null');

        const reader = response.body.getReader();
        const contentLength = Number(response.headers.get('Content-Length')) || 0;

        let downloadedBytes = 0;
        let lastProgressEmit = 0;
        const getSpeed = createSpeedTracker();

        while (true) {
            const { done, value } = await reader.read();
            if (done) break;

            downloadedBytes += value.byteLength;

            if (writable) {
                await writable.write(value);
            } else {
                chunks.push(value);
            }

            if (onProgress) {
                const now = performance.now();
                if (now - lastProgressEmit > 50 || (contentLength && downloadedBytes >= contentLength)) {
                    lastProgressEmit = now;
                    onProgress({
                        downloadedBytes,
                        totalBytes: contentLength,
                        progress: contentLength
                            ? Math.min(100, (downloadedBytes / contentLength) * 100)
                            : 0,
                        speedBytesPerSecond: getSpeed(downloadedBytes)
                    });
                }
            }
        }

        if (writable) {
            await writable.close();
        } else {
            const blob = new Blob(chunks, {
                type: response.headers.get('Content-Type') || 'application/octet-stream'
            });
            await saveBlobFallback(blob, fileName);
            chunks = [];
        }

        if (onProgress) {
            onProgress({
                downloadedBytes,
                totalBytes: contentLength || downloadedBytes,
                progress: 100,
                speedBytesPerSecond: 0
            });
        }

        return { success: true, method: writable ? 'stream-to-disk' : 'buffered' };

    } catch (error) {
        if (writable) {
            try { await writable.abort(); } catch (_) {}
        }
        if (error.name === 'AbortError') throw error;
        console.error('downloadToDisk: Error during download:', error);
        throw error;
    }
}

// ---------------------------------------------------------------------------
//  Zero-cost adaptive config — uses navigator.connection if available,
//  otherwise safe aggressive defaults. NO probe download, zero delay.
// ---------------------------------------------------------------------------
function getDownloadConfig(isMobile) {
    // navigator.connection.effectiveType: 'slow-2g' | '2g' | '3g' | '4g'
    // This is free — no bytes downloaded, no latency.
    const effectiveType = navigator?.connection?.effectiveType || '4g';

    if (isMobile) {
        if (effectiveType === 'slow-2g' || effectiveType === '2g') {
            return { PART_SIZE: 2 * 1024 * 1024, CONCURRENCY_LIMIT: 2 };
        }
        if (effectiveType === '3g') {
            return { PART_SIZE: 4 * 1024 * 1024, CONCURRENCY_LIMIT: 3 };
        }
        // 4g / wifi on mobile
        return { PART_SIZE: 6 * 1024 * 1024, CONCURRENCY_LIMIT: 5 };
    }

    // Desktop — be aggressive. The URL pipeline ensures workers never idle.
    // 8MB × 8 workers = 64MB always in-flight → saturates any connection up to ~500 Mbps
    return { PART_SIZE: 8 * 1024 * 1024, CONCURRENCY_LIMIT: 8 };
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
    const fileName  = file.fileName || file.name || 'download';

    if (totalSize === 0) throw new Error('File size is 0 or unknown.');

    const isMobile = typeof window !== 'undefined' ? window.innerWidth < 640 : false;

    // ── 1. Instant config — zero download cost, no blocking ─────────────────
    const { PART_SIZE, CONCURRENCY_LIMIT } = getDownloadConfig(isMobile);

    console.log(`[DL] part=${PART_SIZE / (1024 * 1024)}MB, concurrency=${CONCURRENCY_LIMIT}`);

    const numParts = Math.ceil(totalSize / PART_SIZE);
    const chunks   = new Array(numParts);

    // ── 2. URL pipeline — runs ahead of workers so they NEVER wait on a URL ──
    //
    // urlResolvers[i] holds { promise, resolve, reject }.
    // The pump fills up to (CONCURRENCY_LIMIT + 4) slots ahead.
    // Workers await the promise — already resolved by the time they need it.
    //
    const URL_PREFETCH_AHEAD = CONCURRENCY_LIMIT + 4;

    // Bug 1 fix — try every field name the backend might use
    const extractUrl = (res) =>
        res?.url || res?.presignedUrl || res?.signedUrl || res?.link || res?.downloadUrl || null;

    const urlResolvers = [];
    for (let i = 0; i < numParts; i++) {
        let resolve, reject;
        const promise = new Promise((res, rej) => { resolve = res; reject = rej; });
        urlResolvers.push({ promise, resolve, reject });
    }

    // Bug 2+3 fix — reset a slot to a fresh promise so retry doesn't re-await a rejected one
    const resetResolver = (idx) => {
        let resolve, reject;
        const promise = new Promise((res, rej) => { resolve = res; reject = rej; });
        urlResolvers[idx] = { promise, resolve, reject };
    };

    // Fetch the URL for one specific part index and resolve/reject its slot.
    // Used both by the pump AND by retry (Bug 3: pump counter never goes back,
    // so failed slots must be re-fetched directly, not via the pump).
    const fetchUrlForPart = (idx) => {
        const start = idx * PART_SIZE;
        const end   = Math.min(start + PART_SIZE, totalSize) - 1;
        const sz    = end - start + 1;

        downloadPart({
            id:         shortId,
            key:        file.objectKey || file.key || file.fileKey,
            partNumber: idx + 1,
            partSize:   sz,
            password,
        })
            .unwrap()
            .then(res => {
                const url = extractUrl(res);
                if (url) {
                    urlResolvers[idx].resolve(url);
                } else {
                    urlResolvers[idx].reject(
                        new Error(`No URL in response for part ${idx + 1}: ${JSON.stringify(res)}`)
                    );
                }
            })
            .catch(err => urlResolvers[idx].reject(err));
    };

    let urlPumpIdx    = 0;
    let urlPumpActive = 0;

    const pumpUrls = () => {
        while (urlPumpActive < URL_PREFETCH_AHEAD && urlPumpIdx < numParts) {
            if (signal?.aborted) break;
            const idx = urlPumpIdx++;
            urlPumpActive++;
            fetchUrlForPart(idx);
            // Decrement active count once the slot settles (resolve OR reject)
            urlResolvers[idx].promise
                .catch(() => {}) // suppress unhandled-rejection on the pump side
                .finally(() => { urlPumpActive--; pumpUrls(); });
        }
    };

    // Start filling URL pipeline immediately
    pumpUrls();

    // ── 3. Progress tracking ─────────────────────────────────────────────────
    let downloadedBytes = 0;
    let lastProgressEmit = 0;
    const getSpeed = createSpeedTracker();

    const emitProgress = (force = false) => {
        if (!onProgress) return;
        const now = performance.now();
        if (!force && now - lastProgressEmit < 50 && downloadedBytes < totalSize) return;
        lastProgressEmit = now;
        onProgress({
            downloadedBytes,
            totalBytes:          totalSize,
            progress:            Math.min(100, (downloadedBytes / totalSize) * 100),
            speedBytesPerSecond: getSpeed(downloadedBytes),
        });
    };

    // ── 4. Fetch a single part (URL is already resolved by the pipeline) ─────
    const fetchPart = async (partIdx, retryCount = 0) => {
        if (signal?.aborted) {
            throw Object.assign(new Error('Download aborted'), { name: 'AbortError' });
        }

        const start = partIdx * PART_SIZE;
        const end   = Math.min(start + PART_SIZE, totalSize) - 1;

        try {
            // Await the pre-resolved URL — instant if pump is ahead of schedule
            const partUrl = await urlResolvers[partIdx].promise;

            // Signal pump to advance (no-op if already at max)
            pumpUrls();

            return new Promise((resolve, reject) => {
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
                        reject(new Error(`Part ${partIdx + 1} failed: HTTP ${xhr.status}`));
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
                await new Promise(r => setTimeout(r, 500 * Math.pow(2, retryCount)));
                // Bug 2+3 fix: reset the slot to a FRESH Promise before retrying,
                // otherwise we'd re-await the already-rejected promise and fail instantly.
                // Also fires a new API call directly (pump counter won't go back).
                resetResolver(partIdx);
                fetchUrlForPart(partIdx);
                return fetchPart(partIdx, retryCount + 1);
            }
            throw err;
        }
    };

    // ── 5. Worker pool — CONCURRENCY_LIMIT parallel part downloads ───────────
    const queue = Array.from({ length: numParts }, (_, i) => i);

    const worker = async () => {
        while (queue.length > 0 && !signal?.aborted) {
            const partIdx = queue.shift();
            if (typeof partIdx !== 'number') return;

            const result = await fetchPart(partIdx);

            chunks[result.partIdx] = new Blob([result.buffer], {
                type: file.contentType || 'application/octet-stream',
            });

            emitProgress(true);
        }
    };

    const workers = Array.from(
        { length: Math.min(CONCURRENCY_LIMIT, numParts) },
        () => worker()
    );

    await Promise.all(workers);

    if (signal?.aborted) {
        throw Object.assign(new Error('Download aborted'), { name: 'AbortError' });
    }

    emitProgress(true);

    // ── 6. Assemble and trigger save ─────────────────────────────────────────
    const finalBlob = new Blob(chunks, {
        type: file.contentType || 'application/octet-stream',
    });

    // Try File System Access API for direct-to-disk streaming (no RAM copy)
    const canStreamToDisk =
        typeof window !== 'undefined' && typeof window.showSaveFilePicker === 'function';

    if (canStreamToDisk) {
        try {
            const fileHandle = await window.showSaveFilePicker({ suggestedName: fileName });
            const writable   = await fileHandle.createWritable();
            await writable.write(finalBlob);
            await writable.close();
            return { success: true, method: 'multipart-stream' };
        } catch (fsErr) {
            // User cancelled picker or API failed — fall through to blob URL
            if (fsErr?.name === 'AbortError') {
                throw Object.assign(new Error('Download aborted'), { name: 'AbortError' });
            }
        }
    }

    await saveBlobFallback(finalBlob, fileName);
    return { success: true, method: 'multipart' };
}