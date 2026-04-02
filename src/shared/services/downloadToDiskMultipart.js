export async function downloadToDiskMultipart({
    shortId,
    file,
    password,
    onProgress,
    signal,
    downloadPart,
    signedParts = null,
    concurrency: externalConcurrency = null,
    partSize: externalPartSize = null
}) {
    const totalSize = file.size || 0;
    const fileName = file.fileName || file.name || 'download';

    if (totalSize === 0) throw new Error('File size is 0 or unknown.');

    const isMobile = typeof window !== 'undefined' ? window.innerWidth < 640 : false;

    const PART_SIZE = externalPartSize || (isMobile ? 8 * 1024 * 1024 : 64 * 1024 * 1024);
    const CONCURRENCY = externalConcurrency || (isMobile ? 4 : 24);
    const numParts = Math.ceil(totalSize / PART_SIZE);

    console.log(`[download] ${(totalSize/1024/1024).toFixed(1)}MB | ${numParts} parts @ ${(PART_SIZE/1024/1024).toFixed(0)}MB | workers=${CONCURRENCY}`);

    // ── FSA: stream directly to disk if supported ──
    let writable = null;
    if (typeof window !== 'undefined' && window.showSaveFilePicker) {
        try {
            const handle = await window.showSaveFilePicker({ suggestedName: fileName });
            writable = await handle.createWritable();
        } catch (err) {
            if (err.name === 'AbortError') throw err;
            console.warn('[download] FSA denied, using Blob fallback');
        }
    }

    const chunks = writable ? null : new Array(numParts);
    let downloadedBytes = 0;
    const startTime = performance.now();
    let lastProgressEmit = 0;
    let emaSpeed = 0;
    let lastEmitBytes = 0;
    let lastEmitTime = performance.now();

    const emitProgress = (force = false) => {
        if (!onProgress) return;
        const now = performance.now();
        if (!force && now - lastProgressEmit < 150) return;
        lastProgressEmit = now;
        const dt = (now - lastEmitTime) / 1000;
        if (dt > 0) {
            const instant = (downloadedBytes - lastEmitBytes) / dt;
            emaSpeed = emaSpeed === 0 ? instant : 0.3 * instant + 0.7 * emaSpeed;
        }
        lastEmitBytes = downloadedBytes;
        lastEmitTime = now;
        onProgress({
            downloadedBytes,
            totalBytes: totalSize,
            progress: Math.min(100, (downloadedBytes / totalSize) * 100),
            speedBytesPerSecond: emaSpeed
        });
    };

    const fetchPart = async (partIdx, retryCount = 0) => {
        if (signal?.aborted) throw Object.assign(new Error('Download aborted'), { name: 'AbortError' });

        const start = partIdx * PART_SIZE;
        const end = Math.min(start + PART_SIZE, totalSize);
        const actualPartSize = end - start;

        try {
            let url, fetchOptions = { signal };

            if (signedParts) {
                // ✅ Batch signed — zero backend round trips per part
                const p = signedParts[partIdx];
                url = p.url;
                fetchOptions.headers = { Range: `bytes=${p.range.start}-${p.range.end}` };
            } else {
                // Per-part signing fallback
                const response = await downloadPart({
                    id: shortId,
                    key: file.objectKey || file.key || file.fileKey,
                    partNumber: partIdx + 1,
                    partSize: actualPartSize,
                    password
                }).unwrap();

                if (!response?.status || !response?.url)
                    throw new Error(`Failed to get URL for part ${partIdx + 1}`);

                url = response.url;
                if (response.range) {
                    fetchOptions.headers = {
                        Range: `bytes=${response.range.start}-${response.range.end}`
                    };
                }
            }

            const partResponse = await fetch(url, fetchOptions);
            if (!partResponse.ok) throw new Error(`HTTP ${partResponse.status} on part ${partIdx + 1}`);

            const reader = partResponse.body.getReader();
            const partChunks = [];
            let partBytes = 0;

            while (true) {
                const { done, value } = await reader.read();
                if (done) break;
                if (writable) {
                    await writable.write({ type: 'write', position: start + partBytes, data: value });
                } else {
                    partChunks.push(value);
                }
                partBytes += value.byteLength;
                downloadedBytes += value.byteLength;
                emitProgress();
            }

            if (!writable) chunks[partIdx] = partChunks;

        } catch (err) {
            if (err?.name === 'AbortError') throw err;
            if (retryCount < 3) {
                await new Promise(r => setTimeout(r, 300 * Math.pow(2, retryCount)));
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

    await Promise.all(Array.from({ length: Math.min(CONCURRENCY, numParts) }, () => worker()));

    if (signal?.aborted) throw Object.assign(new Error('Download aborted'), { name: 'AbortError' });

    emitProgress(true);

    if (writable) {
        await writable.close();
    } else {
        const finalParts = [];
        for (const part of chunks) {
            if (part) finalParts.push(...part);
        }
        const blob = new Blob(finalParts, { type: file.contentType || 'application/octet-stream' });
        const blobUrl = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = blobUrl;
        link.download = fileName;
        link.style.display = 'none';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        setTimeout(() => URL.revokeObjectURL(blobUrl), 1000);
    }

    const elapsed = (performance.now() - startTime) / 1000;
    console.log(`[download] ✓ ${elapsed.toFixed(1)}s | avg ${((totalSize * 8) / (elapsed * 1024 * 1024)).toFixed(0)} Mbps`);

    return { success: true };
}