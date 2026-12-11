import {
    createContext,
    useContext,
    useState,
    useEffect,
    useCallback,
    useRef,
    useMemo,
} from 'react';
import { useSelector } from 'react-redux';
import { selectCurrentUser } from '../../store/authSlice';
import { useFileTransfer } from '../../features/home/hooks/useFileTransfer';
import {
    useUserStorageQuery,
    useSettingsApiQuery
} from '../../features/auth/api/auth';
import { formatBytes } from '../utils/formatBytes';
import {
    getGuestTransferLimitBytes,
    parseStorageLabelToBytes,
    GUEST_TRANSFER_LIMIT_BYTES,
} from '../utils/storageLimits';
import {
    sumSelectedUploadBytes,
    resolveAccountStorageFromApi,
    isSelectionOverQuota,
    canSendTransfer,
} from '../utils/uploadStorageValidation';
import { trackFunnelEvent, FUNNEL_EVENTS } from '../utils/funnelAnalytics';
import { generateTransferId } from '../utils/generateTransferId';
import {
    saveGuestTransferSession,
    clearGuestTransferSession,
    readGuestTransferSession,
} from '../utils/guestTransferSession';

const UploadContext = createContext(null);

export const UploadProvider = ({ children }) => {
    const user = useSelector(selectCurrentUser);
    const [transferType, setTransferType] = useState('files');
    const [uploadedFiles, setUploadedFiles] = useState([]);
    const [selectedMethod, setSelectedMethod] = useState(null);
    const [linkShareType, setLinkShareType] = useState('email');
    const [selfDestruct, setSelfDestruct] = useState(false);
    const [isDownloadAble, setIsDownloadAble] = useState(false);
    const [expiresIn, setExpiresIn] = useState('1');
    const [message, setMessage] = useState('');
    const [recipients, setRecipients] = useState([]);
    const [senderEmail, setSenderEmail] = useState(() => user?.email || localStorage.getItem('senderEmail') || '');
    const [password, setPassword] = useState('');
    const [price, setPrice] = useState('0');
    const [isSellMode, setIsSellMode] = useState(false);
    const [transferFlowError, setTransferFlowError] = useState(null);
    const isEmailPersisted = !!user?.email;

    // Dynamic Storage Logic
    const {
        data: storageData,
        refetch: refetchStorage,
        isLoading: isStorageLoading,
        isFetching: isStorageFetching,
        isError: isStorageError,
    } = useUserStorageQuery(undefined, {
        skip: !user,
    });

    const { data: globalSettings } = useSettingsApiQuery();

    const isGuest = !user;
    const guestTransferLimitBytes =
        getGuestTransferLimitBytes(globalSettings?.settings?.guestStorage) ?? GUEST_TRANSFER_LIMIT_BYTES;

    const fallbackLimitBytes = parseStorageLabelToBytes(
        storageData?.userStorage || globalSettings?.settings?.storage || null,
        30
    );

    const accountStorage = useMemo(() => {
        if (isGuest) {
            return {
                limitBytes: guestTransferLimitBytes,
                usedBytes: 0,
                reservedBytes: 0,
                remainingBytes: guestTransferLimitBytes,
            };
        }
        return resolveAccountStorageFromApi(storageData, fallbackLimitBytes);
    }, [isGuest, storageData, fallbackLimitBytes, guestTransferLimitBytes]);

    const {
        limitBytes: totalAssignedBytes,
        usedBytes,
        reservedBytes,
        remainingBytes,
    } = accountStorage;

    const isStorageReady =
        isGuest ||
        (Boolean(storageData) && !isStorageLoading && !isStorageError);

    const totalSelectedBytes = useMemo(
        () => sumSelectedUploadBytes(uploadedFiles),
        [uploadedFiles]
    );

    const exceedsStorage = isGuest
        ? isSelectionOverQuota(totalSelectedBytes, guestTransferLimitBytes)
        : isStorageReady && isSelectionOverQuota(totalSelectedBytes, remainingBytes);

    useEffect(() => {
        if (user && uploadedFiles.length > 0) {
            refetchStorage();
        }
    }, [uploadedFiles, user, refetchStorage]);

    useEffect(() => {
        setTransferFlowError(null);
    }, [uploadedFiles, totalSelectedBytes, remainingBytes]);

    /** Synced by BackgroundBlobs from the hero layer actually shown — read at finalize so /send matches that URL. */
    const transferBackgroundForSendRef = useRef({
        background: '',
        backgroundType: '',
        backgroundLink: '',
    });

    /** SEC-25 B1: guest email transfer id + grant (in-memory + sessionStorage only). */
    const guestTransferSessionRef = useRef({ transferId: null, grant: null });

    const ensureGuestTransferId = useCallback(() => {
        const current = guestTransferSessionRef.current;
        if (current.transferId) return current.transferId;
        const stored = typeof window !== 'undefined' ? sessionStorage.getItem('sbc_guest_xfer_active_id') : null;
        if (stored) {
            const sess = readGuestTransferSession(stored);
            if (sess?.grant) {
                current.transferId = stored;
                current.grant = sess.grant;
                return stored;
            }
        }
        const transferId = generateTransferId();
        current.transferId = transferId;
        try {
            sessionStorage.setItem('sbc_guest_xfer_active_id', transferId);
        } catch {
            /* ignore */
        }
        return transferId;
    }, []);

    const setGuestTransferGrant = useCallback((grant, email) => {
        const transferId = guestTransferSessionRef.current.transferId || ensureGuestTransferId();
        guestTransferSessionRef.current.grant = grant || null;
        if (grant) {
            saveGuestTransferSession({ transferId, grant, email });
        }
    }, [ensureGuestTransferId]);

    const clearGuestTransferAuth = useCallback(() => {
        const transferId = guestTransferSessionRef.current.transferId;
        guestTransferSessionRef.current = { transferId: null, grant: null };
        if (transferId) clearGuestTransferSession(transferId);
        try {
            sessionStorage.removeItem('sbc_guest_xfer_active_id');
        } catch {
            /* ignore */
        }
    }, []);

    const syncTransferBackgroundForSend = useCallback((displayLayer) => {
        if (!displayLayer?.url || typeof displayLayer.url !== 'string') {
            transferBackgroundForSendRef.current = {
                background: '',
                backgroundType: '',
                backgroundLink: '',
            };
            return;
        }
        const typeRaw = String(displayLayer.type || '').toLowerCase();
        const isVideo =
            typeRaw.includes('video') ||
            /\.(mp4|webm|mov|mkv)(\?|$)/i.test(displayLayer.url);
        const linkRaw = displayLayer.link || displayLayer.ctaLink || '';
        transferBackgroundForSendRef.current = {
            background: displayLayer.url.trim(),
            backgroundType: isVideo ? 'video' : 'image',
            backgroundLink: String(linkRaw || '').trim(),
        };
    }, []);

    // Transfer hook integrated into context for persistence across navigation
    const {
        isUploading,
        uploadProgress,
        uploadSpeed,
        uploadedBytes,
        totalBytes,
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
    } = useFileTransfer({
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
        isSellMode,
        remainingBytes,
        isGuest,
        transferLimitBytes: totalAssignedBytes,
        guestTransferLimitBytes,
        refetchStorage,
        fallbackLimitBytes,
        transferBackgroundForSendRef,
        guestTransferSessionRef,
        clearGuestTransferAuth,
        setTransferFlowError,
    });

    const prevUserRef = useRef(user);

    useEffect(() => {
        if (user?.email) {
            setSenderEmail(user.email);
            localStorage.setItem('senderEmail', user.email);
        } else if (!user && prevUserRef.current) {
            // Only clear when transitioning from logged-in to logged-out
            setUploadedFiles([]);
            setMessage('');
            setPassword('');
            setSelectedMethod(null);
            setSelfDestruct(false);
            setIsDownloadAble(false);
        }
        prevUserRef.current = user;
    }, [user]);

    useEffect(() => {
        if (senderEmail && !user?.email) {
            localStorage.setItem('senderEmail', senderEmail);
        }
    }, [senderEmail, user?.email]);

    // macOS / Windows hidden system files that must never be shown or uploaded
    const IGNORED_FILENAMES = new Set(['.ds_store', 'thumbs.db', 'desktop.ini', '.localized', '.spotlight-v100']);
    const isSystemFile = (file) => {
        const base = (file.name || '').split('/').pop().toLowerCase();
        return base.startsWith('._') || IGNORED_FILENAMES.has(base) || base.startsWith('.') && base.length <= 2;
    };

    const handleFiles = async (files) => {
        const newFiles = Array.from(files).filter(f => !isSystemFile(f)); // strip OS junk files
        const folderMap = {};
        const standaloneFiles = [];
        let duplicatesSkipped = 0;

        // Track existing files to prevent duplicates
        const seenFiles = new Set();
        uploadedFiles.forEach(existingFile => {
            if (existingFile._isFolder) {
                existingFile.files.forEach(f => seenFiles.add(`${f.name}-${f.size}`));
            } else {
                seenFiles.add(`${existingFile.name}-${existingFile.size}`);
            }
        });

        newFiles.forEach((file) => {
            const fileKey = `${file.name}-${file.size}`;
            if (seenFiles.has(fileKey)) {
                duplicatesSkipped++;
                return; // Skip duplicate
            }
            seenFiles.add(fileKey);

            const relPath = file.webkitRelativePath || file.pathOverride || (file.name && file.name.includes('/') ? file.name : '') || (file.fileName && file.fileName.includes('/') ? file.fileName : '');
            const parts = relPath.split('/');

            if (parts.length > 1) {
                const folderName = parts[0];
                if (!folderMap[folderName]) {
                    folderMap[folderName] = { files: [], totalSize: 0 };
                }
                folderMap[folderName].files.push(file);
                folderMap[folderName].totalSize += file.size;
            } else {
                standaloneFiles.push(file);
            }
        });

        const folderEntries = Object.entries(folderMap)
            .filter(([_, data]) => data.files.length > 0)
            .map(([name, data]) => ({
                _isFolder: true,
                name,
                size: data.totalSize,
                files: data.files,
                fileCount: data.files.length,
            }));

        if (folderEntries.length === 0 && standaloneFiles.length === 0) {
            return { duplicatesSkipped }; // Nothing new to add
        }

        if (folderEntries.length > 0) {
            setTransferType('folders');
        } else if (standaloneFiles.length > 0 && transferType !== 'files' && transferType !== 'video') {
            const isVideoOnly = standaloneFiles.every((file) => file.type?.startsWith('video/'));
            if (isVideoOnly && standaloneFiles.length > 0) {
                setTransferType('video');
            } else {
                setTransferType('files');
            }
        }

        const tempResult = [...uploadedFiles];

        // Merge folderEntries into existing folders if they share the same name
        folderEntries.forEach(newFolder => {
            const existingIdx = tempResult.findIndex(f => f._isFolder && f.name === newFolder.name);
            if (existingIdx !== -1) {
                const ef = tempResult[existingIdx];
                tempResult[existingIdx] = {
                    ...ef,
                    size: ef.size + newFolder.size,
                    files: [...ef.files, ...newFolder.files],
                    fileCount: ef.fileCount + newFolder.fileCount
                };
            } else {
                tempResult.push(newFolder);
            }
        });

        // Add standalone files
        tempResult.push(...standaloneFiles);

        // Count files and total size to validate limits
        const allFilesList = [];
        tempResult.forEach(item => {
            if (item._isFolder) {
                if (item.files && item.files.length > 0) {
                    allFilesList.push(...item.files);
                }
            } else {
                allFilesList.push(item);
            }
        });

        const totalFileCount = allFilesList.length;
        const totalSize = allFilesList.reduce((acc, f) => acc + (f.size || 0), 0);

        if (totalFileCount > 50) {
            alert(`Limit exceeded! You can upload a maximum of 50 files per transfer. Current total: ${totalFileCount} files.`);
            return { duplicatesSkipped };
        }

        if (totalFileCount > 1 && totalSize > 10 * 1024 * 1024 * 1024) {
            alert(`Limit exceeded! For multiple files, the total upload size cannot exceed 10 GB. Current total: ${formatBytes(totalSize)}.`);
            return { duplicatesSkipped };
        }

        let quotaRemaining = isGuest ? guestTransferLimitBytes : remainingBytes;
        if (!isGuest && user) {
            if (isStorageLoading || (isStorageFetching && !storageData)) {
                alert('Loading your storage details. Please try again in a moment.');
                return { duplicatesSkipped };
            }
            try {
                const refreshed = await refetchStorage();
                const fresh = resolveAccountStorageFromApi(
                    refreshed?.data,
                    fallbackLimitBytes
                );
                quotaRemaining = fresh.remainingBytes;
            } catch {
                /* use cached quotaRemaining */
            }
        }

        if (isSelectionOverQuota(totalSize, quotaRemaining)) {
            alert(
                isGuest
                    ? `Limit exceeded! Guest uploads are capped at ${formatBytes(guestTransferLimitBytes)} per transfer. Current total: ${formatBytes(totalSize)}.`
                    : `Insufficient storage! The total size (${formatBytes(totalSize)}) exceeds your available account storage (${formatBytes(quotaRemaining ?? 0)}).`
            );
            return { duplicatesSkipped };
        }

        setUploadedFiles(tempResult);
        if (!isGuest && user) {
            refetchStorage();
        }

        const addedCount = folderEntries.reduce((n, f) => n + (f.fileCount || 0), 0) + standaloneFiles.length;
        trackFunnelEvent(FUNNEL_EVENTS.FILES_SELECTED, {
            email: senderEmail || user?.email || undefined,
            meta: {
                fileCount: totalFileCount,
                addedCount,
                totalBytes: totalSize,
            },
        });

        if (!selectedMethod) setSelectedMethod('email');
        return { duplicatesSkipped };
    };

    const removeRecipient = (idx) => {
        setRecipients((prev) => prev.filter((_, i) => i !== idx));
    };

    const removeFile = (idx, subIndex = null) => {
        setUploadedFiles((prev) => {
            if (subIndex !== null && subIndex !== undefined && prev[idx] && prev[idx]._isFolder) {
                const folder = prev[idx];
                const newFiles = folder.files.filter((_, i) => i !== subIndex);
                if (newFiles.length === 0) {
                    const next = prev.filter((_, i) => i !== idx);
                    return next;
                } else {
                    const next = [...prev];
                    next[idx] = {
                        ...folder,
                        files: newFiles,
                        size: newFiles.reduce((acc, f) => acc + (f.size || 0), 0),
                        fileCount: newFiles.length
                    };
                    return next;
                }
            } else {
                const next = prev.filter((_, i) => i !== idx);
                return next;
            }
        });
        if (!isGuest && user) {
            refetchStorage();
        }
    };

    const storageQuotaState = useMemo(
        () => ({
            total: totalAssignedBytes,
            used: usedBytes,
            reserved: reservedBytes,
            remaining: remainingBytes,
            selected: totalSelectedBytes,
            isLoading: !isGuest && (isStorageLoading || (isStorageFetching && !storageData)),
            isReady: isStorageReady,
            isError: isStorageError,
            exceedsStorage,
            insufficientMessage:
                transferFlowError ||
                (exceedsStorage && isStorageReady
                    ? `Not enough storage. Selected ${formatBytes(totalSelectedBytes)} exceeds available ${formatBytes(remainingBytes ?? 0)}.`
                    : isStorageError
                      ? 'Could not load storage details. Send is disabled until storage loads.'
                      : !isGuest && !isStorageReady
                        ? 'Loading storage details…'
                        : null),
            transferFlowError,
            canSend: (guestExpiryBlocked) =>
                canSendTransfer({
                    hasFiles: uploadedFiles.length > 0,
                    isGuest,
                    isStorageReady,
                    isStorageError,
                    selectedBytes: totalSelectedBytes,
                    remainingBytes,
                    guestLimitBytes: guestTransferLimitBytes,
                    guestExpiryBlocked,
                }),
            raw: storageData,
        }),
        [
            totalAssignedBytes,
            usedBytes,
            reservedBytes,
            remainingBytes,
            totalSelectedBytes,
            isGuest,
            isStorageLoading,
            isStorageFetching,
            storageData,
            isStorageReady,
            isStorageError,
            exceedsStorage,
            uploadedFiles.length,
            guestTransferLimitBytes,
            transferFlowError,
        ]
    );

    return (
        <UploadContext.Provider
            value={{
                transferType, setTransferType,
                uploadedFiles, setUploadedFiles,
                selectedMethod, setSelectedMethod,
                linkShareType, setLinkShareType,
                selfDestruct, setSelfDestruct,
                isDownloadAble, setIsDownloadAble,
                expiresIn, setExpiresIn,
                message, setMessage,
                recipients, setRecipients,
                senderEmail, setSenderEmail, isEmailPersisted,
                password, setPassword,
                price, setPrice,
                isSellMode, setIsSellMode,
                isEmailSuccess, setIsEmailSuccess,
                isBackgroundImportSuccess, setIsBackgroundImportSuccess,
                handleFiles, removeFile, removeRecipient,
                isUploading, uploadProgress, uploadSpeed, uploadedBytes, totalBytes,
                generatedLink, setGeneratedLink, newTransferId, handleTransfer, cancelUpload,
                measureUploadSpeed, chunkSize, concurrencyLimit,
                syncTransferBackgroundForSend,
                ensureGuestTransferId,
                setGuestTransferGrant,
                clearGuestTransferAuth,
                guestTransferSessionRef,
                hasFiles: uploadedFiles.length > 0,
                totalSelectedBytes,
                storage: storageQuotaState,
                setTransferFlowError,
            }}
        >
            {children}
        </UploadContext.Provider>
    );
};

export const useUpload = () => useContext(UploadContext);
