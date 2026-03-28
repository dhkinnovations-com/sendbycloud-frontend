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

        while (samples.length > 2 && now - samples[0].time > 5000) {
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

    // Skip slow probe — use aggressive defaults based on device type.
    // navigator.connection.downlink is browser-capped at 10 Mbps and unreliable.
    // Workers will saturate the pipe naturally through concurrency.
    const PART_SIZE = isMobile ? 5 * 1024 * 1024 : 16 * 1024 * 1024;    // 5MB mobile / 16MB desktop
    const CONCURRENCY_LIMIT = isMobile ? 4 : 8;                           // 4 mobile / 8 desktop

    console.log(`downloadToDiskMultipart: chunkSize=${PART_SIZE / (1024 * 1024)}MB, concurrency=${CONCURRENCY_LIMIT}`);

    const numParts = Math.ceil(totalSize / PART_SIZE);
    const chunks = new Array(numParts);

    // URL prefetch cache — keyed by partIdx
    const urlCache = {};
    const prefetchingParts = new Set();

    // Prefetch next 3 part URLs in background so fetchPart never blocks on backend
    const prefetchPartUrls = (fromPartIdx) => {
        for (let ahead = 1; ahead <= 3; ahead++) {
            const idx = fromPartIdx + ahead;
            if (idx >= numParts) break;
            if (urlCache[idx] !== undefined || prefetchingParts.has(idx)) continue;

            prefetchingParts.add(idx);

            const start = idx * PART_SIZE;
            const end = Math.min(start + PART_SIZE, totalSize) - 1;
            const actualPartSize = end - start + 1;

            downloadPart({
                id: shortId,
                key: file.objectKey || file.key || file.fileKey,
                partNumber: idx + 1,
                partSize: actualPartSize,
                password
            })
                .unwrap()
                .then(res => { if (res?.url) urlCache[idx] = res.url; })
                .catch(() => {})
                .finally(() => prefetchingParts.delete(idx));
        }
    };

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
            totalBytes: totalSize,
            progress: Math.min(100, (downloadedBytes / totalSize) * 100),
            speedBytesPerSecond: getSpeed(downloadedBytes)
        });
    };

    const fetchPart = async (partIdx, retryCount = 0) => {
        if (signal?.aborted) {
            throw Object.assign(new Error('Download aborted'), { name: 'AbortError' });
        }

        const start = partIdx * PART_SIZE;
        const end = Math.min(start + PART_SIZE, totalSize) - 1;
        const actualPartSize = end - start + 1;

        try {
            // Use cached URL if available — skip backend round trip
            let partUrl;
            if (urlCache[partIdx] !== undefined) {
                partUrl = urlCache[partIdx];
                delete urlCache[partIdx];
            } else {
                const response = await downloadPart({
                    id: shortId,
                    key: file.objectKey || file.key || file.fileKey,
                    partNumber: partIdx + 1,
                    partSize: actualPartSize,
                    password
                }).unwrap();

                if (!response?.status || !response?.url) {
                    throw new Error(`Failed to get URL for part ${partIdx + 1}`);
                }
                partUrl = response.url;
            }

            // Kick off prefetch for upcoming parts
            prefetchPartUrls(partIdx);

            return new Promise((resolve, reject) => {
                const xhr = new XMLHttpRequest();
                let lastLoaded = 0;

                xhr.responseType = 'arraybuffer';

                xhr.addEventListener('progress', (event) => {
                    if (signal?.aborted) { xhr.abort(); return; }
                    const delta = event.loaded - lastLoaded;
                    lastLoaded = event.loaded;
                    downloadedBytes += delta;
                    emitProgress();
                });

                xhr.onreadystatechange = () => {
                    if (xhr.readyState !== 4) return;
                    if (xhr.status === 200 || xhr.status === 206) {
                        resolve({ partIdx, buffer: xhr.response });
                    } else if (xhr.status !== 0) {
                        downloadedBytes -= lastLoaded;
                        reject(new Error(`Part ${partIdx + 1} failed with status ${xhr.status}`));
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
                });
            });

        } catch (err) {
            if (err?.name === 'AbortError') throw err;
            if (retryCount < 3) {
                await new Promise(r => setTimeout(r, 400 * Math.pow(2, retryCount)));
                return fetchPart(partIdx, retryCount + 1);
            }
            throw err;
        }
    };

    // Pre-warm URL cache for first batch before workers start
    prefetchPartUrls(-1);

    const queue = Array.from({ length: numParts }, (_, i) => i);

    const worker = async () => {
        while (queue.length > 0 && !signal?.aborted) {
            const partIdx = queue.shift();
            if (typeof partIdx !== 'number') return;

            const result = await fetchPart(partIdx);

            // Store chunk at correct index for ordered blob assembly
            chunks[result.partIdx] = new Blob([result.buffer], {
                type: file.contentType || 'application/octet-stream'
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

    const finalBlob = new Blob(chunks, {
        type: file.contentType || 'application/octet-stream'
    });

    await saveBlobFallback(finalBlob, fileName);

    return { success: true, method: 'multipart' };
}