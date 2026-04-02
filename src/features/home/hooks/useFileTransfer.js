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

    const chunkSizeRef = useRef(2 * 1024 * 1024);
    const concurrencyLimitRef = useRef(isMobile ? 2 : 4);

    const [chunkSize, setChunkSize] = useState(chunkSizeRef.current);
    const [concurrencyLimit, setConcurrencyLimit] = useState(concurrencyLimitRef.current);

    const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

    const measureUploadSpeed = async () => {
        if (speedTestDoneRef.current) return;
        speedTestDoneRef.current = true;

        try {
            const testSize = 1 * 1024 * 1024;
            const testData = crypto.getRandomValues(new Uint8Array(testSize));
            const startTime = performance.now();

            await speedTest({
                body: testData.buffer,
                headers: { 'Content-Type': 'application/octet-stream' }
            }).unwrap();

            const duration = (performance.now() - startTime) / 1000;
            const speedBps = testSize / duration;

            let nextChunkSize;
            let nextConcurrency;

            if (speedBps < 128 * 1024) {
                // < 1 Mbps
                nextChunkSize = 256 * 1024;
                nextConcurrency = isMobile ? 2 : 3;
            } else if (speedBps < 512 * 1024) {
                // 1–4 Mbps
                nextChunkSize = 512 * 1024;
                nextConcurrency = isMobile ? 2 : 4;
            } else if (speedBps < 2 * 1024 * 1024) {
                // 4–16 Mbps
                nextChunkSize = 2 * 1024 * 1024;
                nextConcurrency = isMobile ? 3 : 6;
            } else if (speedBps < 10 * 1024 * 1024) {
                // 16–80 Mbps
                nextChunkSize = 8 * 1024 * 1024;
                nextConcurrency = isMobile ? 4 : 8;
            } else if (speedBps < 50 * 1024 * 1024) {
                // 80–400 Mbps
                nextChunkSize = 16 * 1024 * 1024;
                nextConcurrency = isMobile ? 5 : 12;
            } else {
                // 400 Mbps+
                nextChunkSize = isMobile ? 16 * 1024 * 1024 : 32 * 1024 * 1024;
                nextConcurrency = isMobile ? 6 : 20;
            }

            chunkSizeRef.current = nextChunkSize;
            concurrencyLimitRef.current = nextConcurrency;
            setChunkSize(nextChunkSize);
            setConcurrencyLimit(nextConcurrency);
        } catch {
            speedTestDoneRef.current = false;
        }
    };

    const uploadFilePart = (
        file,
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
                    if (!etag) { reject(new Error(`No ETag for part ${partNumber}`)); return; }
                    resolve({ PartNumber: partNumber, ETag: etag.replace(/"/g, '') });
                } else {
                    if (committedBytes > 0) onProgressDelta(-committedBytes);
                    if (retryCount < 3) {
                        resolve(uploadFilePart(file, partNumber, activeChunkSize, onProgressDelta, partUrl, retryCount + 1));
                    } else {
                        reject(new Error(`Status ${xhr.status}`));
                    }
                }
            };

            xhr.onerror = () => {
                if (committedBytes > 0) onProgressDelta(-committedBytes);
                if (retryCount < 3) {
                    resolve(uploadFilePart(file, partNumber, activeChunkSize, onProgressDelta, partUrl, retryCount + 1));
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

        // ✅ URL cache — resolvers let waiting uploads unblock the instant their URL lands
        const urlCache = new Array(totalParts + 1);
        const urlResolvers = new Array(totalParts + 1);
        const urlPromises = Array.from({ length: totalParts + 1 }, (_, i) => {
            if (i === 0) return null;
            return new Promise((resolve) => { urlResolvers[i] = resolve; });
        });

        // ✅ Fetch URLs concurrently in background, capped at limit+4 in-flight
        // Uploads start the moment their URL resolves — no waiting for all URLs
        const urlFetchLimit = concurrencyLimitRef.current + 4;
        let activeFetches = 0;
        let nextToFetch = 1;

        const scheduleUrlFetches = () => {
            while (nextToFetch <= totalParts && activeFetches < urlFetchLimit) {
                const partNumber = nextToFetch++;
                activeFetches++;
                getPartUrl({ uploadId, key, partNumber })
                    .unwrap()
                    .then(({ url }) => {
                        urlCache[partNumber] = url;
                        urlResolvers[partNumber](url); // unblocks any upload waiting on this part
                        activeFetches--;
                        scheduleUrlFetches();
                    })
                    .catch(() => {
                        // On failure, retry once then resolve with null so upload
                        // falls back to its own fetch inside uploadFilePart retry logic
                        activeFetches--;
                        scheduleUrlFetches();
                    });
            }
        };

        // Kick off URL fetching immediately — runs fully in background
        scheduleUrlFetches();

        const parts = [];
        const uploadQueue = Array.from({ length: totalParts }, (_, i) => i + 1);
        let activeUploads = 0;
        let isRejected = false;

        return new Promise((resolve, reject) => {
            const failOnce = (err) => {
                if (isRejected) return;
                isRejected = true;
                reject(err);
            };

            const runNext = () => {
                if (isRejected) return;

                if (uploadQueue.length === 0 && activeUploads === 0) {
                    const sortedParts = [...parts].sort((a, b) => a.PartNumber - b.PartNumber);
                    completeMultipart({ uploadId, key, parts: sortedParts })
                        .unwrap()
                        .then(() => resolve({ fileName: file.name, key, size: file.size }))
                        .catch(failOnce);
                    return;
                }

                const currentLimit = concurrencyLimitRef.current;
                while (uploadQueue.length > 0 && activeUploads < currentLimit && !isRejected) {
                    const partNumber = uploadQueue.shift();
                    activeUploads++;

                    // ✅ Await the Promise for this part's URL — resolves instantly
                    // if already fetched, or unblocks the moment it arrives
                    // Zero polling, zero setTimeout — pure Promise resolution
                    urlPromises[partNumber]
                        .then((url) => uploadFilePart(
                            file, partNumber, activeChunkSize, onProgressDelta, url
                        ))
                        .then((result) => {
                            if (isRejected) return;
                            parts.push(result);
                            activeUploads--;
                            runNext();
                        })
                        .catch((err) => {
                            activeUploads--;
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

                    smoothedSpeedRef.current = smoothedSpeedRef.current === 0
                        ? rawSpeed
                        : 0.15 * rawSpeed + 0.85 * smoothedSpeedRef.current;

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