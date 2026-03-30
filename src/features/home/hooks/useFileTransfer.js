import { useState, useRef, useEffect } from 'react';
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
    const adaptiveResultRef = useRef(null);
    const speedTestPromiseRef = useRef(null);
    const initiationCacheRef = useRef({});
    const initiationPromisesRef = useRef({});

    const isMobile =
        typeof window !== 'undefined' ? window.innerWidth < 640 : false;

    const [chunkSize, setChunkSize] = useState(
        isMobile ? 5 * 1024 * 1024 : 20 * 1024 * 1024
    );
    const [concurrencyLimit, setConcurrencyLimit] = useState(
        isMobile ? 2 : 5
    );

    const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

    // Safe instant-start defaults — upload begins immediately with these, no waiting.
    // Conservative enough for slow connections, good enough not to bottleneck fast ones.
    // Speed test runs in background and updates settings once complete.
    const getInstantDefaults = () => ({
        speedBps: null,
        speedMbps: null,
        chunkSize: isMobile ? 5 * 1024 * 1024 : 8 * 1024 * 1024,
        concurrencyLimit: isMobile ? 2 : 4
    });

    const measureUploadSpeed = async (force = false) => {
        if (!force && adaptiveResultRef.current) return adaptiveResultRef.current;
        if (speedTestPromiseRef.current) return speedTestPromiseRef.current;

        speedTestPromiseRef.current = (async () => {
            try {
                // Smaller payload = finishes faster on slow connections
                const testSize = isMobile ? 256 * 1024 : 512 * 1024;
                const PARALLEL_STREAMS = isMobile ? 1 : 3;

                const startTime = performance.now();

                await Promise.all(
                    Array.from({ length: PARALLEL_STREAMS }, () => {
                        const testData = new Uint8Array(testSize);
                        return speedTest({
                            body: testData.buffer,
                            headers: { 'Content-Type': 'application/octet-stream' }
                        }).unwrap();
                    })
                );

                const duration = (performance.now() - startTime) / 1000;
                const speedBps = (testSize * PARALLEL_STREAMS) / duration;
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
                    nextLimit = 6;
                } else if (speedMbps <= 300) {
                    nextChunkSize = 15 * 1024 * 1024;
                    nextLimit = 8;
                } else {
                    nextChunkSize = 25 * 1024 * 1024;
                    nextLimit = 10;
                }

                if (isMobile) {
                    nextChunkSize = clamp(nextChunkSize, 5 * 1024 * 1024, 8 * 1024 * 1024);
                    nextLimit = Math.min(nextLimit, 4);
                }

                const result = { speedBps, speedMbps, chunkSize: nextChunkSize, concurrencyLimit: nextLimit };
                adaptiveResultRef.current = result;
                setChunkSize(nextChunkSize);
                setConcurrencyLimit(nextLimit);
                return result;
            } catch (err) {
                const fallback = getInstantDefaults();
                adaptiveResultRef.current = fallback;
                setChunkSize(fallback.chunkSize);
                setConcurrencyLimit(fallback.concurrencyLimit);
                return fallback;
            } finally {
                speedTestPromiseRef.current = null;
            }
        })();

        return speedTestPromiseRef.current;
    };

    const getFileId = (file) => {
        return `${file.name}-${file.size}-${file.lastModified}-${file.webkitRelativePath || ''}`;
    };

    const preInitiateFile = async (file) => {
        const fileId = getFileId(file);
        if (initiationCacheRef.current[fileId]) return initiationCacheRef.current[fileId];
        if (initiationPromisesRef.current[fileId]) return initiationPromisesRef.current[fileId];

        initiationPromisesRef.current[fileId] = (async () => {
            try {
                const res = await initiateMultipart({
                    fileName: file.name,
                    fileType: file.type
                }).unwrap();

                const urlRes = await getPartUrl({
                    uploadId: res.uploadId,
                    key: res.key,
                    partNumber: 1
                }).unwrap();

                urlCacheRef.current[`${res.uploadId}:1`] = urlRes.url;

                const details = {
                    uploadId: res.uploadId,
                    key: res.key,
                    part1Url: urlRes.url
                };
                initiationCacheRef.current[fileId] = details;

                return details;
            } catch (err) {
                console.warn('Failed to pre-initiate file:', file.name, err);
                return null;
            } finally {
                delete initiationPromisesRef.current[fileId];
            }
        })();

        return initiationPromisesRef.current[fileId];
    };

    useEffect(() => {
        if (uploadedFiles.length > 0) {
            if (!adaptiveResultRef.current) {
                measureUploadSpeed();
            }

            const allFiles = [];
            uploadedFiles.forEach(item =>
                item._isFolder ? allFiles.push(...item.files) : allFiles.push(item)
            );

            runLimitedParallel(allFiles, 3, async (file) => {
                await preInitiateFile(file);
            });
        }
    }, [uploadedFiles.length]);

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

        let url;
        if (urlCacheRef.current[`${uploadId}:${partNumber}`]) {
            url = urlCacheRef.current[`${uploadId}:${partNumber}`];
            delete urlCacheRef.current[`${uploadId}:${partNumber}`];
        } else {
            const res = await getPartUrl({ uploadId, key, partNumber }).unwrap();
            url = res.url;
        }

        const signEnd = performance.now();
        console.log(`part ${partNumber} sign time: ${(signEnd - signStart).toFixed(1)}ms`);

        // Prefetch next part URL in background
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
                .catch(() => { });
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
                    console.log(`part ${partNumber} upload time: ${(putEnd - putStart).toFixed(1)}ms`);
                    resolve({ PartNumber: partNumber, ETag: etag.replace(/"/g, '') });
                } else {
                    if (committedBytes > 0) onProgressDelta(-committedBytes);
                    if (retryCount < 3) {
                        resolve(uploadFilePart(file, uploadId, key, partNumber, activeChunkSize, onProgressDelta, retryCount + 1));
                    } else {
                        reject(new Error(`Status ${xhr.status}`));
                    }
                }
            };

            xhr.onerror = () => {
                if (committedBytes > 0) onProgressDelta(-committedBytes);
                if (retryCount < 3) {
                    resolve(uploadFilePart(file, uploadId, key, partNumber, activeChunkSize, onProgressDelta, retryCount + 1));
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
        activeConcurrencyLimit,
        preInitiated = null
    ) => {
        let uploadId, key;
        if (preInitiated) {
            uploadId = preInitiated.uploadId;
            key = preInitiated.key;
        } else {
            const res = await initiateMultipart({ fileName: file.name, fileType: file.type }).unwrap();
            uploadId = res.uploadId;
            key = res.key;
        }

        const totalParts = Math.ceil(file.size / activeChunkSize);

        // ── URL pump: always stays (concurrencyLimit + 3) parts ahead ────────────
        // Workers never wait for a sign request — the URL is always pre-resolved.
        const URL_AHEAD = activeConcurrencyLimit + 3;
        const urlResolvers = Array.from({ length: totalParts }, () => {
            let resolve, reject;
            const promise = new Promise((res, rej) => { resolve = res; reject = rej; });
            return { promise, resolve, reject, settled: false };
        });

        let pumpIdx = 0;
        let pumpActive = 0;

        const pumpUrls = () => {
            while (pumpActive < URL_AHEAD && pumpIdx < totalParts) {
                const idx = pumpIdx++;
                pumpActive++;

                // Part 1 may already be cached from preInitiateFile
                const cacheKey = `${uploadId}:${idx + 1}`;
                const cached = urlCacheRef.current[cacheKey];
                if (cached) {
                    delete urlCacheRef.current[cacheKey];
                    urlResolvers[idx].resolve(cached);
                    urlResolvers[idx].settled = true;
                    pumpActive--;
                    pumpUrls(); // keep filling
                    continue;
                }

                getPartUrl({ uploadId, key, partNumber: idx + 1 })
                    .unwrap()
                    .then(res => {
                        urlResolvers[idx].resolve(res.url);
                        urlResolvers[idx].settled = true;
                    })
                    .catch(err => {
                        urlResolvers[idx].reject(err);
                        urlResolvers[idx].settled = true;
                    })
                    .finally(() => {
                        pumpActive--;
                        pumpUrls();
                    });
            }
        };

        pumpUrls(); // kick off immediately

        // ── Worker pool: uploads parts as fast as URLs become available ───────────
        const parts = [];
        const queue = Array.from({ length: totalParts }, (_, i) => i); // 0-indexed
        let isRejected = false;

        const uploadPart = async (partIdx, retryCount = 0) => {
            const partNumber = partIdx + 1;
            const start = partIdx * activeChunkSize;
            const end = Math.min(start + activeChunkSize, file.size);
            const chunk = file.slice(start, end);

            // URL is pre-resolved by pump — this await is nearly instant
            const url = await Promise.race([
                urlResolvers[partIdx].promise,
                new Promise((_, rej) =>
                    setTimeout(() => rej(new Error(`URL timeout part ${partNumber}`)), 30000)
                )
            ]);

            pumpUrls(); // nudge pump after consuming a URL slot

            return new Promise((resolve, reject) => {
                const xhr = new XMLHttpRequest();
                let lastLoaded = 0;
                let committedBytes = 0;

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
                        if (!etag) { reject(new Error(`No ETag part ${partNumber}`)); return; }
                        resolve({ PartNumber: partNumber, ETag: etag.replace(/"/g, '') });
                    } else {
                        if (committedBytes > 0) onProgressDelta(-committedBytes);
                        if (retryCount < 3) {
                            let res, rej2;
                            const p = new Promise((r, j) => { res = r; rej2 = j; });
                            urlResolvers[partIdx] = { promise: p, resolve: res, reject: rej2, settled: false };
                            getPartUrl({ uploadId, key, partNumber })
                                .unwrap()
                                .then(r => { urlResolvers[partIdx].resolve(r.url); urlResolvers[partIdx].settled = true; })
                                .catch(e => { urlResolvers[partIdx].reject(e); urlResolvers[partIdx].settled = true; });
                            resolve(uploadPart(partIdx, retryCount + 1));
                        } else {
                            reject(new Error(`Part ${partNumber} failed: HTTP ${xhr.status}`));
                        }
                    }
                };

                xhr.onerror = () => {
                    if (committedBytes > 0) onProgressDelta(-committedBytes);
                    if (retryCount < 3) {
                        resolve(uploadPart(partIdx, retryCount + 1));
                    } else {
                        reject(new Error(`Network error part ${partNumber}`));
                    }
                };

                xhr.open('PUT', url);
                xhr.send(chunk);
            });
        };

        return new Promise((resolve, reject) => {
            const failOnce = (err) => {
                if (isRejected) return;
                isRejected = true;
                reject(err);
            };

            let activeWorkers = 0;

            const runNext = () => {
                if (isRejected) return;
                if (queue.length === 0 && activeWorkers === 0) {
                    const sorted = [...parts].sort((a, b) => a.PartNumber - b.PartNumber);
                    completeMultipart({ uploadId, key, parts: sorted })
                        .unwrap()
                        .then(() => resolve({ fileName: file.name, key, size: file.size }))
                        .catch(failOnce);
                    return;
                }

                while (queue.length > 0 && activeWorkers < activeConcurrencyLimit && !isRejected) {
                    const partIdx = queue.shift();
                    activeWorkers++;
                    uploadPart(partIdx)
                        .then(result => {
                            if (isRejected) return;
                            parts.push(result);
                            activeWorkers--;
                            runNext();
                        })
                        .catch(err => {
                            activeWorkers--;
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
        initiationCacheRef.current = {};
        initiationPromisesRef.current = {};

        try {
            const allFiles = [];
            uploadedFiles.forEach(item =>
                item._isFolder ? allFiles.push(...item.files) : allFiles.push(item)
            );

            const totalBytes = allFiles.reduce((acc, f) => acc + f.size, 0);

            // KEY FIX: Don't await speed test. Start immediately with safe defaults.
            // If the background speed test already completed (from useEffect), we use
            // those results. If not, we start with instant defaults and let the speed
            // test resolve in the background — new parts will pick up updated settings.
            const instantDefaults = adaptiveResultRef.current || getInstantDefaults();
            let activeChunkSize = instantDefaults.chunkSize;
            let activeConcurrencyLimit = instantDefaults.concurrencyLimit;

            // Fire speed test in background — don't block on it
            measureUploadSpeed().then(adaptive => {
                activeChunkSize = adaptive.chunkSize;
                activeConcurrencyLimit = adaptive.concurrencyLimit;
                console.log(`Speed test done: ${adaptive.speedMbps?.toFixed(1)} Mbps → chunk=${adaptive.chunkSize / (1024 * 1024)}MB, concurrency=${adaptive.concurrencyLimit}`);
            }).catch(() => { });

            const throttleProgressUpdate = (delta) => {
                uploadedBytesRef.current = clamp(
                    uploadedBytesRef.current + delta,
                    0,
                    totalBytes
                );

                const now = performance.now();

                if (now - lastUpdateRef.current > 50 || uploadedBytesRef.current >= totalBytes) {
                    lastUpdateRef.current = now;
                    const totalUploaded = uploadedBytesRef.current;

                    setUploadedBytes(totalUploaded);
                    setUploadProgress(Math.min(100, Math.round((totalUploaded / totalBytes) * 100)));

                    const samples = speedSamplesRef.current;
                    samples.push({ time: now, bytes: totalUploaded });

                    while (samples.length > 2 && now - samples[0].time > 8000) {
                        samples.shift();
                    }

                    let currentSpeed = 0;
                    if (samples.length >= 2) {
                        const first = samples[0];
                        const last = samples[samples.length - 1];
                        const dt = (last.time - first.time) / 1000;
                        if (dt > 0) currentSpeed = (last.bytes - first.bytes) / dt;
                    } else {
                        const dt = (now - startTimeRef.current) / 1000;
                        if (dt > 0) currentSpeed = totalUploaded / dt;
                    }

                    const alpha = 0.12;
                    if (smoothedSpeedRef.current === 0) {
                        smoothedSpeedRef.current = currentSpeed;
                    } else {
                        smoothedSpeedRef.current = smoothedSpeedRef.current * (1 - alpha) + currentSpeed * alpha;
                    }

                    setUploadSpeed(Math.round(smoothedSpeedRef.current));
                }
            };

            const hasHugeFile = allFiles.some(file => file.size >= 500 * 1024 * 1024);
            const hasLargeFile = allFiles.some(file => file.size >= 100 * 1024 * 1024);

            let fileConcurrency;
            if (isMobile) {
                fileConcurrency = 1;
            } else if (hasHugeFile) {
                fileConcurrency = 2;
            } else if (hasLargeFile) {
                fileConcurrency = Math.min(3, allFiles.length);
            } else {
                fileConcurrency = Math.min(5, allFiles.length);
            }

            console.log({
                fileConcurrency,
                activeChunkSizeMB: activeChunkSize / (1024 * 1024),
                activeConcurrencyLimit,
                hasLargeFile,
                hasHugeFile
            });

            // Pre-initiate all multiparts in parallel for instant start
            const initialDetails = await runLimitedParallel(
                allFiles,
                10,
                async (file) => {
                    const cached = await preInitiateFile(file);
                    if (cached) return { file, ...cached };

                    const res = await initiateMultipart({
                        fileName: file.name,
                        fileType: file.type
                    }).unwrap();

                    try {
                        const urlRes = await getPartUrl({
                            uploadId: res.uploadId,
                            key: res.key,
                            partNumber: 1
                        }).unwrap();
                        urlCacheRef.current[`${res.uploadId}:1`] = urlRes.url;
                    } catch (e) {
                        console.warn('Failed to prefetch first part URL', e);
                    }

                    return { file, ...res };
                }
            );

            const completedFiles = await runLimitedParallel(
                initialDetails,
                fileConcurrency,
                async (item) =>
                    processFile(
                        item.file,
                        throttleProgressUpdate,
                        activeChunkSize,
                        activeConcurrencyLimit,
                        { uploadId: item.uploadId, key: item.key }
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
                    isDownloadAble: transferType === 'video' ? isDownloadAble : false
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