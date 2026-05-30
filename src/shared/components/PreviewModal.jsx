import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, FileText, ImageIcon, Music, Video, File as LucideFile, DownloadCloud, ChevronLeft, ChevronRight } from 'lucide-react';

import VideoPlayer from './VideoPlayer';
import { BASE_URL, home_url } from '../../app/constant';

const FileIcon = ({ type, name, className = '' }) => {
    const extension = (name || '').split('.').pop().toLowerCase();

    if (['jpg', 'jpeg', 'png', 'gif', 'svg', 'webp'].includes(extension)) {
        return <ImageIcon className={`w-6 h-6 sm:w-7 sm:h-7 text-pink-500 ${className}`} />;
    }
    if (['mp4', 'mov', 'avi', 'webm'].includes(extension)) {
        return <Video className={`w-6 h-6 sm:w-7 sm:h-7 text-purple-500 ${className}`} />;
    }
    if (['mp3', 'wav', 'ogg'].includes(extension)) {
        return <Music className={`w-6 h-6 sm:w-7 sm:h-7 text-emerald-500 ${className}`} />;
    }
    if (['pdf', 'doc', 'docx', 'txt'].includes(extension)) {
        return <FileText className={`w-6 h-6 sm:w-7 sm:h-7 text-blue-500 ${className}`} />;
    }

    return <LucideFile className={`w-6 h-6 sm:w-7 sm:h-7 text-gray-500 ${className}`} />;
};

const VideoThumbnail = ({ src, alt, onCapture }) => {
    const videoRef = React.useRef(null);
    const canvasRef = React.useRef(null);
    const [thumbnail, setThumbnail] = React.useState(null);
    const [failed, setFailed] = React.useState(false);

    const onCaptureRef = React.useRef(onCapture);
    React.useEffect(() => { onCaptureRef.current = onCapture; }, [onCapture]);

    React.useEffect(() => {
        if (thumbnail && onCaptureRef.current) onCaptureRef.current(thumbnail);
    }, [thumbnail]);

    React.useEffect(() => {
        const video = videoRef.current;
        const canvas = canvasRef.current;

        if (!video || !canvas || !src) return;

        const captureFrame = () => {
            try {
                const ctx = canvas.getContext('2d');
                canvas.width = video.videoWidth || 320;
                canvas.height = video.videoHeight || 180;
                ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
                setThumbnail(canvas.toDataURL('image/jpeg', 0.8));
            } catch (err) {
                setFailed(true);
            }
        };

        const handleLoadedData = () => {
            try {
                video.currentTime = 0.1;
            } catch (err) {
                captureFrame();
            }
        };

        const handleSeeked = () => captureFrame();
        const handleError = () => setFailed(true);

        video.addEventListener('loadeddata', handleLoadedData);
        video.addEventListener('seeked', handleSeeked);
        video.addEventListener('error', handleError);

        return () => {
            video.removeEventListener('loadeddata', handleLoadedData);
            video.removeEventListener('seeked', handleSeeked);
            video.removeEventListener('error', handleError);
        };
    }, [src]);

    if (thumbnail) {
        return (
            <img
                src={thumbnail}
                alt={alt}
                className="w-full h-full object-cover"
            />
        );
    }

    if (failed) {
        return (
            <div className="w-full h-full flex items-center justify-center bg-zinc-100 dark:bg-zinc-800">
                <Video className="w-6 h-6 text-purple-500" />
            </div>
        );
    }

    return (
        <>
            <video
                ref={videoRef}
                src={src}
                muted
                playsInline
                preload="metadata"
                className="w-full h-full object-cover"
                style={{ display: 'none' }}
                crossOrigin="anonymous"
            />
            <canvas ref={canvasRef} style={{ display: 'none' }} />
            <div className="w-full h-full flex items-center justify-center bg-zinc-100 dark:bg-zinc-800">
                <div className="w-5 h-5 border-2 border-zinc-300 border-t-zinc-500 rounded-full animate-spin" />
            </div>
        </>
    );
};

