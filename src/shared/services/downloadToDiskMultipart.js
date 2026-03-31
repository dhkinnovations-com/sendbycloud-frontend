// Optimized downloadToDiskMultipart - March 2026 version

// Optimized downloadToDiskMultipart - March 2026 version

function createSpeedTracker() {
    const samples = [];
    return function getSpeed(downloadedBytes) {
        const now = performance.now();
        samples.push({ time: now, bytes: downloadedBytes });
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
    if (totalSize === 0) throw new Error('File size is 0');

    const fileName = file.fileName || file.name || 'download.bin';
    const isMobile = typeof window !== 'undefined' ? window.innerWidth < 640 : false;

    const PART_SIZE = isMobile ? 5 * 1024 * 1024 : 10 * 1024 * 1024;
    const CONCURRENCY_LIMIT = isMobile ? 5 : 10;
    const URL_PREFETCH_AHEAD = CONCURRENCY_LIMIT + 6;

    console.log(`[DL Optimized] part=${PART_SIZE / (1024 * 1024)}MB, concurrency=${CONCURRENCY_LIMIT}`);

    const numParts = Math.ceil(totalSize / PART_SIZE);
    const chunks = new Array(numParts);

    const extractUrl = (res) =>
        res?.url || res?.presignedUrl || res?.signedUrl || res?.link || res?.downloadUrl || null;

    // ── URL pipeline ──
    const urlResolvers = [];
    for (let i = 0; i < numParts; i++) {
        let resolve, reject;
        const promise = new Promise((res, rej) => { resolve = res; reject = rej; });
        urlResolvers.push({ promise, resolve, reject });
    }

    const resetResolver = (idx) => {
        let resolve, reject;
        const promise = new Promise((res, rej) => { resolve = res; reject = rej; });
        urlResolvers[idx] = { promise, resolve, reject };
    };

    const fetchUrlForPart = (idx) => {
        const start = idx * PART_SIZE;
        const end = Math.min(start + PART_SIZE, totalSize) - 1;
        const sz = end - start + 1;

        downloadPart({
            id: shortId,
            key: file.objectKey || file.key || file.fileKey,
            partNumber: idx + 1,
            partSize: sz,   // backend uses this to calculate the Range and sign it in
            password,
        })
            .unwrap()
            .then(res => {
                const url = extractUrl(res);
                if (url) {
                    urlResolvers[idx].resolve(url);
                } else {
                    urlResolvers[idx].reject(new Error(`No URL for part ${idx + 1}`));
                }
            })
            .catch(err => urlResolvers[idx].reject(err));
    };

    let urlPumpIdx = 0;
    let urlPumpActive = 0;

    const pumpUrls = () => {
        while (urlPumpActive < URL_PREFETCH_AHEAD && urlPumpIdx < numParts) {
            if (signal?.aborted) break;
            const idx = urlPumpIdx++;
            urlPumpActive++;
            fetchUrlForPart(idx);
            urlResolvers[idx].promise
                .catch(() => {})
                .finally(() => {
                    urlPumpActive--;
                    pumpUrls();
                });
        }
    };

    pumpUrls();

    // ── Progress ──
    let downloadedBytes = 0;
    let lastEmit = 0;
    const getSpeed = createSpeedTracker();

    const emitProgress = (force = false) => {
        if (!onProgress) return;
        const now = performance.now();
        if (!force && now - lastEmit < 40) return;
        lastEmit = now;
        onProgress({
            downloadedBytes,
            totalBytes: totalSize,
            progress: Math.min(100, (downloadedBytes / totalSize) * 100),
            speedBytesPerSecond: getSpeed(downloadedBytes),
        });
    };

    // ── Fetch one part ──
    const fetchPart = async (partIdx, retryCount = 0) => {
        if (signal?.aborted) throw Object.assign(new Error('Aborted'), { name: 'AbortError' });

        try {
            const partUrl = await urlResolvers[partIdx].promise;
            pumpUrls();

            return new Promise((resolve, reject) => {
                const xhr = new XMLHttpRequest();
                let lastLoaded = 0;
                xhr.responseType = 'arraybuffer';
                xhr.timeout = 60000;

                xhr.addEventListener('progress', e => {
                    if (signal?.aborted) return xhr.abort();
                    const delta = e.loaded - lastLoaded;
                    lastLoaded = e.loaded;
                    downloadedBytes += delta;
                    emitProgress();
                });

                xhr.onload = () => {
                    if (xhr.status === 200 || xhr.status === 206) {
                        resolve({ partIdx, buffer: xhr.response });
                    } else {
                        downloadedBytes -= lastLoaded;
                        reject(new Error(`HTTP ${xhr.status}`));
                    }
                };

                xhr.onerror = () => {
                    downloadedBytes -= lastLoaded;
                    reject(new Error('Network error'));
                };

                xhr.ontimeout = () => {
                    downloadedBytes -= lastLoaded;
                    reject(new Error(`XHR timeout part ${partIdx + 1}`));
                };

                xhr.open('GET', partUrl, true);
                // ✅ No Range header — Range is already signed into the URL by the backend
                xhr.send();

                signal?.addEventListener('abort', () => xhr.abort(), { once: true });
            });

        } catch (err) {
            if (err.name === 'AbortError') throw err;
            if (retryCount < 3) {
                await new Promise(r => setTimeout(r, 500 * Math.pow(2, retryCount)));
                // ✅ Always get a fresh signed URL on retry — old one may be bad
                resetResolver(partIdx);
                fetchUrlForPart(partIdx);
                return fetchPart(partIdx, retryCount + 1);
            }
            throw err;
        }
    };

    // ── Worker pool ──
    const queue = Array.from({ length: numParts }, (_, i) => i);

    const worker = async () => {
        while (queue.length > 0 && !signal?.aborted) {
            const partIdx = queue.shift();
            if (partIdx === undefined) break;
            const { buffer } = await fetchPart(partIdx);
            chunks[partIdx] = buffer;
        }
    };

    await Promise.all(
        Array.from({ length: Math.min(CONCURRENCY_LIMIT, numParts) }, () => worker())
    );

    if (signal?.aborted) throw Object.assign(new Error('Aborted'), { name: 'AbortError' });

    // Verify no chunk is missing before assembling
    const missing = chunks.reduce((acc, c, i) => { if (c === undefined) acc.push(i + 1); return acc; }, []);
    if (missing.length > 0) throw new Error(`Missing parts after download: ${missing.join(', ')}`);

    emitProgress(true);

    const finalBlob = new Blob(chunks, { type: file.contentType || 'application/octet-stream' });

    if (typeof window !== 'undefined' && window.showSaveFilePicker) {
        try {
            const handle = await window.showSaveFilePicker({ suggestedName: fileName });
            const writable = await handle.createWritable();
            await writable.write(finalBlob);
            await writable.close();
            return { success: true, method: 'multipart-stream' };
        } catch (e) {
            if (e.name === 'AbortError') throw e;
            console.warn('[DL] showSaveFilePicker failed, using blob fallback:', e.message);
        }
    }

    await saveBlobFallback(finalBlob, fileName);
    return { success: true, method: 'multipart' };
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
    if (totalSize === 0) throw new Error('File size is 0');

    const fileName = file.fileName || file.name || 'download.bin';
    const isMobile = typeof window !== 'undefined' ? window.innerWidth < 640 : false;

    // ── Aggressive but safe config ──
    const PART_SIZE = isMobile ? 5 * 1024 * 1024 : 10 * 1024 * 1024;
    const CONCURRENCY_LIMIT = isMobile ? 5 : 10;
    const URL_PREFETCH_AHEAD = CONCURRENCY_LIMIT + 6;

    console.log(`[DL Optimized] part=${PART_SIZE / (1024 * 1024)}MB, concurrency=${CONCURRENCY_LIMIT}`);

    const numParts = Math.ceil(totalSize / PART_SIZE);
    const chunks = new Array(numParts);

    // ── 1. extractUrl helper ──
    const extractUrl = (res) =>
        res?.url || res?.presignedUrl || res?.signedUrl || res?.link || res?.downloadUrl || null;

    // ── 2. URL pipeline ──
    const urlResolvers = [];
    for (let i = 0; i < numParts; i++) {
        let resolve, reject;
        const promise = new Promise((res, rej) => { resolve = res; reject = rej; });
        urlResolvers.push({ promise, resolve, reject });
    }

    const resetResolver = (idx) => {
        let resolve, reject;
        const promise = new Promise((res, rej) => { resolve = res; reject = rej; });
        urlResolvers[idx] = { promise, resolve, reject };
    };

    const fetchUrlForPart = (idx) => {
        const start = idx * PART_SIZE;
        const end = Math.min(start + PART_SIZE, totalSize) - 1;
        const sz = end - start + 1;

        downloadPart({
            id: shortId,
            key: file.objectKey || file.key || file.fileKey,
            partNumber: idx + 1,
            partSize: sz,
            password,
        })
            .unwrap()
            .then(res => {
                const url = extractUrl(res);
                if (url) {
                    urlResolvers[idx].resolve(url);
                } else {
                    urlResolvers[idx].reject(new Error(`No URL for part ${idx + 1}`));
                }
            })
            .catch(err => urlResolvers[idx].reject(err));
    };

    let urlPumpIdx = 0;
    let urlPumpActive = 0;

    const pumpUrls = () => {
        while (urlPumpActive < URL_PREFETCH_AHEAD && urlPumpIdx < numParts) {
            if (signal?.aborted) break;
            const idx = urlPumpIdx++;
            urlPumpActive++;
            fetchUrlForPart(idx);
            urlResolvers[idx].promise
                .catch(() => { })
                .finally(() => {
                    urlPumpActive--;
                    pumpUrls();
                });
        }
    };

    pumpUrls();

    // ── 3. Progress ──
    let downloadedBytes = 0;
    let lastEmit = 0;
    const getSpeed = createSpeedTracker();

    const emitProgress = (force = false) => {
        if (!onProgress) return;
        const now = performance.now();
        if (!force && now - lastEmit < 40) return;
        lastEmit = now;
        onProgress({
            downloadedBytes,
            totalBytes: totalSize,
            progress: Math.min(100, (downloadedBytes / totalSize) * 100),
            speedBytesPerSecond: getSpeed(downloadedBytes),
        });
    };

    // ── 4. Fetch Function with Retry ──
    const fetchPart = async (partIdx, retryCount = 0) => {
        if (signal?.aborted) throw Object.assign(new Error('Aborted'), { name: 'AbortError' });

        const start = partIdx * PART_SIZE;
        const end = Math.min(start + PART_SIZE, totalSize) - 1;

        try {
            const partUrl = await urlResolvers[partIdx].promise;
            pumpUrls();

            return new Promise((resolve, reject) => {
                const xhr = new XMLHttpRequest();
                let lastLoaded = 0;
                xhr.responseType = 'arraybuffer';

                xhr.addEventListener('progress', e => {
                    if (signal?.aborted) return xhr.abort();
                    const delta = e.loaded - lastLoaded;
                    lastLoaded = e.loaded;
                    downloadedBytes += delta;
                    emitProgress();
                });

                xhr.onload = () => {
                    if (xhr.status === 200 || xhr.status === 206) {
                        resolve({ partIdx, buffer: xhr.response });
                    } else {
                        downloadedBytes -= lastLoaded;
                        reject(new Error(`HTTP ${xhr.status}`));
                    }
                };

                xhr.onerror = () => {
                    downloadedBytes -= lastLoaded;
                    reject(new Error('Network error'));
                };

                xhr.open('GET', partUrl, true);
                xhr.setRequestHeader('Range', `bytes=${start}-${end}`);
                xhr.send();

                signal?.addEventListener('abort', () => xhr.abort(), { once: true });
            });
        } catch (err) {
            if (err.name === 'AbortError') throw err;
            if (retryCount < 3) {
                await new Promise(r => setTimeout(r, 500 * Math.pow(2, retryCount)));
                resetResolver(partIdx);
                fetchUrlForPart(partIdx);
                return fetchPart(partIdx, retryCount + 1);
            }
            throw err;
        }
    };

    // ── 5. Worker Pool ──
    const queue = Array.from({ length: numParts }, (_, i) => i);
    const worker = async () => {
        while (queue.length > 0 && !signal?.aborted) {
            const partIdx = queue.shift();
            if (partIdx === undefined) break;
            const { buffer } = await fetchPart(partIdx);
            chunks[partIdx] = buffer; // Store ArrayBuffer directly
        }
    };

    const workers = Array.from(
        { length: Math.min(CONCURRENCY_LIMIT, numParts) },
        () => worker()
    );

    await Promise.all(workers);

    if (signal?.aborted) throw Object.assign(new Error('Aborted'), { name: 'AbortError' });
    emitProgress(true);

    // ── 6. Final Assembly ──
    const finalBlob = new Blob(chunks, { type: file.contentType || 'application/octet-stream' });

    if (typeof window !== 'undefined' && window.showSaveFilePicker) {
        try {
            const handle = await window.showSaveFilePicker({ suggestedName: fileName });
            const writable = await handle.createWritable();
            await writable.write(finalBlob);
            await writable.close();
            return { success: true, method: 'multipart-stream' };
        } catch (e) {
            if (e.name === 'AbortError') throw e;
            console.warn('FS Access failed, using fallback');
        }
    }

    await saveBlobFallback(finalBlob, fileName);
    return { success: true, method: 'multipart' };
}