// NPM Packages
import {
    useState,
    useRef,
    useEffect,
    useMemo
} from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Loader2 } from 'lucide-react';
import { downloadZip } from 'client-zip';

// Hooks
import { useSelector } from 'react-redux';
import { useUpload } from '../../../shared/context/UploadContext';
import { useGetTransferQuery, useDownloadTransferMutation, useVerifyPasswordMutation } from '../api/homeApi';
import { useSendOTPMutation, useVerifyOTPMutation } from '../api/OTP';
import { useLazyGetDownloadDetailsQuery } from '../api/downloadApi';
import { useFileTransfer } from '../hooks/useFileTransfer';
import { useDownloadTransfer } from '../hooks/useDownloadTransfer';
import { selectIsAuthenticated } from '../../../store/authSlice';

// Components
import SettingsModal from '../components/SettingsModal';
import PreviewModal from '../../../shared/components/PreviewModal';
import DownloadCard from '../components/DownloadCard';
import PasswordProtectionCard from '../components/PasswordProtectionCard';
import DownloadStartedCard from '../components/DownloadStartedCard';
import SuccessCard from '../components/SuccessCard';
import TermsAgreementCard from '../components/TermsAgreementCard';
import TransferHeader from '../components/TransferHeader';
import DropZone from '../components/DropZone';
import FileList from '../components/FileList';
import MethodSelector from '../components/MethodSelector';
import EmailTransferForm from '../components/EmailTransferForm';
import LinkTransferForm from '../components/LinkTransferForm';
import TransferAction from '../components/TransferAction';
import BackgroundBlobs from '../components/BackgroundBlobs';
import UploadingCard from '../components/UploadingCard';
import DownloadingOverlay from '../components/DownloadingOverlay';
import OTPVerificationModal from '../components/OTPVerificationModal';
import Toast from '../../../shared/components/Toast';
import { useNavigate } from 'react-router-dom';

