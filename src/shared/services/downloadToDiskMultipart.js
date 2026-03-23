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
                if (!downlinkMbps || downlinkMbps <= 10) {
                    chunkSize = 5 * 1024 * 1024;
                    concurrencyLimit = 2;
                } else if (downlinkMbps <= 50) {
                    chunkSize = 5 * 1024 * 1024;
                    concurrencyLimit = 3;
                } else if (downlinkMbps <= 150) {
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

            return {
                speedBps: downlinkMbps
                    ? (downlinkMbps * 1024 * 1024) / 8
                    : null,
                chunkSize,
                concurrencyLimit
            };
        } catch {
            return {
                speedBps: null,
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

    console.log({
        speedMbps: adaptive.speedBps
            ? (adaptive.speedBps * 8) / (1024 * 1024)
            : null,
        partSizeMB: PART_SIZE / (1024 * 1024),
        concurrency: CONCURRENCY_LIMIT,
        numParts,
        totalSizeMB: totalSize / (1024 * 1024)
    });

    let downloadedBytes = 0;
    const startTime = performance.now();
    let lastProgressEmit = 0;

    const emitProgress = (force = false) => {
        if (!onProgress) return;

        const now = performance.now();
        if (!force && now - lastProgressEmit < 150 && downloadedBytes < totalSize) {
            return;
        }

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

    const fetchPart = async (partIdx, retryCount = 0) => {
        if (signal?.aborted) {
            const abortErr = new Error('Download aborted');
            abortErr.name = 'AbortError';
            throw abortErr;
        }

        const start = partIdx * PART_SIZE;
        const end = Math.min(start + PART_SIZE, totalSize);
        const actualPartSize = end - start;

        try {
            const signStart = performance.now();
            const response = await downloadPart({
                id: shortId,
                key: file.objectKey || file.key || file.fileKey,
                partNumber: partIdx + 1,
                partSize: actualPartSize,
                password
            }).unwrap();
            const signEnd = performance.now();

            console.log(
                `download part ${partIdx + 1} sign time: ${(signEnd - signStart).toFixed(1)}ms`
            );

            if (!response?.status || !response?.url) {
                throw new Error(`Failed to get URL for part ${partIdx + 1}`);
            }

            const partResponse = await fetch(response.url, {
                method: response.method || 'GET',
                headers: response.headers || {},
                signal,
                cache: 'no-store'
            });

            if (!partResponse.ok) {
                throw new Error(`Failed to fetch part ${partIdx + 1} from storage`);
            }

            if (!partResponse.body) {
                throw new Error(`Readable stream missing for part ${partIdx + 1}`);
            }

            const reader = partResponse.body.getReader();
            const partChunks = [];

            const fetchStart = performance.now();

            while (true) {
                const { done, value } = await reader.read();
                if (done) break;

                partChunks.push(value);
                downloadedBytes += value.byteLength;
                emitProgress();
            }

            const fetchEnd = performance.now();
            console.log(
                `download part ${partIdx + 1} fetch time: ${(fetchEnd - fetchStart).toFixed(1)}ms`
            );

            chunks[partIdx] = partChunks;
        } catch (err) {
            if (err?.name === 'AbortError') throw err;

            if (retryCount < 3) {
                await new Promise(resolve =>
                    setTimeout(resolve, 300 * Math.pow(2, retryCount))
                );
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

    const finalBlob = new Blob(chunks.flat(), {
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

    return { success: true, method: 'multipart' };
}