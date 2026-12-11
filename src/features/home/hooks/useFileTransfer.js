/* eslint-disable */
import {
    useState,
    useRef,
    useCallback
} from 'react';
import { useDispatch } from 'react-redux';
import {
    useInitiateMultipartMutation,
    useGetAllPartUrlsMutation,
    useCompleteMultipartMutation,
    useFinalizeTransferMutation,
    useSpeedTestMutation,
    useAbortMultipartMutation,
    useImportFromLinkMutation,
    useReserveUploadStorageMutation,
    useReleaseUploadStorageMutation,
} from '../api/homeApi';
import { formatBytes } from '../../../shared/utils/formatBytes';
import {
    buildTransferReservationManifest,
    sumReservationManifestBytes,
    resolveAccountStorageFromApi,
    formatUploadStorageError,
} from '../../../shared/utils/uploadStorageValidation';
import { baseApi } from '../../../app/baseApi';
import { trackFunnelEvent, FUNNEL_EVENTS } from '../../../shared/utils/funnelAnalytics';
import { reportClientFailure } from '../../../shared/monitoring/reportFailure';
import { extractAudioPeaks } from '../../../shared/utils/extractAudioPeaks';
import { generateTransferId } from '../../../shared/utils/generateTransferId';
import { readGuestTransferSession, clearGuestTransferSession } from '../../../shared/utils/guestTransferSession';

