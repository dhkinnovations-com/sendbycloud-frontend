import { useState, useRef, useCallback } from 'react';
import { downloadToDisk } from '../../../shared/services/downloadToDisk';
import { downloadToDiskMultipart } from '../../../shared/services/downloadToDiskMultipart';
import {
    useStartDownloadSessionMutation,
    useCompleteDownloadSessionMutation,
    useCancelDownloadSessionMutation,
    useDownloadPartMutation
} from '../api/downloadApi';

export function useDownloadTransfer() {
    const [downloads, setDownloads] = useState({});
    const controllersRef = useRef({});
    const lastUpdateRef = useRef({});
    const startTimeRef = useRef({});
    const speedSamplesRef = useRef({});

    const [startSession] = useStartDownloadSessionMutation();
    const [completeSession] = useCompleteDownloadSessionMutation();
    const [cancelSession] = useCancelDownloadSessionMutation();
    const [downloadPart] = useDownloadPartMutation();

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

            const progressHandler = ({ downloadedBytes, totalBytes: incomingTotal, progress }) => {
                const now = performance.now();
                const resolvedTotal = incomingTotal || totalBytes || 0;

                const samples = speedSamplesRef.current[fileId] || [];
                samples.push({ time: now, bytes: downloadedBytes });
                while (samples.length > 2 && now - samples[0].time > 3000) samples.shift();
                speedSamplesRef.current[fileId] = samples;

                let speed = 0;
                if (samples.length >= 2) {
                    const f = samples[0], l = samples[samples.length - 1];
                    const dt = (l.time - f.time) / 1000;
                    if (dt > 0.05) speed = (l.bytes - f.bytes) / dt;
                } else {
                    const dt = (now - startTimeRef.current[fileId]) / 1000;
                    if (dt > 0) speed = downloadedBytes / dt;
                }

                const safeProgress = resolvedTotal > 0
                    ? Math.round((downloadedBytes / resolvedTotal) * 100)
                    : progress || 0;

                const etaSeconds = speed > 0 ? (resolvedTotal - downloadedBytes) / speed : 0;

                updateDownloadState(fileId, {
                    downloadedBytes,
                    totalBytes: resolvedTotal,
                    progress: safeProgress,
                    speed,
                    etaSeconds,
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
                result = await downloadToDiskMultipart({
                    shortId: transferId,
                    file,
                    password,
                    signal: controller.signal,
                    downloadPart,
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