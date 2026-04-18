import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, File, Folder, Video, Link } from 'lucide-react';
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
    const [isDragging, setIsDragging] = useState(false);
    const [plusClicked, setPlusClicked] = useState(false);
    const [showUrlInput, setShowUrlInput] = useState(false);
    const [externalUrl, setExternalUrl] = useState('');

    const handleDrop = (e) => {
        e.preventDefault();
        setIsDragging(false);
        handleFiles(e.dataTransfer.files);
    };

    const handleDragOver = (e) => { e.preventDefault(); setIsDragging(true); };
    const handleDragLeave = () => setIsDragging(false);

    const UPLOAD_TYPES = [
        { id: 'files', label: 'Files', icon: File },
        { id: 'folders', label: 'Folders', icon: Folder },
        { id: 'video', label: 'Video', icon: Video },
    ];

    // Note: Icons are passed by name or we can pass the components. 
    // To keep it clean, let's just use the logic from Home.jsx.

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
                            <motion.div
                                whileHover="hovered"
                                whileTap={{ scale: 0.98 }}
                                onClick={() => {
                                    if (showUrlInput) return;
                                    setPlusClicked(true);
                                    transferType === 'folders' ? folderInputRef.current?.click() : fileInputRef.current?.click();
                                }}
                                onDrop={handleDrop}
                                onDragOver={handleDragOver}
                                onDragLeave={handleDragLeave}
                                className={`relative border-2 border-dashed rounded-[18px] py-5 flex flex-col items-center justify-center text-center transition-colors cursor-pointer overflow-hidden group
                                    ${isDragging
                                        ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20'
                                        : 'border-blue-200/80 dark:border-blue-500/30 bg-gradient-to-b from-[#f8fbff] to-white dark:from-zinc-900 dark:to-zinc-800 hover:border-blue-400 dark:hover:border-blue-400 hover:bg-blue-50/50 dark:hover:bg-blue-900/10'
                                    }`}
                            >
                                <motion.div
                                    className="absolute inset-0 bg-blue-400/5"
                                    initial={{ opacity: 0 }}
                                    variants={{ hovered: { opacity: 1 } }}
                                    transition={{ duration: 0.3 }}
                                />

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
                                        className="relative z-10 text-blue-600"
                                        initial={{ rotate: 0, scale: 1 }}
                                        variants={{ hovered: { rotate: 45, scale: 1.2 } }}
                                        whileTap={{ scale: 0.7, rotate: 90 }}
                                        transition={{ type: "spring", stiffness: 300, damping: 18 }}
                                    >
                                        <Plus className="w-4 h-4" />
                                    </motion.div>
                                </div>

                                <span className="text-[13px] font-bold mb-0.5 text-gray-800 dark:text-gray-200 group-hover:text-blue-700 dark:group-hover:text-blue-400 transition-colors">
                                    {isDragging ? 'Drop to upload' : `Upload ${transferType}`}
                                </span>
                                <span className="text-[11px] text-gray-500 dark:text-zinc-400 font-medium px-4">
                                    Fast transfer up to <strong className="text-gray-700 dark:text-zinc-200">{storage?.remaining ? formatBytes(storage.remaining) : (isLoggedIn ? '30 GB' : '7 GB')}</strong>
                                </span>
                            </motion.div>

                            {/* Attachment/Link Icon - Outside of whileTap but correctly positioned */}
                            <div 
                                onClick={(e) => {
                                    e.stopPropagation();
                                    setShowUrlInput(!showUrlInput);
                                }}
                                className={`absolute top-2.5 right-2.5 w-6 h-6 rounded-full flex items-center justify-center shadow-lg z-30 transition-all duration-300 cursor-pointer ${showUrlInput ? 'bg-blue-600 text-white rotate-45' : 'bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 hover:scale-110'}`}
                            >
                                {showUrlInput ? <Plus className="w-4 h-4" /> : <Link className="w-3.5 h-3.5" />}
                            </div>

                            <AnimatePresence>
                                {showUrlInput && (
                                    <motion.div
                                        initial={{ opacity: 0, y: 10 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        exit={{ opacity: 0, y: 10 }}
                                        className="absolute inset-0 z-20 bg-white/95 dark:bg-zinc-900/95 backdrop-blur-sm flex flex-col items-center justify-center p-4 rounded-[18px]"
                                        onClick={(e) => e.stopPropagation()}
                                    >
                                        <div className="w-full max-w-[240px]">
                                            <h4 className="text-[13px] font-bold text-gray-900 dark:text-white mb-2">Import from URL</h4>
                                            <div className="relative group">
                                                <input
                                                    autoFocus
                                                    type="url"
                                                    placeholder="Paste link here..."
                                                    className="w-full bg-gray-50 dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 rounded-lg px-3 py-2 text-[12px] focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all pr-12 text-gray-900 dark:text-white"
                                                    value={externalUrl}
                                                    onChange={(e) => setExternalUrl(e.target.value)}
                                                    onKeyDown={(e) => {
                                                        if (e.key === 'Enter') {
                                                            if (externalUrl.trim()) {
                                                                handleFiles([{ 
                                                                    name: externalUrl.split('/').pop() || 'Remote File',
                                                                    size: 0,
                                                                    url: externalUrl,
                                                                    isRemote: true 
                                                                }]);
                                                                setExternalUrl('');
                                                                setShowUrlInput(false);
                                                            }
                                                        }
                                                    }}
                                                />
                                                <button 
                                                    onClick={() => {
                                                        if (externalUrl.trim()) {
                                                            handleFiles([{ 
                                                                name: externalUrl.split('/').pop() || 'Remote File',
                                                                size: 0,
                                                                url: externalUrl,
                                                                isRemote: true 
                                                            }]);
                                                            setExternalUrl('');
                                                            setShowUrlInput(false);
                                                        }
                                                    }}
                                                    className="absolute right-2 top-1/2 -translate-y-1/2 text-blue-600 hover:text-blue-700 font-bold text-[11px]"
                                                >
                                                    Add
                                                </button>
                                            </div>
                                            <p className="text-[10px] text-gray-500 mt-2">Paste a link to fetch items directly.</p>
                                        </div>
                                    </motion.div>
                                )}
                            </AnimatePresence>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </>
    );
};

export default DropZone;
