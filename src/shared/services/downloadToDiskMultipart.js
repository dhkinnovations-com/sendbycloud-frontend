import { enforceMaxPartCount } from '../utils/transferSpeedTuning';
import streamSaver from 'streamsaver';
import { SafeUrlError, logBlockedUrl, resolveDownloadNavigateUrl } from '../utils/safeUrlPolicy';

// Self-host the MITM to prevent Brave Browser from blocking 3rd-party Service Workers
streamSaver.mitm = '/mitm.html';

/**
 * Large-file download: one batch presign (`get-all-download-part-urls`), parallel Range fetches.
 * Chunks are accumulated in memory in order, then assembled into a Blob for browser download.
 */
export async function downloadToDiskMultipart({
    shortId,
    file,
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
    });

    if (!batch?.status || !Array.isArray(batch.parts) || batch.parts.length === 0) {
        throw new Error('Failed to get batch download URLs');
    }

    const numParts = batch.parts.length;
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

    let writer = null;

    // Strategy A: StreamSaver (Avoids save file picker, streams directly to disk)
    if (typeof window !== 'undefined') {
        try {
            const fileStream = streamSaver.createWriteStream(fileName);
            writer = fileStream.getWriter();

            const queue = [...batch.parts];

            // Sequential streaming is much safer for disk writes and memory
            for (const partDef of queue) {
                const partUrl = resolveDownloadNavigateUrl(partDef.url);
                if (!partUrl) {
                    logBlockedUrl('multipart-part', partDef.url);
                    throw new SafeUrlError('Part download URL is not allowed');
                }
                const response = await fetch(partUrl, {
                    signal,
                    headers: { Range: `bytes=${partDef.range.start}-${partDef.range.end}` }
                });
                const reader = response.body.getReader();
                while (true) {
                    const { done, value } = await reader.read();
                    if (done) break;
                    await writer.write(value);
                    downloadedBytes += value.byteLength;
                    emitProgress();
                }
            }

            await writer.close();
            return { success: true, method: 'multipart-streamsaver' };
        } catch (err) {
            if (err.name === 'AbortError') throw err;
            console.warn('Multipart StreamSaver failed, falling back to Blob (risky):', err);
        }
    }

    // Strategy B: Memory-based Blob (Existing fallback)
    const chunks = new Array(numParts);
    const fetchPartDef = async (def, retryCount = 0) => {
        const partIdx = def.partNumber - 1;
        try {
            const partUrl = resolveDownloadNavigateUrl(def.url);
            if (!partUrl) {
                logBlockedUrl('multipart-part-blob', def.url);
                throw new SafeUrlError('Part download URL is not allowed');
            }
            const partResponse = await fetch(partUrl, {
                signal,
                headers: { Range: `bytes=${def.range.start}-${def.range.end}` }
            });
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
            if (retryCount < 3) return fetchPartDef(def, retryCount + 1);
            throw err;
        }
    };

    const queue = [...batch.parts];
    const workers = Array.from({ length: CONCURRENCY_LIMIT }, async () => {
        while (queue.length > 0 && !signal?.aborted) {
            const def = queue.shift();
            if (def) await fetchPartDef(def);
        }
    });
    await Promise.all(workers);

    const finalParts = chunks.flat(2);
    const finalBlob = new Blob(finalParts, { type: file.contentType || 'application/octet-stream' });
    const blobUrl = URL.createObjectURL(finalBlob);
    const link = document.createElement('a');
    link.href = blobUrl;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(blobUrl), 1000);

    return { success: true, method: 'multipart-blob' };
}