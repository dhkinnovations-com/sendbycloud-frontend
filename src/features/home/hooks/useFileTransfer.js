import { useState, useRef } from 'react';
import {
    useInitiateMultipartMutation,
    useGetPartUrlMutation,
    useCompleteMultipartMutation,
    useFinalizeTransferMutation,
    useSpeedTestMutation
} from '../api/homeApi';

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
    showToast
}) => {
    const [isUploading, setIsUploading] = useState(false);
    const [uploadProgress, setUploadProgress] = useState(0);
    const [uploadSpeed, setUploadSpeed] = useState(0);
    const [uploadedBytes, setUploadedBytes] = useState(0);
    const [newTransferId, setNewTransferId] = useState(null);
    const [generatedLink, setGeneratedLink] = useState(null);
    const [isEmailSuccess, setIsEmailSuccess] = useState(false);

    const [initiateMultipart] = useInitiateMultipartMutation();
    const [getPartUrl] = useGetPartUrlMutation();
    const [completeMultipart] = useCompleteMultipartMutation();
    const [finalizeTransfer] = useFinalizeTransferMutation();
    const [speedTest] = useSpeedTestMutation();

    const uploadedBytesRef = useRef(0);
    const startTimeRef = useRef(0);
    const lastUpdateRef = useRef(0);
    const speedSamplesRef = useRef([]);
    const smoothedSpeedRef = useRef(0);

    const urlCacheRef = useRef({});

    const isMobile =
        typeof window !== 'undefined' ? window.innerWidth < 640 : false;

    const [chunkSize, setChunkSize] = useState(
        isMobile ? 5 * 1024 * 1024 : 20 * 1024 * 1024
    );
    const [concurrencyLimit, setConcurrencyLimit] = useState(
        isMobile ? 2 : 5
    );

    const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

    const measureUploadSpeed = async () => {
        try {
            const testSize = isMobile ? 512 * 1024 : 2 * 1024 * 1024;
            const testData = new Uint8Array(testSize);
            const startTime = performance.now();

            await speedTest({
                body: testData.buffer,
                headers: { 'Content-Type': 'application/octet-stream' }
            }).unwrap();

            const duration = (performance.now() - startTime) / 1000;
            const speedBps = testSize / duration;
            const speedMbps = (speedBps * 8) / (1024 * 1024);

            let nextChunkSize;
            let nextLimit;

            if (speedMbps <= 10) {
                nextChunkSize = 5 * 1024 * 1024;
                nextLimit = 2;
            } else if (speedMbps <= 50) {
                nextChunkSize = 5 * 1024 * 1024;
                nextLimit = 3;
            } else if (speedMbps <= 150) {
                nextChunkSize = 10 * 1024 * 1024;
                nextLimit = 4;
            } else if (speedMbps <= 300) {
                nextChunkSize = 15 * 1024 * 1024;
                nextLimit = 5;
            } else {
                nextChunkSize = 25 * 1024 * 1024;
                nextLimit = 7;
            }

            if (isMobile) {
                nextChunkSize = clamp(
                    nextChunkSize,
                    5 * 1024 * 1024,
                    8 * 1024 * 1024
                );
                nextLimit = Math.min(nextLimit, 4);
            }

            console.log({
                speedBps,
                speedMbps,
                finalChunkMB: nextChunkSize / (1024 * 1024),
                concurrency: nextLimit
            });

            setChunkSize(nextChunkSize);
            setConcurrencyLimit(nextLimit);

            return {
                speedBps,
                speedMbps,
                chunkSize: nextChunkSize,
                concurrencyLimit: nextLimit
            };
        } catch {
            const fallback = {
                speedBps: null,
                speedMbps: null,
                chunkSize: 5 * 1024 * 1024,
                concurrencyLimit: isMobile ? 2 : 3
            };

            setChunkSize(fallback.chunkSize);
            setConcurrencyLimit(fallback.concurrencyLimit);
            return fallback;
        }
    };

    const uploadFilePart = async (
        file,
        uploadId,
        key,
        partNumber,
        activeChunkSize,
        onProgressDelta,
        retryCount = 0
    ) => {
        const start = (partNumber - 1) * activeChunkSize;
        const end = Math.min(start + activeChunkSize, file.size);
        const chunk = file.slice(start, end);

        const signStart = performance.now();

        // CHANGED: use cached URL if prefetched
        let url;
        if (urlCacheRef.current[`${uploadId}:${partNumber}`]) {
            url = urlCacheRef.current[`${uploadId}:${partNumber}`];
            delete urlCacheRef.current[`${uploadId}:${partNumber}`];
        } else {
            const res = await getPartUrl({ uploadId, key, partNumber }).unwrap();
            url = res.url;
        }

        const signEnd = performance.now();

        console.log(
            `part ${partNumber} sign time: ${(signEnd - signStart).toFixed(1)}ms`
        );

        // CHANGED: prefetch next part URL in background
        const nextPartNumber = partNumber + 1;
        const maxParts = Math.ceil(file.size / activeChunkSize);
        if (
            nextPartNumber <= maxParts &&
            !urlCacheRef.current[`${uploadId}:${nextPartNumber}`]
        ) {
            getPartUrl({ uploadId, key, partNumber: nextPartNumber })
                .unwrap()
                .then((nextRes) => {
                    urlCacheRef.current[`${uploadId}:${nextPartNumber}`] = nextRes.url;
                })
                .catch(() => {});
        }

        return new Promise((resolve, reject) => {
            const xhr = new XMLHttpRequest();
            let lastLoaded = 0;
            let committedBytes = 0;
            const putStart = performance.now();

            xhr.upload.addEventListener('progress', (event) => {
                if (!event.lengthComputable) return;

                const delta = event.loaded - lastLoaded;
                lastLoaded = event.loaded;

                committedBytes += delta;
                onProgressDelta(delta);
            });

            xhr.onreadystatechange = () => {
                if (xhr.readyState !== 4) return;

                if (xhr.status >= 200 && xhr.status < 300) {
                    const etag = xhr.getResponseHeader('ETag');
                    if (!etag) {
                        reject(new Error(`No ETag found for part ${partNumber}`));
                        return;
                    }

                    const putEnd = performance.now();
                    console.log(
                        `part ${partNumber} upload time: ${(putEnd - putStart).toFixed(1)}ms`
                    );

                    resolve({
                        PartNumber: partNumber,
                        ETag: etag.replace(/"/g, '')
                    });
                } else {
                    if (committedBytes > 0) onProgressDelta(-committedBytes);

                    if (retryCount < 3) {
                        resolve(
                            uploadFilePart(
                                file,
                                uploadId,
                                key,
                                partNumber,
                                activeChunkSize,
                                onProgressDelta,
                                retryCount + 1
                            )
                        );
                    } else {
                        reject(new Error(`Status ${xhr.status}`));
                    }
                }
            };

            xhr.onerror = () => {
                if (committedBytes > 0) onProgressDelta(-committedBytes);

                if (retryCount < 3) {
                    resolve(
                        uploadFilePart(
                            file,
                            uploadId,
                            key,
                            partNumber,
                            activeChunkSize,
                            onProgressDelta,
                            retryCount + 1
                        )
                    );
                } else {
                    reject(new Error('Network error'));
                }
            };

            xhr.open('PUT', url);
            xhr.send(chunk);
        });
    };

    const processFile = async (
        file,
        onProgressDelta,
        activeChunkSize,
        activeConcurrencyLimit
    ) => {
        const { uploadId, key } = await initiateMultipart({
            fileName: file.name,
            fileType: file.type
        }).unwrap();

        const totalParts = Math.ceil(file.size / activeChunkSize);
        const parts = [];
        const queue = Array.from({ length: totalParts }, (_, i) => i + 1);
        let activeParts = 0;
        let isRejected = false;

        return new Promise((resolve, reject) => {
            const failOnce = (err) => {
                if (isRejected) return;
                isRejected = true;
                reject(err);
            };

            const runNext = async () => {
                if (isRejected) return;

                if (queue.length === 0 && activeParts === 0) {
                    try {
                        const sortedParts = [...parts].sort(
                            (a, b) => a.PartNumber - b.PartNumber
                        );

                        await completeMultipart({
                            uploadId,
                            key,
                            parts: sortedParts
                        }).unwrap();

                        resolve({
                            fileName: file.name,
                            key,
                            size: file.size
                        });
                        return;
                    } catch (err) {
                        failOnce(err);
                        return;
                    }
                }

                while (
                    queue.length > 0 &&
                    activeParts < activeConcurrencyLimit &&
                    !isRejected
                ) {
                    const partNumber = queue.shift();
                    activeParts++;

                    uploadFilePart(
                        file,
                        uploadId,
                        key,
                        partNumber,
                        activeChunkSize,
                        onProgressDelta
                    )
                        .then((result) => {
                            if (isRejected) return;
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

        const runners = Array.from(
            { length: Math.min(limit, items.length) },
            async () => {
                while (true) {
                    const i = nextIndex++;
                    if (i >= items.length) return;
                    results[i] = await worker(items[i], i);
                }
            }
        );

        await Promise.all(runners);
        return results;
    };

    const handleTransfer = async () => {
        if (!uploadedFiles.length) {
            showToast('Please add files first');
            return;
        }

        if (selectedMethod === 'email' && !recipients.length) {
            showToast('Please add at least one recipient');
            return;
        }

        setIsUploading(true);
        setUploadProgress(0);
        setUploadSpeed(0);
        setUploadedBytes(0);

        uploadedBytesRef.current = 0;
        startTimeRef.current = performance.now();
        lastUpdateRef.current = 0;
        speedSamplesRef.current = [];
        smoothedSpeedRef.current = 0;
        urlCacheRef.current = {};

        try {
            const adaptive = await measureUploadSpeed();
            const activeChunkSize = adaptive.chunkSize;
            const activeConcurrencyLimit = adaptive.concurrencyLimit;

            const allFiles = [];
            uploadedFiles.forEach(item =>
                item._isFolder ? allFiles.push(...item.files) : allFiles.push(item)
            );

            const totalBytes = allFiles.reduce((acc, f) => acc + f.size, 0);

            const throttleProgressUpdate = (delta) => {
                uploadedBytesRef.current = clamp(
                    uploadedBytesRef.current + delta,
                    0,
                    totalBytes
                );

                const now = performance.now();

                if (
                    now - lastUpdateRef.current > 150 ||
                    uploadedBytesRef.current >= totalBytes
                ) {
                    lastUpdateRef.current = now;
                    const totalUploaded = uploadedBytesRef.current;

                    setUploadedBytes(totalUploaded);
                    setUploadProgress(
                        Math.min(100, Math.round((totalUploaded / totalBytes) * 100))
                    );

                    const samples = speedSamplesRef.current;
                    samples.push({ time: now, bytes: totalUploaded });

                    // CHANGED: longer sample window for steadier display
                    while (
                        samples.length > 2 &&
                        now - samples[0].time > 8000
                    ) {
                        samples.shift();
                    }

                    let currentSpeed = 0;

                    if (samples.length >= 2) {
                        const first = samples[0];
                        const last = samples[samples.length - 1];
                        const dt = (last.time - first.time) / 1000;
                        if (dt > 0) {
                            currentSpeed = (last.bytes - first.bytes) / dt;
                        }
                    } else {
                        const dt = (now - startTimeRef.current) / 1000;
                        if (dt > 0) {
                            currentSpeed = totalUploaded / dt;
                        }
                    }

                    // CHANGED: smoother EMA
                    const alpha = 0.12;
                    if (smoothedSpeedRef.current === 0) {
                        smoothedSpeedRef.current = currentSpeed;
                    } else {
                        smoothedSpeedRef.current =
                            smoothedSpeedRef.current * (1 - alpha) +
                            currentSpeed * alpha;
                    }

                    setUploadSpeed(Math.round(smoothedSpeedRef.current));
                }
            };

            const hasHugeFile = allFiles.some(
                file => file.size >= 500 * 1024 * 1024
            );
            const hasLargeFile = allFiles.some(
                file => file.size >= 100 * 1024 * 1024
            );

            let fileConcurrency;
            if (isMobile) {
                fileConcurrency = 1;
            } else if ((adaptive.speedMbps || 0) <= 10) {
                fileConcurrency = 1;
            } else if (hasHugeFile) {
                fileConcurrency = 1;
            } else if (hasLargeFile) {
                fileConcurrency = Math.min(2, allFiles.length);
            } else {
                fileConcurrency = Math.min(3, allFiles.length);
            }

            console.log({
                fileConcurrency,
                activeChunkSizeMB: activeChunkSize / (1024 * 1024),
                activeConcurrencyLimit,
                hasLargeFile,
                hasHugeFile
            });

            const completedFiles = await runLimitedParallel(
                allFiles,
                fileConcurrency,
                async (file) =>
                    processFile(
                        file,
                        throttleProgressUpdate,
                        activeChunkSize,
                        activeConcurrencyLimit
                    )
            );

            setUploadedBytes(totalBytes);
            setUploadProgress(100);

            const finalizeResponse = await finalizeTransfer({
                body: {
                    senderEmail,
                    recevierEmails: recipients,
                    files: completedFiles.map(f => ({
                        name: f.fileName,
                        key: f.key,
                        size: f.size
                    })),
                    totalSize: totalBytes,
                    message: message || undefined,
                    expireIn: expiresIn === 'never' ? 'never' : `${expiresIn}d`,
                    password: password || undefined,
                    selfDestruct,
                    downloadable: transferType === 'video' ? isDownloadAble : false,
                    type: transferType === 'video' ? 'Video' : 'File'
                },
                params: {
                    getShareableLink: selectedMethod === 'link',
                    selfDestruct,
                    isDownloadAble:
                        transferType === 'video' ? isDownloadAble : false
                }
            }).unwrap();

            if (finalizeResponse.shortId) {
                setNewTransferId(finalizeResponse.shortId);
            }

            if (selectedMethod === 'link' && finalizeResponse.shareLink) {
                setGeneratedLink(finalizeResponse.shareLink);
            } else {
                setIsEmailSuccess(true);
                setUploadedFiles([]);
                setRecipients([]);
                setMessage('');
            }
        } catch (err) {
            console.error('Transfer error:', err);
            const details =
                err?.data?.message ||
                err?.data?.error ||
                err?.message ||
                'Unknown error';

            showToast('Transfer failed: ' + details);
        } finally {
            setIsUploading(false);
        }
    };

    return {
        isUploading,
        uploadProgress,
        uploadSpeed,
        uploadedBytes,
        totalBytes: uploadedFiles.reduce(
            (acc, item) =>
                acc +
                (item._isFolder
                    ? item.files.reduce((a, b) => a + b.size, 0)
                    : item.size),
            0
        ),
        generatedLink,
        newTransferId,
        isEmailSuccess,
        setIsEmailSuccess,
        setGeneratedLink,
        handleTransfer,
        chunkSize,
        concurrencyLimit
    };
};