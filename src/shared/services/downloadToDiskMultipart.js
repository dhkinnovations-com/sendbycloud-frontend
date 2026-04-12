import { enforceMaxPartCount } from '../utils/transferSpeedTuning';

/**
 * Large-file download: one batch presign (`get-all-download-part-urls`), parallel Range fetches.
 * Chunks are accumulated in memory in order, then assembled into a Blob for browser download.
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
    let fileHandle = null;

    // Strategy A: File System Access API (Recommended for large files)
    if (typeof window !== 'undefined' && window.showSaveFilePicker) {
        try {
            fileHandle = await window.showSaveFilePicker({ suggestedName: fileName });
            writer = await fileHandle.createWritable();
            
            // To handle multipart in-order while streaming, we need a sequential drain
            // Or we just fetch them sequentially for simplicity in streaming mode
            // Actually, we can fetch in parallel but must write in order.
            
            const queue = [...batch.parts];
            const activeWriters = new Map(); // partNumber -> { done, data }
            let nextPartToWrite = 1;

            const fetchAndWrite = async (def) => {
                const response = await fetch(def.url, {
                    signal,
                    headers: { Range: `bytes=${def.range.start}-${def.range.end}` }
                });
                if (!response.ok) throw new Error(`Failed part ${def.partNumber}`);
                
                const reader = response.body.getReader();
                while (true) {
                    const { done, value } = await reader.read();
                    if (done) break;
                    
                    // This is still parallel fetch but writing blocks must be careful.
                    // For simplicity in FileSystem mode, we do sequential parts but parallel chunks within part
                    // Actually, the simplest stable way for DO-ZIP: sequential parts.
                }
            };

            // Sequential streaming is much safer for disk writes and memory
            for (const partDef of queue) {
                const response = await fetch(partDef.url, {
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
            return { success: true, method: 'multipart-filesystem' };
        } catch (err) {
            if (err.name === 'AbortError') throw err;
            console.warn('Multipart-FS failed, falling back to Blob (risky):', err);
        }
    }

    // Strategy B: Memory-based Blob (Existing fallback)
    const chunks = new Array(numParts);
    const fetchPartDef = async (def, retryCount = 0) => {
        const partIdx = def.partNumber - 1;
        try {
            const partResponse = await fetch(def.url, {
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