// Utilities
import { formatBytes } from '../../../shared/utils/formatBytes';
const Home = ({ isNavOpen }) => {
    const navigate = useNavigate();
    const {
        transferType, setTransferType,
        uploadedFiles, setUploadedFiles,
        selectedMethod, setSelectedMethod,
        selfDestruct, setSelfDestruct,
        isDownloadAble, setIsDownloadAble,
        expiresIn, setExpiresIn,
        message, setMessage,
        recipients, setRecipients,
        senderEmail, setSenderEmail, isEmailPersisted,
        password, setPassword,
        handleFiles, removeFile, removeRecipient,
        hasFiles,
        // Upload States from Context
        isUploading,
        uploadProgress,
        uploadSpeed,
        uploadedBytes,
        totalBytes,
        generatedLink,
        setGeneratedLink,
        newTransferId,
        isEmailSuccess,
        setIsEmailSuccess,
        handleTransfer
    } = useUpload();

    const [isSettingsOpen, setIsSettingsOpen] = useState(false);
    const [isPreviewOpen, setIsPreviewOpen] = useState(false);
    const [addMenuOpen, setAddMenuOpen] = useState(false);
    const [recipientInput, setRecipientInput] = useState('');
    const [isMobile] = useState(() => window.innerWidth < 640);
    const [isPreparingZip, setIsPreparingZip] = useState(false);
    const [toast, setToast] = useState(null);
    const [isDownloadStarted, setIsDownloadStarted] = useState(false);
    const [verifiedPassword, setVerifiedPassword] = useState('');
    const [isPasswordVerified, setIsPasswordVerified] = useState(false);
    const [passwordError, setPasswordError] = useState('');
    const [hasAgreedToTerms, setHasAgreedToTerms] = useState(() => {
        if (typeof window !== 'undefined') {
            return localStorage.getItem('hasAgreedToTerms') === 'true';
        }
        return false;
    });

    const showToast = (message, type = 'error') => {
        setToast({ message, type });
    };

    // Refs
    const fileInputRef = useRef(null);
    const folderInputRef = useRef(null);
    const addMenuRef = useRef(null);

    // API Mutations/Queries
    const [getDownloadDetails] = useLazyGetDownloadDetailsQuery();
    const [downloadTransfer] = useDownloadTransferMutation();
    const [verifyPassword, { isLoading: isVerifyingPassword }] = useVerifyPasswordMutation();
    const { id: transferId } = useParams();
    const [searchParams] = useSearchParams();
    const isDownloadAbleFromQuery = searchParams.get('isDownloadAble') === 'true';
    const isDebugDownload = import.meta.env.DEV || searchParams.get('debugDownload') === 'true';
    const showPreparingOverlay = searchParams.get('debugPreparingOverlay') === 'true';

    const transferQueryArg = useMemo(() => ({ id: transferId, preview: true }), [transferId]);

    const {
        data: transferData,
        isLoading: isFetchingTransfer,
        error: transferError
    } = useGetTransferQuery(
        transferQueryArg,
        { skip: !transferId }
    );

    const isRestrictedToDownload = isDownloadAbleFromQuery ||
        transferData?.isDownloadAble ||
        transferData?.transferDetails?.isDownloadAble ||
        transferData?.downloadable ||
        transferData?.transferDetails?.downloadable;

    const handleVerifyPassword = async (password) => {
        try {
            setPasswordError('');
            await verifyPassword({ id: transferId, password }).unwrap();
            setVerifiedPassword(password);
            setIsPasswordVerified(true);
        } catch (err) {
            setPasswordError(err.data?.msg || "Invalid password");
        }
    };

    const isAuthenticated = useSelector(selectIsAuthenticated);
    const [isOTPModalOpen, setIsOTPModalOpen] = useState(false);
    const [otpSending, setOtpSending] = useState(false);
    const [otpVerifying, setOtpVerifying] = useState(false);
    const [otpError, setOtpError] = useState(null);

    const [sendOTP] = useSendOTPMutation();
    const [verifyOTP] = useVerifyOTPMutation();

    const startTransferProcess = async () => {
        if (!isAuthenticated && selectedMethod === 'email') {
            if (!senderEmail) {
                showToast("Please enter your email");
                return;
            }
            setIsOTPModalOpen(true);
            setOtpSending(true);
            setOtpError(null);
            sendOTP({ email: senderEmail }).unwrap()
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
            await verifyOTP({ email: senderEmail, otp }).unwrap();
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
            await sendOTP({ email: senderEmail }).unwrap();
            showToast("Verification code resent", 'success');
        } catch (err) {
            showToast(err?.data?.msg || "Failed to resend code");
        } finally {
            setOtpSending(false);
        }
    };

    const activeTransferId = transferId || newTransferId;

    useEffect(() => {
        // Reset success state when transfer changes
        setIsDownloadStarted(false);
        setIsPasswordVerified(false);
        setVerifiedPassword('');
        setPasswordError('');
    }, [activeTransferId]);

    const {
        startDownload,
        cancelDownload,
        downloads,
    } = useDownloadTransfer();

    const isDownloadingRef = useRef(false);

    // Derived state for active download
    const activeDownload = useMemo(() => {
        const activeId = Object.keys(downloads).find(id =>
            ['downloading', 'preparing'].includes(downloads[id]?.status)
        );
        return activeId ? downloads[activeId] : null;
    }, [downloads]);

    const handleDownload = async (key) => {
        if (!transferId || isDownloadingRef.current) return;
        isDownloadingRef.current = true;
        setIsPreparingZip(true);
        if (isDebugDownload) {
            console.info('[download] start', {
                transferId,
                key: key || null,
                at: new Date().toISOString()
            });
        }

        try {
            const fetchDownloadOrPoll = async () => {
                if (isDebugDownload) {
                    console.info('[download] requesting details', { transferId });
                }
                const response = await getDownloadDetails({ id: transferId, password: verifiedPassword }).unwrap();
                if (!response.status) return false;

                const downloadSessionId = response.downloadSessionId;
                if (isDebugDownload) {
                    console.info('[download] details ready', {
                        transferId,
                        files: response.files?.length || 0,
                        hasSession: !!downloadSessionId
                    });
                }

                // Handle Zip Processing via Client Zip
                if (response.files && response.files.length > 1 && !key) {
                    const files = response.files;

                    // Validate URLs first (cheap, no body opened)
                    const missingUrls = files.filter(f => !f.url);
                    if (missingUrls.length > 0) {
                        throw new Error("Cannot zip: some files are missing signed URLs");
                    }

                    const connection = typeof navigator !== 'undefined' ? navigator.connection : null;
                    const downlinkMbps = Number(connection?.downlink) || 0;
                    const veryLargeFileThreshold = 150 * 1024 * 1024;
                    const hasVeryLargeFile = files.some(f => Number(f.size || f.totalBytes || 0) >= veryLargeFileThreshold);
                    const basePrefetch = downlinkMbps > 80 ? 3 : (downlinkMbps > 35 ? 2 : 1);
                    const PREFETCH = hasVeryLargeFile ? 1 : Math.min(3, Math.max(1, basePrefetch));
                    const zipStartTs = performance.now();

                    if (isDebugDownload) {
                        console.info('[zip-monitor] config', {
                            transferId,
                            fileCount: files.length,
                            downlinkMbps: downlinkMbps || null,
                            effectiveType: connection?.effectiveType || null,
                            prefetch: PREFETCH,
                            hasVeryLargeFile
                        });
                    }

                    // Adaptive low-prefetch generator:
                    // avoids opening too many response bodies in parallel, which can contend network bandwidth.
                    async function* lazyFileStream() {
                        const queue = [];

                        const startFetch = (file) =>
                            fetch(file.url).then(res => {
                                if (!res.ok) throw new Error(`Fetch failed for ${file.fileName}: ${res.status}`);
                                return { res, file, openedAt: performance.now() };
                            });

                        // Pre-fill queue with first batch
                        for (let i = 0; i < Math.min(PREFETCH, files.length); i++) {
                            queue.push(startFetch(files[i]));
                        }

                        for (let i = 0; i < files.length; i++) {
                            // Yield oldest in-flight fetch — body consumed immediately by client-zip
                            const waitStart = performance.now();
                            const { res, file, openedAt } = await queue.shift();
                            if (isDebugDownload) {
                                console.info('[zip-monitor] file-opened', {
                                    index: i + 1,
                                    of: files.length,
                                    name: file.fileName || file.name || `file-${i + 1}`,
                                    waitMs: Math.round(performance.now() - waitStart),
                                    fetchToOpenMs: Math.round(performance.now() - openedAt)
                                });
                            }
                            yield {
                                name: file.fileName || file.name,
                                size: file.size || Number(file.totalBytes) || undefined,
                                input: res,
                                compression: "store", // zero compression — no CPU waste on MP4s
                            };

                            // Refill queue with next upcoming file
                            const next = i + PREFETCH;
                            if (next < files.length) {
                                queue.push(startFetch(files[next]));
                            }
                        }
                    }

                    const totalPayload = files.reduce((sum, f) => sum + (f.size || 0), 0);
                    const zipOverheadEstimate = files.reduce((sum, f) => {
                        const nameLen = String(f.fileName || f.name || '').length;
                        return sum + 120 + nameLen * 2;
                    }, 0);
                    const totalSize = totalPayload + zipOverheadEstimate;
                    const zipStream = downloadZip(lazyFileStream());
                    if (isDebugDownload) {
                        console.info('[download] zip preparation done', {
                            transferId,
                            fileCount: files.length,
                            totalPayload,
                            zipOverheadEstimate,
                            totalSize,
                            prepareMs: Math.round(performance.now() - zipStartTs)
                        });
                    }

                    await startDownload({
                        file: {
                            url: '',
                            fileName: `sendbycloud-${transferId}.zip`,
                            size: totalSize,
                            key: 'zip'
                        },
                        responseObj: zipStream,
                        totalBytesManual: totalSize,
                        transferId,
                        downloadSessionId,
                    });
                    if (isDebugDownload) {
                        console.info('[download] zip download completed', { transferId });
                    }

                    setIsDownloadStarted(true);
                    return true;
                }

                // Handle Single File or Individual quality
                const file = key
                    ? response.files.find(f => f.objectKey === key) || response.files[0]
                    : response.files[0];

                if (file) {
                    if (isDebugDownload) {
                        console.info('[download] single-file mode', {
                            transferId,
                            objectKey: file.objectKey || null,
                            fileName: file.fileName || file.name || null,
                            size: file.size || null
                        });
                    }
                    await startDownload({
                        file,
                        transferId,
                        downloadSessionId
                    });
                    if (isDebugDownload) {
                        console.info('[download] single-file completed', { transferId });
                    }
                    setIsDownloadStarted(true);
                    return true;
                }
                return false;
            };

            await fetchDownloadOrPoll();
        } catch (err) {
            console.error("Download process error:", err);
            showToast("Download failed. Please try again.");
        } finally {
            setIsPreparingZip(false);
            isDownloadingRef.current = false;
            if (isDebugDownload) {
                console.info('[download] finished', {
                    transferId,
                    at: new Date().toISOString()
                });
            }
        }
    };
    const handleRecipientKeyDown = (e) => {
        if (['Enter', ' ', ',', 'Tab'].includes(e.key)) {
            if (e.key !== 'Tab' || recipientInput) e.preventDefault();
            const val = recipientInput.trim().replace(/,$/, '');
            if (val) {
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
            if (!recipients.includes(val)) {
                setRecipients([...recipients, val]);
            }
            setRecipientInput('');
        }
    };

    // Close Add Menu on Click Outside
    useEffect(() => {
        const handler = (e) => {
            if (addMenuRef.current && !addMenuRef.current.contains(e.target)) {
                setAddMenuOpen(false);
            }
        };
        document.addEventListener('mousedown', handler);
        return () => document.removeEventListener('mousedown', handler);
    }, []);

    // Body Scroll Prevention (iOS/Safari)
    useEffect(() => {
        const originalStyle = window.getComputedStyle(document.body).overflow;
        document.body.style.overflow = 'hidden';
        document.body.style.position = 'fixed';
        document.body.style.width = '100%';
        document.body.style.height = '100%';
        return () => {
            document.body.style.overflow = originalStyle;
            document.body.style.position = '';
            document.body.style.width = '';
            document.body.style.height = '';
        };
    }, []);

    const handlePreview = () => setIsPreviewOpen(true);

    return (
        <div className="fixed inset-0 w-screen h-[100svh] font-sans text-gray-900 overflow-hidden bg-gradient-to-br from-[#f0f4f9] to-[#d6e4f9] touch-none overscroll-none">

            <BackgroundBlobs transferDetails={transferData?.transferDetails} />

            <main className="fixed inset-0 z-10 flex items-center justify-center sm:justify-start lg:justify-between px-4 sm:px-6 md:px-12 lg:px-32 pointer-events-none">

                <motion.div
                    initial={isMobile ? false : { opacity: 0, y: 100 }}
                    animate={{ opacity: 1, y: isNavOpen ? 280 : 0 }}
                    transition={{ duration: 0.6, type: "spring", bounce: 0.2 }}
                    className={`w-full max-w-[320px] sm:max-w-[330px] bg-white dark:bg-[#12141a] shadow-2xl flex flex-col pointer-events-auto relative z-20 transition-all duration-500 max-h-[85vh] sm:max-h-[560px] overflow-y-auto overflow-x-hidden rounded-[24px] border border-gray-100 dark:border-white/5 ${isSettingsOpen ? 'sm:rounded-l-[24px] sm:rounded-r-none' : 'sm:rounded-[24px]'}`}
                >
                    <input
                        ref={fileInputRef}
                        type="file"
                        multiple
                        accept={transferType === 'video' ? 'video/*' : undefined}
                        className="hidden"
                        onClick={(e) => { e.target.value = ''; }}
                        onChange={(e) => handleFiles(e.target.files)}
                    />
                    <input
                        ref={folderInputRef}
                        type="file"
                        multiple
                        webkitdirectory=""
                        directory=""
                        className="hidden"
                        onClick={(e) => { e.target.value = ''; }}
                        onChange={(e) => handleFiles(e.target.files)}
                    />
                    <SettingsModal isOpen={isSettingsOpen} onClose={() => setIsSettingsOpen(false)} />

                    {generatedLink ? (
                        <SuccessCard
                            shareLink={generatedLink}
                            isDownloadAble={isDownloadAble}
                            message={message}
                            onReset={() => {
                                setGeneratedLink('');
                                setUploadedFiles([]);
                                setRecipients([]);
                                setMessage('');
                                setSelfDestruct(false);
                                setIsDownloadAble(false);
                                setPassword('');
                            }}
                        />
                    ) : isEmailSuccess ? (
                        <SuccessCard
                            isEmail={true}
                            message={message}
                            onReset={() => {
                                setIsEmailSuccess(false);
                                setUploadedFiles([]);
                                setRecipients([]);
                                setMessage('');
                                setSelfDestruct(false);
                                setIsDownloadAble(false);
                                setPassword('');
                            }}
                        />
                    ) : transferId ? (
                        <>
                            {transferData?.isProtected && !isPasswordVerified ? (
                                <PasswordProtectionCard
                                    onVerify={handleVerifyPassword}
                                    isVerifying={isVerifyingPassword}
                                    error={passwordError}
                                    expireDate={transferData?.transferDetails?.expireDate}
                                />
                            ) : isDownloadStarted ? (
                                <DownloadStartedCard
                                    onBack={() => setIsDownloadStarted(false)}
                                    onOkay={() => {
                                        setIsDownloadStarted(false);
                                        navigate('/');
                                    }}
                                />
                            ) : (
                                <>
                                    {activeDownload && (
                                        <DownloadingOverlay
                                            isOpen={!!activeDownload}
                                            progress={activeDownload.progress}
                                            downloadedBytes={activeDownload.downloadedBytes}
                                            totalBytes={activeDownload.totalBytes}
                                            speed={activeDownload.speed}
                                            etaSeconds={activeDownload.etaSeconds}
                                            fileName={activeDownload.fileName}
                                            onCancel={() => cancelDownload(Object.keys(downloads).find(id => ['downloading', 'preparing'].includes(downloads[id]?.status)))}
                                        />
                                    )}
                                    <DownloadCard
                                        transferData={transferData}
                                        isFetchingTransfer={isFetchingTransfer}
                                        transferError={transferError}
                                        onPreview={() => setIsPreviewOpen(true)}
                                        onDownload={handleDownload}
                                        isDownloadAble={isRestrictedToDownload}
                                        isPreparing={isPreparingZip || !!activeDownload}
                                    />
                                </>
                            )}

                            {/* Native Download Handled via startDownload */}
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
                    ) : !hasAgreedToTerms ? (
                        <TermsAgreementCard onAgree={() => {
                            localStorage.setItem('hasAgreedToTerms', 'true');
                            setHasAgreedToTerms(true);
                        }} />
                    ) : isUploading ? (
                        <UploadingCard
                            uploadProgress={uploadProgress}
                            uploadSpeed={uploadSpeed}
                            uploadedBytes={uploadedBytes}
                            totalBytes={totalBytes}
                            formatBytes={formatBytes}
                        />
                    ) : (
                        <div className="flex flex-col relative z-10 bg-white/40 dark:bg-zinc-900/40 rounded-[inherit] min-h-0 flex-1 px-3 py-2.5">

                            <TransferHeader
                                transferType={transferType}
                                hasFiles={hasFiles}
                                totalSize={totalBytes}
                                formatBytes={formatBytes}
                            />

                            <div className="flex-1 min-h-0 overflow-y-auto scrollbar-hide py-1.5">
                                <DropZone
                                    transferType={transferType}
                                    setTransferType={setTransferType}
                                    hasFiles={hasFiles}
                                    fileInputRef={fileInputRef}
                                    folderInputRef={folderInputRef}
                                    handleFiles={handleFiles}
                                />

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
                                        addMenuOpen={addMenuOpen}
                                        setAddMenuOpen={setAddMenuOpen}
                                        addMenuRef={addMenuRef}
                                    />
                                )}

                                {hasFiles && (
                                    <MethodSelector
                                        selectedMethod={selectedMethod}
                                        setSelectedMethod={setSelectedMethod}
                                    />
                                )}

                                <AnimatePresence mode="wait">
                                    {selectedMethod === 'email' && (
                                        <EmailTransferForm
                                            key="email-form"
                                            recipients={recipients}
                                            removeRecipient={removeRecipient}
                                            recipientInput={recipientInput}
                                            setRecipientInput={setRecipientInput}
                                            handleRecipientKeyDown={handleRecipientKeyDown}
                                            handleRecipientBlur={handleRecipientBlur}
                                            senderEmail={senderEmail}
                                            setSenderEmail={setSenderEmail}
                                            message={message}
                                            setMessage={setMessage}
                                            password={password}
                                            setPassword={setPassword}
                                            isDownloadAble={isDownloadAble}
                                            setIsDownloadAble={setIsDownloadAble}
                                            expiresIn={expiresIn}
                                            setExpiresIn={setExpiresIn}
                                            transferType={transferType}
                                            isEmailPersisted={isEmailPersisted}
                                        />
                                    )}

                                    {selectedMethod === 'link' && (
                                        <LinkTransferForm
                                            key="link-form"
                                            message={message}
                                            setMessage={setMessage}
                                            password={password}
                                            setPassword={setPassword}
                                            selfDestruct={selfDestruct}
                                            setSelfDestruct={setSelfDestruct}
                                            isDownloadAble={isDownloadAble}
                                            setIsDownloadAble={setIsDownloadAble}
                                            expiresIn={expiresIn}
                                            setExpiresIn={setExpiresIn}
                                            transferType={transferType}
                                        />
                                    )}
                                </AnimatePresence>
                            </div>

                            {hasFiles && (
                                <TransferAction
                                    isUploading={isUploading}
                                    uploadProgress={uploadProgress}
                                    onTransfer={startTransferProcess}
                                    onSettingsOpen={() => setIsSettingsOpen(!isSettingsOpen)}
                                    isSettingsOpen={isSettingsOpen}
                                />
                            )}
                        </div>
                    )}
                </motion.div>
            </main>

            <PreviewModal
                isOpen={isPreviewOpen}
                onClose={() => setIsPreviewOpen(false)}
                files={transferId && transferData ? (transferData.files?.length > 0 ? transferData.files : transferData.transferDetails?.files || []) : uploadedFiles}
                transferId={transferId}
                totalSizeOverride={transferId && transferData ? (transferData.transferDetails?.totalSize || transferData.totalSize) : null}
                onPreview={handlePreview}
                onDownload={transferId ? handleDownload : null}
                isDownloadAble={transferId && isRestrictedToDownload}
            />

            {/* Debug-only preparing overlay */}
            <AnimatePresence>
                {showPreparingOverlay && isPreparingZip && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="fixed inset-0 z-[200] flex items-center justify-center bg-black/60 backdrop-blur-sm p-6"
                    >
                        <motion.div
                            initial={{ scale: 0.9, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            className="bg-white dark:bg-[#121217] rounded-[32px] p-10 flex flex-col items-center max-w-sm text-center shadow-2xl border border-white/5"
                        >
                            <div className="w-20 h-20 bg-blue-50 dark:bg-blue-900/20 rounded-full flex items-center justify-center mb-6 relative">
                                <Loader2 className="w-10 h-10 text-blue-600 animate-spin" />
                                <div className="absolute inset-0 border-4 border-blue-600/20 rounded-full" />
                            </div>
                            <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-2 tracking-tight">Preparing your files...</h3>
                            <p className="text-gray-500 dark:text-zinc-400 text-sm font-medium leading-relaxed">
                                We're bundling your files into a high-speed ZIP archive. This may take a moment depending on the size.
                            </p>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>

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
    );
};

export default Home;
