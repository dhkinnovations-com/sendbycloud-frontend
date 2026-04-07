import { enforceMaxPartCount } from '../utils/transferSpeedTuning';
import { createWriteStream } from 'streamsaver';

/**
 * Large-file download: one batch presign (`get-all-download-part-urls`), parallel Range fetches.
 * Parts are streamed directly to disk in order via StreamSaver — no in-memory Blob assembly.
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

    if (totalSize === 0) throw new Error('File size is 0 or unknown.');
    if (!tuning?.chunkSize || !tuning?.concurrencyLimit) {
        throw new Error('Download tuning (chunkSize, concurrencyLimit) is required.');
    }

    const PART_SIZE = enforceMaxPartCount(totalSize, tuning.chunkSize);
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

    // StreamSaver writer — bytes go straight to disk
    const fileStream = createWriteStream(fileName, { size: totalSize });
    const writer = fileStream.getWriter();

    let downloadedBytes = 0;
    const startTime = performance.now();
    let lastProgressEmit = 0;

    const emitProgress = (force = false) => {
        if (!onProgress) return;
        const now = performance.now();
        if (!force && now - lastProgressEmit < 150 && downloadedBytes < totalSize) return;
        lastProgressEmit = now;
        const elapsed = (now - startTime) / 1000;
        onProgress({
            downloadedBytes,
            totalBytes: totalSize,
            progress: Math.min(100, (downloadedBytes / totalSize) * 100),
            speedBytesPerSecond: elapsed > 0 ? downloadedBytes / elapsed : 0
        });
    };

    // Fetch a part and hold its chunks in memory temporarily (only one part at a time per worker)
    const fetchPartChunks = async (def, retryCount = 0) => {
        if (signal?.aborted) {
            const err = new Error('Download aborted');
            err.name = 'AbortError';
            throw err;
        }

        try {
            const partResponse = await fetch(def.url, {
                signal,
                headers: { Range: `bytes=${def.range.start}-${def.range.end}` }
            });

            if (!partResponse.ok) throw new Error(`Failed to fetch part ${def.partNumber}: ${partResponse.status}`);
            if (!partResponse.body) throw new Error(`No body for part ${def.partNumber}`);

            const reader = partResponse.body.getReader();
            const partChunks = [];

            while (true) {
                const { done, value } = await reader.read();
                if (done) break;
                partChunks.push(value);
                downloadedBytes += value.byteLength;
                emitProgress();
            }

            return partChunks;
        } catch (err) {
            if (err?.name === 'AbortError') throw err;
            if (retryCount < 3) {
                await new Promise(r => setTimeout(r, 300 * Math.pow(2, retryCount)));
                return fetchPartChunks(def, retryCount + 1);
            }
            throw err;
        }
    };

    try {
        // Parts must be written to disk IN ORDER — parallel fetch, sequential write.
        // Strategy: fetch up to CONCURRENCY_LIMIT parts ahead, but write them
        // to StreamSaver strictly in part order so the file is assembled correctly.

        const partResults = new Map(); // partNumber → chunks (buffer for out-of-order arrivals)
        let nextPartToWrite = 1;       // cursor: which part we're waiting to write next
        const inFlight = new Map();    // partNumber → Promise<chunks>

        const sortedParts = [...batch.parts].sort((a, b) => a.partNumber - b.partNumber);
        let fetchIdx = 0;

        const writePendingInOrder = async () => {
            // Flush all consecutive completed parts to disk
            while (partResults.has(nextPartToWrite)) {
                const chunks = partResults.get(nextPartToWrite);
                partResults.delete(nextPartToWrite);
                for (const chunk of chunks) {
                    await writer.write(chunk);
                }
                nextPartToWrite++;
            }
        };

        while (fetchIdx < numParts || inFlight.size > 0) {
            if (signal?.aborted) {
                const err = new Error('Download aborted');
                err.name = 'AbortError';
                throw err;
            }

            // Fill up to CONCURRENCY_LIMIT in-flight fetches
            while (fetchIdx < numParts && inFlight.size < CONCURRENCY_LIMIT) {
                const def = sortedParts[fetchIdx++];
                const promise = fetchPartChunks(def).then(chunks => {
                    partResults.set(def.partNumber, chunks);
                    inFlight.delete(def.partNumber);
                    return def.partNumber;
                });
                inFlight.set(def.partNumber, promise);
            }

            // Wait for any one in-flight fetch to complete
            await Promise.race(inFlight.values());

            // Write all consecutive completed parts to disk
            await writePendingInOrder();
        }

        // Final flush (should be empty, but safety net)
        await writePendingInOrder();

        await writer.close();
        emitProgress(true);

        return { success: true, method: 'multipart-stream' };

    } catch (error) {
        writer.abort();
        if (error?.name === 'AbortError') {
            console.log('downloadToDiskMultipart: Cancelled.');
            throw error;
        }
        console.error('downloadToDiskMultipart: Error:', error);
        throw error;
    }
}