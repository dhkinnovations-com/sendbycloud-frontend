import { useState, useRef, useCallback } from 'react';
import { downloadToDisk } from '../../../shared/services/downloadToDisk';
import { downloadToDiskMultipart } from '../../../shared/services/downloadToDiskMultipart';
import {
    useStartDownloadSessionMutation,
    useCompleteDownloadSessionMutation,
    useCancelDownloadSessionMutation,
    useDownloadPartMutation,
    useGetAllDownloadPartUrlsMutation
} from '../api/downloadApi';

export function useDownloadTransfer() {
    const [downloads, setDownloads] = useState({});
    const controllersRef = useRef({});
    const lastUpdateRef = useRef({});
    const startTimeRef = useRef({});
    const speedSamplesRef = useRef({});
    const emaSpeedRef = useRef({});
    const lastBytesRef = useRef({});
    const lastTimeRef = useRef({});

    const [startSession] = useStartDownloadSessionMutation();
    const [completeSession] = useCompleteDownloadSessionMutation();
    const [cancelSession] = useCancelDownloadSessionMutation();
    const [downloadPart] = useDownloadPartMutation();
    const [getAllDownloadPartUrls] = useGetAllDownloadPartUrlsMutation();

    const updateDownloadState = useCallback((fileId, newState, force = false) => {
        const now = performance.now();
        const lastUpdate = lastUpdateRef.current[fileId] || 0;
        if (!force && now - lastUpdate < 150) return;
        lastUpdateRef.current[fileId] = now;
        setDownloads(prev => ({
            ...prev,
            [fileId]: { ...prev[fileId], ...newState }
        }));
    }, []);

    const startDownload = async ({ file, transferId, downloadSessionId, password }) => {
        const fileId = file.objectKey || file.key || Math.random().toString(36).slice(2, 11);
        const totalBytes = file.size || 0;

        startTimeRef.current[fileId] = performance.now();
        speedSamplesRef.current[fileId] = [];
        lastUpdateRef.current[fileId] = 0;
        emaSpeedRef.current[fileId] = 0;
        lastBytesRef.current[fileId] = 0;
        lastTimeRef.current[fileId] = performance.now();

        updateDownloadState(fileId, {
            fileName: file.fileName || file.name,
            totalBytes,
            downloadedBytes: 0,
            progress: 0,
            speed: 0,
            etaSeconds: 0,
            status: 'preparing',
            error: null
        }, true);

        const controller = new AbortController();
        controllersRef.current[fileId] = controller;

        try {
            await startSession({ id: transferId, downloadSessionId }).unwrap();

            const isLargeFile = totalBytes > 20 * 1024 * 1024;

            const progressHandler = ({ downloadedBytes, totalBytes: incomingTotal, progress, speedBytesPerSecond }) => {
                updateDownloadState(fileId, {
                    downloadedBytes,
                    totalBytes: incomingTotal || totalBytes,
                    progress: incomingTotal > 0
                        ? Math.round((downloadedBytes / incomingTotal) * 100)
                        : progress || 0,
                    speed: speedBytesPerSecond,
                    etaSeconds: speedBytesPerSecond > 0
                        ? ((incomingTotal || totalBytes) - downloadedBytes) / speedBytesPerSecond
                        : 0,
                    status: 'downloading'
                });
            };

            let result;

            if (!totalBytes || !isLargeFile) {
                result = await downloadToDisk({
                    url: file.url,
                    fileName: file.fileName || file.name,
                    signal: controller.signal,
                    onProgress: progressHandler
                });
            } else {
                const isMobile = window.innerWidth < 640;

                // ── Hardcoded: 8MB parts + 48 workers
                // Math: 8MB @ 600Mbps = 107ms + 250ms RTT = 357ms/slot
                // 48 workers × 8MB / 357ms ≈ 1,074 Mbps theoretical ceiling
                const PART_SIZE = 8 * 1024 * 1024;  // 8MB — same for mobile and desktop
                const concurrency = isMobile ? 6 : 48;

                console.log(`[download] hardcoded: part=${(PART_SIZE / 1024 / 1024).toFixed(0)}MB workers=${concurrency}`);

                // Batch sign all part URLs upfront
                let signedParts = null;
                try {
                    const batchResult = await getAllDownloadPartUrls({
                        id: transferId,
                        key: file.objectKey || file.key || file.fileKey,
                        partSize: PART_SIZE,
                        totalSize: totalBytes,
                        password
                    }).unwrap();
                    signedParts = batchResult.parts;
                } catch (batchErr) {
                    console.warn('[download] Batch sign skipped:', batchErr?.status);
                }

                result = await downloadToDiskMultipart({
                    shortId: transferId,
                    file,
                    password,
                    signal: controller.signal,
                    downloadPart,
                    signedParts,
                    concurrency,
                    partSize: PART_SIZE,
                    onProgress: progressHandler
                });
            }

            if (result?.success) {
                await completeSession({ id: transferId, downloadSessionId }).unwrap();
                updateDownloadState(fileId, {
                    downloadedBytes: totalBytes,
                    progress: 100,
                    etaSeconds: 0,
                    status: 'completed'
                }, true);
            }

        } catch (error) {
            if (error.name === 'AbortError') {
                updateDownloadState(fileId, { status: 'cancelled' }, true);
                try { await cancelSession({ id: transferId, downloadSessionId }).unwrap(); } catch (_) { }
            } else {
                console.error(`Download error for ${fileId}:`, error);
                updateDownloadState(fileId, {
                    status: 'failed',
                    error: error.message || 'Download failed'
                }, true);
                try { await cancelSession({ id: transferId, downloadSessionId }).unwrap(); } catch (_) { }
            }
        } finally {
            delete emaSpeedRef.current[fileId];
            delete lastBytesRef.current[fileId];
            delete lastTimeRef.current[fileId];
            delete controllersRef.current[fileId];
            delete lastUpdateRef.current[fileId];
            delete startTimeRef.current[fileId];
            delete speedSamplesRef.current[fileId];
        }
    };

    const cancelDownload = useCallback((fileId) => {
        controllersRef.current[fileId]?.abort();
    }, []);

    return { downloads, startDownload, cancelDownload };
}