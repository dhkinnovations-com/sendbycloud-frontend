import { downloadZip } from 'client-zip';

/**
 * Downloads multiple files from direct CDN URLs and zips them on-the-fly in the browser.
 * Bypasses the Node.js proxy to achieve 100% of the user's bandwidth (500 Mbps+).
 * Automatically streams directly to disk using FileSystem API if supported to save memory.
 */
export async function downloadZipClient({ files, zipName, onProgress }) {
    const totalSize = files.reduce((acc, f) => acc + (f.size || 0), 0);
    let overallDownloaded = 0;
    const fileProgressMap = new Map();

    const updateProgress = (fileName, loaded) => {
        fileProgressMap.set(fileName, loaded);
        let currentTotal = 0;
        for (const bytes of fileProgressMap.values()) {
            currentTotal += bytes;
        }
        overallDownloaded = currentTotal;
        const progressPercent = totalSize > 0 ? Math.min(100, (overallDownloaded / totalSize) * 100) : 0;
        onProgress?.({
            downloadedBytes: overallDownloaded,
            totalBytes: totalSize,
            progress: progressPercent
        });
    };

    // Async generator to yield file objects to client-zip
    async function* getZipInputs() {
        for (const file of files) {
            if (file.isFolder || file._isFolder) {
                // client-zip expects folders to have a trailing slash and no input
                const folderName = file.fileName.endsWith('/') ? file.fileName : `${file.fileName}/`;
                yield { name: folderName, input: '' };
                continue;
            }

            if (file.isRemote) {
                // Handle remote links as shortcut files
                const content = `[InternetShortcut]\nURL=${file.url}\n`;
                const name = file.fileName.endsWith('.url') ? file.fileName : `${file.fileName}.url`;
                yield {
                    name,
                    input: content,
                    lastModified: new Date()
                };
                updateProgress(file.fileName, file.size || 0);
                continue;
            }

            if (file.url) {
                try {
                    const response = await fetch(file.url);
                    if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
                    if (!response.body) throw new Error('Response body is null');

                    // Intercept reader for real-time progress tracking
                    const reader = response.body.getReader();
                    const stream = new ReadableStream({
                        async start(controller) {
                            try {
                                while (true) {
                                    const { done, value } = await reader.read();
                                    if (done) {
                                        controller.close();
                                        break;
                                    }
                                    updateProgress(file.fileName, (fileProgressMap.get(file.fileName) || 0) + value.byteLength);
                                    controller.enqueue(value);
                                }
                            } catch (err) {
                                controller.error(err);
                            }
                        }
                    });

                    yield {
                        name: file.fileName,
                        input: new Response(stream, {
                            headers: response.headers,
                            status: response.status,
                            statusText: response.statusText
                        }),
                        lastModified: new Date()
                    };
                } catch (err) {
                    console.error(`[Client ZIP] Failed to stream ${file.fileName}:`, err);
                    // Skip failed file to let the rest download
                }
            }
        }
    }

    let writer = null;
    let fileHandle = null;

    // Use modern FileSystemAccess API if supported to save directly to disk with zero memory usage
    if (typeof window !== 'undefined' && window.showSaveFilePicker) {
        try {
            fileHandle = await window.showSaveFilePicker({
                suggestedName: zipName,
                types: [{
                    description: 'ZIP Archive',
                    accept: { 'application/zip': ['.zip'] }
                }]
            });
            writer = await fileHandle.createWritable();
        } catch (e) {
            console.warn('[Client ZIP] Save File Picker cancelled or failed, falling back to Blob:', e.message);
        }
    }

    try {
        if (writer) {
            console.log('[Client ZIP] Streaming zip directly to disk...');
            const zipStream = downloadZip(getZipInputs()).stream();
            await zipStream.pipeTo(writer);
            console.log('[Client ZIP] Download and zipping completed successfully.');
            return { success: true, method: 'client-zip-stream' };
        } else {
            console.log('[Client ZIP] Generating zip in-memory as Blob...');
            const blob = await downloadZip(getZipInputs()).blob();
            const blobUrl = URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = blobUrl;
            link.download = zipName;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            setTimeout(() => URL.revokeObjectURL(blobUrl), 2000);
            return { success: true, method: 'client-zip-blob' };
        }
    } catch (err) {
        console.error('[Client ZIP] Critical error zipping files:', err);
        throw err;
    }
}
