/**
 * Multipart download utility to fetch files in parallel chunks.
 * Browser-based download, optimized for high throughput.
 */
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

            const effectiveType = connection?.effectiveType;
            const downlinkMbps = connection?.downlink;

            // Browser-network heuristic first
            let heuristicChunk = isMobile ? 2 * 1024 * 1024 : 4 * 1024 * 1024;
            let heuristicConcurrency = isMobile ? 2 : 4;

            if (effectiveType === '4g') {
                heuristicChunk = isMobile ? 3 * 1024 * 1024 : 6 * 1024 * 1024;
                heuristicConcurrency = isMobile ? 3 : 6;
            } else if (effectiveType === '3g') {
                heuristicChunk = 2 * 1024 * 1024;
                heuristicConcurrency = isMobile ? 2 : 3;
            } else if (effectiveType === '2g' || effectiveType === 'slow-2g') {
                heuristicChunk = 1 * 1024 * 1024;
                heuristicConcurrency = 1;
            }

            if (downlinkMbps && downlinkMbps > 20) {
                heuristicChunk = isMobile ? 4 * 1024 * 1024 : 8 * 1024 * 1024;
                heuristicConcurrency = isMobile ? 4 : 8;
            }

            // Use "speed / 5" rule like upload, but based on browser downlink hint if available
            if (downlinkMbps) {
                const speedBps = (downlinkMbps * 1024 * 1024) / 8; // Mbps -> Bps
                const MIN_CHUNK = 1 * 1024 * 1024;
                const MAX_CHUNK = isMobile ? 4 * 1024 * 1024 : 8 * 1024 * 1024;

                const calculatedChunk = speedBps / 5;
                const nextChunkSize = Math.round(
                    clamp(calculatedChunk, MIN_CHUNK, MAX_CHUNK)
                );

                let nextLimit;
                if (speedBps < 2 * 1024 * 1024) nextLimit = isMobile ? 2 : 3;
                else if (speedBps < 5 * 1024 * 1024) nextLimit = isMobile ? 3 : 4;
                else if (speedBps < 10 * 1024 * 1024) nextLimit = isMobile ? 3 : 6;
                else nextLimit = isMobile ? 4 : 8;

                return {
                    speedBps,
                    chunkSize: nextChunkSize,
                    concurrencyLimit: nextLimit
                };
            }

            return {
                speedBps: null,
                chunkSize: heuristicChunk,
                concurrencyLimit: heuristicConcurrency
            };
        } catch {
            return {
                speedBps: null,
                chunkSize: isMobile ? 2 * 1024 * 1024 : 4 * 1024 * 1024,
                concurrencyLimit: isMobile ? 2 : 4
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

    const emitProgress = () => {
        if (!onProgress) return;

        const now = performance.now();
        if (now - lastProgressEmit < 150 && downloadedBytes < totalSize) return;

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

            const fetchOptions = { signal };

            if (response.range) {
                fetchOptions.headers = {
                    Range: `bytes=${response.range.start}-${response.range.end}`
                };
            }

            const partResponse = await fetch(response.url, fetchOptions);

            if (!partResponse.ok) {
                throw new Error(`Failed to fetch part ${partIdx + 1} from storage`);
            }

            if (!partResponse.body) {
                throw new Error(`Readable stream missing for part ${partIdx + 1}`);
            }

            // Stream this part so progress moves smoothly and speed is accurate
            const reader = partResponse.body.getReader();
            const partChunks = [];

            while (true) {
                const { done, value } = await reader.read();
                if (done) break;

                partChunks.push(value);
                downloadedBytes += value.byteLength;
                emitProgress();
            }

            chunks[partIdx] = new Blob(partChunks, {
                type: file.contentType || 'application/octet-stream'
            });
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

    emitProgress();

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

    setTimeout(() => URL.revokeObjectURL(blobUrl), 1000);

    return { success: true, method: 'multipart' };
}