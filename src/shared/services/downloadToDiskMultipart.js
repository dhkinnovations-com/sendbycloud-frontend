export async function downloadToDiskMultipart({
    shortId, file, password, onProgress, signal, downloadPart,
    signedParts = null
}) {
    const totalSize = file.size || 0;
    const fileName = file.fileName || file.name || 'download';

    if (totalSize === 0) throw new Error('File size unknown — cannot multipart download.');

    const isMobile = typeof window !== 'undefined' ? window.innerWidth < 640 : false;
    const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

    const measureDownloadSpeed = async () => {
        try {
            const directUrl = file.url;
            if (!directUrl) throw new Error('No direct URL for speed test');

            const TEST_BYTES = 4 * 1024 * 1024;
            const testEnd = Math.min(TEST_BYTES, file.size) - 1;
            const startTime = performance.now();
            const res = await fetch(directUrl, {
                headers: { Range: `bytes=0-${testEnd}` },
                signal
            });
            if (!res.ok) throw new Error(`Speed test failed: ${res.status}`);

            const reader = res.body.getReader();
            let received = 0;
            while (true) {
                const { done, value } = await reader.read();
                if (done) break;
                received += value.byteLength;
            }

            const duration = (performance.now() - startTime) / 1000;
            const speedBps = received / duration;
            const speedMbps = (speedBps * 8) / (1024 * 1024);

            const MIN_PART = 8 * 1024 * 1024;
            const MAX_PART = isMobile ? 32 * 1024 * 1024 : 128 * 1024 * 1024;
            const partSize = Math.round(clamp(speedBps * 0.5, MIN_PART, MAX_PART));

            let concurrency;
            if (speedMbps < 20)      concurrency = isMobile ? 2 : 4;
            else if (speedMbps < 50)  concurrency = isMobile ? 3 : 8;
            else if (speedMbps < 100) concurrency = isMobile ? 4 : 12;
            else if (speedMbps < 200) concurrency = isMobile ? 5 : 18;
            else if (speedMbps < 400) concurrency = isMobile ? 6 : 24;
            else if (speedMbps < 600) concurrency = isMobile ? 7 : 32;
            else                      concurrency = isMobile ? 8 : 40;

            return { partSize, concurrency };
        } catch (err) {
            console.warn('[download] speed test failed:', err.message);
            return {
                partSize: isMobile ? 8 * 1024 * 1024 : 16 * 1024 * 1024,
                concurrency: isMobile ? 2 : 6
            };
        }
    };

    // If signedParts is provided, the PART_SIZE is already baked in.
    // We only need to run speed test for concurrency if it's missing.
    const { partSize, concurrency } = await measureDownloadSpeed();
    
    // If signedParts provided, use its implicit part size
    const PART_SIZE = signedParts 
        ? (signedParts[0].range.end - signedParts[0].range.start + 1) 
        : partSize;
    let concurrencyLimit = concurrency;
    const numParts = Math.ceil(totalSize / PART_SIZE);

    const directUrl = file.url || null;
    const useDirectMode = !!directUrl && file.isDirectUrl === true;
    const objectKey = file.objectKey || file.key || file.fileKey;

    console.log(`[download] ${(totalSize / 1024 / 1024).toFixed(1)}MB | ${numParts} parts @ ${(PART_SIZE / 1024 / 1024).toFixed(0)}MB | workers=${concurrencyLimit} | direct=${useDirectMode}`);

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
            const instantSpeed = (downloadedBytes - lastEmitBytes) / dt;
            const alpha = 0.15;
            emaSpeed = emaSpeed === 0 ? instantSpeed : alpha * instantSpeed + (1 - alpha) * emaSpeed;
        }
        lastEmitBytes = downloadedBytes;
        lastEmitTime = now;

        onProgress({
            downloadedBytes,
            totalBytes: totalSize,
            progress: Math.min(100, Math.round((downloadedBytes / totalSize) * 100)),
            speedBytesPerSecond: emaSpeed
        });
    };

    // Temporary debug — replace your batchSignAllParts call with this:
    let resolvedParts = signedParts;
    if (!resolvedParts && !useDirectMode) {
        const BASE_URL = 'https://sbcbackend.sendbycloud.com'; // From constant.js
        console.log('[batch] starting debug fetch to:', `${BASE_URL}/api/download/get-all-download-part-urls/${shortId}`);
        const response = await fetch(
            `${BASE_URL}/api/download/get-all-download-part-urls/${shortId}`,
            {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ 
                    key: objectKey, 
                    partSize: PART_SIZE, 
                    totalSize, 
                    password: password || "" 
                }),
                signal
            }
        );

        const text = await response.text();
        console.log('[batch] status:', response.status);
        console.log('[batch] raw response:', text);

        if (response.ok) {
            try {
                const data = JSON.parse(text);
                if (data.status) {
                    resolvedParts = data.parts;
                }
            } catch (e) {
                console.error('[batch] JSON parse failed, likely HTML returned.');
            }
        }
    }
    if (resolvedParts) console.log(`[download] using ${resolvedParts.length} pre-signed URLs`);

    // ✅ File System Access API setup
    let writable = null;
    const hasFileSystemAccess = typeof window !== 'undefined' && !!window.showSaveFilePicker;
    if (hasFileSystemAccess) {
        try {
            const handle = await window.showSaveFilePicker({ suggestedName: fileName });
            writable = await handle.createWritable();
        } catch (err) {
            console.warn('[download] File System Access denied, falling back to Blob:', err.message);
        }
    }

    const chunks = writable ? null : new Array(numParts);
    let isCancelled = false;

    const fetchPart = async (partIdx, retryCount = 0) => {
        if (signal?.aborted || isCancelled) {
            const e = new Error('Aborted'); e.name = 'AbortError'; throw e;
        }

        let url, headers = {}, absStart;

        if (useDirectMode) {
            absStart = partIdx * PART_SIZE;
            const absEnd = Math.min(absStart + PART_SIZE, totalSize) - 1;
            url = directUrl;
            headers = { Range: `bytes=${absStart}-${absEnd}` };
        } else {
            const p = resolvedParts[partIdx];
            url = p.url;
            absStart = p.range.start;
            headers = { Range: `bytes=${p.range.start}-${p.range.end}` };
        }

        try {
            const fetchController = new AbortController();
            let timeoutId;
            const resetInactivity = () => {
                clearTimeout(timeoutId);
                timeoutId = setTimeout(() => {
                    console.warn(`[fetch] part ${partIdx + 1} timed out`);
                    fetchController.abort();
                }, 30000);
            };
            resetInactivity();

            const res = await fetch(url, { headers, signal: AbortSignal.any([signal, fetchController.signal]) });
            if (res.status !== 200 && res.status !== 206) throw new Error(`HTTP ${res.status}`);

            const reader = res.body.getReader();
            let partBytesReceived = 0;

            if (writable) {
                while (true) {
                    resetInactivity();
                    const { done, value } = await reader.read();
                    if (done) break;
                    await writable.write({ type: 'write', position: absStart + partBytesReceived, data: value });
                    partBytesReceived += value.byteLength;
                    downloadedBytes += value.byteLength;
                    emitProgress();
                }
            } else {
                const partChunks = [];
                while (true) {
                    resetInactivity();
                    const { done, value } = await reader.read();
                    if (done) break;
                    partChunks.push(value);
                    partBytesReceived += value.byteLength;
                    downloadedBytes += value.byteLength;
                    emitProgress();
                }
                chunks[partIdx] = partChunks;
            }
            clearTimeout(timeoutId);
        } catch (err) {
            if (err.name === 'AbortError' && isCancelled) throw err;
            if (retryCount < 3) {
                await new Promise(r => setTimeout(r, 500 * Math.pow(2, retryCount)));
                return fetchPart(partIdx, retryCount + 1);
            }
            throw err;
        }
    };

    const queue = Array.from({ length: numParts }, (_, i) => i);
    let activeWorkers = 0;

    await new Promise((resolve, reject) => {
        let failed = false;
        const failOnce = (err) => { failed = true; isCancelled = true; reject(err); };
        const runNext = () => {
            if (failed || signal?.aborted) return;
            while (activeWorkers < concurrencyLimit && queue.length > 0) {
                const pIdx = queue.shift();
                activeWorkers++;
                fetchPart(pIdx).then(() => {
                    activeWorkers--;
                    if (queue.length === 0 && activeWorkers === 0) resolve();
                    else runNext();
                }).catch(failOnce);
            }
        };
        runNext();
    });

    emitProgress(true);
    if (writable) {
        await writable.close();
    } else {
        const finalParts = chunks.flat();
        const blob = new Blob(finalParts, { type: file.contentType || 'application/octet-stream' });
        const blobUrl = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = blobUrl; link.download = fileName;
        link.style.display = 'none';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        setTimeout(() => URL.revokeObjectURL(blobUrl), 1000);
    }

    const elapsed = (performance.now() - startTime) / 1000;
    console.log(`[download] ✓ Done in ${elapsed.toFixed(1)}s | avg ${((totalSize * 8) / (elapsed * 1024 * 1024)).toFixed(0)} Mbps`);
    return { success: true };
}