const PreviewModal = ({
    isOpen,
    onClose,
    files,
    transferId,
    totalSizeOverride,
    onDownload,
    isDownloadAble
}) => {
    // Start with the first file active immediately to skip the list view
    const [activeFileIndex, setActiveFileIndex] = React.useState(0);
    const [isPreparing, setIsPreparing] = React.useState(false);
    const posterMapRef = React.useRef(new Map());

    React.useEffect(() => {
        if (isOpen) {
            setActiveFileIndex(0); // Jump straight to the first image
            document.body.classList.add('video-overlay-open');
        } else {
            document.body.classList.remove('video-overlay-open');
        }
    }, [isOpen]);

    const recordPoster = React.useCallback((file, dataUrl) => {
        posterMapRef.current.set(file, dataUrl);
    }, []);

    const formatBytes = (bytes) => {
        const val = Number(bytes);
        if (isNaN(val) || val <= 0) return '0 B';
        if (val < 1024) return val + ' B';
        if (val < 1024 * 1024) return (val / 1024).toFixed(1) + ' KB';
        if (val < 1024 * 1024 * 1024) return (val / (1024 * 1024)).toFixed(1) + ' MB';
        return (val / (1024 * 1024 * 1024)).toFixed(2) + ' GB';
    };

    const handleDownloadClick = async (fileKey) => {
        if (!onDownload) return;
        setIsPreparing(true);
        try {
            await onDownload(fileKey);
        } finally {
            setIsPreparing(false);
        }
    };

    const displayFiles = (files || []).flatMap((f) => (f._isFolder ? f.files : [f]));
    const totalDisplayFiles = displayFiles.length;

    // Calculate total size
    const totalCalculatedSize = displayFiles.reduce((acc, f) => acc + (Number(f.size) || 0), 0);
    const finalSize = totalSizeOverride || totalCalculatedSize;

    const localPreviewUrls = React.useMemo(() => {
        const urls = new Map();

        displayFiles.forEach((file) => {
            if (typeof window === 'undefined') return;
            if (typeof globalThis.File === 'undefined' || !(file instanceof globalThis.File)) return;

            const mimeType = (file.type || '').toLowerCase();
            if (!mimeType.startsWith('image/') && !mimeType.startsWith('video/')) return;

            urls.set(file, URL.createObjectURL(file));
        });

        return urls;
    }, [displayFiles]);

    React.useEffect(() => {
        return () => {
            localPreviewUrls.forEach((objectUrl) => URL.revokeObjectURL(objectUrl));
        };
    }, [localPreviewUrls]);

    const handleClose = () => {
        onClose();
    };

    const isImage = (file) => {
        const name = file?.name || file?.fileName || file || '';
        const extension = (name || '').split('.').pop().toLowerCase();
        const mimeType = (file?.type || '').toLowerCase();
        return mimeType.startsWith('image/') || ['jpg', 'jpeg', 'png', 'gif', 'svg', 'webp'].includes(extension);
    };

    const isVideo = (file) => {
        const name = file?.name || file?.fileName || file || '';
        const extension = (name || '').split('.').pop().toLowerCase();
        const mimeType = (file?.type || '').toLowerCase();
        return mimeType.startsWith('video/') || ['mp4', 'mov', 'avi', 'webm', 'mkv', 'm4v', '3gp'].includes(extension);
    };

    const getPreviewUrl = (file) => {
        if (!file) return null;
        const getStreamUrl = (key) => transferId ? `${BASE_URL}${home_url}/stream/${transferId}?key=${key}` : null;
        return file.url ||
            file.hlsStreamUrl ||
            file.streamUrl ||
            ((transferId && file.key) ? getStreamUrl(file.key) : null) ||
            localPreviewUrls.get(file);
    };

    const activeFile = displayFiles[activeFileIndex] || null;

    let activeImageData = null;
    let activeVideoData = null;

    if (activeFile) {
        const name = activeFile.name || activeFile.fileName;
        const url = getPreviewUrl(activeFile);
        if (isImage(activeFile)) {
            activeImageData = url;
        } else if (isVideo(activeFile)) {
            const getStreamUrl = (key) => transferId ? `${BASE_URL}${home_url}/stream/${transferId}?key=${key}` : null;
            const hlsMaster = activeFile?.qualities?.find(q => q.label === 'HLS_Master');
            const activeKey = hlsMaster?.key || activeFile.key;
            const activeUrl = activeFile.hlsStreamUrl ||
                activeFile.streamUrl ||
                ((transferId && activeKey) ? getStreamUrl(activeKey) : null) ||
                localPreviewUrls.get(activeFile) ||
                activeFile.url;

            activeVideoData = {
                url: activeUrl,
                title: name,
                resolution: activeFile.resolution || activeFile.metadata?.resolution,
                poster: posterMapRef.current.get(activeFile) || null,
                qualities: (activeFile.qualities || []).map(q => ({
                    ...q,
                    url: (transferId && q.key) ? getStreamUrl(q.key) : q.url
                }))
            };
        }
    }

    const handleNext = (e) => {
        if (e) e.stopPropagation();
        if (activeFileIndex < displayFiles.length - 1) setActiveFileIndex(activeFileIndex + 1);
    };

    const handlePrev = (e) => {
        if (e) e.stopPropagation();
        if (activeFileIndex > 0) setActiveFileIndex(activeFileIndex - 1);
    };

    return (
        <AnimatePresence>
            {isOpen && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6">
                    {/* Backdrop */}
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={handleClose}
                        className="absolute inset-0 bg-black/60 dark:bg-black/90 backdrop-blur-md"
                    />

                    {/* Single Modal Container */}
                    <motion.div
                        initial={{ opacity: 0, scale: 0.96, y: 8 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.96, y: 8 }}
                        transition={{ type: 'spring', damping: 28, stiffness: 380 }}
                        className="relative z-10 flex w-full flex-col overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-[0_24px_60px_rgba(0,0,0,0.25)] dark:border-white/5 dark:bg-[#121217] sm:rounded-[24px] sm:shadow-[0_32px_80px_rgba(0,0,0,0.3)] max-w-4xl"
                        // Make modal auto height, max 90dvh
                        style={{ maxHeight: '90dvh' }}
                    >
                        {/* Common Header */}
                        <div className="flex shrink-0 items-center justify-between border-b border-gray-100 px-3 py-2.5 dark:border-white/5 sm:px-8 sm:py-6 bg-white dark:bg-[#121217] z-20">
                            <div className="min-w-0 flex items-center gap-4">
                                <div className="text-left">
                                    <h2 className="truncate text-sm font-bold text-gray-900 dark:text-white sm:flex sm:items-center sm:gap-3 sm:text-[20px]">
                                        <span className="mr-1.5 hidden rounded-lg bg-[#2e3d8e] p-1.5 text-white shadow-lg shadow-blue-500/20 sm:inline-flex">
                                            <DownloadCloud className="h-4 w-4" />
                                        </span>
                                        Preview Transfer
                                    </h2>
                                    <p className="mt-0.5 text-[10px] font-medium text-gray-500 dark:text-zinc-400 sm:text-xs">
                                        <>{activeFile?.name || activeFile?.fileName} <span className="mx-1">•</span> {formatBytes(activeFile?.size)}</>
                                    </p>
                                </div>
                            </div>
                            
                            <div className="flex items-center gap-3">
                                {onDownload && !isDownloadAble && (
                                     <button
                                         type="button"
                                         onClick={() => handleDownloadClick(activeFile?.key)}
                                         disabled={isPreparing}
                                         className="hidden sm:flex h-8 items-center justify-center gap-1.5 rounded-lg bg-[#2e3d8e] px-4 text-[13px] font-bold text-white transition-all active:scale-[0.98] disabled:opacity-50"
                                     >
                                         {isPreparing ? (
                                             <div className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                                         ) : (
                                             <DownloadCloud className="h-4 w-4" />
                                         )}
                                         Download File
                                     </button>
                                )}
                                <button
                                    type="button"
                                    onClick={handleClose}
                                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-gray-100 bg-gray-50 text-gray-500 transition-all active:scale-90 dark:border-white/5 dark:bg-zinc-800/50 dark:text-zinc-400"
                                >
                                    <X className="h-4 w-4" />
                                </button>
                            </div>
                        </div>

                        {/* MAC UI INLINE VIEW */}
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            className="flex flex-col bg-[#161616] overflow-hidden relative w-full"
                        >
                            {/* Main Image Viewer */}
                            <div className="w-full flex items-center justify-center relative p-4 sm:p-6 overflow-hidden min-h-[250px]">
                                {/* Navigation Arrows */}
                                {activeFileIndex > 0 && (
                                    <button onClick={handlePrev} className="absolute left-4 z-40 p-2 sm:p-3 rounded-full bg-black/40 hover:bg-black/60 text-white backdrop-blur-sm transition-all active:scale-90 border border-white/10">
                                        <ChevronLeft className="w-6 h-6" />
                                    </button>
                                )}
                                {activeFileIndex < displayFiles.length - 1 && (
                                    <button onClick={handleNext} className="absolute right-4 z-40 p-2 sm:p-3 rounded-full bg-black/40 hover:bg-black/60 text-white backdrop-blur-sm transition-all active:scale-90 border border-white/10">
                                        <ChevronRight className="w-6 h-6" />
                                    </button>
                                )}

                                <AnimatePresence mode="wait">
                                    <motion.div
                                        key={activeFileIndex}
                                        initial={{ opacity: 0, scale: 0.98 }}
                                        animate={{ opacity: 1, scale: 1 }}
                                        exit={{ opacity: 0, scale: 1.02 }}
                                        transition={{ duration: 0.2 }}
                                        className="w-full h-full flex flex-col items-center justify-center"
                                    >
                                        {activeImageData ? (
                                            <img
                                                src={activeImageData}
                                                alt="Preview"
                                                // Constrain image height to make modal compact
                                                className="max-w-[90%] max-h-[45vh] w-auto object-contain rounded-xl drop-shadow-2xl"
                                            />
                                        ) : activeVideoData ? (
                                            <div className="w-full max-h-[45vh]">
                                                <VideoPlayer
                                                    src={activeVideoData.url}
                                                    title={activeVideoData.title}
                                                    resolution={activeVideoData.resolution}
                                                    qualities={activeVideoData.qualities}
                                                    poster={activeVideoData.poster}
                                                    onClose={() => {}}
                                                />
                                            </div>
                                        ) : (
                                            <div className="flex flex-col items-center justify-center p-8 sm:p-12 bg-white/5 rounded-3xl border border-white/10 backdrop-blur">
                                                <FileIcon type={activeFile?.type} name={activeFile?.name || activeFile?.fileName} className="w-20 h-20 sm:w-32 sm:h-32 mb-6 opacity-80" />
                                                <h2 className="text-lg sm:text-xl font-bold text-white mb-2 text-center max-w-sm truncate">
                                                    {activeFile?.name || activeFile?.fileName || 'Unknown File'}
                                                </h2>
                                                <p className="text-white/60 text-sm sm:text-base font-medium">Preview not available for this file type</p>
                                            </div>
                                        )}
                                    </motion.div>
                                </AnimatePresence>
                            </div>

                            {/* Bottom Filmstrip */}
                            {displayFiles.length > 1 && (
                                <div className="shrink-0 h-[90px] sm:h-[120px] bg-[#0e0e0e] border-t border-white/5 flex items-center justify-center shadow-[0_-10px_30px_rgba(0,0,0,0.5)]">
                                    <div className="flex items-center gap-3 sm:gap-4 overflow-x-auto px-6 max-w-full no-scrollbar h-full scroll-smooth">
                                        {displayFiles.map((file, idx) => {
                                            const isActive = idx === activeFileIndex;
                                            const fileName = file.name || file.fileName;
                                            const previewUrl = getPreviewUrl(file);
                                            const fileIsImage = previewUrl && isImage(file);
                                            const fileIsVideo = previewUrl && isVideo(file);

                                            return (
                                                <button
                                                    key={idx}
                                                    onClick={(e) => { e.stopPropagation(); setActiveFileIndex(idx); }}
                                                    className={`relative shrink-0 overflow-hidden rounded-lg bg-zinc-800 transition-all duration-200
                                                        ${isActive 
                                                            ? 'w-[56px] h-[72px] sm:w-[72px] sm:h-[90px] p-1 bg-white/20 scale-105 shadow-[0_0_15px_rgba(255,255,255,0.15)]' 
                                                            : 'w-[48px] h-[64px] sm:w-[60px] sm:h-[76px] opacity-50 hover:opacity-100'}
                                                    `}
                                                    title={fileName}
                                                >
                                                    <div className="w-full h-full rounded-[4px] sm:rounded-[5px] overflow-hidden bg-black/60">
                                                        {fileIsImage ? (
                                                            <img src={previewUrl} alt={fileName} className="h-full w-full object-cover" />
                                                        ) : fileIsVideo ? (
                                                            <VideoThumbnail
                                                                src={previewUrl}
                                                                alt={fileName}
                                                                onCapture={(dataUrl) => recordPoster(file, dataUrl)}
                                                            />
                                                        ) : (
                                                            <div className="flex h-full w-full items-center justify-center bg-zinc-900">
                                                                <FileIcon type={file.type} name={fileName} className={`w-5 h-5 ${isActive ? 'opacity-100' : 'opacity-50'}`} />
                                                            </div>
                                                        )}
                                                    </div>
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>
                            )}
                        </motion.div>

                        {/* Global Footer */}
                        <div className="shrink-0 border-t border-gray-100 bg-white px-3 py-2.5 dark:border-white/5 dark:bg-[#121217] sm:px-8 sm:py-6">
                            <div className="mb-2 flex items-center justify-between sm:mb-0 sm:items-end">
                                <div className="flex items-baseline gap-1.5 sm:flex-col sm:items-start sm:gap-0">
                                    <span className="text-[10px] font-medium text-gray-400 dark:text-zinc-500 sm:text-[9px] sm:font-extrabold sm:uppercase sm:tracking-widest">
                                        Total
                                    </span>
                                    <span className="text-sm font-bold text-gray-900 dark:text-white sm:text-lg">
                                        {formatBytes(finalSize)}
                                    </span>
                                </div>
                            </div>
                            <div className="flex gap-2 mt-2 sm:mt-4">
                                {onDownload && (
                                    <button
                                        type="button"
                                        onClick={() => handleDownloadClick(null)}
                                        disabled={isPreparing || isDownloadAble}
                                        className="flex h-9 flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#2e3d8e] text-[12px] font-bold text-white transition-all active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 sm:h-11 sm:flex-none sm:rounded-xl sm:px-6 sm:text-[14px] sm:shadow-lg sm:shadow-blue-500/20"
                                    >
                                        {isPreparing ? (
                                            <>
                                                <div className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                                                <span className="truncate">Preparing</span>
                                            </>
                                        ) : (
                                            <>
                                                <DownloadCloud className="h-3.5 w-3.5 shrink-0" />
                                                <span className="truncate">{isDownloadAble ? 'Restricted' : 'Download All'}</span>
                                            </>
                                        )}
                                    </button>
                                )}
                                <button
                                    type="button"
                                    onClick={handleClose}
                                    className="h-9 shrink-0 rounded-lg bg-zinc-800 px-4 text-[12px] font-bold text-white transition-all active:scale-[0.98] dark:bg-[#202d71] sm:h-11 sm:rounded-xl sm:px-8 sm:text-[14px]"
                                >
                                    Done
                                </button>
                            </div>
                        </div>

                    </motion.div>
                </div>
            )}
        </AnimatePresence>
    );
};

export default PreviewModal;