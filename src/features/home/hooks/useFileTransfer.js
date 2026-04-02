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
    setMessage,
    password
}) => {
    const [isUploading, setIsUploading] = useState(false);
    const [uploadProgress, setUploadProgress] = useState(0);
    const [uploadSpeed, setUploadSpeed] = useState(0);
    const [uploadedBytes, setUploadedBytes] = useState(0);
    const [newTransferId, setNewTransferId] = useState(null);
    const [generatedLink, setGeneratedLink] = useState(null);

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
    const speedTestDoneRef = useRef(false);

    const isMobile =
        typeof window !== 'undefined' ? window.innerWidth < 640 : false;

    // ✅ Much smaller defaults — we'll tune up after speed test, never down
    const chunkSizeRef = useRef(2 * 1024 * 1024);       // 2MB default
    const concurrencyLimitRef = useRef(isMobile ? 2 : 4);

    const [chunkSize, setChunkSize] = useState(chunkSizeRef.current);
    const [concurrencyLimit, setConcurrencyLimit] = useState(concurrencyLimitRef.current);

    const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

    const measureUploadSpeed = async () => {
        if (speedTestDoneRef.current) return;
        speedTestDoneRef.current = true;

        try {
            // ✅ Smaller test payload — 1MB so slow users don't wait 8s just for the test
            const testSize = 1 * 1024 * 1024;
            const testData = crypto.getRandomValues(new Uint8Array(testSize));
            const startTime = performance.now();

            await speedTest({
                body: testData.buffer,
                headers: { 'Content-Type': 'application/octet-stream' }
            }).unwrap();

            const duration = (performance.now() - startTime) / 1000;
            const speedBps = testSize / duration;

            // ✅ Tiered chunk sizing tuned per speed bracket
            // Goal: each chunk takes 2-4s to upload so RTT overhead stays < 10%
            // Formula: speedBps * 3 seconds, clamped to bracket floor/ceiling
            let nextChunkSize;
            let nextLimit;

            if (speedBps < 256 * 1024) {
                // < 2 Mbps: very slow — tiny chunks, more parallelism to compensate
                nextChunkSize = 512 * 1024;          // 512 KB
                nextLimit = isMobile ? 2 : 4;
            } else if (speedBps < 1 * 1024 * 1024) {
                // 2–8 Mbps
                nextChunkSize = 1 * 1024 * 1024;     // 1 MB
                nextLimit = isMobile ? 3 : 5;
            } else if (speedBps < 3 * 1024 * 1024) {
                // 8–24 Mbps
                nextChunkSize = 3 * 1024 * 1024;     // 3 MB
                nextLimit = isMobile ? 3 : 6;
            } else if (speedBps < 10 * 1024 * 1024) {
                // 24–80 Mbps
                nextChunkSize = 8 * 1024 * 1024;     // 8 MB
                nextLimit = isMobile ? 4 : 8;
            } else if (speedBps < 50 * 1024 * 1024) {
                // 80–400 Mbps
                nextChunkSize = 16 * 1024 * 1024;    // 16 MB
                nextLimit = isMobile ? 5 : 12;
            } else {
                // 400 Mbps+
                nextChunkSize = isMobile ? 16 * 1024 * 1024 : 32 * 1024 * 1024;  // 32 MB
                nextLimit = isMobile ? 6 : 15;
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
        const start = (partNumber - 1) * activeChunkSize;
        const end = Math.min(start + activeChunkSize, file.size);
        const chunk = file.slice(start, end);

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
                    if (!etag) {
                        reject(new Error(`No ETag found for part ${partNumber}`));
                        return;
                    }
                    resolve({ PartNumber: partNumber, ETag: etag.replace(/"/g, '') });
                } else {
                    if (committedBytes > 0) onProgressDelta(-committedBytes);
                    if (retryCount < 3) {
                        resolve(uploadFilePart(file, uploadId, key, partNumber, activeChunkSize, onProgressDelta, partUrl, retryCount + 1));
                    } else {
                        reject(new Error(`Status ${xhr.status}`));
                    }
                }
            };

            xhr.onerror = () => {
                if (committedBytes > 0) onProgressDelta(-committedBytes);
                if (retryCount < 3) {
                    resolve(uploadFilePart(file, uploadId, key, partNumber, activeChunkSize, onProgressDelta, partUrl, retryCount + 1));
                } else {
                    reject(new Error('Network error'));
                }
            };

            xhr.open('PUT', partUrl);
            xhr.send(chunk);
        });
    };

    const processFile = async (file, onProgressDelta, prefetched = null) => {
        const activeChunkSize = chunkSizeRef.current;
        const totalParts = Math.ceil(file.size / activeChunkSize);

        const { uploadId, key } = prefetched
            ? prefetched
            : await initiateMultipart({ fileName: file.name, fileType: file.type }).unwrap();

        const parts = [];
        const queue = Array.from({ length: totalParts }, (_, i) => i + 1);
        // ✅ Pre-fetch URL cache — fetch next part's URL while current is uploading
        // eliminates the dead gap between parts where connection sits idle
        const urlCache = new Map();
        let activeParts = 0;
        let isRejected = false;

        // Pre-warm: fetch URLs for first N parts immediately so first uploads
        // start with zero URL-fetch latency
        const prewarmCount = Math.min(concurrencyLimitRef.current + 2, totalParts);
        await Promise.all(
            Array.from({ length: prewarmCount }, (_, i) =>
                getPartUrl({ uploadId, key, partNumber: i + 1 })
                    .unwrap()
                    .then(({ url }) => urlCache.set(i + 1, url))
                    .catch(() => {}) // soft fail — runNext will re-fetch if missing
            )
        );

        return new Promise((resolve, reject) => {
            const failOnce = (err) => {
                if (isRejected) return;
                isRejected = true;
                reject(err);
            };

            const prefetchAhead = (fromPart) => {
                // ✅ Always keep 2 URLs prefetched ahead of current position
                // so getPartUrl RTT never blocks an upload from starting
                const lookAhead = 2;
                for (let i = 1; i <= lookAhead; i++) {
                    const next = fromPart + i;
                    if (next <= totalParts && !urlCache.has(next)) {
                        urlCache.set(next, null); // mark as in-flight
                        getPartUrl({ uploadId, key, partNumber: next })
                            .unwrap()
                            .then(({ url }) => urlCache.set(next, url))
                            .catch(() => urlCache.delete(next));
                    }
                }
            };

            const getUrl = async (partNumber) => {
                // If URL already cached and ready, return instantly
                if (urlCache.has(partNumber) && urlCache.get(partNumber) !== null) {
                    return urlCache.get(partNumber);
                }
                // Otherwise fetch now (fallback for cache miss)
                const { url } = await getPartUrl({ uploadId, key, partNumber }).unwrap();
                return url;
            };

            const runNext = () => {
                if (isRejected) return;

                if (queue.length === 0 && activeParts === 0) {
                    const sortedParts = [...parts].sort((a, b) => a.PartNumber - b.PartNumber);
                    completeMultipart({ uploadId, key, parts: sortedParts })
                        .unwrap()
                        .then(() => resolve({ fileName: file.name, key, size: file.size }))
                        .catch(failOnce);
                    return;
                }

                const currentLimit = concurrencyLimitRef.current;

                while (queue.length > 0 && activeParts < currentLimit && !isRejected) {
                    const partNumber = queue.shift();
                    activeParts++;
                    prefetchAhead(partNumber); // kick off next URL fetches immediately

                    getUrl(partNumber)
                        .then((url) => uploadFilePart(
                            file, uploadId, key, partNumber,
                            activeChunkSize, onProgressDelta, url
                        ))
                        .then((result) => {
                            if (isRejected) return;
                            urlCache.delete(partNumber); // free memory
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
                results[i] = await worker(items[i], i);
            }
        });
        await Promise.all(runners);
        return results;
    };

    const handleTransfer = async () => {
        if (!uploadedFiles.length) return alert('Please add files first');

        setIsUploading(true);
        setUploadProgress(0);
        setUploadSpeed(0);
        setUploadedBytes(0);

        uploadedBytesRef.current = 0;
        startTimeRef.current = performance.now();
        lastUpdateRef.current = 0;
        speedSamplesRef.current = [];
        smoothedSpeedRef.current = 0;

        try {
            const allFiles = [];
            uploadedFiles.forEach(item =>
                item._isFolder ? allFiles.push(...item.files) : allFiles.push(item)
            );
            const totalBytes = allFiles.reduce((acc, f) => acc + f.size, 0);

            await measureUploadSpeed();

            // Staggered initiate — max 4 at a time
            const multipartResults = await runLimitedParallel(
                allFiles,
                4,
                (file) => initiateMultipart({ fileName: file.name, fileType: file.type }).unwrap()
            );

            const throttleProgressUpdate = (delta) => {
                uploadedBytesRef.current += delta;
                const now = performance.now();

                if (now - lastUpdateRef.current > 300 || uploadedBytesRef.current >= totalBytes) {
                    lastUpdateRef.current = now;
                    const totalUploaded = uploadedBytesRef.current;

                    setUploadedBytes(totalUploaded);
                    setUploadProgress(Math.round((totalUploaded / totalBytes) * 100));

                    const samples = speedSamplesRef.current;
                    samples.push({ time: now, bytes: totalUploaded });
                    while (samples.length > 2 && now - samples[0].time > 8000) samples.shift();

                    let rawSpeed = 0;
                    if (samples.length >= 2) {
                        const first = samples[0];
                        const last = samples[samples.length - 1];
                        const dt = (last.time - first.time) / 1000;
                        if (dt > 0) rawSpeed = (last.bytes - first.bytes) / dt;
                    } else {
                        const dt = (now - startTimeRef.current) / 1000;
                        if (dt > 0) rawSpeed = totalUploaded / dt;
                    }

                    if (smoothedSpeedRef.current === 0) {
                        smoothedSpeedRef.current = rawSpeed;
                    } else {
                        smoothedSpeedRef.current = 0.15 * rawSpeed + 0.85 * smoothedSpeedRef.current;
                    }

                    setUploadSpeed(smoothedSpeedRef.current);
                }
            };

            const fileConcurrency = isMobile ? 2 : 4;
            const completedFiles = await runLimitedParallel(
                allFiles,
                fileConcurrency,
                (file, index) => processFile(file, throttleProgressUpdate, multipartResults[index])
            );

            setUploadedBytes(totalBytes);
            setUploadProgress(100);

            const finalizeResponse = await finalizeTransfer({
                body: {
                    senderEmail,
                    recevierEmails: recipients,
                    files: completedFiles.map(f => ({ name: f.fileName, key: f.key, size: f.size })),
                    totalSize: totalBytes,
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

            if (finalizeResponse.shortId) setNewTransferId(finalizeResponse.shortId);
            if (selectedMethod === 'link' && finalizeResponse.shareLink) {
                setGeneratedLink(finalizeResponse.shareLink);
            } else {
                alert('Transfer successful!');
                setUploadedFiles([]);
                setRecipients([]);
                setMessage('');
                speedTestDoneRef.current = false;
            }

        } catch (err) {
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
        totalBytes: uploadedFiles.reduce((acc, item) =>
            acc + (item._isFolder ? item.files.reduce((a, b) => a + b.size, 0) : item.size), 0),
        generatedLink,
        newTransferId,
        setGeneratedLink,
        handleTransfer,
        measureUploadSpeed,
        chunkSize,
        concurrencyLimit
    };
};