import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, File, Folder, Video, Link, Loader2, X } from 'lucide-react';
import { useSelector } from 'react-redux';
import { formatBytes } from '../../../shared/utils/formatBytes';

const DropZone = ({
    transferType,
    setTransferType,
    hasFiles,
    fileInputRef,
    folderInputRef,
    handleFiles,
    storage
}) => {
    const { token } = useSelector((state) => state.auth);
    const isLoggedIn = !!token;
    const [plusClicked, setPlusClicked] = useState(false);
    const [linkInput, setLinkInput] = useState('');
    const [isFetchingLink, setIsFetchingLink] = useState(false);
    const [linkProgress, setLinkProgress] = useState(null);
    const [previousTransferType, setPreviousTransferType] = useState('files');

    const handleLinkSubmit = async () => {
        const urlString = linkInput.trim();
        if (!urlString) {
            alert("Please enter a link.");
            return;
        }
        
        const isGoogleDrive = urlString.includes("drive.google.com");
        const isDropbox = urlString.includes("dropbox.com");
        
        if (!isGoogleDrive && !isDropbox) {
            alert("Only Google Drive and Dropbox links are supported.");
            return;
        }

        setIsFetchingLink(true);
        setLinkProgress(0);
        try {
            const { BASE_URL } = await import('../../../app/constant');
            const url = `${BASE_URL}/api/transfer/download-from-publiclink?link=${encodeURIComponent(linkInput)}`;
            const res = await fetch(url);
            
            if (!res.ok) {
                const data = await res.json().catch(() => ({}));
                throw new Error(data.msg || "Failed to fetch file from link");
            }
            
            // Extract filename from Content-Disposition if present
            let filename = "downloaded_file";
            const disposition = res.headers.get('content-disposition');
            if (disposition && disposition.includes('filename=')) {
                const parts = disposition.split('filename=');
                if (parts.length > 1) {
                    filename = parts[1].replace(/["']/g, '').trim();
                }
            } else {
                // Try to extract from URL
                try {
                    const parsedUrl = new URL(linkInput);
                    const lastSegment = parsedUrl.pathname.split('/').pop();
                    if (lastSegment && lastSegment.length > 0) {
                        filename = lastSegment;
                    }
                } catch (e) {
                    // Ignore URL parsing errors
                }
            }
            
            const contentLength = res.headers.get('content-length');
            const total = contentLength ? parseInt(contentLength, 10) : 0;
            let loaded = 0;
            const chunks = [];
            const reader = res.body.getReader();

            while (true) {
                const { done, value } = await reader.read();
                if (done) break;
                chunks.push(value);
                loaded += value.length;
                if (total) {
                    setLinkProgress(Math.round((loaded / total) * 100));
                }
            }
            
            const blob = new window.Blob(chunks, { type: res.headers.get('content-type') || 'application/octet-stream' });
            const file = new window.File([blob], filename, { type: blob.type });
            
            handleFiles([file]);
            setLinkInput('');
            setTransferType(previousTransferType);
        } catch (err) {
            console.error("Error fetching link:", err);
            alert(err.message || "Could not fetch file from link");
        } finally {
            setIsFetchingLink(false);
            setLinkProgress(null);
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
                            {transferType === 'link' ? (
                                <motion.div
                                    initial={{ opacity: 0, scale: 0.95 }}
                                    animate={{ opacity: 1, scale: 1 }}
                                    className={`relative border-2 border-dashed rounded-[18px] py-5 px-5 flex flex-col items-center justify-center text-center transition-colors overflow-hidden group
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

                                    <h3 className="text-[13px] font-bold text-gray-800 dark:text-gray-200 mb-2">Paste File Link</h3>
                                    <div className="w-full flex gap-2">
                                        <input
                                            type="text"
                                            placeholder="https://drive.google.com/..."
                                            value={linkInput}
                                            onChange={(e) => setLinkInput(e.target.value)}
                                            onKeyDown={(e) => e.key === 'Enter' && handleLinkSubmit()}
                                            disabled={isFetchingLink}
                                            className="flex-1 bg-white dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 rounded-xl px-3 py-1.5 text-[12px] text-gray-800 dark:text-zinc-200 outline-none focus:border-blue-500 transition-colors disabled:opacity-50"
                                        />
                                        <button
                                            onClick={handleLinkSubmit}
                                            disabled={isFetchingLink || !linkInput.trim()}
                                            className="bg-blue-600 hover:bg-blue-700 text-white rounded-xl px-4 py-1.5 text-[12px] font-bold transition-colors disabled:opacity-50 flex items-center justify-center min-w-[60px]"
                                        >
                                            {isFetchingLink ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : 'Add'}
                                        </button>
                                    </div>
                                    {isFetchingLink && linkProgress !== null ? (
                                        <div className="w-full mt-3 px-2">
                                            <div className="flex justify-between text-[10px] text-gray-500 font-medium mb-1.5">
                                                <span>Fetching file...</span>
                                                <span>{linkProgress}%</span>
                                            </div>
                                            <div className="w-full bg-gray-200 dark:bg-zinc-700 rounded-full h-1.5 overflow-hidden">
                                                <motion.div
                                                    className="bg-blue-600 h-1.5 rounded-full"
                                                    initial={{ width: 0 }}
                                                    animate={{ width: `${linkProgress}%` }}
                                                    transition={{ duration: 0.1 }}
                                                />
                                            </div>
                                        </div>
                                    ) : (
                                        <span className="text-[11px] text-gray-500 dark:text-zinc-400 font-medium px-4 mt-2">
                                            Supports Google Drive & Dropbox
                                        </span>
                                    )}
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
                                        className="absolute top-2.5 right-2.5 p-1 rounded-md hover:bg-white/50 dark:hover:bg-zinc-800/50 transition-colors z-20 text-gray-400 hover:text-[#2e3d8e] dark:hover:text-blue-400"
                                        onClick={(e) => {
                                            e.stopPropagation();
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
                                        Fast transfer up to <strong className="text-gray-700 dark:text-zinc-200">{storage?.remaining ? formatBytes(storage.remaining) : (isLoggedIn ? '30 GB' : '7 GB')}</strong>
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
