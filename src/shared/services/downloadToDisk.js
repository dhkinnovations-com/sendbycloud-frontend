// ─── Helpers ──────────────────────────────────────────────────────────────────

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
        while (samples.length > 2 && now - samples[0].time > 3000) samples.shift();
        if (samples.length < 2) return 0;
        const first = samples[0];
        const last = samples[samples.length - 1];
        const dt = (last.time - first.time) / 1000;
        return dt > 0 ? (last.bytes - first.bytes) / dt : 0;
    };
}

// ─── Small file download (< MULTIPART_THRESHOLD) ─────────────────────────────

export async function downloadToDisk({ url, fileName, onProgress, signal }) {
    try {
        const response = await fetch(url, { signal });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        if (!response.body) throw new Error('Response body is null');

        const reader = response.body.getReader();
        const contentLength = Number(response.headers.get('Content-Length')) || 0;
        const chunks = [];
        let downloadedBytes = 0;
        let lastProgressEmit = 0;
        const getSpeed = createSpeedTracker();

        while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            downloadedBytes += value.byteLength;
            chunks.push(value);
            const now = performance.now();
            if (onProgress && (now - lastProgressEmit > 50 || downloadedBytes >= contentLength)) {
                lastProgressEmit = now;
                onProgress({
                    downloadedBytes,
                    totalBytes: contentLength,
                    progress: contentLength ? Math.min(100, (downloadedBytes / contentLength) * 100) : 0,
                    speedBytesPerSecond: getSpeed(downloadedBytes)
                });
            }
        }

        const blob = new Blob(chunks, {
            type: response.headers.get('Content-Type') || 'application/octet-stream'
        });
        await saveBlobFallback(blob, fileName);

        if (onProgress) {
            onProgress({ downloadedBytes, totalBytes: contentLength || downloadedBytes, progress: 100, speedBytesPerSecond: 0 });
        }
        return { success: true, method: 'buffered' };
    } catch (error) {
        if (error.name === 'AbortError') throw error;
        throw error;
    }
}

// ─── Adaptive config ──────────────────────────────────────────────────────────

function getDownloadConfig(isMobile) {
    const effectiveType = navigator?.connection?.effectiveType || '4g';
    if (isMobile) {
        if (effectiveType === 'slow-2g' || effectiveType === '2g') return { PART_SIZE: 2 * 1024 * 1024, CONCURRENCY_LIMIT: 2 };
        if (effectiveType === '3g') return { PART_SIZE: 4 * 1024 * 1024, CONCURRENCY_LIMIT: 3 };
        return { PART_SIZE: 6 * 1024 * 1024, CONCURRENCY_LIMIT: 4 };
    }
    return { PART_SIZE: 8 * 1024 * 1024, CONCURRENCY_LIMIT: 6 };
}

// ─── Multipart download ───────────────────────────────────────────────────────

