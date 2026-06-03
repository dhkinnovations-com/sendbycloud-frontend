import React,{useEffect} from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, FileText, ImageIcon, Music, Video, File as LucideFile, DownloadCloud, ChevronLeft, ChevronRight, Cloud } from 'lucide-react';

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
    isDownloadAble,
    password
}) => {
    const [activeFileIndex, setActiveFileIndex] = React.useState(0);
    const [isPreparing, setIsPreparing] = React.useState(false);
    const posterMapRef = React.useRef(new Map());

    useEffect(() => {
        if (isOpen) {
            setActiveFileIndex(0); 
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
            const extension = (file.name || file.fileName || '').split('.').pop().toLowerCase();
            if (!mimeType.startsWith('image/') && !mimeType.startsWith('video/') && mimeType !== 'application/pdf' && extension !== 'pdf') return;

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

    const isPdf = (file) => {
        const name = file?.name || file?.fileName || file || '';
        const extension = (name || '').split('.').pop().toLowerCase();
        const mimeType = (file?.type || '').toLowerCase();
        return mimeType === 'application/pdf' || extension === 'pdf';
    };

    const getPreviewUrl = (file) => {
        if (!file) return null;
        const getStreamUrl = (key) => transferId ? `${BASE_URL}${home_url}/stream/${transferId}?key=${key}${password ? `&password=${encodeURIComponent(password)}` : ''}` : null;
        return file.url ||
            file.hlsStreamUrl ||
            file.streamUrl ||
            ((transferId && file.key) ? getStreamUrl(file.key) : null) ||
            localPreviewUrls.get(file);
    };

    const activeFile = displayFiles[activeFileIndex] || null;

    let activeImageData = null;
    let activeVideoData = null;
    let activePdfData = null;

    if (activeFile) {
        const name = activeFile.name || activeFile.fileName;
        const url = getPreviewUrl(activeFile);
        if (isImage(activeFile)) {
            activeImageData = url;
        } else if (isPdf(activeFile)) {
            activePdfData = url;
        } else if (isVideo(activeFile)) {
            const getStreamUrl = (key) => transferId ? `${BASE_URL}${home_url}/stream/${transferId}?key=${key}${password ? `&password=${encodeURIComponent(password)}` : ''}` : null;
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
                        className="relative z-10 flex w-[75vw] max-w-[1600px] flex-col overflow-hidden rounded-2xl bg-[#24262b] shadow-2xl sm:rounded-[20px] border border-white/5"
                        style={{ maxHeight: '90dvh', height: '80dvh' }}
                    >
                        {/* Header */}
                        <div className="flex shrink-0 items-center justify-between px-6 py-5 z-20">
                            <div className="min-w-0 flex items-center gap-4">
                                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#2b303b]">
                                    <Cloud className="h-6 w-6 text-[#3b82f6]" />
                                </div>
                                <div className="text-left">
                                    <h2 className="text-[16px] font-semibold text-white">Preview Transfer</h2>
                                    <p className="text-[13px] text-zinc-400 mt-0.5">
                                        {activeFile?.name || activeFile?.fileName} • {formatBytes(activeFile?.size)}
                                    </p>
                                </div>
                            </div>
                            
                            <button
                                type="button"
                                onClick={handleClose}
                                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-zinc-400 hover:text-white transition-all active:scale-90 hover:bg-white/5"
                            >
                                <X className="h-5 w-5" />
                            </button>
                        </div>

                        {/* Body Container */}
                        <div className="flex flex-1 overflow-hidden px-4 pb-4 gap-4">
                            
                            {/* Sidebar */}
                            {displayFiles.length > 1 && (
                                <div className="w-[60px] shrink-0 flex flex-col gap-3 overflow-y-auto no-scrollbar py-2">
                                    {displayFiles.map((file, idx) => {
                                        const isActive = idx === activeFileIndex;
                                        const fileName = file.name || file.fileName;
                                        const previewUrl = getPreviewUrl(file);
                                        const fileIsImage = previewUrl && isImage(file);
                                        const fileIsVideo = previewUrl && isVideo(file);

                                        return (
                                            <div key={idx} className="relative flex items-center justify-center w-full">
                                                <button
                                                    onClick={(e) => { e.stopPropagation(); setActiveFileIndex(idx); }}
                                                    className={`w-12 h-12 rounded-[14px] flex items-center justify-center transition-all overflow-hidden ${
                                                        isActive 
                                                            ? 'bg-[#3b82f6]/10 border border-[#3b82f6]/30 shadow-[0_0_15px_rgba(59,130,246,0.1)]' 
                                                            : 'bg-[#2b2d35] hover:bg-[#343741]'
                                                    }`}
                                                    title={fileName}
                                                >
                                                    {fileIsImage ? (
                                                        <img src={previewUrl} alt={fileName} className="h-full w-full object-cover opacity-90 hover:opacity-100 transition-opacity" />
                                                    ) : fileIsVideo ? (
                                                        <div className="w-full h-full opacity-90 hover:opacity-100 transition-opacity">
                                                            <VideoThumbnail
                                                                src={previewUrl}
                                                                alt={fileName}
                                                                onCapture={(dataUrl) => recordPoster(file, dataUrl)}
                                                            />
                                                        </div>
                                                    ) : (
                                                        <FileIcon type={file.type} name={fileName} className={`w-6 h-6 ${isActive ? 'opacity-100 text-[#3b82f6]' : 'opacity-70'}`} />
                                                    )}
                                                </button>
                                                {isActive && (
                                                    <div className="absolute right-0 w-1.5 h-1.5 rounded-full bg-[#3b82f6] shadow-[0_0_8px_rgba(59,130,246,0.8)]" />
                                                )}
                                            </div>
                                        );
                                    })}
                                </div>
                            )}

                            {/* Main Content */}
                            <div className="flex-1 bg-[#2a2c33] rounded-2xl relative overflow-hidden flex items-center justify-center border border-white/5 shadow-inner">
                                {/* Download Active File Button */}
                                {!isDownloadAble && transferId && (
                                    <button
                                        type="button"
                                        onClick={async () => {
                                            if (onDownload) {
                                                handleDownloadClick(activeFile?.key);
                                            } else {
                                                setIsPreparing(true);
                                                try {
                                                    // Fetch the download URL from backend which has Content-Disposition: attachment
                                                    const response = await fetch(`${BASE_URL}/api/download/download/${transferId}${password ? `?password=${encodeURIComponent(password)}` : ''}`);
                                                    const data = await response.json();
                                                    
                                                    if (data.status) {
                                                        const { downloadToDisk } = await import('../services/downloadToDisk');
                                                        const targetFile = data.files?.find(f => f.objectKey === activeFile?.key || f.objectKey === activeFile?.objectKey);
                                                        if (targetFile?.url) {
                                                            await downloadToDisk({ url: targetFile.url, fileName: targetFile.fileName || activeFile?.name });
                                                        }
                                                    }
                                                } catch (err) {
                                                    console.error("Native download failed:", err);
                                                } finally {
                                                    setIsPreparing(false);
                                                }
                                            }
                                        }}
                                        disabled={isPreparing}
                                        className="absolute top-4 right-4 z-50 flex h-10 w-10 items-center justify-center rounded-xl bg-black/40 hover:bg-black/60 text-white backdrop-blur-sm transition-all active:scale-90 border border-white/10 shadow-lg"
                                        title="Download file"
                                    >
                                        {isPreparing ? (
                                            <div className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                                        ) : (
                                            <DownloadCloud className="h-5 w-5" />
                                        )}
                                    </button>
                                )}

                                {/* Navigation Arrows */}
                                {activeFileIndex > 0 && (
                                    <button onClick={handlePrev} className="absolute left-6 z-40 p-3 rounded-xl bg-[#363842] hover:bg-[#40434f] text-zinc-400 hover:text-white transition-all active:scale-90 border border-white/5 shadow-lg">
                                        <ChevronLeft className="w-5 h-5" />
                                    </button>
                                )}
                                {activeFileIndex < displayFiles.length - 1 && (
                                    <button onClick={handleNext} className="absolute right-6 z-40 p-3 rounded-xl bg-[#363842] hover:bg-[#40434f] text-zinc-400 hover:text-white transition-all active:scale-90 border border-white/5 shadow-lg">
                                        <ChevronRight className="w-5 h-5" />
                                    </button>
                                )}

                                <AnimatePresence mode="wait">
                                    <motion.div
                                        key={activeFileIndex}
                                        initial={{ opacity: 0, scale: 0.98 }}
                                        animate={{ opacity: 1, scale: 1 }}
                                        exit={{ opacity: 0, scale: 1.02 }}
                                        transition={{ duration: 0.2 }}
                                        className="w-full h-full flex flex-col items-center justify-center p-8"
                                    >
                                        {activeImageData ? (
                                            <img
                                                src={activeImageData}
                                                alt="Preview"
                                                className="max-w-[90%] max-h-[90%] w-auto object-contain rounded-xl drop-shadow-2xl"
                                            />
                                        ) : activePdfData ? (
                                            <iframe
                                                src={`${activePdfData}#toolbar=0`}
                                                title="PDF Preview"
                                                className="w-full h-full max-w-4xl rounded-xl bg-white border border-white/10 shadow-2xl"
                                            />
                                        ) : activeVideoData ? (
                                            <div className="w-full max-w-5xl max-h-[95%] flex items-center justify-center">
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
                                            <div className="flex flex-col items-center justify-center">
                                                <div className="w-28 h-28 rounded-[24px] bg-[#323642] flex items-center justify-center mb-6 shadow-xl border border-white/5">
                                                    <FileIcon type={activeFile?.type} name={activeFile?.name || activeFile?.fileName} className="w-12 h-12" />
                                                </div>
                                                <h2 className="text-xl font-bold text-white mb-2 text-center max-w-md truncate">
                                                    {activeFile?.name || activeFile?.fileName || 'Unknown File'}
                                                </h2>
                                                <p className="text-zinc-500 font-medium">Preview unavailable for this file type</p>
                                            </div>
                                        )}
                                    </motion.div>
                                </AnimatePresence>
                            </div>
                        </div>

                        {/* Footer */}
                        <div className="shrink-0 border-t border-white/5 bg-[#212329] px-6 py-4 flex items-center justify-between z-20">
                            <div className="flex items-center gap-2 text-zinc-400">
                                <LucideFile className="w-4 h-4 opacity-70" />
                                <span className="text-[13px] font-medium tracking-wide">
                                    Total: {formatBytes(finalSize)}
                                </span>
                            </div>
                            
                            <div className="flex gap-3">
                                {transferId && (
                                    <button
                                        type="button"
                                        onClick={async () => {
                                            if (onDownload) {
                                                if (displayFiles.length > 1) {
                                                    handleDownloadClick(null);
                                                } else {
                                                    handleDownloadClick(activeFile?.key);
                                                }
                                            } else {
                                                setIsPreparing(true);
                                                try {
                                                    // Fetch the download URL from backend which has Content-Disposition: attachment
                                                    const response = await fetch(`${BASE_URL}/api/download/download/${transferId}${password ? `?password=${encodeURIComponent(password)}` : ''}`);
                                                    const data = await response.json();
                                                    
                                                    if (data.status) {
                                                        const { downloadToDisk } = await import('../services/downloadToDisk');
                                                        
                                                        // Download single file
                                                        if (displayFiles.length === 1) {
                                                            const targetFile = data.files?.find(f => f.objectKey === activeFile?.key || f.objectKey === activeFile?.objectKey);
                                                            if (targetFile?.url) {
                                                                await downloadToDisk({ url: targetFile.url, fileName: targetFile.fileName || activeFile?.name });
                                                            }
                                                        } 
                                                        // Download all (ZIP)
                                                        else {
                                                            if (data.zipUrl) {
                                                                await downloadToDisk({ url: data.zipUrl, fileName: `SendByCloud-${transferId}.zip` });
                                                            } else {
                                                                // Fallback to downloading each file individually
                                                                for (const f of data.files || []) {
                                                                    if (f.url) {
                                                                        await downloadToDisk({ url: f.url, fileName: f.fileName });
                                                                    }
                                                                }
                                                            }
                                                        }
                                                    }
                                                } catch (err) {
                                                    console.error("Failed to download native file:", err);
                                                } finally {
                                                    setIsPreparing(false);
                                                }
                                            }
                                        }}
                                        disabled={isPreparing || isDownloadAble}
                                        className="flex h-10 items-center justify-center gap-2 shrink-0 rounded-xl bg-[#3b82f6] hover:bg-blue-500 px-8 text-[14px] font-bold text-white shadow-lg shadow-blue-500/20 transition-all active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
                                    >
                                        {isPreparing ? (
                                            <div className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                                        ) : (
                                            <DownloadCloud className="h-4 w-4" />
                                        )}
                                        {isDownloadAble ? 'Restricted' : (displayFiles.length === 1 ? 'Download' : 'Download All')}
                                    </button>
                                )}
                            </div>
                        </div>
                    </motion.div>
                </div>
            )}
        </AnimatePresence>
    );
};

export default PreviewModal;