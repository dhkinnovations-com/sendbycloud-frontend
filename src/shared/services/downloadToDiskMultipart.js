import { enforceMaxPartCount } from '../utils/transferSpeedTuning';

/**
 * Large-file download: one batch presign (`get-all-download-part-urls`), parallel Range fetches.
 * @param {object} opts
 * @param {string} opts.shortId
 * @param {object} opts.file - needs size, fileName/name, objectKey|key|fileKey
 * @param {string} [opts.password]
 * @param {AbortSignal} [opts.signal]
 * @param {{ chunkSize: number, concurrencyLimit: number }} opts.tuning - from measured speed test + same tiers as upload
 * @param {(args: object) => Promise<{ status?: boolean, parts?: Array<{ partNumber: number, url: string, range: { start: number, end: number } }> }>} opts.getAllDownloadPartUrls - RTK unwrap
 * @param {function} [opts.onProgress]
 */
export async function downloadToDiskMultipart({
    shortId,
    file,
    password,
    onProgress,
    signal,
    tuning,
    getAllDownloadPartUrls
}) {
    const totalSize = file.size || 0;
    const fileName = file.fileName || file.name || 'download';
    const objectKey = file.objectKey || file.key || file.fileKey;

    if (totalSize === 0) {
        throw new Error('File size is 0 or unknown.');
    }

    if (!tuning?.chunkSize || !tuning?.concurrencyLimit) {
        throw new Error('Download tuning (chunkSize, concurrencyLimit) is required.');
    }

    let PART_SIZE = enforceMaxPartCount(totalSize, tuning.chunkSize);
    const CONCURRENCY_LIMIT = tuning.concurrencyLimit;

    const batch = await getAllDownloadPartUrls({
        id: shortId,
        key: objectKey,
        partSize: PART_SIZE,
        totalSize,
        password
    });

    if (!batch?.status || !Array.isArray(batch.parts) || batch.parts.length === 0) {
        throw new Error('Failed to get batch download URLs');
    }

    const numParts = batch.parts.length;
    const chunks = new Array(numParts);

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

    const fetchPartDef = async (def, retryCount = 0) => {
        if (signal?.aborted) {
            const abortErr = new Error('Download aborted');
            abortErr.name = 'AbortError';
            throw abortErr;
        }

        const partIdx = def.partNumber - 1;

        try {
            const fetchOptions = {
                signal,
                headers: {
                    Range: `bytes=${def.range.start}-${def.range.end}`
                }
            };

            const partResponse = await fetch(def.url, fetchOptions);

            if (!partResponse.ok) {
                throw new Error(`Failed to fetch part ${def.partNumber} from storage`);
            }

            if (!partResponse.body) {
                throw new Error(`Readable stream missing for part ${def.partNumber}`);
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

            chunks[partIdx] = partChunks;
        } catch (err) {
            if (err?.name === 'AbortError') throw err;

            if (retryCount < 3) {
                await new Promise((resolve) =>
                    setTimeout(resolve, 300 * Math.pow(2, retryCount))
                );
                return fetchPartDef(def, retryCount + 1);
            }

            throw err;
        }
    };

    const queue = [...batch.parts];

    const worker = async () => {
        while (queue.length > 0 && !signal?.aborted) {
            const def = queue.shift();
            if (!def) return;
            await fetchPartDef(def);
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
