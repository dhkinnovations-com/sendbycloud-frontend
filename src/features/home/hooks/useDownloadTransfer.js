import { useState, useRef, useCallback } from 'react';
import { downloadToDisk } from '../../../shared/services/downloadToDisk';
import { downloadToDiskMultipart } from '../../../shared/services/downloadToDiskMultipart';
import {
    useStartDownloadSessionMutation,
    useCompleteDownloadSessionMutation,
    useCancelDownloadSessionMutation,
    useDownloadPartMutation
} from '../api/downloadApi';
import { BASE_URL, home_url } from '../../../app/constant';

/**
 * useDownloadTransfer Hook
 * Optimized for high-throughput downloads and smooth UI updates.
 */
export function useDownloadTransfer() {
    const [downloads, setDownloads] = useState({});
    const controllersRef = useRef({});

    // Refs for throttling state updates
    const lastUpdateRef = useRef({}); // { fileId: timestamp }

    // API Mutations
    const [startSession] = useStartDownloadSessionMutation();
    const [completeSession] = useCompleteDownloadSessionMutation();
    const [cancelSession] = useCancelDownloadSessionMutation();
    const [downloadPart] = useDownloadPartMutation();

    const updateDownloadState = useCallback((fileId, newState, force = false) => {
        const now = performance.now();
        const lastUpdate = lastUpdateRef.current[fileId] || 0;

        // Throttle updates to Every 150ms unless it's a critical state change (completed/failed/started)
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
        const fileId = file.objectKey || file.key || Math.random().toString(36).substr(2, 9);

        // 1. Initial State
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
            // 2. Notify backend: download-start
            updateDownloadState(fileId, { status: 'preparing' }, true);
            // Run in background to not block the download start!
            startSession({ id: transferId, downloadSessionId }).unwrap().catch(err => {
                console.error('startSession failed:', err);
            });

            // 3. Start download
            console.log('🔍 Download decision:', {
                fileSize: file?.size,
                isLarge: (file?.size || 0) > 5242880,
                hasFile: !!file,
                hasDownloadPart: !!downloadPart,
                url: file?.url?.slice(0, 60)
            });
            console.log('file object:', JSON.stringify(file, null, 2));

            const isLargeFile = (file.size || 0) > 5242880; // 5MB
            let result;

            const progressHandler = ({ downloadedBytes, totalBytes, progress, speedBytesPerSecond }) => {
                const etaSeconds = speedBytesPerSecond > 0 ? (totalBytes - downloadedBytes) / speedBytesPerSecond : 0;

                updateDownloadState(fileId, {
                    downloadedBytes,
                    progress,
                    speed: speedBytesPerSecond,
                    etaSeconds,
                    status: 'downloading'
                });
            };

            if (isLargeFile) {
                console.log(`useDownloadTransfer: Using optimized multipart download for ${file.fileName || file.name}`);
                result = await downloadToDiskMultipart({
                    shortId: transferId,
                    file,
                    password,
                    signal: controller.signal,
                    downloadPart,
                    onProgress: progressHandler
                });
            } else {
                console.log(`useDownloadTransfer: Using standard download for ${file.fileName || file.name}`);
                
                let downloadUrl = file.url;
                if (!downloadUrl && file.key && transferId) {
                    downloadUrl = `${BASE_URL}${home_url}/stream/${transferId}?key=${file.key}`;
                }
                
                // Fix for 144KB downloading bug
                if (!downloadUrl) {
                    throw new Error("Missing file URL or object key. Cannot start standard download.");
                }
                
                result = await downloadToDisk({
                    url: downloadUrl,
                    fileName: file.fileName || file.name,
                    signal: controller.signal,
                    onProgress: progressHandler
                });
            }

            // 4. Notify backend: complete
            if (result.success) {
                await completeSession({ id: transferId, downloadSessionId }).unwrap();
                updateDownloadState(fileId, { status: 'completed', progress: 100 }, true);
            }

        } catch (error) {
            if (error.name === 'AbortError') {
                updateDownloadState(fileId, { status: 'cancelled' }, true);
                try { await cancelSession({ id: transferId, downloadSessionId }).unwrap(); } catch (_) { }
            } else {
                console.error(`Download error for ${fileId}:`, error);
                updateDownloadState(fileId, { status: 'failed', error: error.message }, true);
                try { await cancelSession({ id: transferId, downloadSessionId }).unwrap(); } catch (_) { }
            }
        } finally {
            delete controllersRef.current[fileId];
            delete lastUpdateRef.current[fileId];
        }
    };

    const cancelDownload = useCallback(async (fileId) => {
        if (controllersRef.current[fileId]) {
            controllersRef.current[fileId].abort();
        }
    }, []);

    const isSupported = typeof window !== 'undefined' && !!window.showSaveFilePicker;

    return {
        downloads,
        startDownload,
        cancelDownload,
        isSupported
    };
}