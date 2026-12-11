import {
    useState,
    useRef,
    useEffect,
    useMemo,
    useCallback,
} from 'react';
import {
    useParams,
    useSearchParams
} from 'react-router-dom';
import {
    motion,
    AnimatePresence,
} from 'framer-motion';
import PrerenderAwareHelmet from '../../../shared/components/PrerenderAwareHelmet';

// Hooks
import { useSelector, useDispatch } from 'react-redux';
import { useUpload } from '../../../shared/context/UploadContext';
import { BASE_URL } from '../../../app/constant';
import {
    homeApi,
    useGetTransferQuery,
    useVerifyPasswordMutation
} from '../api/homeApi';
import {
    useSendOTPMutation,
    useVerifyOTPMutation
} from '../api/OTP';
import { useGetGoogleDriveStatusQuery, useWhoamiQuery } from '../../auth/api/auth';
import { userIdFromJwt } from '../../auth/utils/authPersistConsistency';
import { syncUserProfileToClient } from '../../auth/utils/syncProfileImageToClient';
import { updateCurrentUser } from '../../../store/authSlice';
import { useLazyGetDownloadDetailsQuery } from '../api/downloadApi';
import { resolveStreamTransferId } from '../../../shared/utils/resolveBrowserDownloadUrl';
import { useDownloadTransfer } from '../hooks/useDownloadTransfer';
import { readGuestTransferSession } from '../../../shared/utils/guestTransferSession';
import { selectIsAuthenticated } from '../../../store/authSlice';
import { PreviewModal } from '../../../shared/components/PreviewModal';

import SettingsModal from '../components/SettingsModal';
import DownloadCard from '../components/DownloadCard';
import DownloadStartedCard from '../components/DownloadStartedCard';
import PasswordProtectionCard from '../components/PasswordProtectionCard';
import SuccessCard from '../components/SuccessCard';
import TransferHeader from '../components/TransferHeader';
import DropZone from '../components/DropZone';
import FileList from '../components/FileList';
import { useGoogleDrivePicker } from '../hooks/useGoogleDrivePicker';
import MethodSelector from '../components/MethodSelector';
import EmailTransferForm from '../components/EmailTransferForm';
import LinkTransferForm from '../components/LinkTransferForm';
import TransferAction from '../components/TransferAction';
import BackgroundBlobs from '../components/BackgroundBlobs';
import UploadingCard from '../components/UploadingCard';
import OTPVerificationModal from '../components/OTPVerificationModal';
import { isStrictApiSuccess, apiFailureMessage } from '../../../shared/utils/strictApiStatus';
import GuestUpsellModal from '../components/GuestUpsellModal';
import DesktopAppPromoModal from '../components/DesktopAppPromoModal';
import TermsCard from '../components/TermsCard';
import Toast from '../../../shared/components/Toast';
import NotFound from '../../../shared/pages/NotFound';

const desktopPromoDismissKey = (transferId) => `sbc_desktop_promo_dismiss_${transferId}`;

const getTransferFiles = (transferData) => {
    if (!transferData) return [];
    return transferData.files?.length
        ? transferData.files
        : transferData.transferDetails?.files || [];
};

/** True when recipient download view has transfer payload and can show DownloadCard. */
const isTransferDownloadViewReady = ({
    transferId,
    transferData,
    isFetchingTransfer,
    transferError,
    isPasswordVerified,
    isPollingTransfer,
    isPollingDownload,
    isDownloadStarted,
}) => {
    if (!transferId || isFetchingTransfer || !transferData) return false;
    if (isDownloadStarted || isPollingDownload) return false;
    if (transferData.isProtected && !isPasswordVerified) return false;
    if (isPollingTransfer) return false;

    const status = transferData.transferDetails?.status || transferData.status;
    if (status === 'destroyed' || transferError?.status === 410) return false;

    return getTransferFiles(transferData).length > 0;
};

const isDesktopAppAutoCatchActive = async () => {
    try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 600);
        const res = await fetch('http://127.0.0.1:19999/status', {
            method: 'GET',
            signal: controller.signal,
        });
        clearTimeout(timeoutId);
        if (!res.ok) return false;
        const data = await res.json();
        return Boolean(data?.autoCatchEnabled);
    } catch {
        return false;
    }
};


// Utilities
import { formatBytes } from '../../../shared/utils/formatBytes';

const hasFileDragItems = (event) => {
    const types = Array.from(event?.dataTransfer?.types || []);
    return types.includes('Files');
};

//Read All Directory Entries
const readAllDirectoryEntries = (directoryReader) => new Promise((resolve, reject) => {
    const entries = [];

    const readBatch = () => {
        directoryReader.readEntries((batch) => {
            if (!batch.length) {
                resolve(entries);
                return;
            }

            entries.push(...batch);
            readBatch();
        }, reject);
    };

    readBatch();
});

// Traverse Dropped Entry
const traverseDroppedEntry = async (entry, parentPath = '', shouldMarkRelativePath = false) => {
    if (entry.isFile) {
        return new Promise((resolve, reject) => {
            entry.file((file) => {
                const relativePath = shouldMarkRelativePath ? `${parentPath}${file.name}` : file.name;

                if (shouldMarkRelativePath) {
                    try {
                        Object.defineProperty(file, 'webkitRelativePath', {
                            value: relativePath,
                            configurable: true,
                        });
                    } catch {
                        file.pathOverride = relativePath;
                    }
                }

                resolve(file);
            }, reject);
        });
    }

    if (entry.isDirectory) {
        const children = await readAllDirectoryEntries(entry.createReader());
        const nestedFiles = await Promise.all(
            children.map((child) => traverseDroppedEntry(child, `${parentPath}${entry.name}/`, true))
        );

        return nestedFiles.flat();
    }

    return [];
};

const collectDroppedFiles = async (dataTransfer) => {
    const items = Array.from(dataTransfer?.items || []);

    if (items.length) {
        const entries = items
            .map((item) => item.kind === 'file' ? item.webkitGetAsEntry?.() : null)
            .filter(Boolean);

        if (entries.length) {
            const nestedFiles = await Promise.all(entries.map((entry) => traverseDroppedEntry(entry)));
            const flattened = nestedFiles.flat().filter(Boolean);

            if (flattened.length) {
                return flattened;
            }
        }
    }

    return Array.from(dataTransfer?.files || []);
};

