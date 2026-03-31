import { useState, useRef } from 'react';
import {
    useInitiateMultipartMutation,
    useGetPartUrlMutation,
    useCompleteMultipartMutation,
    useFinalizeTransferMutation,
    useSpeedTestMutation
} from '../api/homeApi';

const SPEED_TIERS = [
    { maxMbps: 5,   chunkMB: 5,  workers: 2  },
    { maxMbps: 15,  chunkMB: 5,  workers: 3  },
    { maxMbps: 30,  chunkMB: 8,  workers: 4  },
    { maxMbps: 60,  chunkMB: 8,  workers: 6  },
    { maxMbps: 150, chunkMB: 12, workers: 8  },
    { maxMbps: 300, chunkMB: 16, workers: 12 },
    { maxMbps: 500, chunkMB: 20, workers: 16 },
    { maxMbps: Infinity, chunkMB: 20, workers: 20 },
];

const MOBILE_MAX_CHUNK_MB = 8;
const MOBILE_MAX_WORKERS  = 4;

function getTierForSpeed(speedMbps, isMobile) {
    const tier = SPEED_TIERS.find(t => speedMbps <= t.maxMbps);
    let { chunkMB, workers } = tier;
    if (isMobile) {
        chunkMB = Math.min(chunkMB, MOBILE_MAX_CHUNK_MB);
        workers = Math.min(workers, MOBILE_MAX_WORKERS);
    }
    return { chunkSize: chunkMB * 1024 * 1024, concurrencyLimit: workers };
}

