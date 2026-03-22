import { useState, useRef, useCallback } from 'react';
import { downloadToDisk } from '../../../shared/services/downloadToDisk';
import { downloadToDiskMultipart } from '../../../shared/services/downloadToDiskMultipart';
import {
  useStartDownloadSessionMutation,
  useCompleteDownloadSessionMutation,
  useCancelDownloadSessionMutation,
  useDownloadPartMutation
} from '../api/downloadApi';

/**
 * useDownloadTransfer Hook
 * Manages multiple simultaneous streamed downloads with session tracking.
 */
export function useDownloadTransfer() {
    const [downloads, setDownloads] = useState({});
    const controllersRef = useRef({});
    const lastUpdateRef = useRef({});

    const [startSession] = useStartDownloadSessionMutation();
    const [completeSession] = useCompleteDownloadSessionMutation();
    const [cancelSession] = useCancelDownloadSessionMutation();
    const [downloadPart] = useDownloadPartMutation();

    const updateDownloadState = useCallback((fileId, newState, force = false) => {
        const now = performance.now();
        const lastUpdate = lastUpdateRef.current[fileId] || 0;

        if (!force && now - lastUpdate < 150) {
            return;
        }

        lastUpdateRef.current[fileId] = now;

        setDownloads(prev => ({
            ...prev,
            [fileId]: {
                ...prev[fileId],
                ...newState
            }
        }));
    }, []);

    const startDownload = async ({ file, transferId, downloadSessionId, password }) => {
        const fileId =
            file.objectKey ||
            file.key ||
            Math.random().toString(36).slice(2, 11);

        updateDownloadState(fileId, {
            fileName: file.fileName || file.name,
            totalBytes: file.size || 0,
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
            updateDownloadState(fileId, { status: 'preparing' }, true);

            await startSession({
                id: transferId,
                downloadSessionId
            }).unwrap();

            const isLargeFile = (file.size || 0) > 10 * 1024 * 1024;
            let result;

            const progressHandler = ({
                downloadedBytes,
                totalBytes,
                progress,
                speedBytesPerSecond
            }) => {
                const etaSeconds =
                    speedBytesPerSecond > 0
                        ? (totalBytes - downloadedBytes) / speedBytesPerSecond
                        : 0;

                updateDownloadState(fileId, {
                    downloadedBytes,
                    totalBytes,
                    progress: Math.min(100, progress),
                    speed: speedBytesPerSecond,
                    etaSeconds,
                    status: 'downloading'
                });
            };

            if (isLargeFile) {
                console.log(
                    `useDownloadTransfer: Using multipart download for ${file.fileName || file.name}`
                );

                result = await downloadToDiskMultipart({
                    shortId: transferId,
                    file,
                    password,
                    signal: controller.signal,
                    downloadPart,
                    onProgress: progressHandler
                });
            } else {
                console.log(
                    `useDownloadTransfer: Using standard download for ${file.fileName || file.name}`
                );

                result = await downloadToDisk({
                    url: file.url,
                    fileName: file.fileName || file.name,
                    signal: controller.signal,
                    onProgress: progressHandler
                });
            }

            if (
                result?.method === 'streamed' ||
                result?.method === 'fallback' ||
                result?.method === 'multipart'
            ) {
                await completeSession({
                    id: transferId,
                    downloadSessionId
                }).unwrap();

                updateDownloadState(fileId, {
                    status: 'completed',
                    downloadedBytes: file.size || downloads[fileId]?.downloadedBytes || 0,
                    progress: 100,
                    etaSeconds: 0,
                    error: null
                }, true);
            }
        } catch (error) {
            if (error?.name === 'AbortError') {
                console.log(`Download for ${fileId} cancelled.`);

                updateDownloadState(fileId, {
                    status: 'cancelled'
                }, true);

                try {
                    await cancelSession({
                        id: transferId,
                        downloadSessionId
                    }).unwrap();
                } catch {}
            } else {
                console.error(`Download error for ${fileId}:`, error);

                updateDownloadState(fileId, {
                    status: 'failed',
                    error: error?.message || 'Download failed'
                }, true);

                try {
                    await cancelSession({
                        id: transferId,
                        downloadSessionId
                    }).unwrap();
                } catch {}
            }
        } finally {
            delete controllersRef.current[fileId];
            delete lastUpdateRef.current[fileId];
        }
    };

    const cancelDownload = useCallback((fileId) => {
        controllersRef.current[fileId]?.abort();
    }, []);

    const isSupported =
        typeof window !== 'undefined' && !!window.showSaveFilePicker;

    return {
        downloads,
        startDownload,
        cancelDownload,
        isSupported
    };
}