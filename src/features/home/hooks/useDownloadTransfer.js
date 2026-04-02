import { useState, useRef, useCallback } from 'react';
import { downloadToDisk } from '../../../shared/services/downloadToDisk';
import { downloadToDiskMultipart } from '../../../shared/services/downloadToDiskMultipart';
import {
    useStartDownloadSessionMutation,
    useCompleteDownloadSessionMutation,
    useCancelDownloadSessionMutation,
    useDownloadPartMutation
} from '../api/downloadApi';

const BASE_URL = 'https://sbcbackend.sendbycloud.com';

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

            const isLargeFile = totalBytes > 5 * 1024 * 1024;

            const progressHandler = ({
                downloadedBytes,
                totalBytes: incomingTotal,
                progress,
                speedBytesPerSecond
            }) => {
                const now = performance.now();
                const resolvedTotal = incomingTotal || totalBytes || 0;

                const samples = speedSamplesRef.current[fileId] || [];
                samples.push({ time: now, bytes: downloadedBytes });
                while (samples.length > 2 && now - samples[0].time > 3000) samples.shift();
                speedSamplesRef.current[fileId] = samples;

                let speed = speedBytesPerSecond || 0;
                if (!speed) {
                    if (samples.length >= 2) {
                        const f = samples[0], l = samples[samples.length - 1];
                        const dt = (l.time - f.time) / 1000;
                        if (dt > 0) speed = (l.bytes - f.bytes) / dt;
                    } else {
                        const dt = (now - startTimeRef.current[fileId]) / 1000;
                        if (dt > 0) speed = downloadedBytes / dt;
                    }
                }

                updateDownloadState(fileId, {
                    downloadedBytes,
                    totalBytes: resolvedTotal,
                    progress: resolvedTotal > 0
                        ? Math.round((downloadedBytes / resolvedTotal) * 100)
                        : progress || 0,
                    speed,
                    etaSeconds: speed > 0 ? (resolvedTotal - downloadedBytes) / speed : 0,
                    status: 'downloading'
                });
            };

            let result;

            if (!isLargeFile) {
                result = await downloadToDisk({
                    url: file.url,
                    fileName: file.fileName || file.name,
                    signal: controller.signal,
                    onProgress: progressHandler
                });
            } else {
                const isMobile = window.innerWidth < 640;

                // ── Measure real speed from R2 directly ──
                // Find this:

                // Replace with:
                const PART_SIZE = isMobile ? 8 * 1024 * 1024 : 16 * 1024 * 1024;
                const concurrency = isMobile ? 10 : 40; let firstChunkData = null;
                console.log("PART_SIZE", PART_SIZE, "concurrency", concurrency);
                try {
                    const TEST = Math.min(2 * 1024 * 1024, totalBytes);
                    const testStart = performance.now();

                    const testRes = await fetch(file.url, {
                        headers: { Range: `bytes=0-${TEST - 1}` },
                        signal: controller.signal
                    });

                    if (testRes.ok || testRes.status === 206) {
                        const reader = testRes.body.getReader();
                        const savedChunks = [];
                        let received = 0;

                        while (true) {
                            const { done, value } = await reader.read();
                            if (done) break;
                            savedChunks.push(value);
                            received += value.byteLength;
                        }

                        const speedBps = received / ((performance.now() - testStart) / 1000);
                        const speedMbps = (speedBps * 8) / (1024 * 1024);

                        // chunk size = speed / 10 (clamped)
                        const MIN = isMobile ? 4 * 1024 * 1024 : 8 * 1024 * 1024;
                        const MAX = isMobile ? 16 * 1024 * 1024 : 32 * 1024 * 1024;
                        PART_SIZE = Math.round(Math.min(MAX, Math.max(MIN, speedBps / 10)));

                        if (speedMbps < 50) concurrency = isMobile ? 3 : 8;
                        else if (speedMbps < 100) concurrency = isMobile ? 4 : 12;
                        else if (speedMbps < 200) concurrency = isMobile ? 5 : 18;
                        else if (speedMbps < 400) concurrency = isMobile ? 6 : 24;
                        else if (speedMbps < 600) concurrency = isMobile ? 7 : 30;
                        else concurrency = isMobile ? 8 : 36;

                        // Save the 2MB — don't waste it
                        firstChunkData = savedChunks;

                        console.log(`[speedtest] R2 real: ${speedMbps.toFixed(0)}Mbps → chunk=${(PART_SIZE / 1024 / 1024).toFixed(1)}MB workers=${concurrency}`);
                    }
                } catch (e) {
                    console.warn('[speedtest] failed, using defaults:', e.message);
                }

                // ── Batch sign all parts upfront ──
                let signedParts = null;
                try {
                    const objectKey = file.objectKey || file.key || file.fileKey;
                    const res = await fetch(
                        `${BASE_URL}/api/download/get-all-download-part-urls/${transferId}`,
                        {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({
                                key: objectKey,
                                partSize: PART_SIZE,
                                totalSize: totalBytes,
                                password: password || ""
                            }),
                            signal: controller.signal
                        }
                    );
                    if (res.ok) {
                        const data = await res.json();
                        if (data.status && data.parts) {
                            signedParts = data.parts;
                            console.log(`[download] batch signed ${signedParts.length} parts`);
                        }
                    }
                } catch (e) {
                    console.warn('[download] batch sign failed:', e.message);
                }

                result = await downloadToDiskMultipart({
                    shortId: transferId,
                    file,
                    password,
                    signal: controller.signal,
                    downloadPart,
                    signedParts,
                    firstChunkData,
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
            delete controllersRef.current[fileId];
            delete lastUpdateRef.current[fileId];
            delete startTimeRef.current[fileId];
            delete speedSamplesRef.current[fileId];
        }
    };

    const cancelDownload = useCallback((fileId) => {
        controllersRef.current[fileId]?.abort();
    }, []);

    const isSupported = typeof window !== 'undefined' && !!window.showSaveFilePicker;

    return { downloads, startDownload, cancelDownload, isSupported };
}