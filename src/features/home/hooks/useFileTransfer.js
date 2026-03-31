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

    // ── Progress tracking ────────────────────────────────────────────────────────
    const uploadedBytesRef = useRef(0);
    const startTimeRef = useRef(0);
    const lastUpdateRef = useRef(0);
    const speedSamplesRef = useRef([]);
    const smoothedSpeedRef = useRef(0);

    // ── Adaptive settings (REFS, not state — so closures always read live value) ─
    const activeChunkSizeRef = useRef(8 * 1024 * 1024);  
    const activeConcurrencyRef = useRef(4);            
    const isUploadingRef = useRef(false);

    // ── Pre-initiation caches ────────────────────────────────────────────────────
    const urlCacheRef = useRef({});
    const adaptiveResultRef = useRef(null);
    const speedTestPromiseRef = useRef(null);
    const initiationCacheRef = useRef({});
    const initiationPromisesRef = useRef({});

    // ── Exposed state (for UI display only) ─────────────────────────────────────
    const [chunkSize, setChunkSize] = useState(8 * 1024 * 1024);
    const [concurrencyLimit, setConcurrencyLimit] = useState(4);

    const isMobile =
        typeof window !== 'undefined' ? window.innerWidth < 640 : false;

    const WORKER_URL = 'https://sbc-download-proxy.haripandit.workers.dev';

    const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

    // ────────────────────────────────────────────────────────────────────────────
    // Speed measurement
    // Measures upload bandwidth directly to your R2 presigned URL, not through
    // your own backend server. Falls back to a backend speed test if we don't
    // have a presigned URL yet.
    // ────────────────────────────────────────────────────────────────────────────
    const applyAdaptiveSettings = (speedMbps) => {
        let nextChunkSize;
        let nextLimit;

        if (speedMbps <= 5) {
            nextChunkSize = 5 * 1024 * 1024;   nextLimit = 2;
        } else if (speedMbps <= 20) {
            nextChunkSize = 5 * 1024 * 1024;   nextLimit = 3;
        } else if (speedMbps <= 50) {
            nextChunkSize = 8 * 1024 * 1024;   nextLimit = 4;
        } else if (speedMbps <= 100) {
            nextChunkSize = 10 * 1024 * 1024;  nextLimit = 6;
        } else if (speedMbps <= 200) {
            nextChunkSize = 16 * 1024 * 1024;  nextLimit = 8;
        } else if (speedMbps <= 500) {
            // For high-speed connections:
            // Smaller chunks (16MB vs 32MB) = each part finishes faster (~200ms vs ~430ms)
            // → if any connection stalls, the bandwidth impact window is half as long
            // → higher concurrency compensates for the smaller chunk size
            nextChunkSize = 16 * 1024 * 1024;  nextLimit = 14;
        } else {
            // >500 Mbps: push concurrency high, keep chunks moderate
            // 16MB × 16 = ~2GB/s theoretical ceiling, well above any consumer connection
            nextChunkSize = 16 * 1024 * 1024;  nextLimit = 16;
        }

        // ── Mobile/Network Optimization ──
        const conn = typeof navigator !== 'undefined' ? (navigator.connection || navigator.mozConnection || navigator.webkitConnection) : null;
        const effectiveType = conn?.effectiveType || '4g';
        
        if (isMobile) {
            // If on 4G/5G, allow more concurrency (capped at 6 instead of 3)
            const mobileLimit = (effectiveType === '4g' || effectiveType === '5g') ? 6 : 3;
            nextChunkSize = clamp(nextChunkSize, 5 * 1024 * 1024, 8 * 1024 * 1024);
            nextLimit = Math.min(nextLimit, mobileLimit);
        }

        // BUG FIX: Never change settings while an upload is running.
        // Changing chunk size mid-upload restructures the part layout → coverage gaps → speed drop.
        // Changing concurrency mid-stagger can cause premature completion checks to fire.
        if (isUploadingRef.current) {
            console.log(`[adaptive] ${speedMbps.toFixed(1)} Mbps → settings DEFERRED (upload in progress)`);
            // Just update UI display, don't touch refs
            setChunkSize(nextChunkSize);
            setConcurrencyLimit(nextLimit);
            return { chunkSize: activeChunkSizeRef.current, concurrencyLimit: activeConcurrencyRef.current };
        }

        activeChunkSizeRef.current = nextChunkSize;
        activeConcurrencyRef.current = nextLimit;
        setChunkSize(nextChunkSize);
        setConcurrencyLimit(nextLimit);

        console.log(`[adaptive] ${speedMbps.toFixed(1)} Mbps → chunk=${nextChunkSize / (1024 * 1024)}MB, concurrency=${nextLimit}`);
        return { chunkSize: nextChunkSize, concurrencyLimit: nextLimit };
    };

    const measureUploadSpeed = async (force = false) => {
        if (!force && adaptiveResultRef.current) return adaptiveResultRef.current;
        if (speedTestPromiseRef.current) return speedTestPromiseRef.current;

        speedTestPromiseRef.current = (async () => {
            try {
                // Use a meaningful payload so the measurement is accurate.
                // Too small = RTT dominates; too big = blocks upload start.
                const testSize = isMobile ? 512 * 1024 : 2 * 1024 * 1024; // 512KB / 2MB
                const PARALLEL_STREAMS = isMobile ? 1 : 4;

                const startTime = performance.now();

                await Promise.all(
                    Array.from({ length: PARALLEL_STREAMS }, () => {
                        const testData = new Uint8Array(testSize).fill(0x42);
                        // Hit the Worker directly for more accurate upload path measurement
                        return fetch(WORKER_URL, {
                            method: 'POST',
                            body: testData,
                            headers: { 'Content-Type': 'application/octet-stream' }
                        }).then(r => {
                            if (!r.ok) throw new Error(`HTTP ${r.status}`);
                            return r;
                        });
                    })
                );

                const duration = (performance.now() - startTime) / 1000;
                const totalBytes = testSize * PARALLEL_STREAMS;
                const speedBps = totalBytes / duration;
                const speedMbps = (speedBps * 8) / (1024 * 1024);

                console.log(`[speedTest] ${speedMbps.toFixed(1)} Mbps raw (${PARALLEL_STREAMS} streams × ${(testSize / 1024).toFixed(0)}KB in ${(duration * 1000).toFixed(0)}ms)`);

                const settings = applyAdaptiveSettings(speedMbps);
                const result = { speedBps, speedMbps, ...settings };
                adaptiveResultRef.current = result;
                return result;
            } catch (err) {
                console.warn('[speedTest] failed, keeping defaults:', err?.message);
                // Keep whatever defaults we already have in the refs
                const result = {
                    speedBps: null,
                    speedMbps: null,
                    chunkSize: activeChunkSizeRef.current,
                    concurrencyLimit: activeConcurrencyRef.current
                };
                adaptiveResultRef.current = result;
                return result;
            } finally {
                speedTestPromiseRef.current = null;
            }
        })();

        return speedTestPromiseRef.current;
    };

    // ────────────────────────────────────────────────────────────────────────────
    // Pre-initiation (so upload ID + first URL are ready before user clicks send)
    // ────────────────────────────────────────────────────────────────────────────
    const getFileId = (file) =>
        `${file.name}-${file.size}-${file.lastModified}-${file.webkitRelativePath || ''}`;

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

                // Prefetch first URL immediately — no wait on upload start
                const urlRes = await getPartUrl({
                    uploadId: res.uploadId,
                    key: res.key,
                    partNumber: 1
                }).unwrap();

                urlCacheRef.current[`${res.uploadId}:1`] = urlRes.url;

                const details = { uploadId: res.uploadId, key: res.key };
                initiationCacheRef.current[fileId] = details;
                return details;
            } catch (err) {
                console.warn('[preInit] failed for', file.name, err?.message);
                return null;
            } finally {
                delete initiationPromisesRef.current[fileId];
            }
        })();

        return initiationPromisesRef.current[fileId];
    };

    useEffect(() => {
        if (uploadedFiles.length > 0) {
            // Start speed test + pre-initiation in parallel as soon as files are added
            if (!adaptiveResultRef.current) {
                measureUploadSpeed();
            }

            const allFiles = [];
            uploadedFiles.forEach(item =>
                item._isFolder ? allFiles.push(...item.files) : allFiles.push(item)
            );

            runLimitedParallel(allFiles, 5, async (file) => {
                await preInitiateFile(file);
            });
        }
    }, [uploadedFiles.length]);

    // ────────────────────────────────────────────────────────────────────────────
    // URL pump — pre-fetches presigned URLs WELL ahead of upload workers
    //
    // FIX: pumpActive is decremented BEFORE calling pumpUrls() again to avoid
    // the re-entrant stall bug. We also use a much larger ahead window.
    // ────────────────────────────────────────────────────────────────────────────
    const createUrlPump = (uploadId, key, totalParts, concurrency) => {
        // Pump maintains (concurrency * 2 + 8) URLs in-flight at steady state.
        // This ensures workers never stall waiting for the next signed URL even at high speed.
        const URL_AHEAD = Math.min(totalParts, concurrency * 2 + 8);

        const resolvers = Array.from({ length: totalParts }, () => {
            let resolve, reject;
            const promise = new Promise((res, rej) => { resolve = res; reject = rej; });
            return { promise, resolve, reject };
        });

        let pumpIdx = 0;
        let pumpActiveCnt = 0;

        const pump = () => {
            while (pumpActiveCnt < URL_AHEAD && pumpIdx < totalParts) {
                const idx = pumpIdx++;
                const partNumber = idx + 1;

                const cacheKey = `${uploadId}:${partNumber}`;
                if (urlCacheRef.current[cacheKey]) {
                    const cached = urlCacheRef.current[cacheKey];
                    delete urlCacheRef.current[cacheKey];
                    resolvers[idx].resolve(cached);
                    continue; // free slot — don't count against pumpActiveCnt
                }

                pumpActiveCnt++;
                getPartUrl({ uploadId, key, partNumber })
                    .unwrap()
                    .then(res => { resolvers[idx].resolve(res.url); })
                    .catch(err => { resolvers[idx].reject(err); })
                    .finally(() => {
                        pumpActiveCnt--;
                        pump();
                    });
            }
        };

        const refreshUrl = (idx) => {
            let res, rej;
            const p = new Promise((r, j) => { res = r; rej = j; });
            resolvers[idx] = { promise: p, resolve: res, reject: rej };
            pumpActiveCnt++;
            getPartUrl({ uploadId, key, partNumber: idx + 1 })
                .unwrap()
                .then(r => { resolvers[idx].resolve(r.url); })
                .catch(e => { resolvers[idx].reject(e); })
                .finally(() => { pumpActiveCnt--; pump(); });
        };

        pump();
        return { resolvers, pump, refreshUrl };
    };

    // ────────────────────────────────────────────────────────────────────────────
    // Upload a single part via XHR with exponential-backoff retries
    // ────────────────────────────────────────────────────────────────────────────
    const uploadPartXHR = (url, chunk, onProgressDelta) =>
        new Promise((resolve, reject) => {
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
                    if (!etag) { reject(new Error('No ETag')); return; }
                    resolve({ etag: etag.replace(/"/g, ''), committedBytes });
                } else {
                    if (committedBytes > 0) onProgressDelta(-committedBytes);
                    reject(Object.assign(new Error(`HTTP ${xhr.status}`), { status: xhr.status, committedBytes }));
                }
            };

            xhr.onerror = () => {
                if (committedBytes > 0) onProgressDelta(-committedBytes);
                reject(Object.assign(new Error('Network error'), { isNetworkError: true, committedBytes }));
            };

            xhr.open('PUT', url);
            xhr.send(chunk);
        });

    // ────────────────────────────────────────────────────────────────────────────
    // Process a single file — coordinates URL pump + worker pool
    // ────────────────────────────────────────────────────────────────────────────
    const processFile = async (
        file,
        onProgressDelta,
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

        // Read CURRENT chunk size from ref — adapts if speed test completes mid-upload
        const activeChunkSize = activeChunkSizeRef.current;
        const activeConcurrency = activeConcurrencyRef.current;
        const totalParts = Math.ceil(file.size / activeChunkSize);

        const { resolvers, pump, refreshUrl } = createUrlPump(uploadId, key, totalParts, activeConcurrency);

        // ── Worker pool ──────────────────────────────────────────────────────────
        const parts = [];
        const queue = Array.from({ length: totalParts }, (_, i) => i);
        let isRejected = false;
        let activeWorkers = 0;

        const uploadOnePart = async (partIdx, retryCount = 0) => {
            const partNumber = partIdx + 1;
            const start = partIdx * activeChunkSize;
            const end = Math.min(start + activeChunkSize, file.size);
            const chunk = file.slice(start, end);

            // Await pre-fetched URL (nearly instant when pump is ahead)
            const url = await Promise.race([
                resolvers[partIdx].promise,
                new Promise((_, rej) =>
                    setTimeout(() => rej(new Error(`URL timeout part ${partNumber}`)), 30_000)
                )
            ]);

            // Consuming one URL slot — refill the pump
            pump();

            try {
                const { etag } = await uploadPartXHR(url, chunk, onProgressDelta);
                return { PartNumber: partNumber, ETag: etag };
            } catch (err) {
                if (retryCount < 4) {
                    // Exponential backoff: 200ms, 400ms, 800ms, 1600ms
                    const delay = 200 * Math.pow(2, retryCount);
                    await new Promise(r => setTimeout(r, delay));
                    // Get a fresh presigned URL for the retry
                    refreshUrl(partIdx);
                    return uploadOnePart(partIdx, retryCount + 1);
                }
                throw err;
            }
        };

        return new Promise((resolve, reject) => {
            const failOnce = (err) => {
                if (isRejected) return;
                isRejected = true;
                reject(err);
            };

            // BUG FIX: pendingStaggered tracks workers that are in a setTimeout
            // but haven't called activeWorkers++ yet. Without this, an early-finishing
            // worker sees activeWorkers===0 && queue===empty and fires completeMultipart
            // BEFORE the stagger-delayed workers have even started — corrupting the upload.
            let pendingStaggered = 0;

            const tryComplete = () => {
                if (queue.length === 0 && activeWorkers === 0 && pendingStaggered === 0 && !isRejected) {
                    const sorted = [...parts].sort((a, b) => a.PartNumber - b.PartNumber);
                    completeMultipart({ uploadId, key, parts: sorted })
                        .unwrap()
                        .then(() => resolve({ fileName: file.name, key, size: file.size }))
                        .catch(failOnce);
                }
            };

            const spawnWorker = (partIdx, staggerMs = 0) => {
                if (staggerMs > 0) pendingStaggered++;

                const launch = () => {
                    if (staggerMs > 0) pendingStaggered--;
                    if (isRejected) {
                        tryComplete(); // let pending=0 path drain
                        return;
                    }
                    activeWorkers++;

                    uploadOnePart(partIdx)
                        .then(result => {
                            if (isRejected) return;
                            parts.push(result);
                            activeWorkers--;

                            if (queue.length > 0 && !isRejected) {
                                spawnWorker(queue.shift()); // immediately take next part
                            } else {
                                tryComplete();
                            }
                        })
                        .catch(err => {
                            activeWorkers--;
                            failOnce(err);
                        });
                };

                if (staggerMs > 0) setTimeout(launch, staggerMs);
                else launch();
            };

            // Minimize stagger — createUrlPump handles pacing. Artificial delay is removed (5ms).
            const staggerMs = 5;

            const concurrency = activeConcurrency;  // use the snapshot taken above
            const initialWorkers = Math.min(concurrency, totalParts);

            for (let i = 0; i < initialWorkers; i++) {
                if (queue.length === 0) break;
                spawnWorker(queue.shift(), i * staggerMs);
            }
        });
    };

    // ────────────────────────────────────────────────────────────────────────────
    // Generic bounded-parallel runner
    // ────────────────────────────────────────────────────────────────────────────
    const runLimitedParallel = async (items, limit, worker) => {
        const results = new Array(items.length);
        let nextIndex = 0;

        await Promise.all(
            Array.from({ length: Math.min(limit, items.length) }, async () => {
                while (true) {
                    const i = nextIndex++;
                    if (i >= items.length) return;
                    results[i] = await worker(items[i], i);
                }
            })
        );

        return results;
    };

    // ────────────────────────────────────────────────────────────────────────────
    // Main transfer handler
    // ────────────────────────────────────────────────────────────────────────────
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

        // Lock settings — speed test cannot mutate chunk/concurrency while uploading
        isUploadingRef.current = true;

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

            // Progress + speed tracking
            const throttleProgressUpdate = (delta) => {
                uploadedBytesRef.current = clamp(uploadedBytesRef.current + delta, 0, totalBytes);

                const now = performance.now();
                if (now - lastUpdateRef.current > 50 || uploadedBytesRef.current >= totalBytes) {
                    lastUpdateRef.current = now;
                    const totalUploaded = uploadedBytesRef.current;

                    setUploadedBytes(totalUploaded);
                    setUploadProgress(Math.min(100, Math.round((totalUploaded / totalBytes) * 100)));

                    const samples = speedSamplesRef.current;
                    samples.push({ time: now, bytes: totalUploaded });

                    // Keep a ~8s sliding window for speed calc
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

                    // Reactive low-pass filter (higher alpha = less lag)
                    const alpha = 0.25; 
                    smoothedSpeedRef.current = smoothedSpeedRef.current === 0
                        ? currentSpeed
                        : smoothedSpeedRef.current * (1 - alpha) + currentSpeed * alpha;

                    setUploadSpeed(Math.round(smoothedSpeedRef.current));
                }
            };

            // ── Step 1: ensure speed test is initiated ──────────────
            // Await for first upload to ensure accurate settings are applied immediately.
            if (!adaptiveResultRef.current) {
                await measureUploadSpeed().catch(() => {});
            }

            // ── Step 2: pre-initiate ALL files in parallel ─────────────────────
            const initialDetails = await runLimitedParallel(
                allFiles,
                12, // high parallelism — these are lightweight API calls
                async (file) => {
                    const cached = await preInitiateFile(file);
                    if (cached) return { file, ...cached };

                    const res = await initiateMultipart({
                        fileName: file.name,
                        fileType: file.type
                    }).unwrap();

                    // Prefetch first-part URL eagerly
                    getPartUrl({ uploadId: res.uploadId, key: res.key, partNumber: 1 })
                        .unwrap()
                        .then(urlRes => {
                            urlCacheRef.current[`${res.uploadId}:1`] = urlRes.url;
                        })
                        .catch(() => {});

                    return { file, ...res };
                }
            );

            // ── Step 3: determine file-level concurrency ───────────────────────
            // For maximum bandwidth: 1 file at a time lets all concurrency slots
            // saturate a single TCP connection pool to R2. More files = more
            // connections but each gets less bandwidth share.
            // Heuristic: small files → parallel (latency matters); large files → serial.
            const hasHugeFile = allFiles.some(f => f.size >= 500 * 1024 * 1024);
            const hasLargeFile = allFiles.some(f => f.size >= 50 * 1024 * 1024);
            const allSmall = allFiles.every(f => f.size < 5 * 1024 * 1024);

            let fileConcurrency;
            if (isMobile) {
                fileConcurrency = 1;
            } else if (hasHugeFile || hasLargeFile) {
                // Single-file mode: all concurrency slots go to one file's parts
                fileConcurrency = 1;
            } else if (allSmall) {
                // Many tiny files: parallelize files, each with a few part slots
                fileConcurrency = Math.min(8, allFiles.length);
            } else {
                fileConcurrency = Math.min(3, allFiles.length);
            }

            console.log({
                fileConcurrency,
                chunkSizeMB: (activeChunkSizeRef.current / (1024 * 1024)).toFixed(0),
                concurrencyLimit: activeConcurrencyRef.current,
                hasLargeFile,
                hasHugeFile,
                allSmall
            });

            // ── Step 4: upload files ───────────────────────────────────────────
            const completedFiles = await runLimitedParallel(
                initialDetails,
                fileConcurrency,
                async (item) =>
                    processFile(
                        item.file,
                        throttleProgressUpdate,
                        { uploadId: item.uploadId, key: item.key }
                    )
            );

            setUploadedBytes(totalBytes);
            setUploadProgress(100);

            // ── Step 5: finalize ───────────────────────────────────────────────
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
            console.error('[transfer] error:', err);
            const details =
                err?.data?.message ||
                err?.data?.error ||
                err?.message ||
                'Unknown error';
            showToast('Transfer failed: ' + details);
        } finally {
            isUploadingRef.current = false;            setIsUploading(false);
        }
    };

    return {
        isUploading,
        uploadProgress,
        uploadSpeed,
        uploadedBytes,
        totalBytes: uploadedFiles.reduce(
            (acc, item) =>
                acc + (item._isFolder ? item.files.reduce((a, b) => a + b.size, 0) : item.size),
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