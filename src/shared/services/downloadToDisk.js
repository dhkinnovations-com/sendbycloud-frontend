/**
 * Shared utility for direct-to-disk streaming downloads.
 * Uses File System Access API if available, otherwise falls back to native download.
 */

const fallbackBrowserDownload = (url, fileName) => {
    const link = document.createElement('a');
    link.href = url;
    if (fileName) link.download = fileName;
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
};

export async function downloadToDisk({
    url,
    fileName,
    onProgress,
    signal
}) {
    const hasFileSystemAccess =
        typeof window !== 'undefined' && !!window.showSaveFilePicker;

    let writable = null;
    let chunks = [];

    try {
        console.log(
            `downloadToDisk: Starting download for ${fileName} (${hasFileSystemAccess ? 'streaming-to-disk' : 'browser-fallback'})`
        );

        // If File System Access API is not available, prefer native browser download.
        // This avoids buffering a large file in memory on browsers like Safari/Firefox.
        if (!hasFileSystemAccess) {
            if (signal?.aborted) {
                const abortErr = new Error('Aborted');
                abortErr.name = 'AbortError';
                throw abortErr;
            }

            fallbackBrowserDownload(url, fileName);
            return { success: true, method: 'fallback' };
        }

        // Ask user where to save before starting network work
        const fileHandle = await window.showSaveFilePicker({
            suggestedName: fileName
        });
        writable = await fileHandle.createWritable();

        const response = await fetch(url, { signal });
        if (!response.ok) {
            throw new Error(`Fetch failed with status ${response.status}`);
        }
        if (!response.body) {
            throw new Error('Response body is null');
        }

        const reader = response.body.getReader();
        const contentLength = Number(response.headers.get('Content-Length')) || 0;

        let downloadedBytes = 0;
        const startTime = performance.now();
        let lastProgressEmit = 0;

        while (true) {
            const { done, value } = await reader.read();
            if (done) break;

            downloadedBytes += value.byteLength;

            // Write directly to disk when possible
            await writable.write(value);

            if (onProgress) {
                const now = performance.now();

                if (now - lastProgressEmit > 150 || (contentLength && downloadedBytes >= contentLength)) {
                    lastProgressEmit = now;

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

        await writable.close();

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

        return { success: true, method: 'streamed' };
    } catch (error) {
        if (writable) {
            try {
                await writable.abort();
            } catch {}
        }

        if (error?.name === 'AbortError') {
            console.log('downloadToDisk: Download cancelled.');
            throw error;
        }

        console.error('downloadToDisk: Error during download:', error);
        throw error;
    }
}