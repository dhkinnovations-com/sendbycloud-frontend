// Optimized downloadToDiskMultipart - March 2026 version
// Hardened with timeouts and detailed logging to prevent stalling and improve visibility.

export async function downloadToDiskMultipart({
    shortId, file, password, onProgress, signal
}) {
    const totalSize = file.size || 0;
    if (totalSize === 0) throw new Error('File size is 0');

    const fileName = file.fileName || file.name || 'download.bin';
    const isMobile = typeof window !== 'undefined' ? window.innerWidth < 640 : false;
    const WORKER_URL = 'https://sbc-download-proxy.haripandit.workers.dev';

    // ── Pre-Download Validation ──
    const fileKey = file.objectKey || file.key || file.fileKey;
    if (!fileKey) {
        console.error('[DL:ERROR] Missing file key in metadata:', file);
        throw new Error('Download failed: Missing file key. Please try again or re-upload.');
    }

    // ── Configuration ──
    const PART_SIZE = isMobile ? 4 * 1024 * 1024 : 6 * 1024 * 1024;
    const CONCURRENCY_LIMIT = isMobile ? 4 : 24;
    const numParts = Math.ceil(totalSize / PART_SIZE);

    console.log(`[DL:START] "${fileName}" — ${(totalSize / 1048576).toFixed(1)}MB, ${numParts} parts, concurrency=${CONCURRENCY_LIMIT}`);

    function createSpeedTracker() {
        const samples = [];
        return function getSpeed(bytes) {
            const now = performance.now();
            samples.push({ time: now, bytes });
            while (samples.length > 2 && now - samples[0].time > 3000) samples.shift();
            if (samples.length < 2) return 0;
            const dt = (samples[samples.length - 1].time - samples[0].time) / 1000;
            return dt > 0 ? (samples[samples.length - 1].bytes - samples[0].bytes) / dt : 0;
        };
    }

    // ── Warm up Worker before showing save dialog ──
    // This prevents "getting stuck" on the first download after an upload due to Cloudflare Worker cold start.
    const warmupUrl = `${WORKER_URL}?key=${encodeURIComponent(fileKey)}&start=0&end=0`;
    fetch(warmupUrl).catch(() => { }); // fire and forget — just wake the Worker up
    
    // Small delay to let Worker wake
    await new Promise(r => setTimeout(r, 800));

    let writable = null;
    const canStream = typeof window !== 'undefined' && !!window.showSaveFilePicker;

    if (canStream) {
        try {
            console.log('[DL:UI] Awaiting user file selection...');
            const handle = await window.showSaveFilePicker({ suggestedName: fileName });
            writable = await handle.createWritable();
            console.log('[DL:FS] Writable handle opened, streaming to disk');
        } catch (e) {
            if (e.name === 'AbortError') throw e;
            console.warn('[DL:FS] showSaveFilePicker failed or was cancelled, using RAM fallback');
        }
    } else {
        console.warn('[DL:FS] showSaveFilePicker not supported');
    }

    const chunks = writable ? null : new Array(numParts);
    let downloadedBytes = 0;
    let lastEmit = 0;
    const getSpeed = createSpeedTracker();

    const emitProgress = (force = false) => {
        if (!onProgress) return;
        const now = performance.now();
        if (!force && lastEmit !== 0 && now - lastEmit < 50) return;
        lastEmit = now;
        onProgress({
            downloadedBytes,
            totalBytes: totalSize,
            progress: Math.min(100, (downloadedBytes / totalSize) * 100),
            speedBytesPerSecond: getSpeed(downloadedBytes),
        });
    };

    // ── Fetch one part with timeouts ──
    const fetchPart = async (partIdx, retryCount = 0) => {
        if (signal?.aborted) throw Object.assign(new Error('Aborted'), { name: 'AbortError' });

        const start = partIdx * PART_SIZE;
        const end = Math.min(start + PART_SIZE, totalSize) - 1;
        const url = `${WORKER_URL}?key=${encodeURIComponent(fileKey)}&start=${start}&end=${end}`;

        try {
            // Initial fetch timeout (30 seconds)
            const controller = new AbortController();
            const combinedSignal = signal ? 
                AbortSignal.any([signal, controller.signal, AbortSignal.timeout(30000)]) : 
                AbortSignal.timeout(30000);

            const response = await fetch(url, { signal: combinedSignal });
            if (!response.ok) throw new Error(`HTTP ${response.status}`);

            const reader = response.body.getReader();
            const partBuffers = [];
            let partBytesReceived = 0;

            while (true) {
                // Individual chunk timeout (20 seconds) - prevents hanging on slow streams
                const readTimeout = setTimeout(() => controller.abort('Read Timeout'), 20000);

                try {
                    const { done, value } = await reader.read();
                    clearTimeout(readTimeout);
                    if (done) break;

                    partBuffers.push(value);
                    partBytesReceived += value.byteLength;
                    downloadedBytes += value.byteLength;
                    emitProgress();
                } catch (readErr) {
                    clearTimeout(readTimeout);
                    throw readErr;
                }
            }

            const buffer = new Uint8Array(partBytesReceived);
            let offset = 0;
            for (const chunk of partBuffers) {
                buffer.set(chunk, offset);
                offset += chunk.byteLength;
            }

            return { partIdx, buffer: buffer.buffer };

        } catch (err) {
            if (err.name === 'AbortError' || signal?.aborted) throw err;
            
            console.warn(`[DL:RETRY] Part ${partIdx + 1} attempt ${retryCount + 1} failed: ${err.message || err}`);
            
            if (retryCount < 3) {
                const backoff = 500 * Math.pow(2, retryCount);
                await new Promise(r => setTimeout(r, backoff));
                return fetchPart(partIdx, retryCount + 1);
            }
            console.error(`[DL:FATAL] Part ${partIdx + 1} failed after max retries.`);
            throw err;
        }
    };

    // ── Producer-Consumer queues ──
    const fetchQueue = Array.from({ length: numParts }, (_, i) => i);
    const writeQueue = []; 
    let fetchDone = false;
    let writeError = null;
    let partsCompleted = 0;

    const writeLoop = async () => {
        console.log('[DL:WRITER] Started');
        while (true) {
            if (writeQueue.length > 0) {
                const { partIdx, buffer } = writeQueue.shift();
                try {
                    if (writable) {
                        await writable.write({
                            type: 'write',
                            position: partIdx * PART_SIZE,
                            data: buffer
                        });
                    } else {
                        chunks[partIdx] = buffer;
                    }
                    partsCompleted++;
                    emitProgress(true);
                } catch (err) {
                    console.error('[DL:WRITER] Disk write error:', err);
                    writeError = err;
                    return; // Terminate loop on error
                }
            } else if (fetchDone) {
                console.log('[DL:WRITER] Finished');
                break;
            } else {
                await new Promise(r => setTimeout(r, 10));
            }
        }
    };

    const fetcher = async (id) => {
        while (fetchQueue.length > 0 && !signal?.aborted && !writeError) {
            const partIdx = fetchQueue.shift();
            if (partIdx === undefined) break;
            
            try {
                const result = await fetchPart(partIdx);
                writeQueue.push(result);
            } catch (err) {
                if (err.name === 'AbortError') break;
                writeError = err; // Propagate error to terminate other workers
                throw err;
            }
        }
    };

    const writePromise = writeLoop();
    
    try {
        await Promise.all(
            Array.from({ length: Math.min(CONCURRENCY_LIMIT, numParts) }, (_, i) => fetcher(i))
        );
    } catch (err) {
        console.error('[DL:ERROR] Parallel fetcher failed:', err);
        // Ensure writeError is set so other loops stop
        if (!writeError) writeError = err; 
    } finally {
        fetchDone = true;
    }
    
    // Wait for the write loop to finish flushing what was fetched before error (or successful completion)
    await writePromise;

    if (writeError) throw writeError;

    if (signal?.aborted) {
        console.log('[DL:ABORT] Download cancelled by signal');
        if (writable) await writable.abort().catch(() => { });
        throw Object.assign(new Error('Aborted'), { name: 'AbortError' });
    }

    emitProgress(true);
    console.log(`[DL:FINISH] Success. Method: ${writable ? 'stream-to-disk' : 'blob-fallback'}`);

    if (writable) {
        await writable.close();
        return { success: true, method: 'stream-to-disk' };
    }

    const missing = chunks.reduce((acc, c, i) => { if (!c) acc.push(i + 1); return acc; }, []);
    if (missing.length > 0) {
        console.error(`[DL:ERROR] Missing parts detected: ${missing.join(', ')}`);
        throw new Error(`Missing parts: ${missing.join(', ')}`);
    }

    const finalBlob = new Blob(chunks, { type: file.contentType || 'application/octet-stream' });
    const blobUrl = URL.createObjectURL(finalBlob);
    const link = document.createElement('a');
    link.href = blobUrl;
    link.download = fileName;
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(blobUrl), 5000);

    return { success: true, method: 'blob-fallback' };
}