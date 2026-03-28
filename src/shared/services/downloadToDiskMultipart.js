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

    if (totalSize === 0) {
        throw new Error('File size is 0 or unknown.');
    }

    const isMobile =
        typeof window !== 'undefined' ? window.innerWidth < 640 : false;

    // FIX 1: navigator.connection.downlink is unreliable — browsers cap it at 10 Mbps
    // or return null. Instead use a small real fetch probe to measure actual throughput.
    const measureDownloadSpeed = async () => {
        try {
            // Probe with a small real part request to measure actual speed
            const probeSize = isMobile ? 512 * 1024 : 2 * 1024 * 1024; // 512KB / 2MB
            const probeStart = performance.now();

            const probeResponse = await downloadPart({
                id: shortId,
                key: file.objectKey || file.key || file.fileKey,
                partNumber: 1,
                partSize: probeSize,
                password
            }).unwrap();

            if (probeResponse?.url) {
                await fetch(probeResponse.url, {
                    headers: { Range: `bytes=0-${probeSize - 1}` },
                    signal
                }).then(r => r.arrayBuffer());
            }

            const elapsed = (performance.now() - probeStart) / 1000;
            const speedBps = probeSize / elapsed;
            const speedMbps = (speedBps * 8) / (1024 * 1024);

            // Cache part 1 URL so we don't re-request it
            const cachedPart1Url = probeResponse?.url || null;

            let chunkSize;
            let concurrencyLimit;

            if (isMobile) {
                if (speedMbps <= 10) {
                    chunkSize = 3 * 1024 * 1024;
                    concurrencyLimit = 2;
                } else if (speedMbps <= 50) {
                    chunkSize = 4 * 1024 * 1024;
                    concurrencyLimit = 3;
                } else {
                    chunkSize = 5 * 1024 * 1024;
                    concurrencyLimit = 4;
                }
            } else {
                if (speedMbps <= 20) {
                    chunkSize = 5 * 1024 * 1024;
                    concurrencyLimit = 3;
                } else if (speedMbps <= 100) {
                    chunkSize = 10 * 1024 * 1024;
                    concurrencyLimit = 6;
                } else if (speedMbps <= 300) {
                    chunkSize = 16 * 1024 * 1024;
                    concurrencyLimit = 8;
                } else {
                    chunkSize = 24 * 1024 * 1024;
                    concurrencyLimit = 10;
                }
            }

            return { chunkSize, concurrencyLimit, cachedPart1Url, speedMbps };
        } catch {
            // Fallback if probe fails — use safe defaults
            return {
                chunkSize: isMobile ? 4 * 1024 * 1024 : 10 * 1024 * 1024,
                concurrencyLimit: isMobile ? 3 : 4,
                cachedPart1Url: null,
                speedMbps: null
            };
        }
    };

    const adaptive = await measureDownloadSpeed();
    const PART_SIZE = adaptive.chunkSize;
    const CONCURRENCY_LIMIT = adaptive.concurrencyLimit;

    console.log(`downloadToDiskMultipart: speed=${adaptive.speedMbps?.toFixed(1)} Mbps, chunkSize=${PART_SIZE / (1024 * 1024)}MB, concurrency=${CONCURRENCY_LIMIT}`);

    const numParts = Math.ceil(totalSize / PART_SIZE);

    // FIX 2: Actually store chunks — previous code called fetchPart() but never
    // saved the result into the chunks array, so the final blob was always empty.
    const chunks = new Array(numParts);

    // URL prefetch cache — keyed by partIdx, populated by prefetchPartUrls below
    const urlCache = {};

    let downloadedBytes = 0;
    let lastProgressEmit = 0;

    // FIX 3: Use a proper sliding-window speed tracker instead of total-elapsed average.
    // Total-elapsed average starts fast and slows down artificially over time.
    const speedSamples = [];
    const getSpeed = (currentBytes) => {
        const now = performance.now();
        speedSamples.push({ time: now, bytes: currentBytes });

        while (speedSamples.length > 2 && now - speedSamples[0].time > 5000) {
            speedSamples.shift();
        }

        if (speedSamples.length < 2) return 0;

        const first = speedSamples[0];
        const last = speedSamples[speedSamples.length - 1];
        const dt = (last.time - first.time) / 1000;
        return dt > 0 ? (last.bytes - first.bytes) / dt : 0;
    };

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

    // Prefetch next N part URLs in background so fetchPart never waits on backend
    const PREFETCH_AHEAD = 3;
    const prefetchingParts = new Set();

    const prefetchPartUrls = (fromPartIdx) => {
        for (let ahead = 1; ahead <= PREFETCH_AHEAD; ahead++) {
            const idx = fromPartIdx + ahead;
            if (idx >= numParts) break;
            if (urlCache[idx] || prefetchingParts.has(idx)) continue;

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
                .then(res => {
                    if (res?.url) urlCache[idx] = res.url;
                })
                .catch(() => {})
                .finally(() => prefetchingParts.delete(idx));
        }
    };

    const fetchPart = async (partIdx, retryCount = 0) => {
        if (signal?.aborted) {
            const abortErr = new Error('Download aborted');
            abortErr.name = 'AbortError';
            throw abortErr;
        }

        const start = partIdx * PART_SIZE;
        const end = Math.min(start + PART_SIZE, totalSize) - 1;
        const actualPartSize = end - start + 1;

        try {
            // Use cached URL if available, otherwise fetch from backend
            let partUrl;
            if (urlCache[partIdx]) {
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

            // Kick off prefetch for upcoming parts in background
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

    // Pre-warm cache for the first batch of parts so workers start instantly
    prefetchPartUrls(-1);

    const queue = Array.from({ length: numParts }, (_, i) => i);

    const worker = async () => {
        while (queue.length > 0 && !signal?.aborted) {
            const partIdx = queue.shift();
            if (typeof partIdx !== 'number') return;

            const result = await fetchPart(partIdx);

            // FIX 2: Actually store the fetched buffer into chunks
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
        const abortErr = new Error('Download aborted');
        abortErr.name = 'AbortError';
        throw abortErr;
    }

    emitProgress(true);

    // Assemble and trigger download
    const finalBlob = new Blob(chunks, {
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
    setTimeout(() => URL.revokeObjectURL(blobUrl), 5000);

    return { success: true, method: 'multipart' };
}