const Home = () => {
    const {
        transferType,
        setTransferType,
        uploadedFiles,
        setUploadedFiles,
        selectedMethod,
        setSelectedMethod,
        selfDestruct,
        setSelfDestruct,
        isDownloadAble,
        setIsDownloadAble,
        expiresIn,
        setExpiresIn,
        message,
        setMessage,
        recipients,
        setRecipients,
        senderEmail,
        setSenderEmail,
        isEmailPersisted,
        password,
        setPassword,
        price,
        setPrice,
        isSellMode,
        setIsSellMode,
        handleFiles,
        removeFile,
        removeRecipient,
        hasFiles,
        isUploading,
        uploadProgress,
        uploadSpeed,
        uploadedBytes,
        totalBytes: currentTransferTotalBytes,
        generatedLink,
        setGeneratedLink,
        isEmailSuccess,
        setIsEmailSuccess,
        isBackgroundImportSuccess,
        setIsBackgroundImportSuccess,
        handleTransfer,
        cancelUpload,
        ensureGuestTransferId,
        setGuestTransferGrant,
        storage,
        totalSelectedBytes,
    } = useUpload();

    const [isSettingsOpen, setIsSettingsOpen] = useState(false);
    const [isPreviewOpen, setIsPreviewOpen] = useState(false);
    const [addMenuOpen, setAddMenuOpen] = useState(false);
    const [recipientInput, setRecipientInput] = useState('');
    const [recipientError, setRecipientError] = useState(false);
    const [senderError, setSenderError] = useState(false);
    const [isMobile] = useState(() => typeof window !== 'undefined' && window.innerWidth < 640);
    const [isDownloadStarted, setIsDownloadStarted] = useState(false);
    const [isPollingDownload, setIsPollingDownload] = useState(false);
    const [toast, setToast] = useState(null);
    const [isDragOverlayVisible, setIsDragOverlayVisible] = useState(false);
    const [isPasswordVerified, setIsPasswordVerified] = useState(false);
    const [passwordError, setPasswordError] = useState('');
    // Sync read so first paint (and SSR) can show the terms gate without waiting on useEffect.
    // Default false on the server so prerendered HTML includes the LCP terms card for first visits.
    const [hasAgreed, setHasAgreed] = useState(() => {
        if (typeof window === 'undefined') return false;
        try {
            return window.localStorage.getItem('sbc_agreed_to_terms') === 'true';
        } catch {
            return false;
        }
    });
    const [expiryWarningDays, setExpiryWarningDays] = useState(null);
    const [upsellMode, setUpsellMode] = useState('delivery');
    const [isDesktopPromoOpen, setIsDesktopPromoOpen] = useState(false);

    // Import handlers for DropZone
    const handleImportStart = () => { };
    const handleImportProgress = () => { };
    const handleImportDone = () => { };
    const handleImportCancelRef = useRef(null);

    useEffect(() => {
        if (!hasFiles) {
            setExpiryWarningDays(null);
        }
    }, [hasFiles]);
    const handleAgreeTerms = () => {
        localStorage.setItem('sbc_agreed_to_terms', 'true');
        setHasAgreed(true);
    };
    // Show Test
    const showToast = (message, type = 'error') => {
        setToast({ message, type });
    };
    // Refs
    const fileInputRef = useRef(null);
    const folderInputRef = useRef(null);
    const addMenuRef = useRef(null);
    const isDownloadingRef = useRef(false);
    const dragDepthRef = useRef(0);

    // API Mutations/Queries
    const [getDownloadDetails] = useLazyGetDownloadDetailsQuery();
    const [verifyPassword, { isLoading: isVerifyingPassword }] = useVerifyPasswordMutation();
    const { id: transferId } = useParams();
    const [searchParams] = useSearchParams();
    const isDownloadAbleFromQuery = searchParams.get('isDownloadAble') === 'true';
    const transferQueryArg = useMemo(() => ({ id: transferId, preview: true }), [transferId]);
    const [isPollingTransfer, setIsPollingTransfer] = useState(false);
    const {
        data: transferData,
        isLoading: isFetchingTransfer,
        error: transferError
    } = useGetTransferQuery(
        transferQueryArg,
        {
            skip: !transferId || isDownloadingRef.current,
            pollingInterval: isPollingTransfer ? 3000 : 0
        }
    );

    const streamTransferId = useMemo(
        () => resolveStreamTransferId(transferId, transferData?.transferDetails || transferData),
        [transferId, transferData]
    );

    useEffect(() => {
        if (transferData) {
            const files = transferData?.files?.length ? transferData.files : (transferData?.transferDetails?.files || []);
            const uploadKind =
                transferData?.transferDetails?.uploadType ||
                transferData?.uploadType ||
                '';
            const isVideosTransfer = String(uploadKind).toLowerCase() === 'videos';
            const isViewOnlyTransfer = transferData?.isDownloadAble === true || transferData?.transferDetails?.isDownloadAble === true;
            const hasActiveTranscodes = files.some(f => {
                const name = f?.name || f?.fileName || f?.key || f?.objectKey || '';
                const isVid = /\.(mp4|mov|avi|wmv|flv|webm|mkv|m4v)$/i.test(name) || (f?.qualities && f.qualities.length > 0);
                if (!isVid) return false;
                const hasHls = f.hlsReady || f.qualities?.some(q => q.label === 'HLS_Master');
                if (hasHls || f.transcodeFailed) return false;
                return (isVideosTransfer || isViewOnlyTransfer) || f.transcoding || (f.transcodeProgress != null && f.transcodeProgress !== 100);
            });
            setIsPollingTransfer(hasActiveTranscodes);
        } else {
            setIsPollingTransfer(false);
        }
    }, [transferData]);
    // (Moved to below whoamiData initialization to avoid ReferenceError)

    const buildZipDownloadUrl = useCallback((shortId) => {
        if (!shortId) return null;
        return `${BASE_URL}/api/download/download-zip/${shortId}`;
    }, []);

    const totalSize = totalSelectedBytes ?? uploadedFiles.reduce((acc, file) => {
        return acc + (file._isFolder ? file.files.reduce((sum, f) => sum + f.size, 0) : (file.size || 0));
    }, 0);

    const handleTransferAccessLost = useCallback(() => {
        setIsPasswordVerified(false);
        setPasswordError('This transfer session expired. Please enter the password again.');
    }, []);

    const handleVerifyPassword = async (password) => {
        try {
            setPasswordError('');
            await verifyPassword({ id: transferId, password }).unwrap();
            setIsPasswordVerified(true);
            dispatch(homeApi.util.invalidateTags(['Transfer']));
            getDownloadDetails({ id: transferId, scope: 'preview' });
        } catch (err) {
            setIsPasswordVerified(false);
            setPasswordError(err.data?.msg || "Invalid password");
        }
    };

    const dispatch = useDispatch();
    const isAuthenticated = useSelector(selectIsAuthenticated);

    const guestExpiryBlocked = !isAuthenticated && expiresIn === '7';
    const storageBlocksSend =
        !storage?.canSend?.(guestExpiryBlocked) ||
        storage?.isLoading ||
        storage?.isError ||
        storage?.exceedsStorage;

    const [isOTPModalOpen, setIsOTPModalOpen] = useState(false);
    const [otpSending, setOtpSending] = useState(false);
    const [otpVerifying, setOtpVerifying] = useState(false);
    const [otpError, setOtpError] = useState(null);

    const { data: whoamiData } = useWhoamiQuery(undefined, {
        skip: !isAuthenticated,
        refetchOnMountOrArgChange: true,
    });

    const { data: gDriveStatusData } = useGetGoogleDriveStatusQuery(undefined, {
        skip: !isAuthenticated,
        refetchOnMountOrArgChange: true,
    });

    const googleDriveConnected =
        gDriveStatusData?.connected === true || whoamiData?.user?.googleDriveConnected === true;

    const onDriveFilesReady = useCallback(
        (mockFiles) => {
            handleFiles(mockFiles);
            setTransferType((t) => {
                if (t === 'video' || t === 'gdrive-connect' || t === 'link') return 'files';
                return t;
            });
        },
        [handleFiles, setTransferType]
    );

    const {
        openPicker: openGoogleDrivePicker,
        isBusy: isDrivePickerBusy,
        isOpening: isDrivePickerOpening,
        isProcessingSelection: isDrivePickerProcessing,
    } = useGoogleDrivePicker({ onFilesReady: onDriveFilesReady });

    const isOwner = isAuthenticated && whoamiData?.user?.id && (
        whoamiData.user.id === transferData?.senderId ||
        whoamiData.user.id === transferData?.transferDetails?.senderId ||
        whoamiData.user.email === transferData?.senderEmail ||
        whoamiData.user.email === transferData?.transferDetails?.senderEmail
    );

    const isDownloadRestrictedBySettings =
        searchParams.get('isDownloadAble') === 'true' ||
        transferData?.isDownloadAble === true ||
        transferData?.transferDetails?.isDownloadAble === true ||
        transferData?.downloadable === true ||
        transferData?.transferDetails?.downloadable === true;

    const isRestrictedToDownload = isDownloadRestrictedBySettings && !isOwner;

    useEffect(() => {
        if (!whoamiData?.user) return;
        const token = window.localStorage.getItem('token') || '';
        const tokenUserId = userIdFromJwt(token);
        const whoamiId = String(whoamiData.user._id || whoamiData.user.id || '');
        if (!tokenUserId) {
            console.warn('[Auth] Home ignored whoami — unable to decode session identity');
            return;
        }
        if (whoamiId && tokenUserId !== whoamiId) {
            console.warn('[Auth] Home ignored stale whoami for a different user');
            return;
        }
        syncUserProfileToClient(whoamiData.user, { dispatch, updateCurrentUser });
        localStorage.setItem('googleDriveConnected', whoamiData.user.googleDriveConnected ? 'true' : 'false');
    }, [whoamiData, dispatch]);

    const [sendOTP] = useSendOTPMutation();
    const [verifyOTP] = useVerifyOTPMutation();

    const startTransferProcess = async () => {
        if (!isAuthenticated && selectedMethod === 'email') {
            if (!senderEmail) {
                showToast("Please enter your email");
                setSenderError(true);
                return;
            }
            if (!validateEmail(senderEmail)) {
                showToast("Please enter a valid email address");
                setSenderError(true);
                return;
            }
            setSenderError(false);
        }

        if (selectedMethod === 'email') {
            let currentRecipients = [...recipients];
            const pendingVal = recipientInput.trim().replace(/,$/, '');
            if (pendingVal) {
                if (!validateEmail(pendingVal)) {
                    showToast("Please enter a valid recipient email");
                    setRecipientError(true);
                    return;
                }
                setRecipientError(false);
                if (!currentRecipients.includes(pendingVal)) {
                    currentRecipients.push(pendingVal);
                    setRecipients(currentRecipients);
                }
                setRecipientInput('');
            }

            if (currentRecipients.length === 0) {
                showToast("Please add at least one recipient email");
                setRecipientError(true);
                return;
            }
            setRecipientError(false);
        }

        if (!isAuthenticated && selectedMethod === 'email') {
            ensureGuestTransferId();
            setIsOTPModalOpen(true);
            setOtpSending(true);
            setOtpError(null);
            sendOTP({ email: senderEmail }).unwrap()
                .then((body) => {
                    if (!isStrictApiSuccess(body)) {
                        setOtpError(apiFailureMessage(body, 'Failed to send verification code'));
                    }
                })
                .catch((err) => {
                    setOtpError(err?.data?.msg || "Failed to send verification code");
                })
                .finally(() => {
                    setOtpSending(false);
                });
        } else {
            handleTransfer();
        }
    };
    const handleVerifyOTP = async (otp) => {
        try {
            setOtpVerifying(true);
            setOtpError(null);
            const transferId = ensureGuestTransferId();
            const response = await verifyOTP({ email: senderEmail, otp, transferId }).unwrap();
            if (!isStrictApiSuccess(response)) {
                setOtpError(apiFailureMessage(response, 'Invalid verification code'));
                return;
            }
            if (response.transferUploadGrant) {
                setGuestTransferGrant(response.transferUploadGrant, senderEmail);
            } else if (response.grantAlreadyIssued) {
                const existing = readGuestTransferSession(transferId);
                if (!existing?.grant) {
                    setOtpError(
                        'This tab is missing the upload credential. Resend the code and verify again to recover.',
                    );
                    return;
                }
            }
            setIsOTPModalOpen(false);
            handleTransfer();
            showToast("Email verified successfully", 'success');
        } catch (err) {
            setOtpError(err?.data?.msg || "Invalid verification code");
        } finally {
            setOtpVerifying(false);
        }
    };
    const handleResendOTP = async () => {
        try {
            setOtpSending(true);
            const response = await sendOTP({ email: senderEmail }).unwrap();
            if (!isStrictApiSuccess(response)) {
                showToast(apiFailureMessage(response, 'Failed to resend code'));
                return;
            }
            showToast("Verification code resent", 'success');
        } catch (err) {
            showToast(err?.data?.msg || "Failed to resend code");
        } finally {
            setOtpSending(false);
        }
    };
    useEffect(() => {
        if (!transferId || isDownloadingRef.current) return;
        if (transferData?.isProtected && !isPasswordVerified) return;
        getDownloadDetails({ id: transferId, scope: 'preview' });
    }, [transferId, getDownloadDetails, transferData?.isProtected, isPasswordVerified]);

    const handleCloseDesktopPromo = useCallback(() => {
        if (transferId && typeof window !== 'undefined') {
            try {
                window.sessionStorage.setItem(desktopPromoDismissKey(transferId), '1');
            } catch {
                /* ignore */
            }
        }
        setIsDesktopPromoOpen(false);
    }, [transferId]);

    useEffect(() => {
        if (!transferId) {
            setIsDesktopPromoOpen(false);
            return undefined;
        }

        if (typeof window !== 'undefined') {
            try {
                if (window.sessionStorage.getItem(desktopPromoDismissKey(transferId)) === '1') {
                    setIsDesktopPromoOpen(false);
                    return undefined;
                }
            } catch {
                /* ignore */
            }
        }

        const ready = isTransferDownloadViewReady({
            transferId,
            transferData,
            isFetchingTransfer,
            transferError,
            isPasswordVerified,
            isPollingTransfer,
            isPollingDownload,
            isDownloadStarted,
        });

        if (!ready) {
            setIsDesktopPromoOpen(false);
            return undefined;
        }

        let cancelled = false;
        const timer = window.setTimeout(async () => {
            if (cancelled || typeof window === 'undefined') return;
            if (window.innerWidth < 768) return;

            const hasDesktopAutoCatch = await isDesktopAppAutoCatchActive();
            if (cancelled || hasDesktopAutoCatch) return;

            setIsDesktopPromoOpen(true);
        }, 500);

        return () => {
            cancelled = true;
            window.clearTimeout(timer);
        };
    }, [
        transferId,
        transferData,
        isFetchingTransfer,
        transferError,
        isPasswordVerified,
        isPollingTransfer,
        isPollingDownload,
        isDownloadStarted,
    ]);

    const {
        startDownload
    } = useDownloadTransfer();
    const getDefaultDownloadKey = useCallback(() => {
        const files = (transferData?.files?.length ? transferData.files : (transferData?.transferDetails?.files || [])) || [];
        if (files.length !== 1) return null;

        const file = files[0];
        if (Array.isArray(file?.qualities) && file.qualities.length > 0) {
            const original =
                file.qualities.find(q => q?.isOriginal) ||
                file.qualities.find(q => (q?.label || '').toLowerCase() === 'original');
            if (original?.key) return original.key;
        }

        return file?.key || file?.objectKey || null;
    }, [transferData]);
    const handleDownload = async (key, fromPreview = false) => {
        if (!transferId) return;
        const isRestrictedToDownload = isDownloadAbleFromQuery ||
            transferData?.isDownloadAble ||
            transferData?.transferDetails?.isDownloadAble ||
            transferData?.downloadable ||
            transferData?.transferDetails?.downloadable;

        if (isRestrictedToDownload) {
            showToast("Download is restricted for this video.");
            return;
        }

        // Desktop App Auto-Download Interceptor (IDM Style)
        let useDesktopApp = false;
        try {
            // Ping the Desktop App's local server (port 19999)
            // AbortController is used to prevent hanging if the desktop app is not running
            const controller = new AbortController();
            const timeoutId = setTimeout(() => controller.abort(), 600);

            const res = await fetch('http://127.0.0.1:19999/status', {
                method: 'GET',
                signal: controller.signal
            });
            clearTimeout(timeoutId);

            if (res.ok) {
                const data = await res.json();
                useDesktopApp = data.autoCatchEnabled;
            }
        } catch (err) {
            // Desktop app is likely not running or auto-catch is off, proceed normally
        }

        if (useDesktopApp) {
            window.location.href = `sbc://download?transferId=${transferId}`;
            return;
        }

        if (!key) {
            const files = (transferData?.files?.length ? transferData.files : (transferData?.transferDetails?.files || [])) || [];

            // Identify if this is a single plain file (NOT a folder)
            const isSinglePlainFile = files.length === 1 && !files[0].isFolder && !files[0]._isFolder && !(files[0].name || '').includes('/');

            if (isSinglePlainFile) {
                const defaultKey = getDefaultDownloadKey();
                if (!defaultKey) {
                    showToast("Unable to start download.");
                    return;
                }
                await handleDownload(defaultKey);
                return;
            }
        }

        isDownloadingRef.current = true;
        setIsPollingDownload(true);

        try {
            const fetchDownload = async () => {
                // If no key is provided, this is a ZIP download of all files
                if (!key) {
                    const zipUrl = transferData?.zipUrl || transferData?.transferDetails?.zipUrl;
                    if (zipUrl) {
                        if (!fromPreview) setIsDownloadStarted(true);
                        setIsPollingDownload(false);

                        await startDownload({
                            file: {
                                fileName: `sendbycloud-${transferId}.zip`,
                                key: 'zip',
                                url: zipUrl
                            },
                            transferId,
                            downloadSessionId: `client-zip-${Date.now()}`,
                        });
                        return true;
                    }

                    // Fallback: Use backend on-the-fly streaming zip
                    try {
                        const zipStreamUrl = buildZipDownloadUrl(transferId);
                        if (!fromPreview) setIsDownloadStarted(true);
                        setIsPollingDownload(false);

                        await startDownload({
                            file: {
                                fileName: `sendbycloud-${transferId}.zip`,
                                key: 'zip',
                                url: zipStreamUrl
                            },
                            transferId,
                            downloadSessionId: `client-zip-${Date.now()}`,
                        });
                        return true;
                    } catch (zipErr) {
                        console.error("Failed to start fallback zip stream:", zipErr);
                    }

                    return false;
                }

                // Normal single file download
                let response;
                try {
                    response = await getDownloadDetails({ id: transferId, key, scope: 'download' }).unwrap();
                } catch (dlErr) {
                    if (dlErr?.status === 401 || dlErr?.status === 403) {
                        handleTransferAccessLost();
                        return false;
                    }
                    throw dlErr;
                }
                if (response.status) {
                    const downloadSessionId = response.downloadSessionId;

                    if (response.files && response.files.length > 0) {
                        let file = null;
                        if (key) {
                            for (const f of response.files) {
                                if (f.key === key || f.objectKey === key) {
                                    file = f;
                                    break;
                                }
                                if (f.qualities) {
                                    const qualityFile = f.qualities.find(q => q.key === key || q.objectKey === key);
                                    if (qualityFile) {

                                        if (key.endsWith('.m3u8')) {
                                            file = f;
                                        } else {
                                            file = {
                                                ...qualityFile,
                                                fileName: qualityFile.label
                                                    ? `${qualityFile.label}_${f.name}`
                                                    : f.name,
                                                size: f.size
                                            };
                                        }
                                        break;
                                    }
                                }
                            }
                        }

                        if (!file) file = response.files[0];
                        if (!file) file = response.files[0];

                        if (!file.size && response.transferDetails?.totalSize) {
                            file.size = response.transferDetails.totalSize;
                        }
                        await startDownload({
                            file,
                            transferId,
                            downloadSessionId,
                        });
                        setIsDownloadStarted(true);
                        setIsPollingDownload(false);
                        return true;
                    }
                }
                return false;
            };

            const isDone = await fetchDownload();
            if (!isDone) {
                await new Promise((resolve) => {
                    const intervalId = setInterval(async () => {
                        const finished = await fetchDownload();
                        if (finished) {
                            clearInterval(intervalId);
                            resolve();
                        }
                    }, 3000);
                });
            }
        } catch (err) {
            console.error("Download error:", err);
            showToast("Download task failed. Please try again.");
            setIsDownloadStarted(false);
            setIsPollingDownload(false);
        } finally {
            isDownloadingRef.current = false;
        }
    };
    const validateEmail = (email) => {
        return /^[^\s@]+@[^\s@]+\.[a-zA-Z]{2,}$/.test(email);
    };

    const handleRecipientKeyDown = (e) => {
        if (['Enter', ' ', ',', 'Tab'].includes(e.key)) {
            if (e.key !== 'Tab' || recipientInput) e.preventDefault();
            const val = recipientInput.trim().replace(/,$/, '');
            if (val) {
                if (!validateEmail(val)) {
                    showToast('Please enter a valid email address');
                    setRecipientError(true);
                    return;
                }
                setRecipientError(false);
                if (!recipients.includes(val)) {
                    setRecipients([...recipients, val]);
                }
                setRecipientInput('');
            }
        } else if (e.key === 'Backspace' && !recipientInput && recipients.length > 0) {
            removeRecipient(recipients.length - 1);
        }
    };
    const handleRecipientBlur = () => {
        const val = recipientInput.trim().replace(/,$/, '');
        if (val) {
            if (!validateEmail(val)) {
                showToast('Please enter a valid email address');
                setRecipientError(true);
                return;
            }
            setRecipientError(false);
            if (!recipients.includes(val)) {
                setRecipients([...recipients, val]);
            }
            setRecipientInput('');
        }
    };
    useEffect(() => {
        const handler = (e) => {
            if (addMenuRef.current && !addMenuRef.current.contains(e.target)) {
                setAddMenuOpen(false);
            }
        };
        document.addEventListener('mousedown', handler);
        return () => document.removeEventListener('mousedown', handler);
    }, []);

    useEffect(() => {
        const originalStyle = window.getComputedStyle(document.body).overflow;
        document.body.style.overflow = 'hidden';

        return () => {
            document.body.style.overflow = originalStyle;
        };
    }, []);

    const handlePreview = () => setIsPreviewOpen(true);

    const resetDragState = useCallback(() => {
        dragDepthRef.current = 0;
        setIsDragOverlayVisible(false);
    }, []);

    useEffect(() => {
        const handleDragEnter = (event) => {
            if (!hasFileDragItems(event)) return;
            event.preventDefault();
            dragDepthRef.current += 1;
            setIsDragOverlayVisible(true);
        };

        const handleDragOver = (event) => {
            if (!hasFileDragItems(event)) return;
            event.preventDefault();
            event.dataTransfer.dropEffect = 'copy';
            setIsDragOverlayVisible(true);
        };

        const handleDragLeave = (event) => {
            if (!hasFileDragItems(event)) return;
            event.preventDefault();
            dragDepthRef.current = Math.max(0, dragDepthRef.current - 1);

            if (dragDepthRef.current === 0) {
                setIsDragOverlayVisible(false);
            }
        };

        const handleDrop = async (event) => {
            if (!hasFileDragItems(event)) return;
            event.preventDefault();
            resetDragState();

            const droppedFiles = await collectDroppedFiles(event.dataTransfer);
            if (droppedFiles.length) {
                const result = handleFiles(droppedFiles);
                if (result?.duplicatesSkipped > 0) {
                    showToast(
                        `${result.duplicatesSkipped} duplicate file${result.duplicatesSkipped > 1 ? 's' : ''} skipped`,
                        'info'
                    );
                }
            }
        };

        window.addEventListener('dragenter', handleDragEnter, true);
        window.addEventListener('dragover', handleDragOver, true);
        window.addEventListener('dragleave', handleDragLeave, true);
        window.addEventListener('drop', handleDrop, true);

        return () => {
            window.removeEventListener('dragenter', handleDragEnter, true);
            window.removeEventListener('dragover', handleDragOver, true);
            window.removeEventListener('dragleave', handleDragLeave, true);
            window.removeEventListener('drop', handleDrop, true);
        };
    }, [handleFiles, resetDragState]);

    const isDownloadView = !!(transferId && !isUploading);
    const transferCardClassName = `w-full relative bg-white dark:bg-[#12141a]/95 dark:backdrop-blur-xl shadow-2xl flex flex-col transition-all duration-500 ${isDownloadView ? 'lg:max-h-[560px]' : 'max-h-[calc(100svh-140px)] lg:max-h-[560px]'} ${isDownloadView ? 'overflow-visible lg:overflow-y-auto' : 'overflow-y-auto'} overflow-x-hidden border border-gray-100 dark:border-white/5 ${isSettingsOpen ? 'rounded-[24px] lg:rounded-l-[24px] lg:rounded-r-none' : 'rounded-[24px]'} ${(!hasAgreed && !generatedLink && !isEmailSuccess && !isBackgroundImportSuccess && !transferId && !isOTPModalOpen && !isUploading) ? 'min-h-[340px] lg:min-h-[420px]' : ''}`;

    const showTermsOverlay =
        !hasAgreed &&
        !generatedLink &&
        !isEmailSuccess &&
        !isBackgroundImportSuccess &&
        !transferId &&
        !isOTPModalOpen &&
        !isUploading;

    return (
        <>
        
            {(transferId && transferId.length !== 8) || transferError?.status === 404 ? (
                <NotFound />
            ) : (
                <div className="relative w-full min-h-screen font-sans text-gray-900 overflow-x-hidden bg-gradient-to-br from-[#f0f4f9] to-[#d6e4f9]">

                    <BackgroundBlobs transferDetails={transferData?.transferDetails} />
                    <PrerenderAwareHelmet canonical="https://www.sendbycloud.com/">
                        <title>SendByCloud – Secure File Sharing &amp; Large File Transfer Platform</title>
                        <meta name="description" content="Upload, transfer, and share large files securely with SendByCloud. Get secure delivery links, browser previews, and access controls for your files." />
                        <meta property="og:title" content="SendByCloud – Secure File Sharing &amp; Large File Transfer Platform" />
                        <meta property="og:description" content="Upload, transfer, and share large files securely with SendByCloud. Get secure delivery links, browser previews, and access controls for your files." />
                        <meta property="og:url" content={transferId ? `https://www.sendbycloud.com/${transferId}` : 'https://www.sendbycloud.com/'} />
                        <meta name="twitter:title" content="SendByCloud – Secure File Sharing &amp; Large File Transfer Platform" />
                        <meta name="twitter:description" content="Upload, transfer, and share large files securely with SendByCloud. Get secure delivery links, browser previews, and access controls for your files." />
                        <meta property="og:site_name" content="SendByCloud" />
                        <meta property="og:type" content="website" />
                        <meta property="og:image" content="https://www.sendbycloud.com/og-image.jpg" />
                        <meta property="og:image:secure_url" content="https://www.sendbycloud.com/og-image.jpg" />
                        <meta property="og:image:type" content="image/jpeg" />
                        <meta property="og:image:width" content="1200" />
                        <meta property="og:image:height" content="630" />
                        <meta name="twitter:card" content="summary_large_image" />
                        <meta name="twitter:image" content="https://www.sendbycloud.com/og-image.jpg" />
                        <link rel="canonical" href="https://www.sendbycloud.com/" />
                        <meta name="robots" content={transferId ? "noindex, nofollow" : "index, follow"} />
                        <script type="application/ld+json">
                            {JSON.stringify({
                                "@context": "https://schema.org",
                                "@graph": [
                                    {
                                        "@type": "WebSite",
                                        "@id": "https://www.sendbycloud.com/#website",
                                        "url": "https://www.sendbycloud.com/",
                                        "name": "SendByCloud",
                                        "description": "Send and share large files securely with SendByCloud. Get 30 GB of usable account storage, browser previews and controlled file-delivery links."
                                    },
                                    {
                                        "@type": "Organization",
                                        "@id": "https://www.sendbycloud.com/#organization",
                                        "name": "SendByCloud",
                                        "url": "https://www.sendbycloud.com/",
                                        "logo": "https://www.sendbycloud.com/sbc-logo-dark1.svg"
                                    }
                                ]
                            })}
                        </script>
                    </PrerenderAwareHelmet>

                    {isDragOverlayVisible && (
                        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/35 backdrop-blur-md pointer-events-none">
                            <div className="mx-4 rounded-3xl border border-white/20 bg-white/90 px-8 py-6 text-center shadow-2xl dark:bg-zinc-900/90">
                                <p className="text-2xl font-bold text-gray-900 dark:text-white">
                                    {transferType === 'video' ? 'Upload Video' : 'upload files'}
                                </p>
                                <p className="mt-2 text-sm text-gray-600 dark:text-zinc-300">
                                    Release to add files and folders to this transfer.
                                </p>
                            </div>
                        </div>
                    )}

                    <main className="relative min-h-[100dvh] z-10 flex items-center justify-center lg:justify-start px-4 lg:pl-20 lg:pr-8 pointer-events-none py-8 lg:py-0">
                        <div
                            className={`w-full relative z-20 pointer-events-auto ${hasAgreed && (generatedLink || isEmailSuccess || isBackgroundImportSuccess) ? 'max-w-[280px]' : 'max-w-[315px] sm:max-w-[325px]'}`}
                        >
                            {/* Visually hidden: prerender SEO requires exactly one h1 on `/`. */}
                            {!transferId && (
                                <h1 className="sr-only">
                                    Send large files with SendByCloud
                                </h1>
                            )}
                        <motion.div
                            initial={isMobile ? false : { opacity: 0, scale: 0.96 }}
                            animate={{ opacity: 1, scale: 1 }}
                            transition={{ duration: 0.4, ease: 'easeOut' }}
                            className="w-full relative"
                        >
                            <div className={transferCardClassName}>
                                        <input
                                            ref={fileInputRef}
                                            type="file"
                                            multiple
                                            accept={transferType === 'video' ? 'video/*' : undefined}
                                            className="hidden"
                                            onClick={(e) => { e.target.value = ''; }}
                                            onChange={(e) => {
                                                const result = handleFiles(e.target.files);
                                                if (result?.duplicatesSkipped > 0) {
                                                    showToast(
                                                        `${result.duplicatesSkipped} duplicate file${result.duplicatesSkipped > 1 ? 's' : ''} skipped`,
                                                        'info'
                                                    );
                                                }
                                            }}
                                        />
                                        <input
                                            ref={folderInputRef}
                                            type="file"
                                            multiple
                                            webkitdirectory=""
                                            directory=""
                                            className="hidden"
                                            onClick={(e) => { e.target.value = ''; }}
                                            onChange={(e) => {
                                                const result = handleFiles(e.target.files);
                                                if (result?.duplicatesSkipped > 0) {
                                                    showToast(
                                                        `${result.duplicatesSkipped} duplicate file${result.duplicatesSkipped > 1 ? 's' : ''} skipped`,
                                                        'info'
                                                    );
                                                }
                                            }}
                                        />

                                        <SettingsModal isOpen={isSettingsOpen} onClose={() => setIsSettingsOpen(false)} />

                                        {generatedLink ? (
                                            <SuccessCard
                                                shareLink={generatedLink}
                                                isDownloadAble={isDownloadAble}
                                                onReset={() => {
                                                    setGeneratedLink('');
                                                    setUploadedFiles([]);
                                                    setRecipients([]);
                                                    setMessage('');
                                                    setSelfDestruct(false);
                                                    setIsDownloadAble(false);
                                                }}
                                            />
                                        ) : isEmailSuccess ? (
                                            <SuccessCard
                                                isEmail={true}
                                                onReset={() => {
                                                    setIsEmailSuccess(false);
                                                    setUploadedFiles([]);
                                                    setRecipients([]);
                                                    setMessage('');
                                                    setSelfDestruct(false);
                                                    setIsDownloadAble(true);
                                                }}
                                            />
                                        ) : isBackgroundImportSuccess ? (
                                            <SuccessCard
                                                isBackgroundImport={true}
                                                onReset={() => {
                                                    setIsBackgroundImportSuccess(false);
                                                    setUploadedFiles([]);
                                                    setRecipients([]);
                                                    setMessage('');
                                                    setSelfDestruct(false);
                                                    setIsDownloadAble(true);
                                                }}
                                            />
                                        ) : transferId ? (
                                            <>
                                                {isDownloadStarted ? (
                                                    <DownloadStartedCard
                                                        onBack={() => setIsDownloadStarted(false)}
                                                        onOkay={() => setIsDownloadStarted(false)}
                                                    />
                                                ) : transferData?.isProtected && !isPasswordVerified ? (
                                                    <PasswordProtectionCard
                                                        onVerify={handleVerifyPassword}
                                                        isVerifying={isVerifyingPassword}
                                                        error={passwordError}
                                                        expireDate={transferData?.transferDetails?.expireDate}
                                                    />
                                                ) : (
                                                    <DownloadCard
                                                        transferData={transferData}
                                                        isPreparing={isPollingDownload}
                                                        isFetchingTransfer={isFetchingTransfer}
                                                        transferError={transferError}
                                                        onPreview={() => setIsPreviewOpen(true)}
                                                        onDownload={handleDownload}
                                                        isDownloadAble={isRestrictedToDownload}
                                                    />
                                                )}
                                            </>
                                        ) : isOTPModalOpen ? (
                                            <OTPVerificationModal
                                                isOpen={isOTPModalOpen}
                                                email={senderEmail}
                                                onVerify={handleVerifyOTP}
                                                onCancel={() => setIsOTPModalOpen(false)}
                                                onResend={handleResendOTP}
                                                isLoading={otpVerifying || otpSending}
                                                error={otpError}
                                            />
                                        ) : isUploading ? (
                                            <UploadingCard
                                                uploadProgress={uploadProgress}
                                                uploadSpeed={uploadSpeed}
                                                uploadedBytes={uploadedBytes}
                                                totalBytes={currentTransferTotalBytes}
                                                formatBytes={formatBytes}
                                                label={uploadedFiles[0]?.isRemote ? "Importing from cloud…" : undefined}
                                                onCancel={async () => {
                                                    const { serverCleanupOk } = await cancelUpload();
                                                    if (serverCleanupOk) {
                                                        showToast('Upload cancelled', 'success');
                                                    } else {
                                                        showToast('Upload stopped; could not confirm cleanup on the server', 'error');
                                                    }
                                                }}
                                            />
                                        ) : showTermsOverlay ? null : (
                                            <div className="flex flex-col relative z-10 bg-white/40 dark:bg-zinc-900/40 rounded-[inherit] min-h-0 flex-1 px-3 py-2.5">
                                                <TransferHeader
                                                    transferType={transferType}
                                                    hasFiles={hasFiles}
                                                    totalSize={totalSize}
                                                    formatBytes={formatBytes}
                                                    storage={storage}
                                                    isOverLimit={!!storage?.exceedsStorage}
                                                />

                                                <div className="flex-1 min-h-0 overflow-y-auto scrollbar-hide py-1.5">
                                                    {!hasFiles && (
                                                        <DropZone
                                                            transferType={transferType}
                                                            setTransferType={setTransferType}
                                                            hasFiles={hasFiles}
                                                            fileInputRef={fileInputRef}
                                                            folderInputRef={folderInputRef}
                                                            handleFiles={handleFiles}
                                                            storage={storage}
                                                            senderEmail={senderEmail}
                                                            recipients={recipients}
                                                            expiresIn={expiresIn}
                                                            password={password}
                                                            selfDestruct={selfDestruct}
                                                            onImportStart={handleImportStart}
                                                            onImportProgress={handleImportProgress}
                                                            onImportDone={handleImportDone}
                                                            onImportCancelRef={handleImportCancelRef}
                                                            googleDriveConnected={googleDriveConnected}
                                                            openGoogleDrivePicker={openGoogleDrivePicker}
                                                            isDrivePickerBusy={isDrivePickerBusy}
                                                            isDrivePickerOpening={isDrivePickerOpening}
                                                            isDrivePickerProcessing={isDrivePickerProcessing}
                                                        />
                                                    )}

                                                    {hasFiles && (
                                                        <FileList
                                                            uploadedFiles={uploadedFiles}
                                                            removeFile={removeFile}
                                                            formatBytes={formatBytes}
                                                            handleFiles={handleFiles}
                                                            fileInputRef={fileInputRef}
                                                            folderInputRef={folderInputRef}
                                                            onPreview={() => setIsPreviewOpen(true)}
                                                            transferType={transferType}
                                                            setTransferType={setTransferType}
                                                            addMenuOpen={addMenuOpen}
                                                            setAddMenuOpen={setAddMenuOpen}
                                                            addMenuRef={addMenuRef}
                                                            isOverLimit={!!storage?.exceedsStorage}
                                                            openGoogleDrivePicker={openGoogleDrivePicker}
                                                            googleDriveConnected={googleDriveConnected}
                                                        />
                                                    )}

                                                    {selectedMethod !== null && (
                                                        <MethodSelector
                                                            selectedMethod={selectedMethod}
                                                            setSelectedMethod={setSelectedMethod}
                                                        />
                                                    )}

                                                    {selectedMethod === 'email' && (
                                                        <EmailTransferForm
                                                            recipients={recipients}
                                                            setRecipients={setRecipients}
                                                            removeRecipient={removeRecipient}
                                                            recipientInput={recipientInput}
                                                            setRecipientInput={setRecipientInput}
                                                            recipientError={recipientError}
                                                            setRecipientError={setRecipientError}
                                                            senderError={senderError}
                                                            setSenderError={setSenderError}
                                                            handleRecipientKeyDown={handleRecipientKeyDown}
                                                            handleRecipientBlur={handleRecipientBlur}
                                                            senderEmail={senderEmail}
                                                            setSenderEmail={setSenderEmail}
                                                            message={message}
                                                            setMessage={setMessage}
                                                            password={password}
                                                            setPassword={setPassword}
                                                            price={price}
                                                            setPrice={setPrice}
                                                            isSellMode={isSellMode}
                                                            setIsSellMode={setIsSellMode}
                                                            isDownloadAble={isDownloadAble}
                                                            setIsDownloadAble={setIsDownloadAble}
                                                            expiresIn={expiresIn}
                                                            setExpiresIn={setExpiresIn}
                                                            transferType={transferType}
                                                            isEmailPersisted={isEmailPersisted}
                                                            onExpiryWarning={(days) => {
                                                                setUpsellMode('delivery');
                                                                setExpiryWarningDays(days);
                                                            }}
                                                            onViewOnlyUpsell={() => {
                                                                setUpsellMode('viewOnly');
                                                                setExpiryWarningDays(7);
                                                            }}
                                                        />
                                                    )}

                                                    {selectedMethod === 'link' && (
                                                        <LinkTransferForm
                                                            message={message}
                                                            setMessage={setMessage}
                                                            password={password}
                                                            setPassword={setPassword}
                                                            price={price}
                                                            setPrice={setPrice}
                                                            isSellMode={isSellMode}
                                                            setIsSellMode={setIsSellMode}
                                                            selfDestruct={selfDestruct}
                                                            setSelfDestruct={setSelfDestruct}
                                                            isDownloadAble={isDownloadAble}
                                                            setIsDownloadAble={setIsDownloadAble}
                                                            expiresIn={expiresIn}
                                                            setExpiresIn={setExpiresIn}
                                                            transferType={transferType}
                                                            onExpiryWarning={(days) => {
                                                                setUpsellMode('delivery');
                                                                setExpiryWarningDays(days);
                                                            }}
                                                            onViewOnlyUpsell={() => {
                                                                setUpsellMode('viewOnly');
                                                                setExpiryWarningDays(7);
                                                            }}
                                                        />
                                                    )}
                                                </div>

                                                {selectedMethod !== null && (
                                                    <>
                                                        {(storage?.insufficientMessage || storage?.exceedsStorage || storage?.transferFlowError) && (
                                                            <div className={`text-[11px] font-bold px-3 py-2 rounded-xl mt-2 border text-center ${
                                                                storage?.exceedsStorage || storage?.transferFlowError
                                                                    ? 'text-red-500 bg-red-50 dark:bg-red-900/20 border-red-100 dark:border-red-900/50'
                                                                    : 'text-amber-700 bg-amber-50 dark:bg-amber-900/20 border-amber-100 dark:border-amber-900/40'
                                                            }`}>
                                                                {storage?.transferFlowError ||
                                                                    (storage?.exceedsStorage
                                                                        ? (storage?.insufficientMessage || 'Not enough storage available for this transfer.')
                                                                        : storage?.insufficientMessage)}
                                                            </div>
                                                        )}
                                                        <TransferAction
                                                            isUploading={isUploading}
                                                            uploadProgress={uploadProgress}
                                                            onTransfer={startTransferProcess}
                                                            onSettingsOpen={() => setIsSettingsOpen(!isSettingsOpen)}
                                                            isSettingsOpen={isSettingsOpen}
                                                            isDisabled={!hasFiles || storageBlocksSend}
                                                        />
                                                    </>
                                                )}
                                            </div>
                                        )}

                                {showTermsOverlay && (
                                    <div className="absolute inset-0 z-50 bg-white/95 dark:bg-[#12141a]/95 backdrop-blur-md rounded-[inherit] flex flex-col overflow-hidden">
                                        <TermsCard onAgree={handleAgreeTerms} />
                                    </div>
                                )}
                            </div>
                            <GuestUpsellModal isOpen={!!expiryWarningDays} days={expiryWarningDays} mode={upsellMode} onClose={() => setExpiryWarningDays(null)} />
                            {transferId && (
                                <DesktopAppPromoModal isOpen={isDesktopPromoOpen} onClose={handleCloseDesktopPromo} />
                            )}
                        </motion.div>
                        </div>
                    </main>

                    <PreviewModal
                        isOpen={isPreviewOpen}
                        onClose={() => setIsPreviewOpen(false)}
                        files={transferId && transferData ? (transferData.files?.length > 0 ? transferData.files : transferData.transferDetails?.files || []) : uploadedFiles}
                        transferId={streamTransferId || transferId}
                        totalSizeOverride={transferId && transferData ? (transferData.transferDetails?.totalSize || transferData.totalSize) : null}
                        onPreview={handlePreview}
                        onDownload={transferId ? handleDownload : null}
                        isDownloadAble={transferId && isRestrictedToDownload}
                        transferAccessActive={!transferData?.isProtected || isPasswordVerified}
                        onTransferAccessLost={handleTransferAccessLost}
                        onVerifyTransferPassword={handleVerifyPassword}
                        isDriveTransfer={transferId && transferData ? (transferData.transferDetails?.importedFrom === 'Google Drive' || transferData.importedFrom === 'Google Drive') : uploadedFiles.some(f => f.importedFrom === 'Google Drive' || (f.url && f.url.includes('drive.google.com')))}
                        onRemoveFile={transferId ? null : removeFile}
                        status={transferId && transferData ? (transferData.transferDetails?.status || transferData.status) : null}
                        uploadType={
                            transferId && transferData
                                ? (transferData.transferDetails?.uploadType || transferData.uploadType || '')
                                : transferType === 'video'
                                    ? 'Videos'
                                    : 'File'
                        }
                    />

                    <AnimatePresence>
                        {toast && (
                            <Toast
                                message={toast.message}
                                type={toast.type}
                                onClose={() => setToast(null)}
                            />
                        )}
                    </AnimatePresence>
                </div>
            )}
        </>
    );
};

export default Home;