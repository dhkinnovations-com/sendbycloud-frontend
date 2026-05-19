import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, FileText, ImageIcon, Music, Video, File as LucideFile, DownloadCloud } from 'lucide-react';

import VideoPlayer from './VideoPlayer';
import logoDark from '../../assets/sbc-logo-dark1.svg';
import logoBright from '../../assets/sbc-logo-bright.svg';
import { BASE_URL, home_url } from '../../app/constant';

const FileIcon = ({ type, name, className = '' }) => {
    const extension = name.split('.').pop().toLowerCase();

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
    const [activeImage, setActiveImage] = React.useState(null);
    const [activeVideo, setActiveVideo] = React.useState(null);
    const [isPreparing, setIsPreparing] = React.useState(false);
    const posterMapRef = React.useRef(new Map());

    React.useEffect(() => {
        if (activeVideo || activeImage) {
            document.body.classList.add('video-overlay-open');
        } else {
            document.body.classList.remove('video-overlay-open');
        }
        return () => {
            document.body.classList.remove('video-overlay-open');
        };
    }, [activeVideo, activeImage]);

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

    const handleDownloadClick = async () => {
        if (!onDownload) return;
        setIsPreparing(true);
        try {
            await onDownload();
        } finally {
            setIsPreparing(false);
        }
    };

    const displayFiles = (files || []).flatMap((f) => (f._isFolder ? f.files : [f]));
    const totalDisplayFiles = displayFiles.length;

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

    const totalCalculatedSize = displayFiles.reduce((acc, f) => acc + (Number(f.size) || 0), 0);
    const finalSize = totalSizeOverride || totalCalculatedSize;

    const handleClose = () => {
        setActiveImage(null);
        setActiveVideo(null);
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

    const handleFileClick = (file) => {
        const name = file.name || file.fileName;
        const localPreviewUrl = localPreviewUrls.get(file);
        const previewUrl =
            file.url ||
            file.hlsStreamUrl ||
            file.streamUrl ||
            ((transferId && file.key) ? `${BASE_URL}${home_url}/stream/${transferId}?key=${file.key}` : null) ||
            localPreviewUrl;

        if (isImage(file)) {
            setActiveImage(previewUrl);
        } else if (isVideo(file)) {
            const getStreamUrl = (key) => transferId ? `${BASE_URL}${home_url}/stream/${transferId}?key=${key}` : null;
            const hlsMaster = file?.qualities?.find(q => q.label === 'HLS_Master');
            const activeKey = hlsMaster?.key || file.key;
            const activeUrl =
                file.hlsStreamUrl ||
                file.streamUrl ||
                ((transferId && activeKey) ? getStreamUrl(activeKey) : null) ||
                localPreviewUrl ||
                file.url;

            setActiveVideo({
                url: activeUrl,
                title: name,
                resolution: file.resolution || file.metadata?.resolution,
                poster: posterMapRef.current.get(file) || null,
                qualities: (file.qualities || []).map(q => ({
                    ...q,
                    url: (transferId && q.key) ? getStreamUrl(q.key) : q.url
                }))
            });
        }
    };

    return (
        <AnimatePresence>
            {isOpen && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6">
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={handleClose}
                        className="absolute inset-0 bg-black/60 dark:bg-black/90 backdrop-blur-md"
                    />

                    <motion.div
                        initial={{ opacity: 0, scale: 0.98, y: 10 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.98, y: 10 }}
                        transition={{ type: "spring", damping: 25, stiffness: 400 }}
                        className="relative w-full max-w-4xl bg-white dark:bg-[#121217] rounded-[24px] shadow-[0_32px_80px_rgba(0,0,0,0.3)] overflow-hidden border border-gray-100 dark:border-white/5 z-10"
                    >
                        <div className="p-5 sm:p-8 border-b border-gray-50 dark:border-white/5 flex items-center justify-between relative overflow-hidden">
                            <div className="relative z-10 text-left">
                                <h2 className="text-[18px] sm:text-[20px] font-bold text-gray-900 dark:text-white flex items-center gap-3">
                                    <div className="p-1.5 bg-[#2e3d8e] rounded-lg text-white shadow-lg shadow-blue-500/20">
                                        <DownloadCloud className="w-4.5 h-4.5" />
                                    </div>
                                    Preview Transfer
                                </h2>
                                <p className="text-gray-500 dark:text-zinc-400 text-[11px] sm:text-xs mt-0.5 font-medium">
                                    You have <span className="text-[#2e3d8e] dark:text-blue-400 font-bold">{totalDisplayFiles}</span> {totalDisplayFiles === 1 ? 'file' : 'files'} in this transfer
                                </p>
                            </div>
                            <button
                                onClick={handleClose}
                                className="w-9 h-9 rounded-full bg-gray-50 dark:bg-zinc-800/50 flex items-center justify-center text-gray-400 dark:text-zinc-500 hover:text-gray-900 dark:hover:text-white transition-all active:scale-90 relative z-10 cursor-pointer border border-gray-100 dark:border-white/5"
                            >
                                <X className="w-4.5 h-4.5" />
                            </button>
                        </div>

                        <div className="p-5 sm:p-8 overflow-y-auto overflow-x-auto no-scrollbar bg-gray-50/10 dark:bg-[#0e0e12]/30 min-h-[300px] max-h-[60vh]">
                            <motion.div
                                initial="hidden"
                                animate="visible"
                                variants={{
                                    hidden: { opacity: 0 },
                                    visible: { opacity: 1, transition: { staggerChildren: 0.06 } }
                                }}
                                className="flex gap-4 min-w-max pb-2"
                            >
                                {displayFiles.map((file, idx) => {
                                    const fileName = file.name || file.fileName;

                                    const getStreamUrl = (key) =>
                                        transferId ? `${BASE_URL}${home_url}/stream/${transferId}?key=${key}` : null;

                                    const localPreviewUrl = localPreviewUrls.get(file);
                                    const previewUrl =
                                        file.url ||
                                        file.hlsStreamUrl ||
                                        file.streamUrl ||
                                        ((transferId && file.key) ? getStreamUrl(file.key) : null) ||
                                        localPreviewUrl;

                                    const fileIsImage = previewUrl && isImage(file);
                                    const fileIsVideo = previewUrl && isVideo(file);
                                    const isPreviewable = fileIsImage || fileIsVideo;
                                    const isDocLike = !isPreviewable;

                                    return (
                                        <motion.div
                                            key={idx}
                                            variants={{
                                                hidden: { opacity: 0, y: 15 },
                                                visible: { opacity: 1, y: 0 }
                                            }}
                                            className="w-36 sm:w-40 group cursor-pointer"
                                            onClick={() => handleFileClick({ ...file, url: previewUrl })}
                                        >
                                            <div className="rounded-2xl border border-gray-100 dark:border-white/5 bg-white dark:bg-[#1a1a24] overflow-hidden transition-all duration-300 group-hover:border-blue-500/40 group-hover:shadow-[0_12px_24px_rgba(0,0,0,0.08)] dark:group-hover:shadow-[0_12px_24px_rgba(0,0,0,0.3)] relative">

                                                {file.url && !isDownloadAble && (
                                                    <button
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            if (onDownload) onDownload(file.key);
                                                        }}
                                                        className="absolute top-2 left-2 p-1.5 bg-white/90 dark:bg-zinc-900/90 text-gray-500 hover:text-[#2e3d8e] dark:text-zinc-400 dark:hover:text-blue-400 rounded-lg shadow-sm border border-gray-100 dark:border-white/5 transition-all z-20 cursor-pointer"
                                                        title="Download file"
                                                    >
                                                        <DownloadCloud className="w-3.5 h-3.5" />
                                                    </button>
                                                )}

                                                <div className="absolute top-2 right-2 z-20 p-1.5 bg-white/90 dark:bg-zinc-900/90 rounded-lg shadow-sm border border-gray-100 dark:border-white/5">
                                                    <FileIcon type={file.type} name={fileName} className="w-4 h-4 sm:w-4 sm:h-4" />
                                                </div>

                                                <div className="h-32 sm:h-36 bg-gray-50 dark:bg-zinc-900/40 overflow-hidden relative">
                                                    {fileIsImage ? (
                                                        <img
                                                            src={previewUrl}
                                                            alt={fileName}
                                                            className="w-full h-full object-cover"
                                                        />
                                                    ) : fileIsVideo ? (
                                                        <VideoThumbnail
                                                            src={previewUrl}
                                                            alt={fileName}
                                                            onCapture={(dataUrl) => recordPoster(file, dataUrl)}
                                                        />
                                                    ) : (
                                                        <div className="w-full h-full flex flex-col items-center justify-center px-4">
                                                            <div className="w-14 h-14 rounded-2xl bg-white dark:bg-zinc-800 border border-gray-200 dark:border-white/5 flex items-center justify-center shadow-sm">
                                                                <FileIcon type={file.type} name={fileName} />
                                                            </div>
                                                            <div className="mt-3 text-[10px] font-semibold text-gray-400 dark:text-zinc-500 uppercase tracking-wider">
                                                                {fileName.split('.').pop()}
                                                            </div>
                                                        </div>
                                                    )}

                                                    {isPreviewable && (
                                                        <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-all flex items-center justify-center">
                                                            <div className="opacity-0 group-hover:opacity-100 translate-y-2 group-hover:translate-y-0 transition-all duration-300">
                                                                <span className="bg-white/95 dark:bg-zinc-900/95 text-[#2e3d8e] dark:text-blue-400 text-[10px] font-bold px-2.5 py-1 rounded-lg border border-blue-100 dark:border-white/5 shadow-lg">
                                                                    Preview
                                                                </span>
                                                            </div>
                                                        </div>
                                                    )}
                                                </div>

                                                <div className="p-3 text-center">
                                                    <h3 className="text-[11px] sm:text-[12px] font-bold text-gray-700 dark:text-zinc-200 truncate px-1">
                                                        {fileName}
                                                    </h3>
                                                    <span className="text-[10px] font-semibold text-gray-400 dark:text-zinc-500 block mt-0.5">
                                                        {file.size ? formatBytes(file.size) : '---'}
                                                    </span>
                                                </div>
                                            </div>
                                        </motion.div>
                                    );
                                })}
                            </motion.div>
                        </div>

                        <div className="px-6 py-5 sm:px-8 sm:py-6 border-t border-gray-50 dark:border-white/5 flex items-center justify-between gap-4 bg-white dark:bg-[#121217]">
                            <div className="flex flex-col items-start">
                                <span className="text-[9px] font-extrabold text-gray-400 dark:text-zinc-500 up  percase tracking-widest mb-0.5">
                                    Total Size
                                </span>
                                <span className="text-base sm:text-lg font-bold text-gray-900 dark:text-white">
                                    {formatBytes(finalSize)}
                                </span>
                            </div>
                            <div className="flex items-center gap-3">
                                {onDownload && (
                                    <button
                                        onClick={handleDownloadClick}
                                        disabled={isPreparing || isDownloadAble}
                                        className="px-6 h-11 bg-[#2e3d8e] hover:bg-[#1f295e] text-white text-[14px] font-bold rounded-xl transition-all shadow-lg shadow-blue-500/20 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 overflow-hidden relative"
                                    >
                                        {isPreparing ? (
                                            <>
                                                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                                Preparing...
                                            </>
                                        ) : (
                                            <>
                                                <DownloadCloud className="w-4 h-4" />
                                                {isDownloadAble ? 'Download restricted' : 'Download'}
                                            </>
                                        )}
                                    </button>
                                )}
                                <button
                                    onClick={handleClose}
                                    className="px-8 h-11 bg-[#202d71] hover:bg-[#2e3d8e] text-white text-[14px] font-bold rounded-xl transition-all shadow-[0_4px_12px_rgba(32,45,113,0.2)] hover:shadow-[0_8px_16px_rgba(32,45,113,0.3)] active:scale-95"
                                >
                                    Done
                                </button>
                            </div>
                        </div>
                    </motion.div>

                    <AnimatePresence>
                        {(activeImage || activeVideo) && (
                            <motion.div
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                exit={{ opacity: 0 }}
                                className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-black/95 backdrop-blur-2xl"
                                onClick={() => { setActiveImage(null); setActiveVideo(null); }}
                            >
                                {/* Top Navbar replacement inside overlay */}
                                <div className="absolute top-0 left-0 w-full z-[120] px-4 md:px-6 lg:px-12 py-2 md:py-2 lg:py-2.5 flex items-center justify-between pointer-events-none">
                                    {/* Logo left */}
                                    <div className="flex items-center h-9 bg-white/10 backdrop-blur-md rounded-full px-2.5 border border-white/10 shadow-[0_8px_32px_rgba(0,0,0,0.08)] pointer-events-auto">
                                        <img src={logoBright} alt="Logo" className="h-[22px] w-auto object-contain dark:hidden" />
                                        <img src={logoDark} alt="Logo" className="h-[22px] w-auto object-contain hidden dark:block" />
                                    </div>

                                    {/* Close Button right */}
                                    <button
                                        onClick={(e) => { e.stopPropagation(); setActiveImage(null); setActiveVideo(null); }}
                                        className="w-9 h-9 rounded-full bg-white/10 backdrop-blur-md flex items-center justify-center text-white/80 hover:text-white hover:bg-white/20 transition-all active:scale-95 shadow-lg border border-white/10 pointer-events-auto cursor-pointer"
                                    >
                                        <X className="w-5 h-5" />
                                    </button>
                                </div>

                                <motion.div
                                    initial={{ scale: 0.9, opacity: 0 }}
                                    animate={{ scale: 1, opacity: 1 }}
                                    exit={{ scale: 0.9, opacity: 0 }}
                                    className="w-full max-w-5xl max-h-[85vh] flex flex-col items-center justify-center"
                                    onClick={(e) => e.stopPropagation()}
                                >
                                    {activeImage && (
                                        <img
                                            src={activeImage}
                                            alt="Full Preview"
                                            className="max-w-full max-h-full object-contain rounded-2xl shadow-2xl border border-white/5"
                                        />
                                    )}
                                    {activeVideo && (
                                        <div className="w-full">
                                            <VideoPlayer
                                                src={activeVideo.url}
                                                title={activeVideo.title}
                                                resolution={activeVideo.resolution}
                                                qualities={activeVideo.qualities}
                                                poster={activeVideo.poster}
                                                onClose={() => setActiveVideo(null)}
                                            />
                                        </div>
                                    )}
                                </motion.div>
                            </motion.div>
                        )}
                    </AnimatePresence>
                </div>
            )}
        </AnimatePresence>
    );
};

export default PreviewModal;