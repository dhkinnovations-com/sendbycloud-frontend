export async function downloadToDiskMultipart({
    shortId,
    file,
    password,
    onProgress,
    signal,
    downloadPart,
    signedParts = null
}) {
    const totalSize = file.size || 0;
    const fileName = file.fileName || file.name || 'download';

    if (totalSize === 0) throw new Error('File size is 0 or unknown.');

    const isMobile = typeof window !== 'undefined' ? window.innerWidth < 640 : false;
    const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

    // ── Speed detection via navigator.connection (no wasted bytes) ──
    const measureDownloadSpeed = () => {
        try {
            const connection = navigator?.connection || navigator?.mozConnection || navigator?.webkitConnection;
            const downlinkMbps = connection?.downlink || null;

            const MIN_CHUNK = isMobile ? 4 * 1024 * 1024 : 8 * 1024 * 1024;
            const MAX_CHUNK = isMobile ? 16 * 1024 * 1024 : 32 * 1024 * 1024;

            if (isMobile) {
                return { chunkSize: 8 * 1024 * 1024, concurrencyLimit: 6 };
            }

            if (downlinkMbps) {
                const speedBps = (downlinkMbps * 1024 * 1024) / 8;
                const speedMbps = downlinkMbps;

                let chunkSize = Math.round(clamp(speedBps * 0.3, MIN_CHUNK, MAX_CHUNK));
                let concurrencyLimit;

                if (speedMbps < 20)       concurrencyLimit = 4;
                else if (speedMbps < 50)  concurrencyLimit = 8;
                else if (speedMbps < 100) concurrencyLimit = 12;
                else if (speedMbps < 200) concurrencyLimit = 18;
                else if (speedMbps < 400) concurrencyLimit = 24;
                else if (speedMbps < 600) concurrencyLimit = 32;
                else                      concurrencyLimit = 40;

                console.log(`[download] navigator.connection: ${speedMbps}Mbps → chunk=${(chunkSize/1024/1024).toFixed(0)}MB workers=${concurrencyLimit}`);
                return { chunkSize, concurrencyLimit };
            }

            // No connection API — use high defaults
            return { chunkSize: 16 * 1024 * 1024, concurrencyLimit: 24 };

        } catch {
            return { chunkSize: 16 * 1024 * 1024, concurrencyLimit: 24 };
        }
    };

    const adaptive = measureDownloadSpeed();

    // If signedParts provided, use their part size — otherwise use measured
    const PART_SIZE = signedParts
        ? (signedParts[0].range.end - signedParts[0].range.start + 1)
        : adaptive.chunkSize;
    const CONCURRENCY_LIMIT = adaptive.concurrencyLimit;
    const numParts = Math.ceil(totalSize / PART_SIZE);

    console.log(`[download] ${(totalSize/1024/1024).toFixed(1)}MB | ${numParts} parts @ ${(PART_SIZE/1024/1024).toFixed(0)}MB | workers=${CONCURRENCY_LIMIT} | presigned=${!!signedParts}`);

    // ── File System Access API — stream directly to disk (Chrome/Edge) ──
    // This removes the memory bottleneck. Each chunk is written at its exact
    // byte offset, so all 48 workers write concurrently without blocking.
    let writable = null;
    if (typeof window !== 'undefined' && window.showSaveFilePicker) {
        try {
            const handle = await window.showSaveFilePicker({ suggestedName: fileName });
            writable = await handle.createWritable();
            console.log('[download] FSA writable opened — streaming direct to disk');
        } catch (err) {
            if (err.name === 'AbortError') throw err;
            console.warn('[download] FSA unavailable, falling back to Blob');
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
            emaSpeed = emaSpeed === 0 ? instant : 0.15 * instant + 0.85 * emaSpeed;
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
        if (signal?.aborted) {
            const e = new Error('Download aborted');
            e.name = 'AbortError';
            throw e;
        }

        const start = partIdx * PART_SIZE;
        const end = Math.min(start + PART_SIZE, totalSize);
        const actualPartSize = end - start;

        try {
            let url, fetchOptions = { signal };

            if (signedParts) {
                // ✅ Pre-signed — zero backend round trip
                const p = signedParts[partIdx];
                url = p.url;
                fetchOptions.headers = {
                    Range: `bytes=${p.range.start}-${p.range.end}`
                };
            } else {
                // Fallback — per-part signing
                const signStart = performance.now();
                const response = await downloadPart({
                    id: shortId,
                    key: file.objectKey || file.key || file.fileKey,
                    partNumber: partIdx + 1,
                    partSize: actualPartSize,
                    password
                }).unwrap();
                console.log(`[sign] part ${partIdx + 1}: ${(performance.now() - signStart).toFixed(0)}ms`);

                if (!response?.status || !response?.url)
                    throw new Error(`Failed to get URL for part ${partIdx + 1}`);

                url = response.url;
                if (response.range) {
                    fetchOptions.headers = {
                        Range: `bytes=${response.range.start}-${response.range.end}`
                    };
                }
            }

            const fetchStart = performance.now();
            const partResponse = await fetch(url, fetchOptions);

            if (!partResponse.ok)
                throw new Error(`HTTP ${partResponse.status} on part ${partIdx + 1}`);

            const reader = partResponse.body.getReader();
            let partBytes = 0;

            if (writable) {
                // ✅ Write directly to disk at the correct byte offset
                // Multiple workers write concurrently — no memory pressure
                while (true) {
                    const { done, value } = await reader.read();
                    if (done) break;
                    await writable.write({ type: 'write', position: start + partBytes, data: value });
                    partBytes += value.byteLength;
                    downloadedBytes += value.byteLength;
                    emitProgress();
                }
            } else {
                // Fallback: buffer in memory for Blob assembly
                const partChunks = [];
                while (true) {
                    const { done, value } = await reader.read();
                    if (done) break;
                    partChunks.push(value);
                    partBytes += value.byteLength;
                    downloadedBytes += value.byteLength;
                    emitProgress();
                }
                chunks[partIdx] = partChunks;
            }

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

    await Promise.all(
        Array.from({ length: Math.min(CONCURRENCY_LIMIT, numParts) }, () => worker())
    );

    if (signal?.aborted) {
        const e = new Error('Download aborted');
        e.name = 'AbortError';
        throw e;
    }

    emitProgress(true);

    // ── Finalize ──
    if (writable) {
        await writable.close();
        console.log('[download] FSA stream closed — file saved to disk');
    } else {
        const finalParts = [];
        for (const part of chunks) {
            if (part) finalParts.push(...part);
        }
        const blob = new Blob(finalParts, {
            type: file.contentType || 'application/octet-stream'
        });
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
    console.log(`[download] ✓ Done in ${elapsed.toFixed(1)}s | avg ${((totalSize * 8) / (elapsed * 1024 * 1024)).toFixed(0)} Mbps | method=${writable ? 'FSA' : 'Blob'}`);

    return { success: true, method: writable ? 'fsa' : 'blob' };
}