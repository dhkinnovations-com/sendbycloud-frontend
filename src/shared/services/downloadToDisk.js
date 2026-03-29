async function saveBlobFallback(blob, fileName) {
    const blobUrl = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = blobUrl;
    link.download = fileName;
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(blobUrl), 5000);
}

function createSpeedTracker() {
    const samples = [];

    return function getSpeed(downloadedBytes) {
        const now = performance.now();
        samples.push({ time: now, bytes: downloadedBytes });

        // Use a 3-second window for responsive speed display
        while (samples.length > 2 && now - samples[0].time > 3000) {
            samples.shift();
        }

        if (samples.length < 2) return 0;

        const first = samples[0];
        const last = samples[samples.length - 1];
        const dt = (last.time - first.time) / 1000;
        return dt > 0 ? (last.bytes - first.bytes) / dt : 0;
    };
}

export async function downloadToDisk({
    url,
    fileName,
    onProgress,
    signal
}) {
    let writable = null;
    let chunks = [];
    const canStreamToDisk =
        typeof window !== 'undefined' && typeof window.showSaveFilePicker === 'function';

    try {
        const fetchPromise = fetch(url, { signal });

        if (canStreamToDisk) {
            try {
                const fileHandle = await window.showSaveFilePicker({ suggestedName: fileName });
                writable = await fileHandle.createWritable();
            } catch (err) {
                // User cancelled or picker failed — fall through to blob/buffer
                console.warn('FS Access picker failed/cancelled:', err);
            }
        }

        const response = await fetchPromise;
        if (!response.ok) throw new Error(`Fetch failed with status ${response.status}`);
        if (!response.body) throw new Error('Response body is null');

        const reader = response.body.getReader();
        const total = parseInt(response.headers.get('content-length'), 10) || 0;
        let loaded = 0;

        while (true) {
            const { done, value } = await reader.read();
            if (done) break;

            loaded += value.length;
            if (writable) {
                await writable.write(value);
            } else {
                chunks.push(value);
            }

            if (onProgress) {
                onProgress({
                    downloadedBytes: loaded,
                    totalBytes:      total,
                    progress:        total ? Math.min(100, (loaded / total) * 100) : 0,
                    speedBytesPerSecond: 0, // Simplified for single-stream
                });
            }
        }

        if (writable) {
            await writable.close();
            return { success: true, method: 'stream-to-disk' };
        } else {
            const blob = new Blob(chunks, {
                type: response.headers.get('Content-Type') || 'application/octet-stream'
            });
            await saveBlobFallback(blob, fileName);
            return { success: true, method: 'blob' };
        }
    } catch (error) {
        if (writable) await writable.close().catch(() => {});
        if (error.name === 'AbortError') throw error;
        console.error('downloadToDisk: Error during download:', error);
        throw error;
    }
    await saveBlobFallback(finalBlob, fileName);
    return { success: true, method: 'multipart' };
}