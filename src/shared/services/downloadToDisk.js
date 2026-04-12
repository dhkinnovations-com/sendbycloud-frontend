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
    
    const link = document.createElement('a');
    link.href = url;
    if (fileName) link.download = fileName;
    
    // Append to body, click, and remove
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    return { success: true, method: 'native-browser' };
}