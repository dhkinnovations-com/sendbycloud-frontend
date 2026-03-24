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

    const measureDownloadSpeed = async () => {
        try {
            const connection =
                navigator?.connection ||
                navigator?.mozConnection ||
                navigator?.webkitConnection;

            const downlinkMbps = connection?.downlink || null;

            let chunkSize;
            let concurrencyLimit;

            if (isMobile) {
                if (!downlinkMbps || downlinkMbps <= 10) {
                    chunkSize = 3 * 1024 * 1024;
                    concurrencyLimit = 2;
                } else if (downlinkMbps <= 50) {
                    chunkSize = 4 * 1024 * 1024;
                    concurrencyLimit = 3;
                } else {
                    chunkSize = 5 * 1024 * 1024;
                    concurrencyLimit = 4;
                }
            } else {
                if (!downlinkMbps || downlinkMbps <= 20) {
                    chunkSize = 5 * 1024 * 1024;
                    concurrencyLimit = 2;
                } else if (downlinkMbps <= 100) {
                    chunkSize = 10 * 1024 * 1024;
                    concurrencyLimit = 4;
                } else if (downlinkMbps <= 300) {
                    chunkSize = 15 * 1024 * 1024;
                    concurrencyLimit = 5;
                } else {
                    chunkSize = 20 * 1024 * 1024;
                    concurrencyLimit = 6;
                }
            }

            return { chunkSize, concurrencyLimit };
        } catch {
            return {
                chunkSize: isMobile ? 4 * 1024 * 1024 : 10 * 1024 * 1024,
                concurrencyLimit: isMobile ? 3 : 4
            };
        }
    };

    const adaptive = await measureDownloadSpeed();
    const PART_SIZE = adaptive.chunkSize;
    const CONCURRENCY_LIMIT = adaptive.concurrencyLimit;

    const numParts = Math.ceil(totalSize / PART_SIZE);
    const chunks = new Array(numParts);

    let downloadedBytes = 0;
    const startTime = performance.now();
    let lastProgressEmit = 0;

    const emitProgress = (force = false) => {
        if (!onProgress) return;

        const now = performance.now();
        if (!force && now - lastProgressEmit < 150 && downloadedBytes < totalSize) return;

        lastProgressEmit = now;

        const elapsed = (now - startTime) / 1000;
        const speed = elapsed > 0 ? downloadedBytes / elapsed : 0;

        onProgress({
            downloadedBytes,
            totalBytes: totalSize,
            progress: Math.min(100, (downloadedBytes / totalSize) * 100),
            speedBytesPerSecond: speed
        });
    };

    // In downloadToDiskMultipart, replace the fetchPart XHR section:

    const fetchPart = async (partIdx, retryCount = 0) => {
        if (signal?.aborted) {
            const abortErr = new Error('Download aborted');
            abortErr.name = 'AbortError';
            throw abortErr;
        }

        try {
            const response = await downloadPart({
                id: shortId,
                key: file.objectKey || file.key || file.fileKey,
                partNumber: partIdx + 1,   // 1-based
                partSize: PART_SIZE,       // always send full PART_SIZE, backend calculates end
                password
            }).unwrap();

            if (!response?.status || !response?.url) {
                throw new Error(`Failed to get URL for part ${partIdx + 1}`);
            }

            // ✅ Use the range the backend already calculated
            const { start, end } = response.range;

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

                    // R2 returns 206 for range requests, 200 for full object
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

                xhr.open('GET', response.url, true);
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

    const queue = Array.from({ length: numParts }, (_, i) => i);

    const worker = async () => {
        while (queue.length > 0 && !signal?.aborted) {
            const partIdx = queue.shift();
            if (typeof partIdx !== 'number') return;
            await fetchPart(partIdx);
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