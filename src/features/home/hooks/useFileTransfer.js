import { useState, useRef, useCallback } from 'react';
import {
    useInitiateMultipartMutation,
    useGetAllPartUrlsMutation,
    useCompleteMultipartMutation,
    useFinalizeTransferMutation,
    useSpeedTestMutation,
    useAbortMultipartMutation,
    useImportFromLinkMutation,
    useLazyGetImportJobStatusQuery
} from '../api/homeApi';
import { formatBytes } from '../../../shared/utils/formatBytes';


export const useFileTransfer = ({
    uploadedFiles,
    setUploadedFiles,
    senderEmail,
    recipients,
    setRecipients,
    transferType,
    expiresIn,
    selectedMethod,
    selfDestruct,
    isDownloadAble,
    message,
    setMessage,
    password,
    price,
    isSellMode,
    remainingBytes,
    refetchStorage,
    transferBackgroundForSendRef,
}) => {
    const [isUploading, setIsUploading] = useState(false);
    const [uploadProgress, setUploadProgress] = useState(0);
    const [uploadSpeed, setUploadSpeed] = useState(0);
    const [uploadedBytes, setUploadedBytes] = useState(0);
    const [newTransferId, setNewTransferId] = useState(null);
    const [generatedLink, setGeneratedLink] = useState(null);
    const [isEmailSuccess, setIsEmailSuccess] = useState(false);

    const [initiateMultipart] = useInitiateMultipartMutation();
    const [getAllPartUrls] = useGetAllPartUrlsMutation();
    const [completeMultipart] = useCompleteMultipartMutation();
    const [finalizeTransfer] = useFinalizeTransferMutation();
    const [speedTest] = useSpeedTestMutation();
    const [abortMultipart] = useAbortMultipartMutation();
    const [importFromLink] = useImportFromLinkMutation();
    const [getImportJobStatus] = useLazyGetImportJobStatusQuery();

    const uploadAbortRef = useRef(false);
    const activeXhrsRef = useRef(new Set());
    const activeMultipartSessionsRef = useRef([]);

    const isUploadCancelled = () => uploadAbortRef.current;

    const markSessionComplete = (uploadId, key) => {
        const s = activeMultipartSessionsRef.current.find(
            (x) => x.uploadId === uploadId && x.key === key
        );
        if (s) s.done = true;
    };

    const serverAbortInFlightSessions = useCallback(async () => {
        const errors = [];
        for (const s of activeMultipartSessionsRef.current) {
            if (s.done) continue;
            try {
                await abortMultipart({ uploadId: s.uploadId, key: s.key }).unwrap();
            } catch (e) {
                errors.push(e);
            }
        }
        return errors;
    }, [abortMultipart]);

    const uploadedBytesRef = useRef(0);
    const startTimeRef = useRef(0);
    const lastUpdateRef = useRef(0);
    const speedSamplesRef = useRef([]);

    // EMA smoothing: lower = smoother/slower to react, higher = faster/more jumpy
    const emaSpeedRef = useRef(0);
    const EMA_ALPHA = 0.15;

    const speedTestDoneRef = useRef(false);

    const isMobile =
        typeof window !== 'undefined' ? window.innerWidth < 640 : false;

    const chunkSizeRef = useRef(isMobile ? 5 * 1024 * 1024 : 20 * 1024 * 1024);
    const concurrencyLimitRef = useRef(isMobile ? 2 : 6);

    const [chunkSize, setChunkSize] = useState(chunkSizeRef.current);
    const [concurrencyLimit, setConcurrencyLimit] = useState(concurrencyLimitRef.current);

    const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

    const measureUploadSpeed = async () => {
        if (speedTestDoneRef.current) return;
        speedTestDoneRef.current = true;

        try {
            const testSize = 4 * 1024 * 1024;
            const testData = crypto.getRandomValues(new Uint8Array(testSize));
            const startTime = performance.now();

            await speedTest({
                body: testData.buffer,
                headers: { 'Content-Type': 'application/octet-stream' }
            }).unwrap();

            const duration = (performance.now() - startTime) / 1000;
            const speedBps = testSize / duration;
            const speedMbps = (speedBps * 8) / (1024 * 1024);

            const MIN_CHUNK = 8 * 1024 * 1024;
            const MAX_CHUNK = isMobile ? 32 * 1024 * 1024 : 128 * 1024 * 1024;
            const nextChunkSize = Math.round(clamp(speedBps * 0.5, MIN_CHUNK, MAX_CHUNK));

            let nextLimit;
            if (speedMbps < 20) {
                nextLimit = isMobile ? 2 : 4;
            } else if (speedMbps < 50) {
                nextLimit = isMobile ? 3 : 8;
            } else if (speedMbps < 100) {
                nextLimit = isMobile ? 4 : 12;
            } else if (speedMbps < 200) {
                nextLimit = isMobile ? 5 : 18;
            } else if (speedMbps < 400) {
                nextLimit = isMobile ? 6 : 24;
            } else if (speedMbps < 600) {
                nextLimit = isMobile ? 7 : 32;
            } else {
                nextLimit = isMobile ? 8 : 40; // 600Mbps+
            }

            chunkSizeRef.current = nextChunkSize;
            concurrencyLimitRef.current = nextLimit;
            setChunkSize(nextChunkSize);
            setConcurrencyLimit(nextLimit);
        } catch {
            speedTestDoneRef.current = false;
        }
    };

    const uploadFilePart = async (
        file,
        uploadId,
        key,
        partNumber,
        activeChunkSize,
        onProgressDelta,
        partUrl,
        retryCount = 0
    ) => {
        if (isUploadCancelled()) {
            return Promise.reject(new Error('UPLOAD_CANCELLED'));
        }

        const start = (partNumber - 1) * activeChunkSize;
        const end = Math.min(start + activeChunkSize, file.size);
        const chunk = file.slice(start, end);

        return new Promise((resolve, reject) => {
            const xhr = new XMLHttpRequest();
            let lastLoaded = 0;
            let committedBytes = 0;

            activeXhrsRef.current.add(xhr);
            const cleanupXhr = () => {
                activeXhrsRef.current.delete(xhr);
            };

            xhr.addEventListener('loadend', cleanupXhr, { once: true });

            xhr.upload.addEventListener('progress', (event) => {
                if (isUploadCancelled() || !event.lengthComputable) return;
                const delta = event.loaded - lastLoaded;
                lastLoaded = event.loaded;
                committedBytes += delta;
                onProgressDelta(delta);
            });

            xhr.onreadystatechange = () => {
                if (xhr.readyState !== 4) return;

                if (xhr.status === 0) {
                    reject(new Error('UPLOAD_CANCELLED'));
                    return;
                }

                if (isUploadCancelled()) {
                    reject(new Error('UPLOAD_CANCELLED'));
                    return;
                }

                if (xhr.status >= 200 && xhr.status < 300) {
                    const etag = xhr.getResponseHeader('ETag');
                    if (!etag) {
                        reject(new Error(`No ETag found for part ${partNumber}`));
                        return;
                    }
                    resolve({ PartNumber: partNumber, ETag: etag.replace(/"/g, '') });
                } else {
                    if (committedBytes > 0) onProgressDelta(-committedBytes);
                    if (isUploadCancelled()) {
                        reject(new Error('UPLOAD_CANCELLED'));
                    } else if (retryCount < 3) {
                        resolve(
                            uploadFilePart(
                                file, uploadId, key, partNumber, activeChunkSize, onProgressDelta, partUrl, retryCount + 1
                            )
                        );
                    } else {
                        reject(new Error(`Status ${xhr.status}`));
                    }
                }
            };

            xhr.onerror = () => {
                if (isUploadCancelled()) {
                    reject(new Error('UPLOAD_CANCELLED'));
                    return;
                }
                if (committedBytes > 0) onProgressDelta(-committedBytes);
                if (retryCount < 3) {
                    resolve(
                        uploadFilePart(
                            file, uploadId, key, partNumber, activeChunkSize, onProgressDelta, partUrl, retryCount + 1
                        )
                    );
                } else {
                    reject(new Error('Network error'));
                }
            };

            xhr.open('PUT', partUrl);
            xhr.send(chunk);
        });
    };

    const processFile = async (file, onProgressDelta, prefetched = null) => {
        if (isUploadCancelled()) {
            throw new Error('UPLOAD_CANCELLED');
        }

        const activeChunkSize = chunkSizeRef.current;

        const { uploadId, key } = prefetched
            ? prefetched
            : await initiateMultipart({ fileName: file.webkitRelativePath || file.name, fileType: file.type }).unwrap();

        if (isUploadCancelled()) {
            throw new Error('UPLOAD_CANCELLED');
        }

        const totalParts = Math.ceil(file.size / activeChunkSize);

        if (!totalParts || totalParts === 0) {
            console.error(`[UPLOAD] Skipping ${file.webkitRelativePath || file.name} — invalid size: ${file.size}`);
            throw new Error(`File "${file.webkitRelativePath || file.name}" appears to be empty or invalid (size: ${file.size} bytes)`);
        }

        const parts = [];
        let isRejected = false;

        const { urls } = await getAllPartUrls({ uploadId, key, totalParts }).unwrap();

        if (isUploadCancelled()) {
            throw new Error('UPLOAD_CANCELLED');
        }

        return new Promise((resolve, reject) => {
            const failOnce = (err) => {
                if (isRejected) return;
                isRejected = true;
                reject(err);
            };

            const queue = Array.from({ length: totalParts }, (_, i) => i + 1);
            let activeParts = 0;

            const runNext = () => {
                if (isUploadCancelled()) {
                    failOnce(new Error('UPLOAD_CANCELLED'));
                    return;
                }
                if (isRejected) return;

                if (queue.length === 0 && activeParts === 0) {
                    if (isUploadCancelled()) {
                        failOnce(new Error('UPLOAD_CANCELLED'));
                        return;
                    }
                    const sortedParts = [...parts].sort((a, b) => a.PartNumber - b.PartNumber);
                    console.log(`[UPLOAD] Completing ${file.webkitRelativePath || file.name} with ${sortedParts.length} parts`);
                    completeMultipart({ uploadId, key, parts: sortedParts })
                        .unwrap()
                        .then(() => {
                            markSessionComplete(uploadId, key);
                            resolve({ fileName: file.webkitRelativePath || file.name, key, size: file.size });
                        })
                        .catch(failOnce);
                    return;
                }

                const currentLimit = concurrencyLimitRef.current;

                while (queue.length > 0 && activeParts < currentLimit && !isRejected && !isUploadCancelled()) {
                    const partNumber = queue.shift();
                    activeParts++;

                    const partUrl = urls[partNumber - 1];

                    uploadFilePart(
                        file, uploadId, key, partNumber,
                        activeChunkSize, onProgressDelta, partUrl
                    )
                        .then((result) => {
                            if (isRejected) return;
                            if (isUploadCancelled()) {
                                activeParts--;
                                failOnce(new Error('UPLOAD_CANCELLED'));
                                return;
                            }
                            parts.push(result);
                            activeParts--;
                            runNext();
                        })
                        .catch((err) => {
                            activeParts--;
                            failOnce(err);
                        });
                }
            };

            runNext();
        });
    };

    const runLimitedParallel = async (items, limit, worker) => {
        const results = new Array(items.length);
        let nextIndex = 0;
        const runners = Array.from({ length: Math.min(limit, items.length) }, async () => {
            while (true) {
                const i = nextIndex++;
                if (i >= items.length) return;
                if (isUploadCancelled()) {
                    throw new Error('UPLOAD_CANCELLED');
                }
                results[i] = await worker(items[i], i);
            }
        });
        await Promise.all(runners);
        return results;
    };

    const [remoteTotalBytes, setRemoteTotalBytes] = useState(0);

    const resetUploadingUi = () => {
        setIsUploading(false);
        setUploadProgress(0);
        setUploadSpeed(0);
        setUploadedBytes(0);
        setRemoteTotalBytes(0);
        uploadedBytesRef.current = 0;
        emaSpeedRef.current = 0;
        speedSamplesRef.current = [];
        lastUpdateRef.current = 0;
    };

    const cancelUpload = useCallback(async () => {
        uploadAbortRef.current = true;
        for (const xhr of Array.from(activeXhrsRef.current)) {
            try {
                xhr.abort();
            } catch (e) {
                /* ignore */
            }
        }
        activeXhrsRef.current = new Set();
        const serverErrors = await serverAbortInFlightSessions();
        resetUploadingUi();
        return { serverCleanupOk: serverErrors.length === 0, serverErrors };
    }, [serverAbortInFlightSessions]);

    const handleTransfer = async () => {
        if (!uploadedFiles.length) return alert('Please add files first');

        uploadAbortRef.current = false;
        activeXhrsRef.current = new Set();
        activeMultipartSessionsRef.current = [];

        setIsUploading(true);
        setUploadProgress(0);
        setUploadSpeed(0);
        setUploadedBytes(0);
        setRemoteTotalBytes(0);

        uploadedBytesRef.current = 0;
        startTimeRef.current = performance.now();
        lastUpdateRef.current = 0;
        speedSamplesRef.current = [];
        emaSpeedRef.current = 0;

        try {
            const allFiles = [];
            uploadedFiles.forEach(item =>
                item._isFolder ? allFiles.push(...item.files) : allFiles.push(item)
            );
            const localFiles = allFiles.filter(f => !f.isRemote);
            const remoteFiles = allFiles.filter(f => f.isRemote);

            const totalBytes = allFiles.reduce((acc, f) => acc + f.size, 0);

            // ✅ Storage limit check
            if (totalBytes > remainingBytes) {
                alert(`Insufficient storage! You are trying to upload ${formatBytes(totalBytes)}, but only have ${formatBytes(remainingBytes)} remaining.`);
                setIsUploading(false); // Reset state
                return;
            }

            // ✅ Debug log to see which file has size 0
            console.log('[UPLOAD] Files:', localFiles.map(f => ({ name: f.webkitRelativePath || f.name, size: f.size })));
            console.log('[UPLOAD] Remote Links:', remoteFiles.map(f => f.url));

            if (remoteFiles.length === 1 && localFiles.length === 0) {
                // ─── CLOUD IMPORT FLOW ───
                // NOTE: setIsUploading(true) was already called above — the circular
                // progress card is already visible before we even hit the API.

                const urlString = remoteFiles[0].url;
                const { jobId } = await importFromLink({
                    sourceUrl: urlString,
                    senderEmail,
                    recevierEmails: recipients,
                    expireIn: expiresIn,
                    password,
                    selfDestruct,
                    message,
                    getShareableLink: selectedMethod === 'link',
                }).unwrap();

                let cancelled = false;
                const checkCancelInterval = setInterval(() => {
                    if (isUploadCancelled()) {
                        cancelled = true;
                        clearInterval(checkCancelInterval);
                    }
                }, 300);

                // Sliding-window speed samples — same approach as local multipart uploads
                const importSpeedSamples = [];   // [{ time, bytes }]
                let importEmaSpeed = 0;
                const IMPORT_EMA_ALPHA = 0.2;    // slightly more reactive than local (0.15)

                // Poll every 300 ms — backend writes every 150 ms so we never miss an update
                const INTERVAL_MS = 300;

                await new Promise((resolve, reject) => {
                    const poll = async () => {
                        if (cancelled) {
                            setIsUploading(false);
                            return reject(new Error('UPLOAD_CANCELLED'));
                        }

                        try {
                            const result = await getImportJobStatus(jobId).unwrap();

                            const bytes = result.bytesTransferred ?? 0;
                            const total = result.totalBytes ?? 0;

                            // Update displayed bytes & total
                            setUploadedBytes(bytes);
                            if (total > 0) setRemoteTotalBytes(total);

                            // Use server-reported percentage (already 0–99 until done)
                            setUploadProgress(result.progress ?? 0);

                            // ── Speed: sliding 6-second window + EMA smoothing ──
                            const nowMs = Date.now();
                            importSpeedSamples.push({ time: nowMs, bytes });

                            // Prune samples older than 6 s
                            while (importSpeedSamples.length > 2 && nowMs - importSpeedSamples[0].time > 6000) {
                                importSpeedSamples.shift();
                            }

                            if (importSpeedSamples.length >= 2) {
                                const first = importSpeedSamples[0];
                                const last  = importSpeedSamples[importSpeedSamples.length - 1];
                                const dt = (last.time - first.time) / 1000;
                                if (dt > 0.1 && last.bytes > first.bytes) {
                                    const rawSpeed = (last.bytes - first.bytes) / dt;
                                    importEmaSpeed = importEmaSpeed === 0
                                        ? rawSpeed
                                        : IMPORT_EMA_ALPHA * rawSpeed + (1 - IMPORT_EMA_ALPHA) * importEmaSpeed;
                                    setUploadSpeed(importEmaSpeed);
                                }
                            }

                            if (result.jobStatus === 'done') {
                                clearInterval(checkCancelInterval);
                                setUploadProgress(100);
                                if (total > 0) setUploadedBytes(total);

                                // Short pause so user sees 100% before card switches
                                setTimeout(() => {
                                    if (selectedMethod === 'link' && result.shareLink) {
                                        setGeneratedLink(result.shareLink);
                                    } else if (selectedMethod === 'email') {
                                        setIsEmailSuccess(true);
                                    } else {
                                        alert('Transfer successful!');
                                    }
                                    setUploadedFiles([]);
                                    setRecipients([]);
                                    setMessage('');
                                    setIsUploading(false);
                                    resolve();
                                }, 1000);
                                return;
                            }

                            if (result.jobStatus === 'failed' || result.jobStatus === 'canceled') {
                                clearInterval(checkCancelInterval);
                                setIsUploading(false);
                                alert(result.errorMessage || 'Import failed on the server');
                                return resolve();
                            }

                            setTimeout(poll, INTERVAL_MS);
                        } catch (err) {
                            console.error('Import poll error:', err);
                            clearInterval(checkCancelInterval);
                            setIsUploading(false);
                            return reject(err);
                        }
                    };

                    poll();
                });

                return; // cloud import handled everything
            }

            // ─── STANDARD MULTIPART UPLOAD FLOW ───
            await measureUploadSpeed();

            if (isUploadCancelled()) {
                await serverAbortInFlightSessions();
                return;
            }

            let completedFiles = [];

            if (localFiles.length > 0) {
                const multipartResults = await Promise.all(
                    localFiles.map((file) =>
                        initiateMultipart({ fileName: file.name, fileType: file.type }).unwrap()
                    )
                );

                activeMultipartSessionsRef.current = multipartResults.map((r) => ({
                    uploadId: r.uploadId,
                    key: r.key,
                    done: false
                }));

                if (isUploadCancelled()) {
                    await serverAbortInFlightSessions();
                    return;
                }

                const throttleProgressUpdate = (delta) => {
                    if (isUploadCancelled()) return;
                    uploadedBytesRef.current += delta;
                    const now = performance.now();

                    // Throttle to 300ms — halved frequency reduces noise spikes
                    if (now - lastUpdateRef.current < 300 && uploadedBytesRef.current < totalBytes) return;
                    lastUpdateRef.current = now;

                    const totalUploaded = uploadedBytesRef.current;
                    setUploadedBytes(totalUploaded);
                    setUploadProgress(Math.round((totalUploaded / totalBytes) * 100));

                    // Add sample to sliding window
                    const samples = speedSamplesRef.current;
                    samples.push({ time: now, bytes: totalUploaded });

                    // Prune samples older than 8 seconds (was 3s — longer window = more stable anchor)
                    while (samples.length > 2 && now - samples[0].time > 8000) samples.shift();

                    // Compute raw speed from window
                    let rawSpeed = 0;
                    if (samples.length >= 2) {
                        const first = samples[0];
                        const last = samples[samples.length - 1];
                        const dt = (last.time - first.time) / 1000;
                        if (dt > 0.1) rawSpeed = (last.bytes - first.bytes) / dt;
                    } else {
                        const dt = (now - startTimeRef.current) / 1000;
                        if (dt > 0) rawSpeed = totalUploaded / dt;
                    }

                    // EMA smoothing: blend raw reading into running average.
                    // First sample bootstraps directly to avoid starting from 0.
                    if (emaSpeedRef.current === 0) {
                        emaSpeedRef.current = rawSpeed;
                    } else {
                        emaSpeedRef.current = EMA_ALPHA * rawSpeed + (1 - EMA_ALPHA) * emaSpeedRef.current;
                    }

                    setUploadSpeed(emaSpeedRef.current);
                };

                if (isUploadCancelled()) {
                    return;
                }

                const fileConcurrency = isMobile ? 2 : 4;
                completedFiles = await runLimitedParallel(
                    localFiles,
                    fileConcurrency,
                    (file, index) => processFile(file, throttleProgressUpdate, multipartResults[index])
                );
            }

            if (isUploadCancelled()) {
                return;
            }

            // Combine local and remote for finalization
            const allCompleted = [
                ...completedFiles.map(f => ({ name: f.fileName, key: f.key, size: f.size })),
                ...remoteFiles.map(f => ({ name: f.name, url: f.url, size: 0, isRemote: true }))
            ];

            setUploadedBytes(totalBytes);
            setUploadProgress(100);

            const hasFolder = uploadedFiles.some(item => item._isFolder);
            const tTypeLower = String(transferType || '').toLowerCase();
            const uploadType = 
                tTypeLower === 'video' || tTypeLower === 'videos' ? 'Videos' : 
                (tTypeLower === 'folders' || tTypeLower === 'folder' || hasFolder) ? 'Folder' : 
                'File';

            const bgSnap = transferBackgroundForSendRef?.current || {};

            const finalizeResponse = await finalizeTransfer({
                body: {
                    senderEmail,
                    recevierEmails: recipients,
                    files: allCompleted,
                    totalSize: totalBytes,
                    expireIn: expiresIn === 'never' ? 'never' : `${expiresIn}d`,
                    password: password || undefined,
                    price: price && parseFloat(price) > 0 ? parseFloat(price) : undefined,
                    selfDestruct,
                    message: message || undefined,
                    msg: message || undefined,
                    downloadable: (tTypeLower === 'video' || tTypeLower === 'videos') ? isDownloadAble : false,
                    type: (tTypeLower === 'video' || tTypeLower === 'videos') ? 'Video' : 'File',
                    uploadType,
                    background: bgSnap.background || '',
                    backgroundType: bgSnap.backgroundType || '',
                    backgroundLink: bgSnap.backgroundLink || '',
                },
                params: {
                    getShareableLink: selectedMethod === 'link',
                    selfDestruct,
                    isDownloadAble: (tTypeLower === 'video' || tTypeLower === 'videos') ? isDownloadAble : false
                }
            }).unwrap();

            if (finalizeResponse.shortId) setNewTransferId(finalizeResponse.shortId);
            if (selectedMethod === 'link' && finalizeResponse.shareLink) {
                setGeneratedLink(finalizeResponse.shareLink);
            } else if (selectedMethod === 'email') {
                setIsEmailSuccess(true);
            } else {
                alert('Transfer successful!');
            }

            // Always clear uploader state on success as requested
            setUploadedFiles([]);
            setRecipients([]);
            setMessage('');
            speedTestDoneRef.current = false;

            // Refresh storage details
            try {
                if (refetchStorage) refetchStorage();
            } catch (e) {
                console.warn('Could not refetch storage:', e);
            }

        } catch (err) {
            if (isUploadCancelled() || err?.message === 'UPLOAD_CANCELLED') {
                return;
            }
            console.error('Transfer error:', err);
            const details = err?.data?.message || err?.data?.error || err?.message || 'Unknown error';
            alert('Transfer failed: ' + details);
        } finally {
            setIsUploading(false);
        }
    };

    return {
        isUploading,
        uploadProgress,
        uploadSpeed,
        uploadedBytes,
        totalBytes: remoteTotalBytes > 0 ? remoteTotalBytes : uploadedFiles.reduce((acc, item) => {
            return acc + (item._isFolder ? item.files.reduce((a, b) => a + b.size, 0) : (item.size || 0));
        }, 0),
        generatedLink,
        newTransferId,
        isEmailSuccess,
        setIsEmailSuccess,
        setGeneratedLink,
        handleTransfer,
        cancelUpload,
        measureUploadSpeed,
        chunkSize,
        concurrencyLimit
    };
};