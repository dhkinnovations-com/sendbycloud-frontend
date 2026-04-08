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
 * In-browser Fetch + Blob strategy for universal compatibility.
 */
export function useDownloadTransfer() {
    const DEBUG_DOWNLOAD = typeof import.meta !== 'undefined' && !!import.meta.env?.DEV;
    const [downloads, setDownloads] = useState({});
    const controllersRef = useRef({});

    const lastUpdateRef = useRef({});
    const startTimeRef = useRef({});
    const lastProgressSampleRef = useRef({});
    const smoothedSpeedRef = useRef({});
    const lastLogRef = useRef({});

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
                ...(prev[fileId] || {}),
                ...newState
            }
        }));
    }, []);

    const startDownload = async ({ file, transferId, downloadSessionId, password, responseObj, totalBytesManual }) => {
        const fileId = file.objectKey || file.key || Math.random().toString(36).slice(2, 11);
        const totalBytes = file.size || 0;
        if (DEBUG_DOWNLOAD) {
            console.info('[download-hook] start', {
                transferId,
                fileId,
                fileName: file.fileName || file.name || null,
                totalBytes,
                hasZipResponseObj: !!responseObj
            });
        }

        startTimeRef.current[fileId] = performance.now();
        lastProgressSampleRef.current[fileId] = null;
        smoothedSpeedRef.current[fileId] = 0;
        lastUpdateRef.current[fileId] = 0;
        lastLogRef.current[fileId] = 0;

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
            // Signal backend session start
            await startSession({ id: transferId, downloadSessionId }).unwrap();

            const isLargeFile = totalBytes > 5 * 1024 * 1024;

            const progressHandler = ({ downloadedBytes: received, totalBytes: tBytes, progress }) => {
                const now = performance.now();
                const prevSample = lastProgressSampleRef.current[fileId];
                let rawInstant = 0;
                if (prevSample) {
                    const dtSec = (now - prevSample.time) / 1000;
                    if (dtSec >= 0.04) {
                        rawInstant = (received - prevSample.bytes) / dtSec;
                        if (!Number.isFinite(rawInstant) || rawInstant < 0) rawInstant = 0;
                        if (rawInstant > 500 * 1024 * 1024) rawInstant = prevSample.lastInstant || 0;
                    }
                }
                lastProgressSampleRef.current[fileId] = {
                    time: now,
                    bytes: received,
                    lastInstant: rawInstant || prevSample?.lastInstant || 0
                };

                let speed = smoothedSpeedRef.current[fileId] || 0;
                if (rawInstant > 0) {
                    const alpha = 0.14;
                    speed = speed * (1 - alpha) + rawInstant * alpha;
                } else if (!prevSample) {
                    const dt = (now - startTimeRef.current[fileId]) / 1000;
                    if (dt > 0.2) speed = received / dt;
                }

                smoothedSpeedRef.current[fileId] = speed;

                const resolvedTotal = tBytes || totalBytes || 0;
                const safeProgress = resolvedTotal > 0 ? Math.round((received / resolvedTotal) * 100) : progress || 0;
                const etaSeconds = speed > 0 ? (resolvedTotal - received) / speed : 0;

                updateDownloadState(fileId, {
                    downloadedBytes: received,
                    totalBytes: resolvedTotal,
                    progress: safeProgress,
                    speed,
                    etaSeconds,
                    status: 'downloading'
                });

                if (DEBUG_DOWNLOAD && now - (lastLogRef.current[fileId] || 0) > 1000) {
                    lastLogRef.current[fileId] = now;
                    console.info('[download-hook] progress', {
                        fileId,
                        received,
                        resolvedTotal,
                        progress: safeProgress,
                        speedBps: Math.round(speed)
                    });
                }
            };

            let result;
            if (isLargeFile && !responseObj) {
                if (DEBUG_DOWNLOAD) {
                    console.info('[download-hook] multipart mode', { fileId, transferId });
                }
                const isMobile = typeof window !== 'undefined' ? window.innerWidth < 640 : false;
                if (!downloadTuningCacheRef.current) {
                    try {
                        const measured = await speedTest({ method: 'GET', params: { download: 'true', size: 8 * 1024 * 1024 } }).unwrap();
                        if (measured?.mode === 'download' && measured.speedBps > 0) {
                            downloadTuningCacheRef.current = chunkAndConcurrencyFromSpeedBps(measured.speedBps, isMobile);
                        }
                    } catch (e) {
                        console.warn('Speed test failed for download tuning', e);
                    }
                    if (!downloadTuningCacheRef.current) {
                        downloadTuningCacheRef.current = chunkAndConcurrencyFromSpeedBps(isMobile ? 1024*1024*5 : 1024*1024*25, isMobile);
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
                if (DEBUG_DOWNLOAD) {
                    console.info('[download-hook] stream mode', {
                        fileId,
                        transferId,
                        isZipStream: !!responseObj
                    });
                }
                result = await downloadToDisk({
                    url: file.url,
                    responseObj,
                    totalBytesManual,
                    fileName: file.fileName || file.name,
                    signal: controller.signal,
                    onProgress: progressHandler
                });
            }

            if (result?.success) {
                await completeSession({ id: transferId, downloadSessionId }).unwrap();
                updateDownloadState(fileId, {
                    downloadedBytes: totalBytes || result.size || 0,
                    progress: 100,
                    status: 'completed'
                }, true);
                if (DEBUG_DOWNLOAD) {
                    console.info('[download-hook] completed', {
                        fileId,
                        transferId,
                        method: result.method || 'unknown'
                    });
                }
            }
            return result;
        } catch (error) {
            const isAbort = error.name === 'AbortError' || error.message === 'Aborted';
            updateDownloadState(fileId, { 
                status: isAbort ? 'cancelled' : 'failed',
                error: isAbort ? null : (error.message || 'Download failed')
            }, true);

            try {
                await cancelSession({ id: transferId, downloadSessionId }).unwrap();
            } catch (cancelErr) {
                if (DEBUG_DOWNLOAD) {
                    console.warn('[download-hook] cancel-session failed', {
                        fileId,
                        transferId,
                        message: cancelErr?.message || 'unknown'
                    });
                }
            }
            if (DEBUG_DOWNLOAD) {
                console.error('[download-hook] failed', {
                    fileId,
                    transferId,
                    isAbort,
                    message: error?.message || 'unknown'
                });
            }
            throw error;
        } finally {
            delete controllersRef.current[fileId];
            delete lastUpdateRef.current[fileId];
            delete startTimeRef.current[fileId];
            delete lastProgressSampleRef.current[fileId];
            delete smoothedSpeedRef.current[fileId];
            delete lastLogRef.current[fileId];
        }
    };

    const cancelDownload = useCallback((fileId) => {
        if (controllersRef.current[fileId]) {
            controllersRef.current[fileId].abort();
        }
    }, []);

    // Fetch + Blob approach is supported everywhere
    const isSupported = true;

    return {
        downloads,
        startDownload,
        cancelDownload,
        isSupported
    };
}
