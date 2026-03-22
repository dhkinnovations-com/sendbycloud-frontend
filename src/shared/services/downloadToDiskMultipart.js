// Download to disk in parts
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

    const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

    const measureDownloadSpeed = async () => {
        try {
            const connection =
                navigator?.connection ||
                navigator?.mozConnection ||
                navigator?.webkitConnection;

            const downlinkMbps = connection?.downlink || null;

            const MIN_CHUNK = isMobile ? 2 * 1024 * 1024 : 8 * 1024 * 1024;
            const MAX_CHUNK = isMobile ? 4 * 1024 * 1024 : 32 * 1024 * 1024;

            const HIGH_SPEED_THRESHOLD = 50 * 1024 * 1024; // ~400 Mbps
            const VERY_HIGH_SPEED_THRESHOLD = 90 * 1024 * 1024; // ~720 Mbps

            let nextChunkSize;
            let nextLimit;

            if (isMobile) {
                nextChunkSize = 3 * 1024 * 1024;
                nextLimit = 3;
            } else {
                nextChunkSize = 16 * 1024 * 1024;
                nextLimit = 10;

                if (downlinkMbps) {
                    const speedBps = (downlinkMbps * 1024 * 1024) / 8;
                    const calculatedChunk = speedBps / 5;

                    if (speedBps >= VERY_HIGH_SPEED_THRESHOLD) {
                        nextChunkSize = Math.round(
                            clamp(speedBps / 3.5, MIN_CHUNK, MAX_CHUNK)
                        );
                        nextLimit = 14;
                    } else if (speedBps >= HIGH_SPEED_THRESHOLD) {
                        nextChunkSize = Math.round(
                            clamp(speedBps / 4, MIN_CHUNK, MAX_CHUNK)
                        );
                        nextLimit = 12;
                    } else {
                        nextChunkSize = Math.round(
                            clamp(calculatedChunk, MIN_CHUNK, MAX_CHUNK)
                        );

                        if (speedBps < 5 * 1024 * 1024) nextLimit = 4;
                        else if (speedBps < 10 * 1024 * 1024) nextLimit = 6;
                        else if (speedBps < 25 * 1024 * 1024) nextLimit = 8;
                        else nextLimit = 10;
                    }

                    return {
                        speedBps,
                        chunkSize: nextChunkSize,
                        concurrencyLimit: nextLimit
                    };
                }
            }

            return {
                speedBps: downlinkMbps ? (downlinkMbps * 1024 * 1024) / 8 : null,
                chunkSize: nextChunkSize,
                concurrencyLimit: nextLimit
            };
        } catch {
            return {
                speedBps: null,
                chunkSize: isMobile ? 3 * 1024 * 1024 : 16 * 1024 * 1024,
                concurrencyLimit: isMobile ? 3 : 10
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

            const fetchOptions = { signal };

            if (response.range) {
                fetchOptions.headers = {
                    Range: `bytes=${response.range.start}-${response.range.end}`
                };
            }

            const fetchStart = performance.now();
            const partResponse = await fetch(response.url, fetchOptions);

            if (!partResponse.ok) {
                throw new Error(`Failed to fetch part ${partIdx + 1} from storage`);
            }

            if (!partResponse.body) {
                throw new Error(`Readable stream missing for part ${partIdx + 1}`);
            }

            const reader = partResponse.body.getReader();
            const partChunks = [];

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
                await new Promise((resolve) =>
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

    const finalParts = [];
    for (const part of chunks) {
        if (part) {
            finalParts.push(...part);
        }
    }

    const finalBlob = new Blob(finalParts, {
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