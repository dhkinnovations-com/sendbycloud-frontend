/**
 * Shared utility for direct-to-disk streaming downloads.
 * Uses Fetch API to stream data, tracks progress, and triggers a browser download via Blob.
 */

const triggerBrowserDownload = (blob, fileName) => {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    if (fileName) link.download = fileName;
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
};

export async function downloadToDisk({
    url,
    responseObj,
    totalBytesManual,
    fileName,
    onProgress,
    signal
}) {
    let chunks = [];

    try {
        const response = responseObj || await fetch(url, { signal });
        if (!response.ok && !responseObj) {
            throw new Error(`Fetch failed with status ${response.status}`);
        }
        if (!response.body) {
            throw new Error('Response body is null');
        }

        const reader = response.body.getReader();
        const contentLength = totalBytesManual || Number(response.headers.get('Content-Length')) || 0;

        const isZipStream = !!responseObj;
        const progressIntervalMs = isZipStream ? 300 : 150;
        const progressMinBytes = isZipStream ? 256 * 1024 : 0;

        let downloadedBytes = 0;
        const startTime = performance.now();
        let lastProgressEmit = 0;
        let lastReportedBytes = 0;

        while (true) {
            const { done, value } = await reader.read();
            if (done) break;

            chunks.push(value);
            downloadedBytes += value.byteLength;

            if (onProgress) {
                const now = performance.now();
                const timeOk = now - lastProgressEmit >= progressIntervalMs;
                const bytesSinceReport = downloadedBytes - lastReportedBytes;
                const bytesOk = !isZipStream || bytesSinceReport >= progressMinBytes;
                const hitTotal = contentLength && downloadedBytes >= contentLength;

                if (timeOk && (bytesOk || hitTotal)) {
                    lastProgressEmit = now;
                    lastReportedBytes = downloadedBytes;
                    const elapsed = (now - startTime) / 1000;
                    const speed = elapsed > 0 ? downloadedBytes / elapsed : 0;
                    const progress = contentLength
                        ? (downloadedBytes / contentLength) * 100
                        : 0;

                    onProgress({
                        downloadedBytes,
                        totalBytes: contentLength,
                        progress: Math.min(100, progress),
                        speedBytesPerSecond: speed
                    });
                }
            }
        }

        // Combine chunks into a single Blob
        const blob = new Blob(chunks, { type: 'application/octet-stream' });

        // Trigger the browser's download manager
        triggerBrowserDownload(blob, fileName);

        // Force final progress update
        if (onProgress) {
            const elapsed = (performance.now() - startTime) / 1000;
            const speed = elapsed > 0 ? downloadedBytes / elapsed : 0;

            onProgress({
                downloadedBytes,
                totalBytes: contentLength || downloadedBytes,
                progress: 100,
                speedBytesPerSecond: speed
            });
        }

        return { success: true, method: 'blob-stream' };
    } catch (error) {
        if (error?.name === 'AbortError') {
            console.log('downloadToDisk: Download cancelled.');
            throw error;
        }
        console.error('downloadToDisk: Error during download:', error);
        throw error;
    }
}