// ─── Hook ─────────────────────────────────────────────────────────────────────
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
    showToast,
}) => {
    const [isUploading,     setIsUploading]     = useState(false);
    const [uploadProgress,  setUploadProgress]  = useState(0);
    const [uploadSpeed,     setUploadSpeed]     = useState(0);
    const [uploadedBytes,   setUploadedBytes]   = useState(0);
    const [newTransferId,   setNewTransferId]   = useState(null);
    const [generatedLink,   setGeneratedLink]   = useState(null);
    const [isEmailSuccess,  setIsEmailSuccess]  = useState(false);

    // UI-display state (mirrors the active refs — updated after speed test)
    const [chunkSize,        setChunkSize]        = useState(8  * 1024 * 1024);
    const [concurrencyLimit, setConcurrencyLimit] = useState(4);

    const [initiateMultipart]  = useInitiateMultipartMutation();
    const [getPartUrl]         = useGetPartUrlMutation();
    const [completeMultipart]  = useCompleteMultipartMutation();
    const [finalizeTransfer]   = useFinalizeTransferMutation();
    const [speedTest]          = useSpeedTestMutation();

    // Refs — mutated during upload without causing re-renders
    const uploadedBytesRef   = useRef(0);
    const startTimeRef       = useRef(0);
    const lastUpdateRef      = useRef(0);
    const speedSamplesRef    = useRef([]);
    const smoothedSpeedRef   = useRef(0);
    const isUploadingRef     = useRef(false);

    // Active settings — written once before upload starts, read by all workers
    const activeChunkSizeRef      = useRef(8  * 1024 * 1024);
    const activeConcurrencyRef    = useRef(4);

    const isMobile =
        typeof window !== 'undefined'
            ? window.innerWidth < 640 ||
              ['slow-2g','2g','3g'].includes(navigator?.connection?.effectiveType)
            : false;

    const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

    // ── Speed test ─────────────────────────────────────────────────────────────
    // Sends real data to your Cloudflare Worker so the measurement reflects the
    // same network path as actual uploads.  Three parallel streams on desktop
    // mimic concurrent part uploads and avoid underestimating throughput.
    // ──────────────────────────────────────────────────────────────────────────
    const measureUploadSpeed = async () => {
        try {
            // Use a payload big enough that RTT is <5% of total transfer time.
            // At 10 Mbps: 1 MB takes ~800 ms → RTT (~50 ms) = 6% — acceptable.
            // At 700 Mbps: 4 MB × 3 streams = 12 MB takes ~140 ms — fast enough.
            const testSizeBytes = isMobile ? 1 * 1024 * 1024 : 4 * 1024 * 1024;
            const STREAMS       = isMobile ? 1 : 3;

            const testData  = new Uint8Array(testSizeBytes).fill(0x42);
            const startTime = performance.now();

            await Promise.all(
                Array.from({ length: STREAMS }, () =>
                    speedTest({
                        body:    testData.buffer,
                        headers: { 'Content-Type': 'application/octet-stream' },
                    }).unwrap()
                )
            );

            const duration  = (performance.now() - startTime) / 1000;
            const totalSent = testSizeBytes * STREAMS;
            const speedBps  = totalSent / duration;
            const speedMbps = (speedBps * 8) / (1024 * 1024);

            console.log(`[speedTest] ${speedMbps.toFixed(1)} Mbps  (${STREAMS} streams × ${(testSizeBytes / 1024 / 1024).toFixed(0)} MB in ${(duration * 1000).toFixed(0)} ms)`);

            const settings = getTierForSpeed(speedMbps, isMobile);

            // Lock in settings before workers start
            activeChunkSizeRef.current   = settings.chunkSize;
            activeConcurrencyRef.current = settings.concurrencyLimit;
            setChunkSize(settings.chunkSize);
            setConcurrencyLimit(settings.concurrencyLimit);

            return { speedBps, speedMbps, ...settings };
        } catch (err) {
            console.warn('[speedTest] failed, using safe defaults:', err?.message);
            // Safe defaults: works reasonably well across all tiers
            const fallback = getTierForSpeed(30, isMobile); // assume ~30 Mbps
            activeChunkSizeRef.current   = fallback.chunkSize;
            activeConcurrencyRef.current = fallback.concurrencyLimit;
            setChunkSize(fallback.chunkSize);
            setConcurrencyLimit(fallback.concurrencyLimit);
            return { speedBps: null, speedMbps: null, ...fallback };
        }
    };

    // ── URL pump ───────────────────────────────────────────────────────────────
    // Pre-fetches presigned URLs ahead of workers so they never wait on signing.
    // Window = concurrency + 4: keeps the signing server load proportional while
    // ensuring workers always have a URL ready when they finish a part.
    // ──────────────────────────────────────────────────────────────────────────
    const createUrlPump = (uploadId, key, totalParts, concurrency) => {
        const AHEAD = Math.min(totalParts, concurrency + 4);

        const resolvers = Array.from({ length: totalParts }, () => {
            let resolve, reject;
            const promise = new Promise((res, rej) => { resolve = res; reject = rej; });
            return { promise, resolve, reject, settled: false };
        });

        let pumpIdx    = 0;
        let pumpActive = 0;

        const pump = () => {
            while (pumpActive < AHEAD && pumpIdx < totalParts) {
                const idx        = pumpIdx++;
                const partNumber = idx + 1;
                pumpActive++;

                getPartUrl({ uploadId, key, partNumber })
                    .unwrap()
                    .then(res => {
                        resolvers[idx].resolve(res.url);
                        resolvers[idx].settled = true;
                    })
                    .catch(err => {
                        resolvers[idx].reject(err);
                        resolvers[idx].settled = true;
                    })
                    .finally(() => {
                        pumpActive--;
                        pump();
                    });
            }
        };

        // Refresh a URL after a failed part (old presigned URL may be expired)
        const refreshUrl = (idx) => {
            let resolve, reject;
            const promise = new Promise((res, rej) => { resolve = res; reject = rej; });
            resolvers[idx] = { promise, resolve, reject, settled: false };
            pumpActive++;
            getPartUrl({ uploadId, key, partNumber: idx + 1 })
                .unwrap()
                .then(r  => { resolvers[idx].resolve(r.url); resolvers[idx].settled = true; })
                .catch(e => { resolvers[idx].reject(e);      resolvers[idx].settled = true; })
                .finally(() => { pumpActive--; pump(); });
        };

        pump();
        return { resolvers, pump, refreshUrl };
    };

    // ── XHR part upload ────────────────────────────────────────────────────────
    const uploadPartXHR = (url, chunk, onProgressDelta) =>
        new Promise((resolve, reject) => {
            const xhr = new XMLHttpRequest();
            let lastLoaded    = 0;
            let committedBytes = 0;

            xhr.upload.addEventListener('progress', (e) => {
                if (!e.lengthComputable) return;
                const delta = e.loaded - lastLoaded;
                lastLoaded      = e.loaded;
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
                    reject(Object.assign(new Error(`HTTP ${xhr.status}`), { status: xhr.status }));
                }
            };

            xhr.onerror = () => {
                if (committedBytes > 0) onProgressDelta(-committedBytes);
                reject(new Error('Network error'));
            };

            xhr.ontimeout = () => {
                if (committedBytes > 0) onProgressDelta(-committedBytes);
                reject(new Error('XHR timeout'));
            };

            // Timeout scales with chunk size: give ~3× the theoretical transfer time
            // at 1 Mbps as floor, so slow connections don't time out prematurely.
            xhr.timeout = Math.max(60_000, (chunk.size / (1024 * 1024)) * 8 * 3 * 1000);

            xhr.open('PUT', url);
            xhr.send(chunk);
        });

    // ── Single file processor ──────────────────────────────────────────────────
    const processFile = async (file, onProgressDelta) => {
        const activeChunkSize  = activeChunkSizeRef.current;
        const activeConcurrency = activeConcurrencyRef.current;

        const { uploadId, key } = await initiateMultipart({
            fileName: file.name,
            fileType: file.type,
        }).unwrap();

        const totalParts = Math.ceil(file.size / activeChunkSize);
        console.log(`[upload] "${file.name}" — ${(file.size / 1024 / 1024).toFixed(1)} MB, ${totalParts} parts × ${activeChunkSize / 1024 / 1024} MB, concurrency=${activeConcurrency}`);

        const { resolvers, pump, refreshUrl } = createUrlPump(uploadId, key, totalParts, activeConcurrency);

        const parts      = [];
        const queue      = Array.from({ length: totalParts }, (_, i) => i);
        let isRejected   = false;
        let activeWorkers = 0;
        let pendingStagger = 0; // workers in setTimeout — not yet in activeWorkers

        return new Promise((resolve, reject) => {
            const failOnce = (err) => {
                if (isRejected) return;
                isRejected = true;
                reject(err);
            };

            const tryComplete = () => {
                if (queue.length === 0 && activeWorkers === 0 && pendingStagger === 0 && !isRejected) {
                    const sorted = [...parts].sort((a, b) => a.PartNumber - b.PartNumber);
                    completeMultipart({ uploadId, key, parts: sorted })
                        .unwrap()
                        .then(() => resolve({ fileName: file.name, key, size: file.size }))
                        .catch(failOnce);
                }
            };

            const uploadOnePart = async (partIdx, retryCount = 0) => {
                const partNumber = partIdx + 1;
                const start      = partIdx * activeChunkSize;
                const end        = Math.min(start + activeChunkSize, file.size);
                const chunk      = file.slice(start, end);

                // Wait for pre-fetched URL (nearly instant when pump is ahead)
                const url = await Promise.race([
                    resolvers[partIdx].promise,
                    new Promise((_, rej) =>
                        setTimeout(() => rej(new Error(`URL timeout part ${partNumber}`)), 30_000)
                    ),
                ]);

                pump(); // consumed one slot — refill

                try {
                    const { etag } = await uploadPartXHR(url, chunk, onProgressDelta);
                    return { PartNumber: partNumber, ETag: etag };
                } catch (err) {
                    if (retryCount < 4) {
                        // Exponential backoff: 300 ms, 600 ms, 1.2 s, 2.4 s
                        // Gives time for transient network issues to resolve
                        await new Promise(r => setTimeout(r, 300 * Math.pow(2, retryCount)));
                        refreshUrl(partIdx); // expired presigned URL — get a fresh one
                        return uploadOnePart(partIdx, retryCount + 1);
                    }
                    throw err;
                }
            };

            const spawnWorker = (partIdx, delayMs = 0) => {
                if (delayMs > 0) pendingStagger++;

                const launch = () => {
                    if (delayMs > 0) pendingStagger--;
                    if (isRejected) { tryComplete(); return; }

                    activeWorkers++;
                    uploadOnePart(partIdx)
                        .then(result => {
                            if (isRejected) return;
                            parts.push(result);
                            activeWorkers--;

                            if (queue.length > 0 && !isRejected) {
                                spawnWorker(queue.shift()); // immediately take next part — no stagger
                            } else {
                                tryComplete();
                            }
                        })
                        .catch(err => {
                            activeWorkers--;
                            failOnce(err);
                        });
                };

                if (delayMs > 0) setTimeout(launch, delayMs);
                else launch();
            };

            // Stagger only the INITIAL workers to avoid a URL-signing burst.
            // Subsequent workers (steady-state) start immediately.
            // Stagger interval = time to fill one chunk at current speed estimate,
            // capped between 10 ms (fast) and 100 ms (slow).
            const speedBps = (activeConcurrencyRef.current * activeChunkSize) / 1; // rough
            const staggerMs = clamp(
                Math.round((activeChunkSize / (speedBps / activeConcurrencyRef.current)) * 1000 * 0.5),
                10,
                100
            );

            const initialWorkers = Math.min(activeConcurrency, totalParts);
            for (let i = 0; i < initialWorkers; i++) {
                if (queue.length === 0) break;
                spawnWorker(queue.shift(), i * staggerMs);
            }
        });
    };

    // ── Bounded parallel runner ────────────────────────────────────────────────
    const runLimitedParallel = async (items, limit, worker) => {
        const results  = new Array(items.length);
        let nextIndex  = 0;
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

    // ── Progress tracking ──────────────────────────────────────────────────────
    const makeProgressTracker = (totalBytes) => (delta) => {
        uploadedBytesRef.current = clamp(uploadedBytesRef.current + delta, 0, totalBytes);

        const now = performance.now();
        // Throttle React state updates: 60 fps max (16 ms) — smooth but not wasteful
        if (now - lastUpdateRef.current < 16 && uploadedBytesRef.current < totalBytes) return;
        lastUpdateRef.current = now;

        const totalUploaded = uploadedBytesRef.current;
        setUploadedBytes(totalUploaded);
        setUploadProgress(Math.min(100, Math.round((totalUploaded / totalBytes) * 100)));

        // Sliding-window speed (last 5 s) with exponential smoothing for display
        const samples = speedSamplesRef.current;
        samples.push({ time: now, bytes: totalUploaded });
        while (samples.length > 2 && now - samples[0].time > 5000) samples.shift();

        let rawSpeed = 0;
        if (samples.length >= 2) {
            const dt = (samples[samples.length - 1].time - samples[0].time) / 1000;
            if (dt > 0) rawSpeed = (samples[samples.length - 1].bytes - samples[0].bytes) / dt;
        } else {
            const dt = (now - startTimeRef.current) / 1000;
            if (dt > 0) rawSpeed = totalUploaded / dt;
        }

        // α = 0.25 — responsive enough to track real changes, smooth enough for display
        const α = 0.25;
        smoothedSpeedRef.current = smoothedSpeedRef.current === 0
            ? rawSpeed
            : smoothedSpeedRef.current * (1 - α) + rawSpeed * α;

        setUploadSpeed(Math.round(smoothedSpeedRef.current));
    };

    // ── Main handler ───────────────────────────────────────────────────────────
    const handleTransfer = async () => {
        if (!uploadedFiles.length) {
            showToast?.('Please add files first');
            return;
        }

        if (selectedMethod === 'email' && !recipients.length) {
            showToast?.('Please add at least one recipient');
            return;
        }

        setIsUploading(true);
        setUploadProgress(0);
        setUploadSpeed(0);
        setUploadedBytes(0);
        isUploadingRef.current = true;

        uploadedBytesRef.current = 0;
        startTimeRef.current     = performance.now();
        lastUpdateRef.current    = 0;
        speedSamplesRef.current  = [];
        smoothedSpeedRef.current = 0;

        try {
            // ── 1. Measure speed first — settings locked before any upload starts ──
            await measureUploadSpeed();

            const allFiles = [];
            uploadedFiles.forEach(item =>
                item._isFolder ? allFiles.push(...item.files) : allFiles.push(item)
            );
            const totalBytes = allFiles.reduce((acc, f) => acc + f.size, 0);
            const onProgressDelta = makeProgressTracker(totalBytes);

            // ── 2. File-level concurrency ──────────────────────────────────────
            // For large files: 1 file at a time — all part workers go to one file.
            // For small files: parallelize files since per-part overhead dominates.
            const hasLargeFile = allFiles.some(f => f.size >= 50  * 1024 * 1024);
            const allSmall     = allFiles.every(f => f.size <  5  * 1024 * 1024);

            const fileConcurrency = isMobile ? 1
                : hasLargeFile  ? 1
                : allSmall      ? Math.min(6, allFiles.length)
                :                 Math.min(2, allFiles.length);

            console.log(`[transfer] files=${allFiles.length}, fileConcurrency=${fileConcurrency}, chunkMB=${(activeChunkSizeRef.current / 1024 / 1024).toFixed(0)}, workers=${activeConcurrencyRef.current}`);

            // ── 3. Upload ──────────────────────────────────────────────────────
            const completedFiles = await runLimitedParallel(
                allFiles,
                fileConcurrency,
                (file) => processFile(file, onProgressDelta)
            );

            setUploadedBytes(totalBytes);
            setUploadProgress(100);

            // ── 4. Finalize ────────────────────────────────────────────────────
            const finalizeResponse = await finalizeTransfer({
                body: {
                    senderEmail,
                    recevierEmails: recipients,
                    files: completedFiles.map(f => ({
                        name: f.fileName,
                        key:  f.key,
                        size: f.size,
                    })),
                    totalSize: totalBytes,
                    message:   message   || undefined,
                    expireIn:  expiresIn === 'never' ? 'never' : `${expiresIn}d`,
                    password:  password  || undefined,
                    selfDestruct,
                    downloadable: transferType === 'video' ? isDownloadAble : false,
                    type:         transferType === 'video' ? 'Video' : 'File',
                },
                params: {
                    getShareableLink: selectedMethod === 'link',
                    selfDestruct,
                    isDownloadAble: transferType === 'video' ? isDownloadAble : false,
                },
            }).unwrap();

            if (finalizeResponse.shortId)  setNewTransferId(finalizeResponse.shortId);

            if (selectedMethod === 'link' && finalizeResponse.shareLink) {
                setGeneratedLink(finalizeResponse.shareLink);
            } else {
                setIsEmailSuccess(true);
                setUploadedFiles([]);
                setRecipients([]);
                setMessage?.('');
            }
        } catch (err) {
            console.error('[transfer] error:', err);
            const details =
                err?.data?.message ||
                err?.data?.error   ||
                err?.message       ||
                'Unknown error';
            showToast?.('Transfer failed: ' + details);
        } finally {
            isUploadingRef.current = false;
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
                acc + (item._isFolder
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
        concurrencyLimit,
    };
};