export async function downloadToDiskMultipart({
    shortId,
    file,
    password,
    onProgress,
    signal,
    downloadPart
}) {
    const totalSize = file.size || 0;
    if (totalSize === 0) throw new Error('File size is 0 or unknown.');

    const fileName = file.fileName || file.name || 'download.bin';
    const isMobile = typeof window !== 'undefined' ? window.innerWidth < 640 : false;

    const { PART_SIZE, CONCURRENCY_LIMIT } = getDownloadConfig(isMobile);
    const numParts = Math.ceil(totalSize / PART_SIZE);

    console.log(`[DL] "${fileName}" — ${(totalSize / 1024 / 1024).toFixed(1)}MB, ${numParts} parts × ${PART_SIZE / 1024 / 1024}MB, concurrency=${CONCURRENCY_LIMIT}`);

    // ── Debug state map ───────────────────────────────────────────────────────
    const partState = Array(numParts).fill('pending'); // pending|url-ready|downloading|done|failed
    let activeWorkers = 0;
    let completedParts = 0;

    const logState = () => {
        const counts = partState.reduce((a, s) => { a[s] = (a[s] || 0) + 1; return a; }, {});
        console.log(`[DL] workers=${activeWorkers} done=${completedParts}/${numParts}`, counts);
    };

    // ── Watchdog — logs stuck parts every 5s if stalled for 15s ──────────────
    let lastProgressTime = Date.now();
    const watchdog = setInterval(() => {
        if (Date.now() - lastProgressTime > 15000) {
            console.warn('[DL:WATCHDOG] Stalled! Stuck parts:');
            partState.forEach((s, i) => { if (s !== 'done') console.warn(`  part ${i + 1}: ${s}`); });
            logState();
        }
    }, 5000);

    const chunks = new Array(numParts); // ArrayBuffer per part

    // ── URL pipeline ──────────────────────────────────────────────────────────
    const URL_PREFETCH_AHEAD = CONCURRENCY_LIMIT + 4;

    // Each entry: { promise, resolve, reject, settled }
    // Workers await .promise — resolved instantly if pump is ahead of them.
    const urlResolvers = Array.from({ length: numParts }, () => {
        let resolve, reject;
        const promise = new Promise((res, rej) => { resolve = res; reject = rej; });
        return { promise, resolve, reject, settled: false };
    });

    let urlPumpIdx = 0;
    let urlPumpActive = 0;

    const fetchUrlForPart = (idx) => {
        const start = idx * PART_SIZE;
        const end   = Math.min(start + PART_SIZE, totalSize) - 1;
        return downloadPart({
            id:         shortId,
            key:        file.objectKey || file.key || file.fileKey,
            partNumber: idx + 1,
            partSize:   end - start + 1,
            password,
        }).unwrap();
    };

    const resolveUrl = (res) =>
        res?.url || res?.presignedUrl || res?.signedUrl || res?.link || null;

    const pumpUrls = () => {
        while (urlPumpActive < URL_PREFETCH_AHEAD && urlPumpIdx < numParts) {
            if (signal?.aborted) break;
            const idx = urlPumpIdx++;
            urlPumpActive++;

            fetchUrlForPart(idx)
                .then(res => {
                    const url = resolveUrl(res);
                    if (!url) {
                        console.error(`[DL:URL] Part ${idx + 1} — no URL in response:`, res);
                        urlResolvers[idx].reject(new Error(`No URL for part ${idx + 1}`));
                    } else {
                        partState[idx] = 'url-ready';
                        urlResolvers[idx].resolve(url);
                        urlResolvers[idx].settled = true;
                    }
                })
                .catch(err => {
                    console.error(`[DL:URL] Part ${idx + 1} — URL request failed:`, err?.message || err);
                    urlResolvers[idx].reject(err);
                    urlResolvers[idx].settled = true;
                })
                .finally(() => {
                    urlPumpActive--;
                    pumpUrls();
                });
        }
    };

    pumpUrls(); // kick off immediately

    // ── Progress ──────────────────────────────────────────────────────────────
    let downloadedBytes = 0;
    let lastEmit = 0;
    const getSpeed = createSpeedTracker();

    const emitProgress = (force = false) => {
        if (!onProgress) return;
        const now = performance.now();
        if (!force && now - lastEmit < 50 && downloadedBytes < totalSize) return;
        lastEmit = now;
        lastProgressTime = Date.now();
        onProgress({
            downloadedBytes,
            totalBytes: totalSize,
            progress: Math.min(100, (downloadedBytes / totalSize) * 100),
            speedBytesPerSecond: getSpeed(downloadedBytes),
        });
    };

    // ── Fetch one part ────────────────────────────────────────────────────────
    const fetchPart = async (partIdx, retryCount = 0) => {
        if (signal?.aborted) throw Object.assign(new Error('Aborted'), { name: 'AbortError' });

        const start = partIdx * PART_SIZE;
        const end   = Math.min(start + PART_SIZE, totalSize) - 1;

        try {
            // FIX 1: Timeout on URL resolution — surfaces hung backend calls
            const partUrl = await Promise.race([
                urlResolvers[partIdx].promise,
                new Promise((_, rej) =>
                    setTimeout(() => rej(new Error(`URL timeout part ${partIdx + 1}`)), 30000)
                )
            ]);

            partState[partIdx] = 'downloading';
            pumpUrls(); // keep pump topped up

            return new Promise((resolve, reject) => {
                const xhr = new XMLHttpRequest();
                let lastLoaded = 0;
                xhr.responseType = 'arraybuffer';

                // FIX 2: XHR timeout — stalled mid-transfer gets retried, not hung
                xhr.timeout = 60000;

                xhr.addEventListener('progress', (e) => {
                    if (signal?.aborted) { xhr.abort(); return; }
                    const delta = e.loaded - lastLoaded;
                    lastLoaded = e.loaded;
                    downloadedBytes += delta;
                    emitProgress();
                });

                xhr.onload = () => {
                    if (xhr.status === 200 || xhr.status === 206) {
                        partState[partIdx] = 'done';
                        resolve({ partIdx, buffer: xhr.response });
                    } else {
                        // FIX 3: Roll back progress bytes on failure
                        downloadedBytes = Math.max(0, downloadedBytes - lastLoaded);
                        partState[partIdx] = 'failed';
                        reject(new Error(`Part ${partIdx + 1} HTTP ${xhr.status}`));
                    }
                };

                xhr.onerror = () => {
                    downloadedBytes = Math.max(0, downloadedBytes - lastLoaded);
                    partState[partIdx] = 'failed';
                    reject(new Error(`Network error part ${partIdx + 1}`));
                };

                xhr.ontimeout = () => {
                    downloadedBytes = Math.max(0, downloadedBytes - lastLoaded);
                    partState[partIdx] = 'failed';
                    console.warn(`[DL:PART] ${partIdx + 1} XHR timeout`);
                    reject(new Error(`XHR timeout part ${partIdx + 1}`));
                };

                xhr.open('GET', partUrl, true);
                xhr.setRequestHeader('Range', `bytes=${start}-${end}`);
                xhr.send();

                signal?.addEventListener('abort', () => {
                    xhr.abort();
                    reject(Object.assign(new Error('Aborted'), { name: 'AbortError' }));
                }, { once: true });
            });

        } catch (err) {
            if (err?.name === 'AbortError') throw err;

            console.warn(`[DL:PART] ${partIdx + 1} attempt ${retryCount + 1} failed: ${err.message}`);

            if (retryCount < 3) {
                // FIX 4: Refresh the URL on retry — the old presigned URL may have
                // expired or returned a bad response. Re-create the resolver so
                // the next attempt gets a brand-new URL from the backend.
                if (urlResolvers[partIdx].settled) {
                    let resolve, reject;
                    const promise = new Promise((res, rej) => { resolve = res; reject = rej; });
                    urlResolvers[partIdx] = { promise, resolve, reject, settled: false };
                    partState[partIdx] = 'pending';

                    fetchUrlForPart(partIdx)
                        .then(res => {
                            const url = resolveUrl(res);
                            if (!url) {
                                urlResolvers[partIdx].reject(new Error(`No URL on retry part ${partIdx + 1}`));
                            } else {
                                partState[partIdx] = 'url-ready';
                                urlResolvers[partIdx].resolve(url);
                                urlResolvers[partIdx].settled = true;
                            }
                        })
                        .catch(e => {
                            urlResolvers[partIdx].reject(e);
                            urlResolvers[partIdx].settled = true;
                        });
                }

                await new Promise(r => setTimeout(r, 500 * Math.pow(2, retryCount)));
                return fetchPart(partIdx, retryCount + 1);
            }

            partState[partIdx] = 'failed';
            throw err;
        }
    };

    // ── Worker pool ───────────────────────────────────────────────────────────
    const queue = Array.from({ length: numParts }, (_, i) => i);

    const worker = async (id) => {
        activeWorkers++;
        while (!signal?.aborted) {
            const partIdx = queue.shift();
            if (partIdx === undefined) break;
            try {
                const { partIdx: idx, buffer } = await fetchPart(partIdx);
                chunks[idx] = buffer;
                completedParts++;
                emitProgress(true);
                logState();
            } catch (err) {
                if (err?.name === 'AbortError') break;
                clearInterval(watchdog);
                throw err;
            }
        }
        activeWorkers--;
    };

    try {
        await Promise.all(
            Array.from({ length: Math.min(CONCURRENCY_LIMIT, numParts) }, (_, i) => worker(i))
        );
    } finally {
        clearInterval(watchdog);
    }

    if (signal?.aborted) throw Object.assign(new Error('Aborted'), { name: 'AbortError' });

    // FIX 5: Verify no chunk is missing before assembling (catches silent failures)
    const missing = chunks.reduce((acc, c, i) => { if (c === undefined) acc.push(i + 1); return acc; }, []);
    if (missing.length > 0) throw new Error(`Missing parts after download: ${missing.join(', ')}`);

    console.log(`[DL] Assembling ${numParts} parts into blob...`);
    emitProgress(true);

    const finalBlob = new Blob(chunks, { type: file.contentType || 'application/octet-stream' });
    console.log(`[DL] Blob ready: ${(finalBlob.size / 1024 / 1024).toFixed(2)}MB`);

    // Try direct-to-disk first
    if (typeof window !== 'undefined' && window.showSaveFilePicker) {
        try {
            const handle   = await window.showSaveFilePicker({ suggestedName: fileName });
            const writable = await handle.createWritable();
            await writable.write(finalBlob);
            await writable.close();
            return { success: true, method: 'multipart-stream' };
        } catch (e) {
            if (e.name === 'AbortError') throw Object.assign(e, { name: 'AbortError' });
            console.warn('[DL] showSaveFilePicker failed, using blob fallback:', e.message);
        }
    }

    await saveBlobFallback(finalBlob, fileName);
    return { success: true, method: 'multipart' };
}