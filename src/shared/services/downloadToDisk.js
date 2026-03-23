export async function downloadToDisk({
    url,
    fileName,
    onProgress,
    signal
}) {
    const hasFileSystemAccess = false;

    let writable = null;
    let chunks = [];

    try {
        console.log(
            `downloadToDisk: Starting in-browser download for ${fileName}`
        );

        const response = await fetch(url, { signal });
        if (!response.ok) throw new Error(`Fetch failed with status ${response.status}`);
        if (!response.body) throw new Error('Response body is null');

        const reader = response.body.getReader();
        const contentLength = Number(response.headers.get('Content-Length')) || 0;

        let downloadedBytes = 0;
        const startTime = performance.now();
        let lastProgressEmit = 0;

        while (true) {
            const { done, value } = await reader.read();
            if (done) break;

            downloadedBytes += value.byteLength;
            chunks.push(value);

            if (onProgress) {
                const now = performance.now();

                if (
                    now - lastProgressEmit > 150 ||
                    (contentLength && downloadedBytes >= contentLength)
                ) {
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

        const blob = new Blob(chunks, {
            type: response.headers.get('Content-Type') || 'application/octet-stream'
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
        chunks = [];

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

        return {
            success: true,
            method: 'buffered'
        };
    } catch (error) {
        if (error.name === 'AbortError') {
            console.log('downloadToDisk: Download cancelled.');
            throw error;
        }

        console.error('downloadToDisk: Error during download:', error);
        throw error;
    }
}