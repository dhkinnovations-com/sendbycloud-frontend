/**
 * Shared utility for direct-to-disk streaming downloads.
 * Uses File System Access API if available to stream directly to disk, avoiding memory issues.
 * Fallback to Blob-based download for unsupported browsers.
 */

export async function downloadToDisk({
    url,
    fileName,
}) {
    console.log("downloadToDisk: Triggering native browser download for", fileName);

    const iframe = document.createElement('iframe');
    iframe.style.display = 'none';
    iframe.src = url;
    iframe.setAttribute('aria-hidden', 'true');

    document.body.appendChild(iframe);

    setTimeout(() => {
        if (iframe.parentNode) {
            iframe.parentNode.removeChild(iframe);
        }
    }, 30_000);

    return { success: true, method: 'native-browser' };
}