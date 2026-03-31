// Optimized downloadToDiskMultipart - March 2026 version
// Optimized for maximum throughput (target 700 Mbps+) using separate fetch/write queues.

export async function downloadToDiskMultipart({
    shortId, file, password, onProgress, signal
}) {
    const totalSize = file.size || 0;
    if (totalSize === 0) throw new Error('File size is 0');

    const fileName = file.fileName || file.name || 'download.bin';
    const isMobile = typeof window !== 'undefined' ? window.innerWidth < 640 : false;
    const WORKER_URL = 'https://sbc-download-proxy.haripandit.workers.dev';

    // ── High-speed Configuration ──
    const PART_SIZE = isMobile ? 4 * 1024 * 1024 : 6 * 1024 * 1024;
    const CONCURRENCY_LIMIT = isMobile ? 4 : 24;

    const numParts = Math.ceil(totalSize / PART_SIZE);

    console.log(`[DL] ${fileName} — ${(totalSize / 1024 / 1024).toFixed(1)}MB, ${numParts} parts × ${PART_SIZE / 1024 / 1024}MB, concurrency=${CONCURRENCY_LIMIT}`);

    // ── Speed tracker ──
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

    // ── Open file handle BEFORE download ──
    let writable = null;
    const canStream = typeof window !== 'undefined' && !!window.showSaveFilePicker;

    if (canStream) {
        try {
            const handle = await window.showSaveFilePicker({ suggestedName: fileName });
            writable = await handle.createWritable();
            console.log('✅ Streaming directly to disk');
        } catch (e) {
            if (e.name === 'AbortError') throw e;
            console.warn('⚠️ RAM fallback — browser may throttle');
        }
    } else {
        console.warn('⚠️ RAM fallback — showSaveFilePicker not supported');
    }

    const chunks = writable ? null : new Array(numParts);

    // ── Progress ──
    let downloadedBytes = 0;
    let lastEmit = 0;
    const getSpeed = createSpeedTracker();

    const emitProgress = (force = false) => {
        if (!onProgress) return;
        const now = performance.now();
        if (!force && now - lastEmit < 50) return;
        lastEmit = now;
        onProgress({
            downloadedBytes,
            totalBytes: totalSize,
            progress: Math.min(100, (downloadedBytes / totalSize) * 100),
            speedBytesPerSecond: getSpeed(downloadedBytes),
        });
    };

    // ── Fetch one part ──
    const fetchPart = async (partIdx, retryCount = 0) => {
        if (signal?.aborted) throw Object.assign(new Error('Aborted'), { name: 'AbortError' });

        const start = partIdx * PART_SIZE;
        const end = Math.min(start + PART_SIZE, totalSize) - 1;
        const key = file.objectKey || file.key || file.fileKey;
        const url = `${WORKER_URL}?key=${encodeURIComponent(key)}&start=${start}&end=${end}`;

        try {
            const response = await fetch(url, { signal });
            if (!response.ok) throw new Error(`HTTP ${response.status}`);

            const reader = response.body.getReader();
            const partBuffers = [];
            let partBytes = 0;

            while (true) {
                const { done, value } = await reader.read();
                if (done) break;
                partBuffers.push(value);
                partBytes += value.byteLength;
                downloadedBytes += value.byteLength;
                emitProgress();
            }

            const buffer = new Uint8Array(partBytes);
            let offset = 0;
            for (const chunk of partBuffers) {
                buffer.set(chunk, offset);
                offset += chunk.byteLength;
            }

            return { partIdx, buffer: buffer.buffer };

        } catch (err) {
            if (err.name === 'AbortError') throw err;
            if (retryCount < 3) {
                await new Promise(r => setTimeout(r, 300 * Math.pow(2, retryCount)));
                return fetchPart(partIdx, retryCount + 1);
            }
            throw err;
        }
    };

    // ── KEY FIX: separate fetch queue from write queue ──
    const fetchQueue = Array.from({ length: numParts }, (_, i) => i);
    const writeQueue = []; // { partIdx, buffer } — ready to write
    let fetchDone = false;
    let writeError = null;

    // Write loop — drains writeQueue as fast as disk allows
    const writeLoop = async () => {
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
                    emitProgress(true);
                } catch (err) {
                    writeError = err;
                    return;
                }
            } else if (fetchDone) {
                break;
            } else {
                await new Promise(r => setTimeout(r, 5));
            }
        }
    };

    // Fetch workers — push to writeQueue immediately on completion
    const fetcher = async () => {
        while (fetchQueue.length > 0 && !signal?.aborted) {
            const partIdx = fetchQueue.shift();
            if (partIdx === undefined) break;
            const result = await fetchPart(partIdx);
            writeQueue.push(result);
        }
    };

    // Start write loop and fetch workers simultaneously
    const writePromise = writeLoop();
    await Promise.all(
        Array.from({ length: Math.min(CONCURRENCY_LIMIT, numParts) }, () => fetcher())
    );
    fetchDone = true;
    await writePromise;

    if (writeError) throw writeError;

    if (signal?.aborted) {
        if (writable) await writable.abort().catch(() => { });
        throw Object.assign(new Error('Aborted'), { name: 'AbortError' });
    }

    emitProgress(true);

    // ── Finalize ──
    if (writable) {
        await writable.close();
        return { success: true, method: 'stream-to-disk' };
    }

    const missing = chunks.reduce((acc, c, i) => { if (!c) acc.push(i + 1); return acc; }, []);
    if (missing.length > 0) throw new Error(`Missing parts: ${missing.join(', ')}`);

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