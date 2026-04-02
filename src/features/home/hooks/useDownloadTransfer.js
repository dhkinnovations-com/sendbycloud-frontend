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

            // > 20MB → multipart parallel download
            // ≤ 20MB → single fetch stream
            const isLargeFile = totalBytes > 20 * 1024 * 1024;

            const progressHandler = ({ downloadedBytes, totalBytes: incomingTotal, progress, speedBytesPerSecond }) => {
                // If the service already computed EMA speed, use it directly
                // Otherwise compute it here (fallback for downloadToDisk path)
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
                // ── Single speed test — determines PART_SIZE + concurrency for the whole download
                const isMobile = window.innerWidth < 640;
                const clamp = (v, mn, mx) => Math.min(mx, Math.max(mn, v));

                let PART_SIZE = isMobile ? 16 * 1024 * 1024 : 32 * 1024 * 1024;
                let concurrency = isMobile ? 4 : 12;

                try {
                    const testEnd = Math.min(4 * 1024 * 1024, totalBytes) - 1;
                    const testStart = performance.now();
                    const testRes = await fetch(file.url, {
                        headers: { Range: `bytes=0-${testEnd}` },
                        signal: controller.signal
                    });
                    if (testRes.ok) {
                        const reader = testRes.body.getReader();
                        let received = 0;
                        while (true) {
                            const { done, value } = await reader.read();
                            if (done) break;
                            received += value.byteLength;
                        }
                        const duration = (performance.now() - testStart) / 1000;
                        const speedBps = received / duration;
                        const speedMbps = (speedBps * 8) / (1024 * 1024);

                        const MIN_PART = isMobile ? 8 * 1024 * 1024 : 16 * 1024 * 1024;
                        const MAX_PART = isMobile ? 32 * 1024 * 1024 : 128 * 1024 * 1024;
                        PART_SIZE = Math.round(clamp(speedBps * 0.5, MIN_PART, MAX_PART));

                        if (speedMbps < 20)       concurrency = isMobile ? 2 : 4;
                        else if (speedMbps < 50)  concurrency = isMobile ? 3 : 8;
                        else if (speedMbps < 100) concurrency = isMobile ? 4 : 12;
                        else if (speedMbps < 200) concurrency = isMobile ? 5 : 18;
                        else if (speedMbps < 400) concurrency = isMobile ? 6 : 24;
                        else if (speedMbps < 600) concurrency = isMobile ? 7 : 32;
                        else                      concurrency = isMobile ? 8 : 40;

                        console.log(`[download] speed=${speedMbps.toFixed(0)} Mbps → part=${(PART_SIZE/1024/1024).toFixed(0)}MB workers=${concurrency}`);
                    }
                } catch (e) {
                    console.warn('Speed test failed, using defaults:', e.message);
                }

                // Batch sign all part URLs upfront (no-op when isDirectUrl=true since Range headers are used)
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
                    // Non-fatal: service will fall back to direct Range mode
                    console.warn('[download] Batch sign skipped (direct mode or error):', batchErr?.status);
                }

                result = await downloadToDiskMultipart({
                    shortId: transferId,
                    file,
                    password,
                    signal: controller.signal,
                    downloadPart,
                    signedParts,
                    concurrency,  // ← skip service speed test
                    partSize: PART_SIZE, // ← skip service speed test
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