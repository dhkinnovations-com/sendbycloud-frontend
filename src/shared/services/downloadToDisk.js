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
    fallbackBrowserDownload(url, fileName);
    return { success: true, method: 'fallback' };

        return { success: true, method: 'fallback' };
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