import { createWriteStream } from 'streamsaver';

export async function downloadToDisk({
    url,
    responseObj,
    totalBytesManual,
    fileName,
    onProgress,
    signal
}) {
    const response = responseObj || await fetch(url, { signal });

    if (!response.ok && !responseObj) {
        throw new Error(`Fetch failed with status ${response.status}`);
    }
    if (!response.body) {
        throw new Error('Response body is null');
    }

    const contentLength = totalBytesManual || Number(response.headers.get('Content-Length')) || 0;

    // Stream directly to disk — no RAM accumulation
    const fileStream = createWriteStream(fileName, { size: contentLength || undefined });
    const writer = fileStream.getWriter();

    const reader = response.body.getReader();
    let downloadedBytes = 0;
    const startTime = performance.now();
    let lastProgressEmit = 0;

    try {
        while (true) {
            const { done, value } = await reader.read();
            if (done) break;

            // Write chunk straight to disk
            await writer.write(value);
            downloadedBytes += value.byteLength;

            if (onProgress) {
                const now = performance.now();
                if (now - lastProgressEmit > 150 || (contentLength && downloadedBytes >= contentLength)) {
                    lastProgressEmit = now;
                    const elapsed = (now - startTime) / 1000;
                    const speed = elapsed > 0 ? downloadedBytes / elapsed : 0;

                    onProgress({
                        downloadedBytes,
                        totalBytes: contentLength || downloadedBytes,
                        progress: contentLength ? Math.min(100, (downloadedBytes / contentLength) * 100) : 0,
                        speedBytesPerSecond: speed
                    });
                }
            }
        }

        await writer.close();

        // Final progress
        if (onProgress) {
            const elapsed = (performance.now() - startTime) / 1000;
            onProgress({
                downloadedBytes,
                totalBytes: contentLength || downloadedBytes,
                progress: 100,
                speedBytesPerSecond: elapsed > 0 ? downloadedBytes / elapsed : 0
            });
        }

        return { success: true, method: 'stream-to-disk' };

    } catch (error) {
        writer.abort();
        if (error?.name === 'AbortError') {
            console.log('downloadToDisk: Cancelled.');
            throw error;
        }
        console.error('downloadToDisk: Error during download:', error);
        throw error;
    }
}