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
import DownloadStartedCard from '../components/DownloadStartedCard';
import PasswordProtectionCard from '../components/PasswordProtectionCard';
import SuccessCard from '../components/SuccessCard';
import TransferHeader from '../components/TransferHeader';
import DropZone from '../components/DropZone';
import FileList from '../components/FileList';
import MethodSelector from '../components/MethodSelector';
import EmailTransferForm from '../components/EmailTransferForm';
import LinkTransferForm from '../components/LinkTransferForm';
import TransferAction from '../components/TransferAction';
import BackgroundBlobs from '../components/BackgroundBlobs';
import UploadingCard from '../components/UploadingCard';
import OTPVerificationModal from '../components/OTPVerificationModal';
import Toast from '../../../shared/components/Toast';

// Utilities
import { formatBytes } from '../../../shared/utils/formatBytes';

const Home = ({ isNavOpen }) => {
    const {
        transferType, setTransferType,
        uploadedFiles, setUploadedFiles,
        selectedMethod, setSelectedMethod,
        selfDestruct, setSelfDestruct,
        isDownloadAble, setIsDownloadAble,
        expiresIn, setExpiresIn,
        message, setMessage,
        recipients, setRecipients,
        senderEmail, setSenderEmail,
        password, setPassword,
        price, setPrice,
        isSellMode, setIsSellMode,
        handleFiles, removeFile, removeRecipient,
        hasFiles,
        isUploading,
        uploadProgress,
        uploadSpeed,
        uploadedBytes,
        totalBytes: currentTransferTotalBytes,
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
    const [zipProgress, setZipProgress] = useState(0);
    const [isDownloadStarted, setIsDownloadStarted] = useState(false);
    const [isPollingDownload, setIsPollingDownload] = useState(false);
    const [toast, setToast] = useState(null);
    const [verifiedPassword, setVerifiedPassword] = useState('');
    const [isPasswordVerified, setIsPasswordVerified] = useState(false);
    const [passwordError, setPasswordError] = useState('');

    const showToast = (message, type = 'error') => {
        setToast({ message, type });
    };

    // Refs
    const fileInputRef = useRef(null);
    const folderInputRef = useRef(null);
    const addMenuRef = useRef(null);
    const isDownloadingRef = useRef(false);
    const [isDownloading, setIsDownloading] = useState(false);

    // API Mutations/Queries
    const [getDownloadDetails] = useLazyGetDownloadDetailsQuery();
    const [downloadTransfer] = useDownloadTransferMutation();
    const [verifyPassword, { isLoading: isVerifyingPassword }] = useVerifyPasswordMutation();
    const { id: transferId } = useParams();
    const [searchParams] = useSearchParams();
    const isDownloadAbleFromQuery = searchParams.get('isDownloadAble') === 'true';

    const transferQueryArg = useMemo(() => ({ id: transferId, preview: true }), [transferId]);

    const {
        data: transferData,
        isLoading: isFetchingTransfer,
        error: transferError
    } = useGetTransferQuery(
        transferQueryArg,
        { skip: !transferId || isDownloadingRef.current }
    );

    const isRestrictedToDownload = isDownloadAbleFromQuery ||
        transferData?.isDownloadAble ||
        transferData?.transferDetails?.isDownloadAble ||
        transferData?.downloadable ||
        transferData?.transferDetails?.downloadable;

    const totalSize = uploadedFiles.reduce((acc, file) => {
        if (file.isRemote) return acc;
        return acc + file.size;
    }, 0);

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
        if (activeTransferId && !isDownloadingRef.current) {
            getDownloadDetails({ id: activeTransferId });
        }
    }, [activeTransferId]);

    const {
        downloads,
        startDownload,
        cancelDownload,
        isSupported: isStreamSupported
    } = useDownloadTransfer();

    const handleDownload = async (key) => {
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

        isDownloadingRef.current = true;
        setIsPollingDownload(true);

        try {
            const fetchDownload = async () => {
                const response = await getDownloadDetails({ id: transferId, password: verifiedPassword, key }).unwrap();
                if (response.status) {
                    const downloadSessionId = response.downloadSessionId;
                    setZipProgress(response.zipProgress || response.progress || 0);

                    if (response.files && response.files.length > 1 && !key) {
                        if (response.zipStatus === 'processing') {
                            return false;
                        } else if (response.zipStatus === 'ready' && response.zipUrl) {
                            setZipProgress(100);
                            await startDownload({
                                file: {
                                    url: response.zipUrl,
                                    fileName: `${transferId || 'transfer'}.zip`,
                                    size: response.transferDetails?.totalSize || 0,
                                    key: 'zip'
                                },
                                transferId,
                                downloadSessionId,
                                password: verifiedPassword
                            });
                            setIsDownloadStarted(true);
                            setIsPollingDownload(false);
                            return true;
                        } else if (response.zipUrl) {
                            await startDownload({
                                file: {
                                    url: response.zipUrl,
                                    fileName: `${transferId || 'transfer'}.zip`,
                                    size: response.transferDetails?.totalSize || 0,
                                    key: 'zip'
                                },
                                transferId,
                                downloadSessionId,
                                password: verifiedPassword
                            });
                            setIsDownloadStarted(true);
                            setIsPollingDownload(false);
                            return true;
                        }
                    } else if (response.files && response.files.length > 0) {
                        // 🎯 Search for the exact file or quality key
                        let file = null;
                        if (key) {
                            for (const f of response.files) {
                                // ✅ Exact match on main file key
                                if (f.key === key) {
                                    file = f;
                                    break;
                                }
                                if (f.qualities) {
                                    const qualityFile = f.qualities.find(q => q.key === key);
                                    if (qualityFile) {
                                        // ✅ If it's an m3u8 key — user clicked HLS quality by mistake
                                        // Fall back to original file for download
                                        if (key.endsWith('.m3u8')) {
                                            file = f; // use original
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
                            password: verifiedPassword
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
                                setIsDownloadAble(false);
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
                        />
                    ) : (
                        <div className="flex flex-col relative z-10 bg-white/40 dark:bg-zinc-900/40 rounded-[inherit] min-h-0 flex-1 px-3 py-2.5">

                            <TransferHeader
                                transferType={transferType}
                                hasFiles={hasFiles}
                                totalSize={totalSize}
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

                                {selectedMethod === 'email' && (
                                    <EmailTransferForm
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
                                        price={price}
                                        setPrice={setPrice}
                                        isSellMode={isSellMode}
                                        setIsSellMode={setIsSellMode}
                                        isDownloadAble={isDownloadAble}
                                        setIsDownloadAble={setIsDownloadAble}
                                        expiresIn={expiresIn}
                                        setExpiresIn={setExpiresIn}
                                        transferType={transferType}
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
                                    />
                                )}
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