/* eslint-disable */
import {
    createContext,
    useContext,
    useState,
    useEffect,
    useCallback,
    useRef
} from 'react';
import { useSelector } from 'react-redux';
import { selectCurrentUser } from '../../store/authSlice';
import { useFileTransfer } from '../../features/home/hooks/useFileTransfer';
import {
    useUserStorageQuery,
    useSettingsApiQuery
} from '../../features/auth/api/auth';
import { formatBytes } from '../utils/formatBytes';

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
    const isEmailPersisted = !!user?.email;

    const [storageScope, setStorageScopeState] = useState('personal');
    const [targetWorkspaceId, setTargetWorkspaceId] = useState(null);

    const storageScopeStorageKey = useCallback((userId) => {
        if (userId) return `sbc_storage_scope_${userId}`;
        return 'sbc_storage_scope';
    }, []);

    const setStorageScope = useCallback((scope) => {
        const next = scope === 'team' ? 'team' : 'personal';
        setStorageScopeState(next);
        if (typeof window !== 'undefined') {
            const userId = user?.id || user?._id;
            window.localStorage.setItem(storageScopeStorageKey(userId), next);
        }
    }, [user, storageScopeStorageKey]);

    const appliedScopeUserRef = useRef(null);

    // Dynamic Storage Logic
    const { data: storageData, refetch: refetchStorage } = useUserStorageQuery(undefined, {
        skip: !user
    });

    const { data: globalSettings } = useSettingsApiQuery();

    useEffect(() => {
        const userId = user?.id || user?._id;
        if (!userId) {
            appliedScopeUserRef.current = null;
            setStorageScopeState('personal');
            return;
        }
        if (!storageData) return;

        if (appliedScopeUserRef.current === String(userId)) return;
        appliedScopeUserRef.current = String(userId);

        const canChoose = Boolean(storageData.canChooseStorageScope);
        const isMember = Boolean(storageData.isTeamMember);

        if (!canChoose) {
            setStorageScopeState('personal');
            return;
        }

        let saved = null;
        if (typeof window !== 'undefined') {
            saved = window.localStorage.getItem(storageScopeStorageKey(userId));
            if (saved !== 'team' && saved !== 'personal') {
                saved = window.localStorage.getItem('sbc_storage_scope');
            }
        }

        if (saved === 'team' || saved === 'personal') {
            setStorageScopeState(saved);
        } else {
            setStorageScopeState(isMember ? 'team' : 'personal');
        }
    }, [user, storageData, storageScopeStorageKey]);

    const parseStorageString = (str) => {
        if (!str) return 0;
        const num = parseFloat(str);
        if (str.toUpperCase().includes('GB')) return num * 1024 * 1024 * 1024;
        if (str.toUpperCase().includes('MB')) return num * 1024 * 1024;
        if (str.toUpperCase().includes('TB')) return num * 1024 * 1024 * 1024 * 1024;
        return num;
    };

    const effectiveStorageScope = storageScope;

    // Priority: user-specific storage > global settings > authenticated default (30GB) > guest default (7GB)
    const defaultStorageLimit = user ? (globalSettings?.settings?.storage || '30GB') : (globalSettings?.settings?.guestStorage || '7GB');
    const fallbackTotalBytes = parseStorageString(storageData?.userStorage || defaultStorageLimit);

    const personalTotalBytes = storageData?.personalQuotaBytes ?? fallbackTotalBytes;
    const personalUsedBytes = storageData?.personalStorageUsed ?? storageData?.storage ?? 0;
    const teamTotalBytes = storageData?.teamQuotaBytes ?? fallbackTotalBytes;
    const teamUsedBytes = storageData?.teamPoolUsedBytes ?? storageData?.storage ?? 0;

    const totalAssignedBytes =
        user && effectiveStorageScope === 'team' ? teamTotalBytes : personalTotalBytes;
    const usedBytes =
        user && effectiveStorageScope === 'team' ? teamUsedBytes : personalUsedBytes;
    const remainingBytes = Math.max(0, totalAssignedBytes - usedBytes);

    /** Synced by BackgroundBlobs from the hero layer actually shown — read at finalize so /send matches that URL. */
    const transferBackgroundForSendRef = useRef({
        background: '',
        backgroundType: '',
        backgroundLink: '',
    });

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
        refetchStorage,
        transferBackgroundForSendRef,
        storageScope: effectiveStorageScope,
        targetWorkspaceId,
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

    const handleFiles = (files) => {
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
        
        if (totalSize > remainingBytes) {
            alert(`Insufficient storage! The total size (${formatBytes(totalSize)}) exceeds your remaining account storage (${formatBytes(remainingBytes)}).`);
            return { duplicatesSkipped };
        }

        setUploadedFiles(tempResult);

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
    };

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
                hasFiles: uploadedFiles.length > 0,
                storage: {
                    total: totalAssignedBytes,
                    used: usedBytes,
                    remaining: remainingBytes,
                    raw: storageData,
                    scope: effectiveStorageScope,
                },
                storageScope: effectiveStorageScope,
                setStorageScope,
                targetWorkspaceId,
                setTargetWorkspaceId,
            }}
        >
            {children}
        </UploadContext.Provider>
    );
};

export const useUpload = () => useContext(UploadContext);
