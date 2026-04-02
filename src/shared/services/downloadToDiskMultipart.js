export async function downloadToDiskMultipart({
    shortId,
    file,
    password,
    onProgress,
    signal,
    downloadPart,
    // new version params (optional, for backwards compat)
    signedParts = null,
    firstChunkData = null,
    concurrency: externalConcurrency = null,
    partSize: externalPartSize = null
}) {
    const totalSize = file.size || 0;
    const fileName = file.fileName || file.name || 'download';

    if (totalSize === 0) throw new Error('File size is 0 or unknown.');

    const isMobile = typeof window !== 'undefined' ? window.innerWidth < 640 : false;

    // ── Real speed test against R2 directly (not navigator.connection) ──
    let PART_SIZE = externalPartSize || (isMobile ? 8 * 1024 * 1024 : 64 * 1024 * 1024);
    let CONCURRENCY = externalConcurrency || (isMobile ? 4 : 24);

    if (!externalPartSize && !externalConcurrency && file.url) {
        try {
            const TEST = Math.min(4 * 1024 * 1024, totalSize);
            const testStart = performance.now();

            const testRes = await fetch(file.url, {
                headers: { Range: `bytes=0-${TEST - 1}` },
                signal
            });

            if (testRes.ok || testRes.status === 206) {
                const chunks = [];
                const reader = testRes.body.getReader();
                let received = 0;

                while (true) {
                    const { done, value } = await reader.read();
                    if (done) break;
                    chunks.push(value);
                    received += value.byteLength;
                }

                const speedBps = received / ((performance.now() - testStart) / 1000);
                const speedMbps = (speedBps * 8) / (1024 * 1024);

                // 64MB chunks — the sweet spot you found before
                const MIN = isMobile ? 4 * 1024 * 1024 : 32 * 1024 * 1024;
                const MAX = isMobile ? 16 * 1024 * 1024 : 64 * 1024 * 1024;
                PART_SIZE = Math.round(Math.min(MAX, Math.max(MIN, speedBps / 8)));

                // Concurrency scaled to real speed
                if (speedMbps < 50)        CONCURRENCY = isMobile ? 3 : 8;
                else if (speedMbps < 100)  CONCURRENCY = isMobile ? 4 : 12;
                else if (speedMbps < 200)  CONCURRENCY = isMobile ? 5 : 16;
                else if (speedMbps < 400)  CONCURRENCY = isMobile ? 6 : 20;
                else if (speedMbps < 600)  CONCURRENCY = isMobile ? 7 : 24;
                else                        CONCURRENCY = isMobile ? 8 : 32;

                // Reuse the test bytes as first chunk
                if (!firstChunkData) firstChunkData = chunks;

                console.log(`[speedtest] ${speedMbps.toFixed(0)}Mbps → chunk=${(PART_SIZE/1024/1024).toFixed(0)}MB workers=${CONCURRENCY}`);
            }
        } catch (e) {
            console.warn('[speedtest] failed, using defaults:', e.message);
        }
    }

    const numParts = Math.ceil(totalSize / PART_SIZE);

    console.log(`[download] ${(totalSize/1024/1024).toFixed(1)}MB | ${numParts} parts @ ${(PART_SIZE/1024/1024).toFixed(0)}MB | workers=${CONCURRENCY}`);

    // ── FSA setup ──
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

    // ── Write pre-fetched first chunk ──
    if (firstChunkData?.length > 0) {
        let pos = 0;
        for (const chunk of firstChunkData) {
            if (writable) {
                await writable.write({ type: 'write', position: pos, data: chunk });
            }
            pos += chunk.byteLength;
            downloadedBytes += chunk.byteLength;
        }
        if (!writable) chunks[0] = firstChunkData;
    }

    const emitProgress = (force = false) => {
        if (!onProgress) return;
        const now = performance.now();
        if (!force && now - lastProgressEmit < 150) return;
        lastProgressEmit = now;

        const dt = (now - lastEmitTime) / 1000;
        if (dt > 0) {
            const instant = (downloadedBytes - lastEmitBytes) / dt;
            // 0.3/0.7 — more responsive than old 0.15/0.85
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
                // Batch signed — no backend round trip per part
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

    const startIdx = firstChunkData ? 1 : 0;
    const queue = Array.from({ length: numParts - startIdx }, (_, i) => i + startIdx);

    const worker = async () => {
        while (queue.length > 0 && !signal?.aborted) {
            const partIdx = queue.shift();
            if (typeof partIdx !== 'number') return;
            await fetchPart(partIdx);
        }
    };

    await Promise.all(
        Array.from({ length: Math.min(CONCURRENCY, queue.length || 1) }, () => worker())
    );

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