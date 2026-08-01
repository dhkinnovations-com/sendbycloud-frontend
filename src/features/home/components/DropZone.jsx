import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { Plus, File, Folder, Video, Link, Loader2, X, Check } from 'lucide-react';
import { useSelector } from 'react-redux';
import { formatBytes } from '../../../shared/utils/formatBytes';
import {
    useImportFromLinkMutation,
    useLazyGetImportJobStatusQuery,
} from '../api/homeApi';
import { useLazyGetGoogleDriveUrlQuery } from '../../auth/api/auth';
import GoogleDriveBrowser from './GoogleDriveBrowser';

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
}) => {
    const { token } = useSelector((state) => state.auth);
    const isLoggedIn = !!token;
    const [plusClicked, setPlusClicked] = useState(false);
    const [linkInput, setLinkInput] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [previousTransferType, setPreviousTransferType] = useState('files');
    const [showLoginModal, setShowLoginModal] = useState(false);
    const navigate = useNavigate();

    const [importFromLink] = useImportFromLinkMutation();
    const [getImportJobStatus] = useLazyGetImportJobStatusQuery();
    const [getGDriveUrl, { isLoading: isGDriveUrlLoading }] = useLazyGetGoogleDriveUrlQuery();

    const handleDriveFileSelect = async (file) => {
        let fileSize = file.size ? parseInt(file.size, 10) : 0;
        const urlString = file.webViewLink || `https://drive.google.com/file/d/${file.id}/view`;

        if (file.mimeType === 'application/vnd.google-apps.folder') {
            try {
                const { BASE_URL } = await import('../../../app/constant');
                const url = `${BASE_URL}/api/transfer/folder-metadata?link=${encodeURIComponent(urlString)}`;
                const res = await fetch(url);
                if (res.ok) {
                    const data = await res.json();
                    if (data.status) {
                        fileSize = data.totalBytes || 0;
                    }
                }
            } catch (err) {
                console.error("Folder metadata fetch failed:", err);
            }
        }

        const mockFile = {
            name: file.name,
            size: fileSize,
            type: file.mimeType || 'application/octet-stream',
            isRemote: true,
            url: urlString
        };
        handleFiles([mockFile]);
        setTransferType(previousTransferType === 'video' ? 'files' : previousTransferType);
    };

    const handleConnectGDrive = async () => {
        try {
            const res = await getGDriveUrl().unwrap();
            if (res.url) {
                window.location.href = res.url;
            }
        } catch (err) {
            console.error('Failed to initiate Google Drive connection:', err);
            alert(err?.data?.msg || 'Failed to initiate Google Drive connection');
        }
    };

    const handleLinkSubmit = async () => {
        const urlString = linkInput.trim();
        if (!urlString) {
            alert('Please enter a link.');
            return;
        }

        const isGoogleDrive = urlString.includes('drive.google.com') || urlString.includes('docs.google.com');

        if (!isGoogleDrive) {
            alert('Only Google Drive link is supported.');
            return;
        }

        setIsSubmitting(true);
        try {
            const { BASE_URL } = await import('../../../app/constant');

            const isGoogleFolder = urlString.includes('/folders/');
            let fileName = isGoogleFolder ? 'Google Drive Folder' : 'Google Drive Link';
            let fileSize = 0;

            // Only fetch metadata if it's NOT a Google Drive folder (folders can't be previewed)
            if (!isGoogleFolder) {
                const controller = new AbortController();
                const timeoutId = setTimeout(() => controller.abort(), 5000);

                const url = `${BASE_URL}/api/transfer/download-from-publiclink?link=${encodeURIComponent(urlString)}`;
                const res = await fetch(url, { signal: controller.signal }).catch(e => null);

                clearTimeout(timeoutId);

                if (res && res.ok) {
                    const lengthStr = res.headers.get('Content-Length');
                    if (lengthStr) fileSize = parseInt(lengthStr, 10);

                    const disposition = res.headers.get('Content-Disposition') || '';
                    const nameMatch = disposition.match(/filename[^;=\n]*=(['"]?)([^\n;]+)\1/i);
                    const starMatch = disposition.match(/filename\*=utf-8''([^;\n]+)/i);

                    if (starMatch && starMatch[1]) {
                        fileName = decodeURIComponent(starMatch[1].trim());
                    } else if (nameMatch && nameMatch[2]) {
                        fileName = nameMatch[2].trim();
                    }

                    controller.abort();
                }
            } else {
                try {
                    const url = `${BASE_URL}/api/transfer/folder-metadata?link=${encodeURIComponent(urlString)}`;
                    const res = await fetch(url);
                    if (res.ok) {
                        const data = await res.json();
                        if (data.status) {
                            fileName = data.folderName || 'Google Drive Folder';
                            fileSize = data.totalBytes || 0;
                        }
                    }
                } catch (err) {
                    console.error("Folder metadata fetch failed:", err);
                }
            }

            // Add the link to the file list so the user can configure transfer options
            const mockFile = {
                name: fileName,
                size: fileSize,
                type: 'application/octet-stream',
                isRemote: true,
                url: urlString
            };

            handleFiles([mockFile]);
            setLinkInput('');
            setTransferType(previousTransferType === 'video' ? 'files' : previousTransferType);
        } catch (error) {
            console.error("Link metadata fetch failed:", error);
            // Fallback
            const mockFile = {
                name: 'Google Drive Link',
                size: 0,
                type: 'application/octet-stream',
                isRemote: true,
                url: urlString
            };
            handleFiles([mockFile]);
            setLinkInput('');
            setTransferType(previousTransferType === 'video' ? 'files' : previousTransferType);
        } finally {
            setIsSubmitting(false);
        }
    };

    const UPLOAD_TYPES = [
        { id: 'files', label: 'Files', icon: File },
        { id: 'folders', label: 'Folders', icon: Folder },
        { id: 'video', label: 'Video', icon: Video },
    ];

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
                        className="overflow-visible relative mb-3"
                    >
                        <div className="relative">
                            {showLoginModal ? (
                                <motion.div
                                    initial={{ opacity: 0, scale: 0.95 }}
                                    animate={{ opacity: 1, scale: 1 }}
                                    className={`relative border-2 border-dashed rounded-[18px] pt-3 pb-4 px-4 sm:px-5 flex flex-col items-center justify-center text-center transition-colors overflow-hidden group
                                        border-blue-200/80 dark:border-blue-500/30 bg-gradient-to-b from-[#f8fbff] to-white dark:from-zinc-900 dark:to-zinc-800`}
                                >
                                    <div className="mb-2 flex items-center justify-center w-8 h-8 rounded-full bg-blue-100 dark:bg-blue-900/30 mx-auto text-blue-600 dark:text-blue-400">
                                        <Link className="w-4 h-4" strokeWidth={2.5} />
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
                                            className="flex-1 rounded-xl bg-[#2e3d8e] py-2 text-[12px] font-bold text-white hover:bg-blue-700 transition-colors shadow-sm"
                                        >
                                            Sign In
                                        </button>
                                    </div>
                                </motion.div>
                            ) : transferType === 'gdrive-browser' ? (
                                <GoogleDriveBrowser 
                                    onClose={() => setTransferType(previousTransferType)} 
                                    onSelect={handleDriveFileSelect} 
                                />
                            ) : transferType === 'gdrive-connect' ? (
                                <motion.div
                                    initial={{ opacity: 0, scale: 0.95 }}
                                    animate={{ opacity: 1, scale: 1 }}
                                    className={`relative border-2 border-dashed rounded-[18px] py-5 px-4 sm:px-5 flex flex-col items-center justify-center text-center transition-colors overflow-hidden group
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
                                        className="bg-[#2e3d8e] hover:bg-blue-700 text-white rounded-xl text-[12px] font-bold px-4 py-2 flex items-center justify-center transition-colors disabled:opacity-50 w-full max-w-[180px]"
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
                                    className={`relative border-2 border-dashed rounded-[18px] py-5 px-4 sm:px-5 flex flex-col items-center justify-center text-center transition-colors overflow-hidden group
                                        border-blue-200/80 dark:border-blue-500/30 bg-gradient-to-b from-[#f8fbff] to-white dark:from-zinc-900 dark:to-zinc-800`}
                                >
                                    {/* Close Link View Icon */}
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

                                    <h3 className="text-[12px] font-bold text-gray-800 dark:text-gray-200 mb-2">Paste File Link</h3>
                                    <div className="w-full flex gap-2">
                                        <input
                                            type="text"
                                            placeholder="https://drive.google.com/..."
                                            value={linkInput}
                                            onChange={(e) => setLinkInput(e.target.value)}
                                            onKeyDown={(e) => e.key === 'Enter' && !isSubmitting && handleLinkSubmit()}
                                            disabled={isSubmitting}
                                            className="flex-1 min-w-0 bg-white dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 rounded-xl px-3  text-[12px] text-gray-800 dark:text-zinc-200 outline-none focus:border-blue-500 transition-colors disabled:opacity-50"
                                        />
                                        <button
                                            onClick={handleLinkSubmit}
                                            disabled={isSubmitting || !linkInput.trim()}
                                            className="bg-blue-600 hover:bg-blue-700 text-white rounded-xl flex-shrink-0 w-9 h-9 flex items-center justify-center transition-colors disabled:opacity-50"
                                            title="Import"
                                        >
                                            {isSubmitting ? <Loader2 className="w-3 h-3 animate-spin" /> : <Check className="w-4 h-4" strokeWidth={2.5} />}
                                        </button>
                                    </div>
                                    {/* Email hint */}
                                    {/* {senderEmail ? (
                                        <p className="text-[10px] text-gray-400 dark:text-zinc-500 mt-1 w-full truncate px-1">
                                            Confirmation to <span className="font-semibold text-gray-500 dark:text-zinc-400">{senderEmail}</span>
                                        </p>
                                    ) : (
                                        <p className="text-[10px] text-amber-500 dark:text-amber-400 mt-1 font-medium w-full truncate px-1">
                                            ⚠ Enter your email in the form below first
                                        </p>
                                    )} */}
                                    <button
                                        onClick={(e) => {
                                            e.preventDefault();
                                            if (!googleDriveConnected) {
                                                setTransferType('gdrive-connect');
                                            } else {
                                                setTransferType('gdrive-browser');
                                            }
                                        }}
                                        className="mt-3 flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-full bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 hover:bg-blue-100 dark:hover:bg-blue-900/40 text-[11px] font-bold transition-colors"
                                    >
                                        <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="currentColor" stroke="none"><path d="M12.01 2.011a3.197 3.197 0 0 0-2.776 1.621l-7.464 12.92a3.226 3.226 0 0 0 0 3.222A3.205 3.205 0 0 0 4.546 21.4h14.908a3.19 3.19 0 0 0 2.766-1.603 3.22 3.22 0 0 0 .01-3.24L14.767 3.633a3.185 3.185 0 0 0-2.757-1.622zm0 1.942c.447 0 .88.232 1.107.632l7.464 12.924a1.272 1.272 0 0 1-.004 1.282 1.26 1.26 0 0 1-1.093.633H4.546a1.263 1.263 0 0 1-1.096-.63 1.275 1.275 0 0 1 0-1.274L10.914 4.585a1.264 1.264 0 0 1 1.096-.632zM8.705 9.13L5.474 14.77l5.228 8.784L13.93 17.91l-5.225-8.78z"/></svg>
                                        Browse Google Drive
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
                                    className={`relative border-2 border-dashed rounded-[18px] py-5 flex flex-col items-center justify-center text-center transition-colors cursor-pointer overflow-hidden group
                                        border-blue-200/80 dark:border-blue-500/30 bg-gradient-to-b from-[#f8fbff] to-white dark:from-zinc-900 dark:to-zinc-800 hover:border-blue-400 dark:hover:border-blue-400 hover:bg-blue-50/50 dark:hover:bg-blue-900/10`}
                                >
                                    <motion.div
                                        className="absolute inset-0 bg-blue-400/5"
                                        initial={{ opacity: 0 }}
                                        variants={{ hovered: { opacity: 1 } }}
                                        transition={{ duration: 0.3 }}
                                    />

                                    {/* Link Icon at Top Right */}
                                    <div
                                        className="absolute top-3 right-3 w-[26px] h-[26px] rounded-full bg-[#18181b] hover:bg-black transition-colors z-20 flex items-center justify-center text-white shadow-md cursor-pointer"
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            if (!isLoggedIn) {
                                                setShowLoginModal(true);
                                                return;
                                            }
                                            setPreviousTransferType(transferType);
                                            setTransferType('link');
                                        }}
                                        title="Paste a link"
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

                                    <span className="text-[13px] font-bold mb-0.5 text-gray-800 dark:text-gray-200 group-hover:text-blue-700 dark:group-hover:text-blue-400 transition-colors">
                                        Upload {transferType}
                                    </span>
                                    <span className="text-[11px] text-gray-500 dark:text-zinc-400 font-medium px-4">
                                        Fast transfer up to <strong className="text-gray-700 dark:text-zinc-200">{isLoggedIn ? (storage?.remaining ? formatBytes(storage.remaining) : '30 GB') : '7 GB'}</strong>
                                    </span>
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
