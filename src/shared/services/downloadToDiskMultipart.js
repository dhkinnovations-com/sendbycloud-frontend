// Optimized downloadToDiskMultipart - March 2026 version
// Optimized for direct-to-disk streaming to saturate high-bandwidth connections (400-600 Mbps+)

export async function downloadToDiskMultipart({
    shortId, file, password, onProgress, signal
}) {
    const totalSize = file.size || 0;
    if (totalSize === 0) throw new Error('File size is 0');

    const fileName = file.fileName || file.name || 'download.bin';
    const isMobile = typeof window !== 'undefined' ? window.innerWidth < 640 : false;
    const WORKER_URL = 'https://sbc-download-proxy.haripandit.workers.dev';

    // ── Configuration ──
    const PART_SIZE = isMobile ? 5 * 1024 * 1024 : 8 * 1024 * 1024;
    const CONCURRENCY_LIMIT = isMobile ? 4 : 8;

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

    // ── showSaveFilePicker — open IMMEDIATELY before download starts ──
    // This is key — open the writable stream first so we can write chunks
    // directly to disk as they arrive, never buffering full file in RAM
    let writable = null;
    const canStream = typeof window !== 'undefined' && !!window.showSaveFilePicker;

    if (canStream) {
        try {
            const handle = await window.showSaveFilePicker({ suggestedName: fileName });
            writable = await handle.createWritable();
        } catch (e) {
            if (e.name === 'AbortError') throw e;
            console.warn('[DL] showSaveFilePicker failed, using RAM fallback');
        }
    }

    // If streaming to disk — we write at exact byte offsets as parts complete
    // If RAM fallback — we store chunks[] and assemble at end
    const chunks = writable ? null : new Array(numParts);

    // ── URL pipeline — instant, no API call ──
    const urlResolvers = Array.from({ length: numParts }, (_, idx) => {
        const start = idx * PART_SIZE;
        const end = Math.min(start + PART_SIZE, totalSize) - 1;
        const key = file.objectKey || file.key || file.fileKey;
        const url = `${WORKER_URL}?key=${encodeURIComponent(key)}&start=${start}&end=${end}`;

        let resolve, reject;
        const promise = new Promise((res, rej) => { resolve = res; reject = rej; });
        resolve(url); // instant — no async needed
        return { promise, resolve, reject };
    });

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

        try {
            const partUrl = await urlResolvers[partIdx].promise;

            return new Promise((resolve, reject) => {
                const xhr = new XMLHttpRequest();
                let lastLoaded = 0;
                xhr.responseType = 'arraybuffer';
                xhr.timeout = 60000;

                xhr.addEventListener('progress', e => {
                    if (signal?.aborted) return xhr.abort();
                    const delta = e.loaded - lastLoaded;
                    lastLoaded = e.loaded;
                    downloadedBytes += delta;
                    emitProgress();
                });

                xhr.onload = () => {
                    if (xhr.status === 200 || xhr.status === 206) {
                        resolve({ partIdx, buffer: xhr.response });
                    } else {
                        downloadedBytes -= lastLoaded;
                        reject(new Error(`HTTP ${xhr.status}`));
                    }
                };

                xhr.onerror = () => {
                    downloadedBytes -= lastLoaded;
                    reject(new Error('Network error'));
                };

                xhr.ontimeout = () => {
                    downloadedBytes -= lastLoaded;
                    reject(new Error(`Timeout part ${partIdx + 1}`));
                };

                xhr.open('GET', partUrl, true);
                // ✅ No Range header — start/end already in Worker URL
                xhr.send();

                signal?.addEventListener('abort', () => xhr.abort(), { once: true });
            });

        } catch (err) {
            if (err.name === 'AbortError') throw err;
            if (retryCount < 3) {
                await new Promise(r => setTimeout(r, 500 * Math.pow(2, retryCount)));
                return fetchPart(partIdx, retryCount + 1);
            }
            throw err;
        }
    };

    // ── Worker pool ──
    // KEY: parts write to disk immediately on completion — no RAM accumulation
    const queue = Array.from({ length: numParts }, (_, i) => i);
    const pendingWrites = new Map(); // partIdx → buffer, waiting for in-order write

    // For streaming mode we write in order — if part 3 finishes before part 2,
    // it waits in pendingWrites until part 2 is written first
    let nextWriteIdx = 0;

    const flushWrites = async () => {
        while (pendingWrites.has(nextWriteIdx)) {
            const buffer = pendingWrites.get(nextWriteIdx);
            pendingWrites.delete(nextWriteIdx);

            if (writable) {
                // ✅ Write directly to disk at correct offset — no RAM buffer
                await writable.write({
                    type: 'write',
                    position: nextWriteIdx * PART_SIZE,
                    data: buffer
                });
            } else {
                chunks[nextWriteIdx] = buffer;
            }

            nextWriteIdx++;
            emitProgress(true);
        }
    };

    const worker = async () => {
        while (queue.length > 0 && !signal?.aborted) {
            const partIdx = queue.shift();
            if (partIdx === undefined) break;

            const { buffer } = await fetchPart(partIdx);
            pendingWrites.set(partIdx, buffer);
            await flushWrites();
        }
    };

    await Promise.all(
        Array.from({ length: Math.min(CONCURRENCY_LIMIT, numParts) }, () => worker())
    );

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

    // RAM fallback — assemble and save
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

    return { success: true, method: 'multipart-blob' };
}