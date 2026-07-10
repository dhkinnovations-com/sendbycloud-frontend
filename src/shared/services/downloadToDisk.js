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

    const a = document.createElement('a');
    a.style.display = 'none';
    a.href = url;
    if (fileName) {
        a.download = fileName;
    }
    document.body.appendChild(a);
    a.click();
    
    // Small delay before cleanup to ensure the browser registers the click
    setTimeout(() => {
        if (a.parentNode) {
            a.parentNode.removeChild(a);
        }
    }, 100);

    return { success: true, method: 'native-browser' };
}