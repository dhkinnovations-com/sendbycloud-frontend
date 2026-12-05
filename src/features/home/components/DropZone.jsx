/* eslint-disable */
import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { Plus, File, Folder, Video, Link, Loader2, X, LogIn } from 'lucide-react';
import { useSelector } from 'react-redux';
import { useLazyGetGoogleDriveUrlQuery } from '../../auth/api/auth';
import googleDrivePng from '../../../assets/google-drive.png';

const DropZone = ({
    transferType,
    setTransferType,
    hasFiles,
    fileInputRef,
    folderInputRef,
    handleFiles,
    storage,
    senderEmail = '',
    recipients = [],
    expiresIn = '7',
    password = '',
    selfDestruct = false,
    onImportStart,
    onImportProgress,
    onImportDone,
    onImportCancelRef,
    googleDriveConnected = false,
    openGoogleDrivePicker,
    isDrivePickerBusy = false,
    isDrivePickerOpening = false,
    isDrivePickerProcessing = false,
}) => {
    const { token } = useSelector((state) => state.auth);
    const isLoggedIn = !!token;
    const [plusClicked, setPlusClicked] = useState(false);
    const [previousTransferType, setPreviousTransferType] = useState('files');
    const [showLoginModal, setShowLoginModal] = useState(false);
    const navigate = useNavigate();

    const [getGDriveUrl, { isLoading: isGDriveUrlLoading }] = useLazyGetGoogleDriveUrlQuery();

    const handleOpenGoogleDrivePicker = async (e) => {
        e?.preventDefault?.();
        if (!googleDriveConnected) {
            setPreviousTransferType(transferType);
            setTransferType('gdrive-connect');
            return;
        }
        if (openGoogleDrivePicker) {
            setPreviousTransferType(transferType);
            await openGoogleDrivePicker();
        }
    };

    const handleConnectGDrive = () => {
        setTransferType(previousTransferType);
        navigate('/my-account/settings#gdrive');
    };

    const handleLinkIconClick = (e) => {
        e.stopPropagation();
        if (!isLoggedIn) {
            setShowLoginModal(true);
            return;
        }
        setPreviousTransferType(transferType);
        setTransferType('link');
    };

    const UPLOAD_TYPES = [
        { id: 'files', label: 'Files', icon: File },
        { id: 'folders', label: 'Folders', icon: Folder },
        { id: 'video', label: 'Video', icon: Video },
    ];

    const uploadTypeTitle =
        transferType === 'folders' ? 'Folders' : transferType === 'video' ? 'Video' : 'Files';

    if (hasFiles) {
        return null;
    }

    return (
        <>
            <AnimatePresence>
                {!hasFiles && (
                    <motion.div
                        key="type-toggle"
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.25 }}
                        className="overflow-hidden"
                    >
                        <div className="flex gap-1.5 mb-1.5 p-0.5 bg-gray-100/60 dark:bg-zinc-800/80 rounded-xl border border-gray-100/50 dark:border-zinc-700/50 relative overflow-hidden">
                            {UPLOAD_TYPES.map(({ id, label, icon: Icon }) => (
                                <motion.button
                                    key={id}
                                    onClick={() => setTransferType(id)}
                                    className={`relative z-10 cursor-pointer flex-1 flex items-center justify-center gap-1 py-1.5 rounded-lg text-[11px] font-bold transition-colors ${transferType === id ? 'text-blue-700 dark:text-blue-400' : 'text-gray-500 dark:text-zinc-400 hover:text-gray-700 dark:hover:text-zinc-200'}`}
                                >
                                    {transferType === id && (
                                        <motion.div
                                            layoutId="activeTab"
                                            className="absolute inset-0 bg-white dark:bg-zinc-700 rounded-xl shadow-[0_2px_12px_rgba(0,0,0,0.08)] dark:shadow-none border border-gray-100 dark:border-zinc-600"
                                            transition={{ type: "spring", bounce: 0.2, duration: 0.6 }}
                                        />
                                    )}
                                    <span className="relative z-10 flex items-center gap-1">
                                        <Icon className="w-3 h-3" />
                                        {label}
                                    </span>
                                </motion.button>
                            ))}
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>

            <AnimatePresence>
                {!hasFiles && (
                    <motion.div
                        key="dropzone"
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.25 }}
                        className="overflow-hidden relative mb-3"
                    >
                        <div className="relative min-h-[130px] flex flex-col">
                            {isDrivePickerBusy ? (
                                <motion.div
                                    initial={{ opacity: 0, scale: 0.95 }}
                                    animate={{ opacity: 1, scale: 1 }}
                                    className={`relative border-2 border-dashed rounded-[18px] pt-5 pb-6 px-4 sm:px-5 flex flex-1 flex-col items-center justify-center text-center transition-colors overflow-hidden group
                                        border-blue-200/80 dark:border-blue-500/30 bg-gradient-to-b from-[#f8fbff] to-white dark:from-zinc-900 dark:to-zinc-800`}
                                >
                                    <div className="mb-3 flex items-center justify-center w-10 h-10 rounded-full bg-blue-100 dark:bg-blue-900/30 mx-auto text-blue-600 dark:text-blue-400">
                                        <Loader2 className="w-5 h-5 animate-spin" strokeWidth={2.5} />
                                    </div>
                                    <h3 className="text-[13px] font-bold text-gray-900 dark:text-white mb-1">
                                        {isDrivePickerProcessing ? 'Calculating folder size…' : 'Opening Google Drive…'}
                                    </h3>
                                    <p className="text-[10px] text-gray-500 dark:text-zinc-400 px-3">
                                        {isDrivePickerProcessing
                                            ? 'Fetching folder metadata from Google Drive.'
                                            : 'Choose files in the Google window.'}
                                    </p>
                                </motion.div>
                            ) : showLoginModal ? (
                                <motion.div
                                    initial={{ opacity: 0, scale: 0.95 }}
                                    animate={{ opacity: 1, scale: 1 }}
                                    className={`relative border-2 border-dashed rounded-[18px] pt-3 pb-4 px-4 sm:px-5 flex flex-1 flex-col items-center justify-center text-center transition-colors overflow-hidden group
                                        border-blue-200/80 dark:border-blue-500/30 bg-gradient-to-b from-[#f8fbff] to-white dark:from-zinc-900 dark:to-zinc-800`}
                                >
                                    <div className="mb-2 flex items-center justify-center w-8 h-8 rounded-full bg-blue-100 dark:bg-blue-900/30 mx-auto text-blue-600 dark:text-blue-400">
                                        <LogIn className="w-4 h-4" strokeWidth={2.5} />
                                    </div>
                                    <h3 className="text-[13px] font-bold text-gray-900 dark:text-white mb-1">Login Required</h3>

                                    <div className="flex w-full gap-1 ">
                                        <button
                                            onClick={() => setShowLoginModal(false)}
                                            className="flex-1 rounded-xl bg-gray-100 dark:bg-zinc-800 py-2 text-[12px] font-bold text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-zinc-700 transition-colors"
                                        >
                                            Cancel
                                        </button>
                                        <button
                                            onClick={() => navigate('/login')}
                                            className="flex-1 rounded-xl bg-[var(--sbc-primary-600)] py-2 text-[12px] font-bold text-white hover:bg-[var(--sbc-primary-700)] transition-colors shadow-sm"
                                        >
                                            Sign In
                                        </button>
                                    </div>
                                </motion.div>
                            ) : transferType === 'gdrive-connect' ? (
                                <motion.div
                                    initial={{ opacity: 0, scale: 0.95 }}
                                    animate={{ opacity: 1, scale: 1 }}
                                    className={`relative border-2 border-dashed rounded-[18px] py-3 px-4 sm:px-5 flex flex-1 flex-col items-center justify-center text-center transition-colors overflow-hidden group
                                        border-blue-200/80 dark:border-blue-500/30 bg-gradient-to-b from-[#f8fbff] to-white dark:from-zinc-900 dark:to-zinc-800`}
                                >
                                    {/* Close View Icon */}
                                    <div
                                        className="absolute top-2.5 right-2.5 p-1 rounded-md hover:bg-gray-100 dark:hover:bg-zinc-800/50 transition-colors z-20 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 cursor-pointer"
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            setTransferType(previousTransferType);
                                        }}
                                        title="Cancel"
                                    >
                                        <X className="w-3.5 h-3.5" strokeWidth={2.5} />
                                    </div>

                                    <h3 className="text-[12px] font-bold text-gray-800 dark:text-gray-200 mb-1">Google Drive Not Connected</h3>
                                    <p className="text-[10px] text-gray-500 dark:text-zinc-400 mb-3 px-2">
                                        Please connect your Google Drive account to import files directly.
                                    </p>
                                    <button
                                        onClick={handleConnectGDrive}
                                        disabled={isGDriveUrlLoading}
                                        className="bg-[var(--sbc-primary-600)] hover:bg-[var(--sbc-primary-700)] text-white rounded-xl text-[12px] font-bold px-4 py-2 flex items-center justify-center transition-colors disabled:opacity-50 w-full max-w-[180px]"
                                    >
                                        {isGDriveUrlLoading ? (
                                            <>
                                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                                Connecting...
                                            </>
                                        ) : (
                                            "Connect Google Drive"
                                        )}
                                    </button>
                                </motion.div>
                            ) : transferType === 'link' ? (
                                <motion.div
                                    initial={{ opacity: 0, scale: 0.95 }}
                                    animate={{ opacity: 1, scale: 1 }}
                                    className={`relative border-2 border-dashed rounded-[18px] px-4 sm:px-5 py-5 flex flex-1 flex-col items-center justify-center text-center transition-colors overflow-hidden group
                                        border-blue-200/80 dark:border-blue-500/30 bg-gradient-to-b from-[#f8fbff] to-white dark:from-zinc-900 dark:to-zinc-800`}
                                >
                                    <div
                                        className="absolute top-2.5 right-2.5 p-1 rounded-md hover:bg-gray-100 dark:hover:bg-zinc-800/50 transition-colors z-20 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 cursor-pointer"
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            setTransferType(previousTransferType);
                                        }}
                                        title="Cancel"
                                    >
                                        <X className="w-3.5 h-3.5" strokeWidth={2.5} />
                                    </div>
                                    <button
                                        type="button"
                                        onClick={handleOpenGoogleDrivePicker}
                                        disabled={isDrivePickerBusy}
                                        className="flex items-center justify-center w-[64px] h-[64px] rounded-full bg-transparent hover:bg-slate-200/50 dark:hover:bg-zinc-800 transition-colors disabled:opacity-60"
                                        title="Choose from Google Drive"
                                    >
                                        <img src={googleDrivePng} alt="Google Drive" className="w-[64px] h-[64px] object-contain" />
                                    </button>
                                </motion.div>
                            ) : (
                                <motion.div
                                    whileHover="hovered"
                                    whileTap={{ scale: 0.98 }}
                                    onClick={() => {
                                        setPlusClicked(true);
                                        transferType === 'folders' ? folderInputRef.current?.click() : fileInputRef.current?.click();
                                    }}
                                    className={`relative border-2 border-dashed rounded-[18px] py-3 flex flex-1 flex-col items-center justify-center text-center transition-colors cursor-pointer overflow-hidden group
                                        border-blue-200/80 dark:border-blue-500/30 bg-gradient-to-b from-[#f8fbff] to-white dark:from-zinc-900 dark:to-zinc-800 hover:border-blue-400 dark:hover:border-blue-400 hover:bg-blue-50/50 dark:hover:bg-blue-900/10`}
                                >
                                    <motion.div
                                        className="absolute inset-0 bg-blue-400/5"
                                        initial={{ opacity: 0 }}
                                        variants={{ hovered: { opacity: 1 } }}
                                        transition={{ duration: 0.3 }}
                                    />

                                    <div
                                        className="absolute top-3 right-3 w-[26px] h-[26px] rounded-full bg-[#18181b] hover:bg-black dark:bg-white dark:hover:bg-gray-200 transition-colors z-20 flex items-center justify-center text-white dark:text-black shadow-md cursor-pointer"
                                        onClick={handleLinkIconClick}
                                        title="Import from Google Drive"
                                    >
                                        <Link className="w-3.5 h-3.5" strokeWidth={2.5} />
                                    </div>

                                    <div className="relative w-11 h-11 flex items-center justify-center mb-2">
                                        <motion.div
                                            className="absolute inset-[-6px] rounded-full border-[2px] border-dashed border-blue-400"
                                            initial={{ opacity: 0, rotate: 0 }}
                                            variants={{ hovered: { opacity: 1 } }}
                                            animate={{ rotate: 360 }}
                                            transition={{
                                                rotate: { duration: 4, repeat: Infinity, ease: "linear" },
                                                opacity: { duration: 0.3 }
                                            }}
                                        />
                                        <motion.div
                                            className="absolute inset-[-12px] rounded-full border border-blue-300/40"
                                            initial={{ opacity: 0, rotate: 0 }}
                                            variants={{ hovered: { opacity: 1 } }}
                                            animate={{ rotate: -360 }}
                                            transition={{
                                                rotate: { duration: 7, repeat: Infinity, ease: "linear" },
                                                opacity: { duration: 0.4, delay: 0.1 }
                                            }}
                                        />
                                        <AnimatePresence>
                                            {plusClicked && (
                                                <motion.div
                                                    key="burst"
                                                    className="absolute inset-0 rounded-full bg-blue-400"
                                                    initial={{ scale: 0.6, opacity: 0.6 }}
                                                    animate={{ scale: 2.8, opacity: 0 }}
                                                    exit={{ opacity: 0 }}
                                                    transition={{ duration: 0.5, ease: "easeOut" }}
                                                    onAnimationComplete={() => setPlusClicked(false)}
                                                />
                                            )}
                                        </AnimatePresence>
                                        <motion.div
                                            className="absolute inset-0 bg-white dark:bg-zinc-800 rounded-full ring-1 ring-black/5 dark:ring-white/10"
                                            initial={{ boxShadow: "0 8px 24px rgba(30,66,159,0.12)" }}
                                            variants={{ hovered: { boxShadow: "0 12px 32px rgba(30,66,159,0.24)" } }}
                                            transition={{ duration: 0.4 }}
                                        />
                                        <motion.div
                                            className="relative z-10 text-[#2e3d8e]"
                                            initial={{ rotate: 0, scale: 1 }}
                                            variants={{ hovered: { rotate: 45, scale: 1.2 } }}
                                            whileTap={{ scale: 0.7, rotate: 90 }}
                                            transition={{ type: "spring", stiffness: 300, damping: 18 }}
                                        >
                                            <Plus className="w-4 h-4" />
                                        </motion.div>
                                    </div>

                                    <span className="text-[13px] font-bold mb-1 text-gray-800 dark:text-gray-200 group-hover:text-blue-700 dark:group-hover:text-blue-400 transition-colors">
                                        Upload {uploadTypeTitle}
                                    </span>
                                    <div className="text-[11px] leading-snug text-gray-500 dark:text-zinc-300 font-medium px-3 sm:px-4 max-w-[17rem] sm:max-w-[20rem] space-y-1">
                                        <p>Guest: up to 7 GB with 3-day availability.</p>
                                        <p>Registered free: 30 GB account storage with 7-day availability.</p>
                                    </div>
                                </motion.div>
                            )}
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </>
    );
};

export default DropZone;
