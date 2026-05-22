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
                        initial={{ opacity: 0, scale: 0.96, y: 8 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.96, y: 8 }}
                        transition={{ type: 'spring', damping: 28, stiffness: 380 }}
                        className="relative z-10 flex w-full max-w-[min(100%,20rem)] max-h-[min(85dvh,32rem)] flex-col overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-[0_24px_60px_rgba(0,0,0,0.25)] dark:border-white/5 dark:bg-[#121217] sm:max-h-[90vh] sm:max-w-4xl sm:rounded-[24px] sm:shadow-[0_32px_80px_rgba(0,0,0,0.3)]"
                    >
                        <div className="flex shrink-0 items-center justify-between border-b border-gray-100 px-3 py-2.5 dark:border-white/5 sm:px-8 sm:py-6">
                            <div className="min-w-0 text-left">
                                <h2 className="truncate text-sm font-bold text-gray-900 dark:text-white sm:flex sm:items-center sm:gap-3 sm:text-[20px]">
                                    <span className="mr-1.5 hidden rounded-lg bg-[#2e3d8e] p-1.5 text-white shadow-lg shadow-blue-500/20 sm:inline-flex">
                                        <DownloadCloud className="h-4 w-4" />
                                    </span>
                                    Preview Transfer
                                </h2>
                                <p className="mt-0.5 text-[10px] font-medium text-gray-500 dark:text-zinc-400 sm:text-xs">
                                    <span className="font-bold text-[#2e3d8e] dark:text-blue-400">{totalDisplayFiles}</span>
                                    {' '}{totalDisplayFiles === 1 ? 'file' : 'files'}
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={handleClose}
                                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-gray-100 bg-gray-50 text-gray-500 transition-all active:scale-90 dark:border-white/5 dark:bg-zinc-800/50 dark:text-zinc-400"
                            >
                                <X className="h-4 w-4" />
                            </button>
                        </div>

                        <div className="min-h-0 max-h-[min(42dvh,14rem)] overflow-y-auto overflow-x-hidden bg-gray-50/30 px-3 py-2 dark:bg-[#0e0e12]/30 sm:max-h-[60vh] sm:min-h-[300px] sm:flex-1 sm:overflow-x-auto sm:p-8 sm:py-6">
                            <motion.div
                                initial="hidden"
                                animate="visible"
                                variants={{
                                    hidden: { opacity: 0 },
                                    visible: { opacity: 1, transition: { staggerChildren: 0.04 } }
                                }}
                                className="flex flex-col gap-2 pb-1 sm:flex-row sm:min-w-max sm:gap-4 sm:pb-2"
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

                                    return (
                                        <motion.div
                                            key={idx}
                                            variants={{
                                                hidden: { opacity: 0, y: 8 },
                                                visible: { opacity: 1, y: 0 }
                                            }}
                                            className="group w-full cursor-pointer sm:w-40"
                                            onClick={() => handleFileClick({ ...file, url: previewUrl })}
                                        >
                                            <div className="relative flex items-center gap-2.5 overflow-hidden rounded-xl border border-gray-100 bg-white p-2 transition-colors active:bg-gray-50 dark:border-white/5 dark:bg-[#1a1a24] dark:active:bg-zinc-800/80 sm:block sm:rounded-2xl sm:p-0 sm:hover:border-blue-500/40 sm:hover:shadow-[0_12px_24px_rgba(0,0,0,0.08)] dark:sm:hover:shadow-[0_12px_24px_rgba(0,0,0,0.3)]">

                                                {file.url && !isDownloadAble && (
                                                    <button
                                                        type="button"
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            if (onDownload) onDownload(file.key);
                                                        }}
                                                        className="absolute left-1.5 top-1.5 z-20 rounded-md border border-gray-100 bg-white/90 p-1 text-gray-500 dark:border-white/5 dark:bg-zinc-900/90 sm:left-2 sm:top-2 sm:rounded-lg sm:p-1.5"
                                                        title="Download file"
                                                    >
                                                        <DownloadCloud className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
                                                    </button>
                                                )}

                                                <div className="absolute right-1.5 top-1.5 z-20 hidden rounded-lg border border-gray-100 bg-white/90 p-1 dark:border-white/5 dark:bg-zinc-900/90 sm:block sm:right-2 sm:top-2 sm:p-1.5">
                                                    <FileIcon type={file.type} name={fileName} className="h-3.5 w-3.5" />
                                                </div>

                                                <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-gray-50 dark:bg-zinc-900/40 sm:h-36 sm:w-full sm:rounded-none">
                                                    {fileIsImage ? (
                                                        <img src={previewUrl} alt={fileName} className="h-full w-full object-cover" />
                                                    ) : fileIsVideo ? (
                                                        <VideoThumbnail
                                                            src={previewUrl}
                                                            alt={fileName}
                                                            onCapture={(dataUrl) => recordPoster(file, dataUrl)}
                                                        />
                                                    ) : (
                                                        <div className="flex h-full w-full items-center justify-center">
                                                            <FileIcon type={file.type} name={fileName} className="h-5 w-5" />
                                                        </div>
                                                    )}
                                                    {isPreviewable && (
                                                        <div className="absolute inset-0 hidden items-center justify-center bg-black/10 sm:group-hover:flex">
                                                            <span className="rounded-md border border-blue-100 bg-white/95 px-2 py-0.5 text-[10px] font-bold text-[#2e3d8e] dark:border-white/5 dark:bg-zinc-900/95 dark:text-blue-400">
                                                                Preview
                                                            </span>
                                                        </div>
                                                    )}
                                                </div>

                                                <div className="min-w-0 flex-1 text-left sm:p-3 sm:text-center">
                                                    <h3 className="truncate text-[11px] font-semibold text-gray-800 dark:text-zinc-200 sm:text-[12px] sm:font-bold">
                                                        {fileName}
                                                    </h3>
                                                    <span className="text-[10px] text-gray-400 dark:text-zinc-500">
                                                        {file.size ? formatBytes(file.size) : '---'}
                                                        {isPreviewable ? (
                                                            <span className="ml-1.5 text-[#2e3d8e] dark:text-blue-400 sm:hidden">· Tap to preview</span>
                                                        ) : null}
                                                    </span>
                                                </div>

                                                {isPreviewable && (
                                                    <div className="shrink-0 pr-0.5 sm:hidden">
                                                        <FileIcon type={file.type} name={fileName} className="h-4 w-4" />
                                                    </div>
                                                )}
                                            </div>
                                        </motion.div>
                                    );
                                })}
                            </motion.div>
                        </div>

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
                            <div className="flex gap-2">
                                {onDownload && (
                                    <button
                                        type="button"
                                        onClick={handleDownloadClick}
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
                                                <span className="truncate">{isDownloadAble ? 'Restricted' : 'Download'}</span>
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
                                    <div className="flex items-center h-12 pointer-events-auto drop-shadow-[0_4px_12px_rgba(255,255,255,0.8)] dark:drop-shadow-[0_4px_12px_rgba(0,0,0,0.9)]">
                                        <img src={logoBright} alt="Logo" className="h-[28px] lg:h-[32px] w-auto object-contain dark:hidden" />
                                        <img src={logoDark} alt="Logo" className="h-[28px] lg:h-[32px] w-auto object-contain hidden dark:block" />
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