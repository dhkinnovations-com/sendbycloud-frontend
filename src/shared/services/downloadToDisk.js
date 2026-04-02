
const fallbackBrowserDownload = (url, fileName) => {
    const link = document.createElement('a');
    link.href = url;
    if (fileName) link.download = fileName;
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
};

export async function downloadToDisk({ url, fileName, onProgress, signal }) {
    try {
        const res = await fetch(url, { signal });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);

        const contentLength = parseInt(res.headers.get('Content-Length') || '0', 10);
        const reader = res.body.getReader();
        const chunks = [];
        let downloadedBytes = 0;
        let emaSpeed = 0;
        let lastBytes = 0;
        let lastTime = performance.now();
        let lastEmit = 0;

        while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            chunks.push(value);
            downloadedBytes += value.byteLength;

            const now = performance.now();
            if (now - lastEmit > 150) {
                lastEmit = now;
                const dt = (now - lastTime) / 1000;
                if (dt > 0) {
                    const instant = (downloadedBytes - lastBytes) / dt;
                    const alpha = 0.15;
                    emaSpeed = emaSpeed === 0
                        ? instant
                        : alpha * instant + (1 - alpha) * emaSpeed;
                }
                lastBytes = downloadedBytes;
                lastTime = now;

                onProgress?.({
                    downloadedBytes,
                    totalBytes: contentLength,
                    progress: contentLength > 0
                        ? Math.round((downloadedBytes / contentLength) * 100)
                        : 0,
                    speedBytesPerSecond: emaSpeed
                });
            }
        }

        const blob = new Blob(chunks, { type: 'application/octet-stream' });
        const blobUrl = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = blobUrl;
        link.download = fileName;
        link.style.display = 'none';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        setTimeout(() => URL.revokeObjectURL(blobUrl), 1000);

        onProgress?.({ downloadedBytes, totalBytes: downloadedBytes, progress: 100, speedBytesPerSecond: 0 });
        return { success: true };

    } catch (error) {
        if (error?.name === 'AbortError') throw error;
        throw error;
    }
}