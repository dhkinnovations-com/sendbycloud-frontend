import { useState, useRef, useCallback } from 'react';
import { downloadToDisk } from '../../../shared/services/downloadToDisk';
import { downloadToDiskMultipart } from '../../../shared/services/downloadToDiskMultipart';
import { chunkAndConcurrencyFromSpeedBps } from '../../../shared/utils/transferSpeedTuning';
import {
  useStartDownloadSessionMutation,
  useCompleteDownloadSessionMutation,
  useCancelDownloadSessionMutation,
  useGetAllDownloadPartUrlsMutation
} from '../api/downloadApi';
import { useSpeedTestMutation } from '../api/homeApi';

/**
 * useDownloadTransfer Hook
 * Download speed calculation aligned with upload hook.
 */
export function useDownloadTransfer() {
    const [downloads, setDownloads] = useState({});
    const controllersRef = useRef({});

    // Throttle + smoothing refs per file
    const lastUpdateRef = useRef({});      // { [fileId]: timestamp }
    const startTimeRef = useRef({});       // { [fileId]: timestamp }
    const speedSamplesRef = useRef({});    // { [fileId]: [{ time, bytes }] }

    const [startSession] = useStartDownloadSessionMutation();
    const [completeSession] = useCompleteDownloadSessionMutation();
    const [cancelSession] = useCancelDownloadSessionMutation();
    const [getAllDownloadPartUrls] = useGetAllDownloadPartUrlsMutation();
    const [speedTest] = useSpeedTestMutation();
    const downloadTuningCacheRef = useRef(null);

    const updateDownloadState = useCallback((fileId, newState, force = false) => {
        const now = performance.now();
        const lastUpdate = lastUpdateRef.current[fileId] || 0;

        if (!force && now - lastUpdate < 150) return;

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

        const totalBytes = file.size || 0;

        // Init refs for this file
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

            const isLargeFile = totalBytes > 5 * 1024 * 1024;

            const progressHandler = ({
                downloadedBytes,
                totalBytes: incomingTotalBytes,
                progress
            }) => {
                const now = performance.now();
                const resolvedTotalBytes = incomingTotalBytes || totalBytes || 0;

                // Same moving-window logic as upload hook
                const samples = speedSamplesRef.current[fileId] || [];
                samples.push({ time: now, bytes: downloadedBytes });

                // Keep only last 3 seconds of samples
                while (samples.length > 2 && now - samples[0].time > 3000) {
                    samples.shift();
                }

                speedSamplesRef.current[fileId] = samples;

                let speed = 0;

                if (samples.length >= 2) {
                    const first = samples[0];
                    const last = samples[samples.length - 1];
                    const dt = (last.time - first.time) / 1000;
                    if (dt > 0) {
                        speed = (last.bytes - first.bytes) / dt;
                    }
                } else {
                    const dt = (now - startTimeRef.current[fileId]) / 1000;
                    if (dt > 0) {
                        speed = downloadedBytes / dt;
                    }
                }

                const safeProgress = resolvedTotalBytes > 0
                    ? Math.round((downloadedBytes / resolvedTotalBytes) * 100)
                    : progress || 0;

                const etaSeconds = speed > 0
                    ? (resolvedTotalBytes - downloadedBytes) / speed
                    : 0;

                updateDownloadState(fileId, {
                    downloadedBytes,
                    totalBytes: resolvedTotalBytes,
                    progress: safeProgress,
                    speed,
                    etaSeconds,
                    status: 'downloading'
                });
            };

            let result;

            if (isLargeFile) {
                const isMobile =
                    typeof window !== 'undefined' ? window.innerWidth < 640 : false;

                if (!downloadTuningCacheRef.current) {
                    try {
                        const measured = await speedTest({
                            method: 'GET',
                            params: {
                                download: 'true',
                                size: 8 * 1024 * 1024
                            }
                        }).unwrap();

                        if (measured?.mode === 'download' && measured.speedBps > 0) {
                            downloadTuningCacheRef.current = chunkAndConcurrencyFromSpeedBps(
                                measured.speedBps,
                                isMobile
                            );
                        }
                    } catch (e) {
                        console.warn('Download speed test failed, using fallback tuning', e);
                    }

                    if (!downloadTuningCacheRef.current) {
                        downloadTuningCacheRef.current = chunkAndConcurrencyFromSpeedBps(
                            isMobile ? 6 * 1024 * 1024 : 25 * 1024 * 1024,
                            isMobile
                        );
                    }
                }

                result = await downloadToDiskMultipart({
                    shortId: transferId,
                    file,
                    password,
                    signal: controller.signal,
                    tuning: downloadTuningCacheRef.current,
                    getAllDownloadPartUrls: (args) => getAllDownloadPartUrls(args).unwrap(),
                    onProgress: progressHandler
                });
            } else {
                result = await downloadToDisk({
                    url: file.url,
                    fileName: file.fileName || file.name,
                    signal: controller.signal,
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
                try {
                    await cancelSession({ id: transferId, downloadSessionId }).unwrap();
                } catch (_) {}
            } else {
                console.error(`Download error for ${fileId}:`, error);
                updateDownloadState(fileId, {
                    status: 'failed',
                    error: error.message || 'Download failed'
                }, true);

                try {
                    await cancelSession({ id: transferId, downloadSessionId }).unwrap();
                } catch (_) {}
            }
        } finally {
            delete controllersRef.current[fileId];
            delete lastUpdateRef.current[fileId];
            delete startTimeRef.current[fileId];
            delete speedSamplesRef.current[fileId];
        }
    };

    const cancelDownload = useCallback((fileId) => {
        if (controllersRef.current[fileId]) {
            controllersRef.current[fileId].abort();
        }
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