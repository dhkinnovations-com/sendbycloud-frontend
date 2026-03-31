// Download to disk via high-speed OPFS Web Worker
import { BASE_URL, download_url } from '../../../app/constant';

export async function downloadToDiskMultipart({
    shortId,
    file,
    password,
    onProgress,
    signal,
    downloadPart
}) {
    const totalSize = file.size || 0;
    const fileName = file.fileName || file.name || 'download';

    if (totalSize === 0) {
        throw new Error('File size is 0 or unknown.');
    }

    const isMobile =
        typeof window !== 'undefined' ? window.innerWidth < 640 : false;

    const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

    const measureDownloadSpeed = async () => {
        try {
            const connection =
                navigator?.connection ||
                navigator?.mozConnection ||
                navigator?.webkitConnection;

            const downlinkMbps = connection?.downlink || null;

            const MIN_CHUNK = isMobile ? 2 * 1024 * 1024 : 8 * 1024 * 1024;
            const MAX_CHUNK = isMobile ? 4 * 1024 * 1024 : 32 * 1024 * 1024;

            const HIGH_SPEED_THRESHOLD = 50 * 1024 * 1024; 
            const VERY_HIGH_SPEED_THRESHOLD = 90 * 1024 * 1024; 

            let nextChunkSize;
            let nextLimit;

            if (isMobile) {
                nextChunkSize = 3 * 1024 * 1024;
                nextLimit = 3;
            } else {
                nextChunkSize = 16 * 1024 * 1024;
                nextLimit = 10;

                if (downlinkMbps) {
                    const speedBps = (downlinkMbps * 1024 * 1024) / 8;
                    const calculatedChunk = speedBps / 5;

                    if (speedBps >= VERY_HIGH_SPEED_THRESHOLD) {
                        nextChunkSize = Math.round(
                            clamp(speedBps / 3.5, MIN_CHUNK, MAX_CHUNK)
                        );
                        nextLimit = 14;
                    } else if (speedBps >= HIGH_SPEED_THRESHOLD) {
                        nextChunkSize = Math.round(
                            clamp(speedBps / 4, MIN_CHUNK, MAX_CHUNK)
                        );
                        nextLimit = 12;
                    } else {
                        nextChunkSize = Math.round(
                            clamp(calculatedChunk, MIN_CHUNK, MAX_CHUNK)
                        );

                        if (speedBps < 5 * 1024 * 1024) nextLimit = 4;
                        else if (speedBps < 10 * 1024 * 1024) nextLimit = 6;
                        else if (speedBps < 25 * 1024 * 1024) nextLimit = 8;
                        else nextLimit = 10;
                    }

                    return {
                        speedBps,
                        chunkSize: nextChunkSize,
                        concurrencyLimit: nextLimit
                    };
                }
            }

            return {
                speedBps: downlinkMbps ? (downlinkMbps * 1024 * 1024) / 8 : null,
                chunkSize: nextChunkSize,
                concurrencyLimit: nextLimit
            };
        } catch {
            return {
                speedBps: null,
                chunkSize: isMobile ? 3 * 1024 * 1024 : 16 * 1024 * 1024,
                concurrencyLimit: isMobile ? 3 : 10
            };
        }
    };

    const adaptive = await measureDownloadSpeed();
    const PART_SIZE = adaptive.chunkSize;
    const CONCURRENCY_LIMIT = adaptive.concurrencyLimit;

    const numParts = Math.ceil(totalSize / PART_SIZE);
    const chunks = new Array(numParts);

    console.log({
        speedMbps: adaptive.speedBps
            ? (adaptive.speedBps * 8) / (1024 * 1024)
            : null,
        partSizeMB: PART_SIZE / (1024 * 1024),
        concurrency: CONCURRENCY_LIMIT,
        numParts,
        totalSizeMB: totalSize / (1024 * 1024)
    });

    let startTime = performance.now();
    let lastProgressEmit = 0;

    const emitProgress = (workerDownloadedBytes, force = false) => {
        if (!onProgress) return;

        const now = performance.now();
        if (!force && now - lastProgressEmit < 150 && workerDownloadedBytes < totalSize) {
            return;
        }
        lastProgressEmit = now;

        const elapsed = (now - startTime) / 1000;
        const speed = elapsed > 0 ? workerDownloadedBytes / elapsed : 0;

        onProgress({
            downloadedBytes: workerDownloadedBytes,
            totalBytes: totalSize,
            progress: Math.min(100, (workerDownloadedBytes / totalSize) * 100),
            speedBytesPerSecond: speed
        });
    };

    return new Promise((resolve, reject) => {
        const worker = new Worker('/downloadWorker.js');

        if (signal) {
            signal.addEventListener('abort', () => {
                worker.terminate();
                reject(new Error('Download cancelled by user'));
            });
        }

        worker.onmessage = async ({ data }) => {
            if (data.type === 'progress') {
                emitProgress(data.payload.downloadedBytes);
            }

            if (data.type === 'error') {
                worker.terminate();
                reject(new Error(data.payload.error));
            }

            if (data.type === 'done') {
                try {
                    // Final UI push
                    emitProgress(totalSize, true);

                    const root = await navigator.storage.getDirectory();
                    const opfsHandle = await root.getFileHandle(data.payload.fileName);

                    try {
                        let finalSaved = false;

                        // Chrome/Edge: Native File Picker for Zero-Copy pipeline
                        // Note: Depending on the duration of the download, the user-gesture token might expire.
                        if (window.showSaveFilePicker) {
                            try {
                                const fileHandle = await window.showSaveFilePicker({ suggestedName: fileName });
                                const writable = await fileHandle.createWritable();
                                const opfsFile = await opfsHandle.getFile();
                                await opfsFile.stream().pipeTo(writable);
                                finalSaved = true;
                            } catch (pickerErr) {
                                console.warn("User cancelled picker or gesture expired, falling back to blob...", pickerErr);
                            }
                        }

                        // Fallback for Firefox/Safari or expired gesture
                        if (!finalSaved) {
                            const opfsFile = await opfsHandle.getFile();
                            const blobUrl = URL.createObjectURL(opfsFile);

                            const link = document.createElement('a');
                            link.href = blobUrl;
                            link.download = fileName;
                            link.style.display = 'none';
                            document.body.appendChild(link);
                            link.click();
                            document.body.removeChild(link);

                            setTimeout(() => URL.revokeObjectURL(blobUrl), 1000);
                        }

                        // Clean up temp OPFS file to preserve disk space
                        await root.removeEntry(data.payload.fileName);

                        worker.terminate();
                        resolve({ success: true, method: 'multipart-opfs-worker' });

                    } catch (saveErr) {
                        console.error("Save error:", saveErr);
                        worker.terminate();
                        reject(saveErr);
                    }
                } catch (err) {
                    worker.terminate();
                    reject(err);
                }
            }
        };

        const token = localStorage.getItem('token'); 

        // Start worker
        worker.postMessage({
            type: 'init',
            payload: {
                shortId,
                fileKey: file.objectKey || file.key || file.fileKey,
                totalSize,
                password,
                partSize: PART_SIZE,
                concurrencyLimit: CONCURRENCY_LIMIT,
                baseUrl: BASE_URL,
                downloadUrl: download_url,
                token
            }
        });
    });
}