export const useFileTransfer = ({
    uploadedFiles,
    setUploadedFiles,
    senderEmail,
    recipients,
    setRecipients,
    transferType,
    setTransferType,
    expiresIn,
    selectedMethod,
    selfDestruct,
    isDownloadAble,
    message,
    setMessage,
    password,
    setPassword,
    price,
    remainingBytes,
    isGuest,
    transferLimitBytes,
    fallbackLimitBytes,
    refetchStorage,
    transferBackgroundForSendRef,
    guestTransferSessionRef,
    clearGuestTransferAuth,
    setTransferFlowError,
}) => {
    const dispatch = useDispatch();
    const [isUploading, setIsUploading] = useState(false);
    const [uploadProgress, setUploadProgress] = useState(0);
    const [uploadSpeed, setUploadSpeed] = useState(0);
    const [uploadedBytes, setUploadedBytes] = useState(0);
    const [newTransferId, setNewTransferId] = useState(null);
    const [generatedLink, setGeneratedLink] = useState(null);
    const [isEmailSuccess, setIsEmailSuccess] = useState(false);
    const [isBackgroundImportSuccess, setIsBackgroundImportSuccess] = useState(false);

    const [initiateMultipart] = useInitiateMultipartMutation();
    const [getAllPartUrls] = useGetAllPartUrlsMutation();
    const [completeMultipart] = useCompleteMultipartMutation();
    const [finalizeTransfer] = useFinalizeTransferMutation();
    const [speedTest] = useSpeedTestMutation();
    const [abortMultipart] = useAbortMultipartMutation();
    const [importFromLink] = useImportFromLinkMutation();
    const [reserveUploadStorage] = useReserveUploadStorageMutation();
    const [releaseUploadStorage] = useReleaseUploadStorageMutation();

    const uploadAbortRef = useRef(false);
    const reservedTransferIdRef = useRef(null);
    const activeXhrsRef = useRef(new Set());
    const activeMultipartSessionsRef = useRef([]);
    const progressMilestonesRef = useRef(new Set());

    const isUploadCancelled = () => uploadAbortRef.current;

    const markSessionComplete = (uploadId, key) => {
        const s = activeMultipartSessionsRef.current.find(
            (x) => x.uploadId === uploadId && x.key === key
        );
        if (s) s.done = true;
    };

    const completeWithRetry = async (payload, maxRetries = 3) => {
        let lastErr = null;
        for (let attempt = 0; attempt < maxRetries; attempt++) {
            try {
                return await completeMultipart(payload).unwrap();
            } catch (err) {
                lastErr = err;
                console.warn(`[UPLOAD] completeMultipart attempt ${attempt + 1} failed:`, err);
                if (isUploadCancelled()) throw new Error('UPLOAD_CANCELLED');
                if (attempt < maxRetries - 1) {
                    await new Promise((r) => setTimeout(r, 1000 * (attempt + 1)));
                }
            }
        }
        throw lastErr;
    };

    const finalizeWithRetry = async (payload, maxRetries = 3) => {
        let lastErr = null;
        for (let attempt = 0; attempt < maxRetries; attempt++) {
            try {
                return await finalizeTransfer(payload).unwrap();
            } catch (err) {
                lastErr = err;
                console.warn(`[UPLOAD] finalizeTransfer attempt ${attempt + 1} failed:`, err);
                if (isUploadCancelled()) throw new Error('UPLOAD_CANCELLED');
                if (attempt < maxRetries - 1) {
                    await new Promise((r) => setTimeout(r, 1000 * (attempt + 1)));
                }
            }
        }
        throw lastErr;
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

    const chunkSizeRef = useRef(isMobile ? 5 * 1024 * 1024 : 10 * 1024 * 1024);
    const concurrencyLimitRef = useRef(isMobile ? 2 : 4);

    const [chunkSize, setChunkSize] = useState(chunkSizeRef.current);
    const [concurrencyLimit, setConcurrencyLimit] = useState(concurrencyLimitRef.current);

    const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

    const measureUploadSpeed = async () => {
        if (speedTestDoneRef.current) return;
        speedTestDoneRef.current = true;

        try {
            const testSize = 1 * 1024 * 1024;
            const testData = new Uint8Array(testSize);
            const startTime = performance.now();

            const testPromise = speedTest({
                body: testData.buffer,
                headers: { 'Content-Type': 'application/octet-stream' }
            }).unwrap();

            const timeoutPromise = new Promise((_, reject) =>
                setTimeout(() => reject(new Error('Speed test timeout')), 1500)
            );

            await Promise.race([testPromise, timeoutPromise]);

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
                nextLimit = isMobile ? 8 : 40;
            }

            chunkSizeRef.current = nextChunkSize;
            concurrencyLimitRef.current = nextLimit;
            setChunkSize(nextChunkSize);
            setConcurrencyLimit(nextLimit);
        } catch {
            speedTestDoneRef.current = true;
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
                let currentLoaded = event.loaded;
                if (currentLoaded > chunk.size) {
                    currentLoaded = chunk.size;
                }

                const delta = currentLoaded - lastLoaded;
                lastLoaded = currentLoaded;
                committedBytes += delta;
                onProgressDelta(delta);
            });

            let handled = false;
            const MAX_RETRIES = 7;
            const handleFailure = (errorMsg) => {
                if (handled) return;
                handled = true;

                if (isUploadCancelled()) {
                    reject(new Error('UPLOAD_CANCELLED'));
                    return;
                }
                if (committedBytes > 0) onProgressDelta(-committedBytes);

                if (retryCount < MAX_RETRIES) {
                    const delay = Math.min(10000, 1000 * Math.pow(2, retryCount));
                    setTimeout(() => {
                        resolve(
                            uploadFilePart(
                                file, uploadId, key, partNumber, activeChunkSize, onProgressDelta, partUrl, retryCount + 1
                            )
                        );
                    }, delay);
                } else {
                    reject(new Error(`${errorMsg} after ${MAX_RETRIES} retries`));
                }
            };

            xhr.onreadystatechange = () => {
                if (xhr.readyState !== 4) return;

                if (xhr.status === 0) {
                    handleFailure('Network error (status 0)');
                    return;
                }

                if (isUploadCancelled()) {
                    if (!handled) {
                        handled = true;
                        reject(new Error('UPLOAD_CANCELLED'));
                    }
                    return;
                }

                if (xhr.status >= 200 && xhr.status < 300) {
                    if (handled) return;
                    handled = true;
                    const etag = xhr.getResponseHeader('ETag');
                    if (!etag) {
                        reject(new Error(`No ETag found for part ${partNumber}`));
                        return;
                    }
                    resolve({ PartNumber: partNumber, ETag: etag.replace(/"/g, '') });
                } else {
                    handleFailure(`Status ${xhr.status}`);
                }
            };

            xhr.onerror = () => {
                handleFailure('Network error (onerror)');
            };

            xhr.open('PUT', partUrl)
            chunk.arrayBuffer().then(buffer => {
                xhr.send(buffer);
            }).catch(err => {
                reject(err);
            });
        });
    };

    const processFile = async (file, onProgressDelta, prefetched = null, txId = null) => {
        if (isUploadCancelled()) {
            throw new Error('UPLOAD_CANCELLED');
        }

        let activeChunkSize = chunkSizeRef.current;
        const requiredChunkSize = Math.ceil(file.size / 9500);
        if (activeChunkSize < requiredChunkSize) {
            activeChunkSize = requiredChunkSize;
        }

        // Background audio peak extraction (WAV uses low-memory File.slice sampling)
        const audioPeaksPromise = (async () => {
            const isAudio = (file.type && file.type.startsWith('audio/')) || /\.(mp3|wav|flac|m4a|aac|ogg|opus|wma)$/i.test(file.name || '');
            if (!isAudio) return null;
            try {
                return await extractAudioPeaks({
                    file,
                    size: file.size,
                    name: file.name,
                    type: file.type,
                });
            } catch (e) {
                console.error('[AudioPeaks] Extraction error:', e);
                return null;
            }
        })();

        let uploadId, key;
        if (prefetched) {
            uploadId = prefetched.uploadId;
            key = prefetched.key;
        } else {
            const res = await initiateMultipart({ fileName: file.webkitRelativePath || file.name, fileType: file.type, transferId: txId }).unwrap();
            uploadId = res.uploadId;
            key = res.key;
            if (activeMultipartSessionsRef.current) {
                activeMultipartSessionsRef.current.push({ uploadId, key, done: false });
            }
        }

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
                    Promise.all([
                        completeWithRetry({ uploadId, key, parts: sortedParts }),
                        audioPeaksPromise
                    ])
                        .then(([, audioPeaks]) => {
                            markSessionComplete(uploadId, key);
                            resolve({
                                fileName: file.webkitRelativePath || file.name,
                                key,
                                size: file.size,
                                peaks: audioPeaks?.peaks || null,
                                peaksR: audioPeaks?.peaksR || null
                            });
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

    const releaseActiveUploadReservation = useCallback(async () => {
        const transferId = reservedTransferIdRef.current;
        if (!transferId || isGuest) return;
        try {
            await releaseUploadStorage({ transferId, reason: 'cancelled' }).unwrap();
        } catch (e) {
            console.warn('[UPLOAD] release reservation failed:', e);
        } finally {
            reservedTransferIdRef.current = null;
        }
    }, [isGuest, releaseUploadStorage]);

    const cancelUpload = useCallback(async () => {
        uploadAbortRef.current = true;
        trackFunnelEvent(FUNNEL_EVENTS.UPLOAD_CANCELLED, {
            email: senderEmail || undefined,
        });
        for (const xhr of Array.from(activeXhrsRef.current)) {
            try {
                xhr.abort();
            } catch (cleanupError) {
                /* ignore */
            }
        }
        activeXhrsRef.current = new Set();
        const serverErrors = await serverAbortInFlightSessions();
        await releaseActiveUploadReservation();
        if (refetchStorage) {
            try {
                refetchStorage();
            } catch {
                /* ignore */
            }
        }
        resetUploadingUi();
        try {
            if (refetchStorage) refetchStorage();
        } catch {
            /* ignore */
        }
        return { serverCleanupOk: serverErrors.length === 0, serverErrors };
    }, [serverAbortInFlightSessions, senderEmail, releaseActiveUploadReservation, refetchStorage]);

    const handleTransfer = async () => {
        if (!uploadedFiles.length) return alert('Please add files first');

        if (selectedMethod === 'email') {
            const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            if (!senderEmail || !emailRegex.test(senderEmail)) {
                return alert('Please provide a valid sender email address (e.g., name@gmail.com)');
            }
            if (!recipients || recipients.length === 0) {
                return alert('Please add at least one valid recipient email address');
            }
            const invalidRecipients = recipients.filter(email => !emailRegex.test(email));
            if (invalidRecipients.length > 0) {
                return alert(`Invalid recipient email(s): ${invalidRecipients.join(', ')}`);
            }
        }

        uploadAbortRef.current = false;
        activeXhrsRef.current = new Set();
        activeMultipartSessionsRef.current = [];

        setIsUploading(true);
        setUploadProgress(0);
        setUploadSpeed(0);
        setUploadedBytes(0);
        setRemoteTotalBytes(0);

        progressMilestonesRef.current = new Set();
        trackFunnelEvent(FUNNEL_EVENTS.UPLOAD_STARTED, {
            email: senderEmail || undefined,
            meta: {
                method: selectedMethod,
                fileCount: uploadedFiles.length,
            },
        });

        uploadedBytesRef.current = 0;
        startTimeRef.current = performance.now();
        lastUpdateRef.current = 0;
        speedSamplesRef.current = [];
        emaSpeedRef.current = 0;

        try {
            const allFiles = [];
            uploadedFiles.forEach(item => {
                if (item._isFolder) {
                    if (item.files && item.files.length > 0) {
                        allFiles.push(...item.files);
                    } else {
                        // Empty folder
                        allFiles.push({
                            name: item.name,
                            _isEmptyFolder: true,
                            size: 0
                        });
                    }
                } else {
                    allFiles.push(item);
                }
            });

            const localFiles = allFiles.filter(f => !f.isRemote && !f._isEmptyFolder);
            const remoteFiles = allFiles.filter(f => f.isRemote);

            const reservationManifest = buildTransferReservationManifest(
                localFiles,
                remoteFiles
            );
            const totalBytes = sumReservationManifestBytes(reservationManifest);
            const fileCount = allFiles.length;

            // ✅ File count limit check
            if (fileCount > 50) {
                alert(`Limit exceeded! You can upload a maximum of 50 files per transfer. Current: ${fileCount} files.`);
                setIsUploading(false);
                return;
            }

            // ✅ Multiple files size limit check (max 10 GB)
            if (fileCount > 1 && totalBytes > 10 * 1024 * 1024 * 1024) {
                alert(`Limit exceeded! For multiple files, the total upload size cannot exceed 10 GB. Current: ${formatBytes(totalBytes)}.`);
                setIsUploading(false);
                return;
            }

            let effectiveRemaining = isGuest
                ? transferLimitBytes || remainingBytes
                : remainingBytes;

            if (!isGuest && refetchStorage) {
                try {
                    const refreshed = await refetchStorage();
                    const fresh = resolveAccountStorageFromApi(
                        refreshed?.data,
                        fallbackLimitBytes
                    );
                    effectiveRemaining = fresh.remainingBytes;
                } catch {
                    /* use cached effectiveRemaining */
                }
            }

            if (
                effectiveRemaining != null &&
                totalBytes > effectiveRemaining
            ) {
                const inlineMsg = isGuest
                    ? `Guest uploads are capped at ${formatBytes(effectiveRemaining)} per transfer. You selected ${formatBytes(totalBytes)}.`
                    : `Not enough storage. You selected ${formatBytes(totalBytes)} but only ${formatBytes(effectiveRemaining)} is available.`;
                setTransferFlowError?.(inlineMsg);
                setIsUploading(false);
                try {
                    if (refetchStorage) refetchStorage();
                } catch {
                    /* ignore */
                }
                return;
            }

            // ✅ Debug log to see which file has size 0
            console.log('[UPLOAD] Files:', localFiles.map(f => ({ name: f.webkitRelativePath || f.name, size: f.size })));
            console.log('[UPLOAD] Remote Links:', remoteFiles.map(f => f.url));

            let importedFrom = "";
            if (remoteFiles.length > 0) {
                const urlStr = remoteFiles[0].url || "";
                if (urlStr.includes("drive.google.com") || urlStr.includes("docs.google.com")) {
                    importedFrom = "Google Drive";
                } else {
                    importedFrom = "Public Link";
                }
            }

            if (remoteFiles.length > 0 && localFiles.length === 0) {
                // ─── CLOUD IMPORT FLOW ───
                // NOTE: setIsUploading(true) was already called above — the circular
                // progress card is already visible before we even hit the API.

                let txId = guestTransferSessionRef?.current?.transferId || null;
                if (!txId && isGuest && selectedMethod === 'email') {
                    const activeId = typeof window !== 'undefined'
                        ? window.sessionStorage.getItem('sbc_guest_xfer_active_id')
                        : null;
                    const restored = activeId ? readGuestTransferSession(activeId) : null;
                    if (restored?.transferId) {
                        txId = restored.transferId;
                        if (guestTransferSessionRef?.current) {
                            guestTransferSessionRef.current.transferId = txId;
                            guestTransferSessionRef.current.grant = restored.grant;
                        }
                    }
                }
                if (!txId) {
                    txId = generateTransferId();
                }
                if (guestTransferSessionRef?.current) {
                    guestTransferSessionRef.current.transferId = txId;
                }

                const guestGrant =
                    guestTransferSessionRef?.current?.grant ||
                    readGuestTransferSession(txId)?.grant ||
                    null;

                const urlStrings = remoteFiles.map(f => f.url);
                const sourceFiles = remoteFiles.map(f => ({
                    url: f.url,
                    name: f.name,
                    size: f.size
                }));
                const importRes = await importFromLink({
                    sourceUrls: urlStrings,
                    sourceFiles: sourceFiles,
                    senderEmail,
                    recevierEmails: recipients,
                    transferId: txId,
                    ...(guestGrant && isGuest && selectedMethod === 'email'
                        ? { transferUploadGrant: guestGrant }
                        : {}),
                    expireIn: expiresIn === 'never' ? 'never' : `${expiresIn}d`,
                    password,
                    selfDestruct,
                    message,
                    getShareableLink: selectedMethod === 'link',
                    importedFrom,
                    isDownloadAble: isDownloadAble,
                }).unwrap();

                trackFunnelEvent(FUNNEL_EVENTS.TRANSFER_CREATED, {
                    email: senderEmail || undefined,
                    transferId: importRes?.shortId || '',
                    meta: { method: selectedMethod, importedFrom, cloudImport: true },
                });

                setIsUploading(false);
                setUploadedFiles([]);
                setTransferType("files");
                setIsBackgroundImportSuccess(true);
                // Refresh uploads list after cloud import starts
                dispatch(baseApi.util.invalidateTags(['Uploads', 'Videos']));
                return; // cloud import handled everything
            }

            // ─── STANDARD MULTIPART UPLOAD FLOW ───
            let txId = guestTransferSessionRef?.current?.transferId || null;
            if (!txId && isGuest && selectedMethod === 'email') {
                const activeId = typeof window !== 'undefined'
                    ? window.sessionStorage.getItem('sbc_guest_xfer_active_id')
                    : null;
                const restored = activeId ? readGuestTransferSession(activeId) : null;
                if (restored?.transferId) {
                    txId = restored.transferId;
                    if (guestTransferSessionRef?.current) {
                        guestTransferSessionRef.current.transferId = txId;
                        guestTransferSessionRef.current.grant = restored.grant;
                    }
                }
            }
            if (!txId) {
                txId = generateTransferId();
            }
            if (guestTransferSessionRef?.current) {
                guestTransferSessionRef.current.transferId = txId;
            }

            if (!isGuest && localFiles.length > 0 && totalBytes > 0) {
                try {
                    await reserveUploadStorage({
                        transferId: txId,
                        totalSize: totalBytes,
                        files: reservationManifest,
                    }).unwrap();
                    reservedTransferIdRef.current = txId;
                    setTransferFlowError?.(null);
                    if (refetchStorage) refetchStorage();
                } catch (reserveErr) {
                    const reserveMsg = formatUploadStorageError(reserveErr, {
                        formatBytes,
                    });
                    setTransferFlowError?.(reserveMsg);
                    setIsUploading(false);
                    try {
                        if (refetchStorage) refetchStorage();
                    } catch {
                        /* ignore */
                    }
                    return;
                }
            }

            await measureUploadSpeed();

            if (isUploadCancelled()) {
                await serverAbortInFlightSessions();
                await releaseActiveUploadReservation();
                return;
            }

            let completedFiles = [];

            if (localFiles.length > 0) {
                // Initialize the sessions array for tracking active uploads
                activeMultipartSessionsRef.current = [];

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

                    const totalUploaded = Math.min(uploadedBytesRef.current, totalBytes);
                    setUploadedBytes(totalUploaded);
                    const percent = Math.min(100, Math.round((totalUploaded / totalBytes) * 100));
                    setUploadProgress(percent);
                    for (const milestone of [25, 50, 75]) {
                        if (percent >= milestone && !progressMilestonesRef.current.has(milestone)) {
                            progressMilestonesRef.current.add(milestone);
                            trackFunnelEvent(FUNNEL_EVENTS.UPLOAD_PROGRESS, {
                                email: senderEmail || undefined,
                                meta: { percent: milestone },
                            });
                        }
                    }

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
                    async (file) => {
                        return processFile(file, throttleProgressUpdate, null, txId);
                    }
                );
            }

            if (isUploadCancelled()) {
                return;
            }

            // Combine local and remote for finalization
            const allCompleted = [
                ...completedFiles.map(f => ({
                    name: f.fileName,
                    key: f.key,
                    size: f.size,
                    peaks: f.peaks || null,
                    peaksR: f.peaksR || null
                })),
                ...remoteFiles.map(f => ({
                    name: f.name,
                    url: f.url,
                    size: f.size || 0,
                    isRemote: true,
                })),
                ...allFiles.filter(f => f._isEmptyFolder).map(f => ({ name: f.name, isFolder: true, key: null, size: 0 }))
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

            const guestGrant =
                guestTransferSessionRef?.current?.grant ||
                readGuestTransferSession(txId)?.grant ||
                null;

            const finalizeResponse = await finalizeWithRetry({
                body: {
                    transferId: txId,
                    shortId: txId,
                    ...(guestGrant && isGuest && selectedMethod === 'email'
                        ? { transferUploadGrant: guestGrant }
                        : {}),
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
                    downloadable: isDownloadAble,
                    type: (tTypeLower === 'video' || tTypeLower === 'videos') ? 'Video' : 'File',
                    uploadType,
                    background: bgSnap.background || '',
                    backgroundType: bgSnap.backgroundType || '',
                    backgroundLink: bgSnap.backgroundLink || '',
                    importedFrom,
                    senderTimezone: Intl.DateTimeFormat().resolvedOptions().timeZone
                },
                params: {
                    getShareableLink: selectedMethod === 'link',
                    selfDestruct,
                    isDownloadAble: isDownloadAble
                }
            });

            if (finalizeResponse.shortId) setNewTransferId(finalizeResponse.shortId);

            trackFunnelEvent(FUNNEL_EVENTS.TRANSFER_CREATED, {
                email: senderEmail || undefined,
                transferId: finalizeResponse.shortId || txId,
                meta: {
                    method: selectedMethod,
                    totalBytes,
                    fileCount: allCompleted.length,
                },
            });
            if (selectedMethod === 'link' && finalizeResponse.shareLink) {
                setGeneratedLink(finalizeResponse.shareLink);
                trackFunnelEvent(FUNNEL_EVENTS.TRANSFER_SHARED_LINK, {
                    email: senderEmail || undefined,
                    transferId: finalizeResponse.shortId || txId,
                });
            } else if (selectedMethod === 'email') {
                setIsEmailSuccess(true);
                trackFunnelEvent(FUNNEL_EVENTS.TRANSFER_SHARED_EMAIL, {
                    email: senderEmail || undefined,
                    transferId: finalizeResponse.shortId || txId,
                    meta: { recipientCount: recipients?.length || 0 },
                });
            } else {
                alert('Transfer successful!');
            }

            if (selectedMethod === 'email' && recipients && recipients.length > 0) {
                try {
                    const historyRaw = localStorage.getItem('emailHistory');
                    let history = historyRaw ? JSON.parse(historyRaw) : [];
                    recipients.forEach(email => {
                        history = history.filter(item => item !== email);
                        history.unshift(email);
                    });
                    if (history.length > 20) {
                        history = history.slice(0, 20);
                    }
                    localStorage.setItem('emailHistory', JSON.stringify(history));
                } catch (e) {
                    console.error('Error saving email history:', e);
                }
            }

            if (isGuest && selectedMethod === 'email' && clearGuestTransferAuth) {
                clearGuestTransferAuth();
            }

            if (guestTransferSessionRef?.current) {
                guestTransferSessionRef.current.transferId = null;
            }
            setTransferFlowError?.(null);

            setUploadedFiles([]);
            setRecipients([]);
            setMessage('');
            if (setPassword) setPassword('');
            speedTestDoneRef.current = false;

            // Refresh uploads and videos lists immediately
            dispatch(baseApi.util.invalidateTags(['Uploads', 'Videos']));

            reservedTransferIdRef.current = null;
            try {
                if (refetchStorage) refetchStorage();
            } catch (e) {
                console.warn('Could not refetch storage:', e);
            }

        } catch (err) {
            if (isUploadCancelled() || err?.message === 'UPLOAD_CANCELLED') {
                return;
            }
            await releaseActiveUploadReservation();
            console.error('Transfer error:', err);
            const rawMessage =
                err?.data?.message ||
                err?.data?.error ||
                err?.data?.msg ||
                err?.error ||
                err?.message ||
                (typeof err === 'string' ? err : null) ||
                'unknown';
            trackFunnelEvent(FUNNEL_EVENTS.UPLOAD_FAILED, {
                email: senderEmail || undefined,
                meta: {
                    message: String(rawMessage).slice(0, 200),
                    status: err?.status != null ? String(err.status) : undefined,
                },
            });
            reportClientFailure({
                operation: 'upload.transfer',
                errorCode: err?.status != null ? String(err.status) : 'UPLOAD_FAILED',
                httpStatus: typeof err?.status === 'number' ? err.status : err?.status,
                severity: 'critical',
                message: String(rawMessage).slice(0, 500),
                meta: {
                    fileCount: uploadedFiles?.length,
                },
            });
            const details =
                err?.status === 'FETCH_ERROR' ||
                err?.status === 'TIMEOUT_ERROR' ||
                /failed to fetch|network|quic|load failed/i.test(String(rawMessage))
                    ? 'Network connection failed. Please keep the app open and try again.'
                    : String(rawMessage);
            setTransferFlowError?.(
                details.startsWith('Transfer failed:')
                    ? details
                    : `Transfer failed: ${details}`
            );
            try {
                if (refetchStorage) refetchStorage();
            } catch {
                /* ignore */
            }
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
        isBackgroundImportSuccess,
        setIsBackgroundImportSuccess,
        setGeneratedLink,
        handleTransfer,
        cancelUpload,
        measureUploadSpeed,
        chunkSize,
        concurrencyLimit
    };
};