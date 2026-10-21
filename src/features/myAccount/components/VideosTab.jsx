import {
    useState,
    useRef,
    useEffect,
    lazy,
    Suspense,
} from 'react';
import {
    Search,
    Trash2,
    HardDrive,
    Calendar,
    Video,
    Film,
    Eye,
    Copy,
    Clock,
    AlertCircle,
    Check
} from 'lucide-react';
// eslint-disable-next-line no-unused-vars
import { motion, AnimatePresence } from 'framer-motion';
import {
    useAllVideosQuery,
    useDeleteVideoMutation
} from '../api/myVideos';
import { SbcIconButton } from '../../../shared/components/sbc';

const PreviewModal = lazy(() =>
    import('../../../shared/components/PreviewModal').then((m) => ({
        default: m.default ?? m.PreviewModal,
    }))
);
import {
    BASE_URL,
    home_url
} from '../../../app/constant';

const isHlsSource = (url) => {
    if (!url) return false;
    const s = String(url);
    if (s.includes('.m3u8')) return true;
    try {
        const parsed = new URL(s, typeof window !== 'undefined' ? window.location.origin : 'http://localhost');
        const key = parsed.searchParams.get('key') || '';
        return key.includes('.m3u8');
    } catch {
        return false;
    }
};

const VideoMidThumbnail = ({ src, alt }) => {
    const videoRef = useRef(null);
    const canvasRef = useRef(null);
    const [thumbnail, setThumbnail] = useState(null);
    const [failed, setFailed] = useState(false);

    useEffect(() => {
        if (!src) return;
        if (isHlsSource(src)) {
            // eslint-disable-next-line react-hooks/set-state-in-effect
            setFailed(true);
            return;
        }

        setThumbnail(null);
        setFailed(false);

        const video = videoRef.current;
        const canvas = canvasRef.current;
        if (!video || !canvas) return;

        const capture = () => {
            try {
                const ctx = canvas.getContext('2d');
                canvas.width = video.videoWidth || 320;
                canvas.height = video.videoHeight || 180;
                ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
                setThumbnail(canvas.toDataURL('image/jpeg', 0.8));
            } catch {
                setFailed(true);
            }
        };

        const handleLoadedMetadata = () => {
            try {
                const d = Number(video.duration);
                const t = Number.isFinite(d) && d > 0 ? Math.min(d * 0.5, Math.max(d - 0.2, 0.2)) : 0.2;
                video.currentTime = t;
            } catch {
                capture();
            }
        };

        const handleSeeked = () => capture();
        const handleError = () => setFailed(true);

        video.addEventListener('loadedmetadata', handleLoadedMetadata);
        video.addEventListener('seeked', handleSeeked);
        video.addEventListener('error', handleError);

        return () => {
            video.removeEventListener('loadedmetadata', handleLoadedMetadata);
            video.removeEventListener('seeked', handleSeeked);
            video.removeEventListener('error', handleError);
        };
    }, [src]);

    if (thumbnail) {
        return <img src={thumbnail} alt={alt} className="w-full h-full object-cover" />;
    }

    if (failed) {
        return <Video className="w-6 h-6 text-[#2e3d8e] dark:text-blue-400" strokeWidth={2} />;
    }

    return (
        <>
            <video
                ref={videoRef}
                src={src}
                muted
                playsInline
                preload="metadata"
                crossOrigin="anonymous"
                style={{ display: 'none' }}
            />
            <canvas ref={canvasRef} style={{ display: 'none' }} />
            <div className="w-4 h-4 border-2 border-[#2e3d8e]/30 border-t-[#2b3a8c] rounded-full animate-spin" />
        </>
    );
};

const ThumbnailImage = ({ src, alt, fallback }) => {
    const [failed, setFailed] = useState(false);

    if (failed) return fallback;

    return (
        <img
            src={src}
            alt={alt}
            className="w-full h-full object-cover"
            onError={() => setFailed(true)}
        />
    );
};



const VideosTab = () => {
    const [selectedVideoIndex, setSelectedVideoIndex] = useState(null);
    // eslint-disable-next-line no-unused-vars
    const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
    const [itemToDelete, setItemToDelete] = useState(null);
    const [copiedLinkId, setCopiedLinkId] = useState(null);
    const [searchQuery, setSearchQuery] = useState('');
    const [appliedSearch, setAppliedSearch] = useState('');
    const [page, setPage] = useState(1);
    const [limit, setLimit] = useState(10);
    const [isPolling, setIsPolling] = useState(false);
    const { data: videosData, isLoading } = useAllVideosQuery({
        search: appliedSearch,
        page,
        limit
    }, {
        pollingInterval: isPolling ? 3000 : 0
    });
    const [deleteVideo, { isLoading: isDeleting }] = useDeleteVideoMutation();

    useEffect(() => {
        const stillEncoding = (f) =>
            !f?.transcodeFailed &&
            !f?.hlsReady &&
            !f?.qualities?.some((q) => q.label === 'HLS_Master') &&
            f?.transcoding !== false &&
            f?.transcodeProgress !== 100 &&
            f?.transcodeProgress != null;
        const hasTranscoding = (videosData?.data || []).some(
            (v) => !v.files || v.files.length === 0 || v.files.some(stillEncoding)
        );
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setIsPolling(hasTranscoding);
    }, [videosData?.data]);

    useEffect(() => {
        const timer = setTimeout(() => {
            setAppliedSearch(searchQuery);
            setPage(1);
        }, 500);
        return () => clearTimeout(timer);
    }, [searchQuery]);

    const formatBytes = (bytes, decimals = 2) => {
        if (!bytes || bytes === 0) return '0 Bytes';
        const k = 1024;
        const dm = decimals < 0 ? 0 : decimals;
        const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
    };

    const handleDeleteClick = (id) => {
        setItemToDelete(id);
        setIsDeleteModalOpen(true);
    };

    // eslint-disable-next-line no-unused-vars
    const handleCopyLink = (shortId, message) => {
        if (!shortId || typeof window === 'undefined') return;
        const link = `${window.location.origin}/${shortId}`;
        navigator.clipboard.writeText(link)
            .then(() => {
                setCopiedLinkId(shortId);
                setTimeout(() => setCopiedLinkId(null), 3000);
            })
            .catch((err) => console.error('Failed to copy video link:', err));
    };

    const getExpireInLabel = (video) => {
        const value = video?.expireIn || video?.expiresIn || video?.expire || '7d';
        return String(value);
    };

    const buildStreamUrl = (shortId, key) => {
        if (!shortId || !key) return '';
        return `${BASE_URL}${home_url}/stream/${shortId}?key=${key}`;
    };

    const [optimisticallyDeletedIds, setOptimisticallyDeletedIds] = useState(new Set());

    const handleConfirmDelete = () => {
        if (!itemToDelete) return;
        const idToDelete = itemToDelete;

        setIsDeleteModalOpen(false);
        setItemToDelete(null);
        setOptimisticallyDeletedIds(prev => new Set(prev).add(idToDelete));

        deleteVideo(idToDelete).unwrap().catch(err => {
            console.error('Failed to delete video:', err);
            setOptimisticallyDeletedIds(prev => {
                const next = new Set(prev);
                next.delete(idToDelete);
                return next;
            });
        });
    };

    const rawVideos = videosData?.data || [];
    const totalVideosCount = videosData?.totalVideos || 0;
    const totalPages = Math.ceil(totalVideosCount / limit) || 1;

    const displayVideos = rawVideos
        .filter(v => !optimisticallyDeletedIds.has(v._id) && v.status !== 'deleted' && v.transferDetails?.status !== 'deleted')
        .map((v) => {
            const file = v.files && v.files[0];
            const shortId = v.shortId || v._id;
            const hlsMaster = file?.qualities?.find((q) => q.label === 'HLS_Master');
            const activeKey = hlsMaster?.key || file?.key;
            const sourceUrl = file?.streamUrl || buildStreamUrl(shortId, activeKey);
            const isTranscoding = !file?.transcodeFailed
                && !file?.hlsReady
                && !file?.qualities?.some((q) => q.label === 'HLS_Master')
                && file?.transcoding !== false
                && file?.transcodeProgress != null
                && file?.transcodeProgress !== 100
                && v.status !== 'destroyed'
                && v.status !== 'deleted'
                && v.status !== 'expired';
            const avgProgress = file?.transcodeProgress || 0;
            return {
                ...v,
                id: v._id,
                shortId,
                title: shortId || file?.name || v._id,
                originalName: file?.name,
                src: sourceUrl,
                originalSrc: buildStreamUrl(shortId, file?.key),
                qualities: (file?.qualities || []).map((q) => ({
                    ...q,
                    url: q.url || buildStreamUrl(shortId, q.key)
                })),
                resolution: file?.resolution || null,
                duration: file?.duration ? `${Math.floor(file.duration / 60)}:${Math.floor(file.duration % 60).toString().padStart(2, '0')}` : '0:00',
                size: formatBytes(v.totalSize),
                date: new Date(v.createdAt).toLocaleDateString(),
                thumbnail: file?.thumbnailUrl || (file?.thumbnailKey ? `${BASE_URL}${home_url}/stream-image/${v._id}?key=${file.thumbnailKey}&w=240` : null),
                isTranscoding,
                avgProgress,
                allFiles: v.files || []
            };
        });

    return (
        <div className="w-full flex flex-col gap-8 animate-in fade-in slide-in-from-bottom-4 duration-500 ease-out">
            {/* Header Section */}
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900 dark:text-white tracking-tight">My Videos</h1>
                    <p className="text-[14px] text-gray-500 dark:text-zinc-400 mt-1">Manage and preview your recorded videos securely.</p>
                </div>

                <div className="relative w-full md:w-[360px] group">
                    <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                        <Search className="h-[18px] w-[18px] text-gray-400 dark:text-zinc-500 group-focus-within:text-[#2e3d8e] dark:group-focus-within:text-blue-400 transition-colors" />
                    </div>
                    <input
                        type="text"
                        placeholder="Search videos..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="w-full pl-11 pr-4 py-3 bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-700 rounded-2xl text-[14px] text-gray-800 dark:text-zinc-200 outline-none focus:bg-white dark:focus:bg-zinc-800 focus:border-[#2e3d8e] dark:focus:border-blue-500 focus:ring-4 focus:ring-[#2e3d8e]/10 dark:focus:ring-blue-500/10 transition-all shadow-sm placeholder:text-gray-400 dark:placeholder:text-zinc-500 font-medium"
                    />
                </div>
            </div>

            {/* Cards Container */}
            <div className="grid grid-cols-1 gap-4">
                {isLoading ? (
                    <div className="flex flex-col items-center justify-center p-20 bg-white dark:bg-zinc-900 rounded-3xl border border-dashed border-gray-200 dark:border-zinc-800 gap-4">
                        <div className="w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full animate-spin" />
                        <p className="text-gray-500 dark:text-zinc-400 font-bold">Loading your videos...</p>
                    </div>
                ) : displayVideos.length === 0 ? (
                    <div className="flex flex-col items-center justify-center p-20 bg-white dark:bg-zinc-900 rounded-3xl border border-dashed border-gray-200 dark:border-zinc-800 gap-4 text-center">
                        <div className="w-20 h-20 rounded-full bg-gray-50 dark:bg-zinc-800 flex items-center justify-center">
                            <Video className="w-10 h-10 text-gray-300 dark:text-zinc-600" />
                        </div>
                        <div>
                            <h3 className="text-xl font-black text-gray-900 dark:text-white">No videos found</h3>
                            <p className="text-gray-500 dark:text-zinc-400 font-medium mt-1">Start by recording your first video!</p>
                        </div>
                    </div>
                ) : displayVideos.map((video, idx) => (
                    <div
                        key={idx}
                        className={`group bg-white dark:bg-zinc-900 border border-gray-100/80 dark:border-zinc-800 rounded-2xl p-2 shadow-sm hover:shadow-md hover:shadow-[#2e3d8e]/5 dark:hover:shadow-blue-900/10 transition-all duration-300 relative flex flex-col md:flex-row items-start md:items-center justify-between gap-4 ${itemToDelete === video.id ? 'z-50' : 'z-10 hover:z-20'}`}
                    >
                        <div className="absolute inset-0 rounded-2xl bg-gradient-to-r from-[#2b3a8c]/[0.02] dark:from-blue-400/[0.05] to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none" />
                        <div className="flex items-center gap-4 w-full md:w-auto z-10">
                            {/* Thumbnail */}
                            <div className="w-14 h-9 rounded-lg overflow-hidden bg-gradient-to-br from-blue-50 dark:from-blue-900/20 to-[#2b3a8c]/10 dark:to-blue-800/10 flex items-center justify-center flex-shrink-0 border border-gray-100 dark:border-zinc-800">
                                {video.thumbnail ? (
                                    <ThumbnailImage 
                                        src={video.thumbnail} 
                                        alt="" 
                                        fallback={<VideoMidThumbnail src={video.originalSrc} alt={video.title} />} 
                                    />
                                ) : (
                                    <VideoMidThumbnail src={video.originalSrc} alt={video.title} />
                                )}
                            </div>
                            <div className="flex flex-col gap-1 flex-1 min-w-0">
                                <div className="flex items-center gap-2">
                                    <h3 className="text-[14px] sm:text-[15px] font-black text-gray-900 dark:text-white truncate tracking-tight max-w-[200px] sm:max-w-[300px]">{video.title}</h3>
                                    {video.isTranscoding ? (
                                        <div className="flex items-center gap-2">
                                            <span className="text-[9px] uppercase font-black tracking-widest text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-500/10 px-1.5 py-0.5 rounded border border-indigo-100 dark:border-indigo-500/20 hidden sm:inline-block">Transcoding</span>
                                            <div className="relative w-8 h-8 flex items-center justify-center shrink-0 hidden sm:flex">
                                                {video.avgProgress > 0 ? (
                                                    <>
                                                        <svg className="w-full h-full transform -rotate-90" viewBox="0 0 36 36">
                                                            <circle cx="18" cy="18" r="16" fill="none" className="stroke-indigo-100 dark:stroke-zinc-800/50" strokeWidth="3" />
                                                            <circle
                                                                cx="18" cy="18" r="16" fill="none"
                                                                className="stroke-indigo-500 transition-all duration-500 ease-out"
                                                                strokeWidth="3"
                                                                strokeDasharray="100.53"
                                                                strokeDashoffset={100.53 - (video.avgProgress / 100) * 100.53}
                                                                strokeLinecap="round"
                                                            />
                                                        </svg>
                                                        <div className="absolute inset-0 flex items-center justify-center">
                                                            <span className="text-[9px] font-bold text-indigo-600 dark:text-indigo-400 leading-none">{Math.round(video.avgProgress)}%</span>
                                                        </div>
                                                    </>
                                                ) : (
                                                    <>
                                                        <svg className="w-full h-full transform -rotate-90 animate-spin" viewBox="0 0 36 36">
                                                            <circle cx="18" cy="18" r="16" fill="none" className="stroke-indigo-100 dark:stroke-zinc-800/50" strokeWidth="3" />
                                                            <circle
                                                                cx="18" cy="18" r="16" fill="none"
                                                                className="stroke-indigo-400"
                                                                strokeWidth="3"
                                                                strokeDasharray="100.53"
                                                                strokeDashoffset={75}
                                                                strokeLinecap="round"
                                                            />
                                                        </svg>
                                                        <div className="absolute inset-0 flex items-center justify-center">
                                                            <span className="text-[7px] font-bold text-indigo-500 dark:text-indigo-400 leading-none text-center">Wait</span>
                                                        </div>
                                                    </>
                                                )}
                                            </div>
                                        </div>
                                    ) : video.status === 'destroyed' ? (
                                        <span className="text-[9px] uppercase font-black tracking-widest text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-500/10 px-1.5 py-0.5 rounded border border-red-100 dark:border-red-500/20 hidden sm:inline-block">Destroyed</span>
                                    ) : (
                                        <span className="text-[9px] uppercase font-black tracking-widest text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-500/10 px-1.5 py-0.5 rounded border border-emerald-100 dark:border-emerald-500/20 hidden sm:inline-block">Active</span>
                                    )}
                                </div>
                                <div className="flex flex-wrap items-center gap-x-2 text-[12px] font-bold text-gray-500 dark:text-zinc-400">
                                    <span className="text-indigo-600 dark:text-blue-400">MP4 File</span>
                                    <span className="text-gray-300 dark:text-zinc-700 hidden sm:inline">•</span>
                                    <div className="flex items-center gap-1.5 text-gray-600 dark:text-zinc-400">
                                        <HardDrive className="w-3 h-3 text-gray-400" />
                                        <span>{video.size}</span>
                                    </div>
                                </div>
                            </div>
                        </div>
                        {video.message && (
                            <div className="w-full md:absolute md:left-1/2 md:top-1/2 md:-translate-x-1/2 md:-translate-y-1/2 md:w-auto flex justify-center z-10 pointer-events-none mt-2 md:mt-0">
                                <div className="inline-flex items-center gap-2 rounded-full border border-gray-100 dark:border-zinc-800 bg-gray-50/90 dark:bg-zinc-900/75 px-3 py-1.5 max-w-[300px] shadow-sm">
                                    <p className="text-[12px] text-gray-700 dark:text-zinc-200 italic font-medium truncate">
                                        {video.message}
                                    </p>
                                </div>
                            </div>
                        )}

                        <div className="flex flex-col md:flex-row items-center gap-4 w-full md:w-auto z-10 pt-3 md:pt-0 border-t md:border-t-0 border-gray-100 dark:border-zinc-800">
                            <div className="flex flex-wrap items-center gap-2 text-[11px] sm:text-[12px] font-bold w-full md:w-auto justify-between md:justify-end">

                                <div className="flex items-center gap-1.5 text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-500/10 px-2 py-1 rounded-md border border-indigo-100/50 dark:border-indigo-500/20" title="Duration">
                                    <Clock className="w-3.5 h-3.5" />
                                    <span>{video.duration}</span>
                                </div>

                                <div className="flex items-center gap-1.5 text-gray-700 dark:text-zinc-300 bg-gray-50 dark:bg-zinc-800/50 px-2 py-1 rounded-md border border-gray-100/50 dark:border-zinc-800/50" title="Expire In">
                                    <Clock className="w-3.5 h-3.5 text-[#2e3d8e] dark:text-blue-400" />
                                    <span>{getExpireInLabel(video)}</span>
                                </div>

                                <div className="flex items-center gap-1.5 text-gray-500 dark:text-zinc-400 bg-gray-50 dark:bg-zinc-800/50 px-2 py-1 rounded-md border border-gray-100/50 dark:border-zinc-800/50" title="Generated">
                                    <Calendar className="w-3.5 h-3.5" />
                                    <span>{video.date}</span>
                                </div>
                            </div>

                            <div className="hidden md:block w-px h-6 bg-gray-200 dark:bg-zinc-800"></div>

                            <div className="flex items-center justify-end gap-1.5 w-full md:w-auto">
                                <button
                                    onClick={() => setSelectedVideoIndex(idx)}
                                    className="w-8 h-8 flex items-center justify-center text-gray-400 hover:text-[#2e3d8e] dark:text-zinc-500 dark:hover:text-blue-400 hover:bg-blue-50 dark:hover:bg-[var(--sbc-primary-700)]/10 rounded-lg transition-colors"
                                    title="Preview"
                                >
                                    <Eye className="w-[16px] h-[16px]" strokeWidth={2} />
                                </button>
                                {copiedLinkId === video.title ? (
                                    <span className="h-11 px-2 flex items-center justify-center text-emerald-600 text-[11px] font-bold uppercase tracking-wide">
                                        Copied
                                    </span>
                                ) : (
                                    <SbcIconButton
                                        plain
                                        name="copy"
                                        size="sm"
                                        ariaLabel="Copy link"
                                        onClick={() => handleCopyLink(video.title, video.message || video.transferDetails?.message)}
                                    />
                                )}
                                <div className="relative z-20">
                                    <button
                                        onClick={() => handleDeleteClick(video.id)}
                                        className="w-8 h-8 flex items-center justify-center text-gray-400 hover:text-red-600 dark:text-zinc-500 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-500/10 rounded-lg transition-colors"
                                        title="Delete Video"
                                    >
                                        <Trash2 className="w-[16px] h-[16px]" strokeWidth={2} />
                                    </button>

                                    <AnimatePresence>
                                        {itemToDelete === video.id && (
                                            <motion.div
                                                initial={{ opacity: 0, y: 5, scale: 0.95 }}
                                                animate={{ opacity: 1, y: 0, scale: 1 }}
                                                exit={{ opacity: 0, y: 5, scale: 0.95 }}
                                                className="absolute bottom-full right-[-8px] mb-3 w-[220px] bg-white dark:bg-zinc-800 rounded-lg shadow-[0_6px_16px_0_rgba(0,0,0,0.08),0_3px_6px_-4px_rgba(0,0,0,0.12),0_9px_28px_8px_rgba(0,0,0,0.05)] p-4 z-[100]"
                                            >
                                                <div className="absolute -bottom-[5px] right-[18px] w-[10px] h-[10px] bg-white dark:bg-zinc-800 rotate-45 shadow-[3px_3px_7px_rgba(0,0,0,0.03)] z-[-1]" />
                                                <div className="flex items-start gap-2.5 mb-4">
                                                    <AlertCircle className="w-[18px] h-[18px] text-[#faad14] flex-shrink-0 fill-[#faad14]" stroke="white" strokeWidth={2} />
                                                    <div className="flex flex-col gap-1 pt-[1px]">
                                                        <p className="text-[14px] font-semibold text-gray-900 dark:text-white leading-none">Delete the video</p>
                                                        <p className="text-[14px] text-gray-600 dark:text-zinc-400">Are you sure?</p>
                                                    </div>
                                                </div>
                                                <div className="flex justify-end gap-2">
                                                    <button
                                                        onClick={(e) => { e.stopPropagation(); setItemToDelete(null); }}
                                                        className="px-3 py-1 bg-white dark:bg-zinc-800 border border-gray-300 dark:border-zinc-600 text-gray-700 dark:text-zinc-300 text-[14px] rounded-md hover:border-blue-500 hover:text-blue-500 transition-colors"
                                                    >
                                                        No
                                                    </button>
                                                    <button
                                                        onClick={(e) => { e.stopPropagation(); handleConfirmDelete(); }}
                                                        disabled={isDeleting}
                                                        className="px-3 py-1 bg-[#ff4d4f] hover:bg-[#ff7875] text-white text-[14px] rounded-md transition-colors flex justify-center items-center disabled:opacity-50"
                                                    >
                                                        {isDeleting ? <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : 'Yes'}
                                                    </button>
                                                </div>
                                            </motion.div>
                                        )}
                                    </AnimatePresence>
                                </div>
                            </div>
                        </div>
                    </div>
                ))}
            </div>

            {/* Premium Pagination & Limit Selector */}
            {totalVideosCount > 0 && (
                <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mt-6 p-4 bg-gray-50/50 dark:bg-zinc-900/30 rounded-3xl border border-gray-100 dark:border-zinc-800/50">
                    <div className="flex items-center gap-4">
                        <span className="text-[13px] font-medium text-gray-500 dark:text-zinc-400">
                            Showing <strong className="text-gray-900 dark:text-white">{(page - 1) * limit + 1}-{Math.min(page * limit, totalVideosCount)}</strong> of <strong className="text-gray-900 dark:text-white">{totalVideosCount}</strong> videos
                        </span>
                        <div className="hidden sm:block h-4 w-px bg-gray-200 dark:bg-zinc-800"></div>
                        <div className="flex items-center gap-2">
                            <span className="text-[11px] uppercase tracking-wider font-bold text-gray-400 dark:text-zinc-500">Per page:</span>
                            <select
                                value={limit}
                                onChange={(e) => {
                                    setLimit(Number(e.target.value));
                                    setPage(1);
                                }}
                                className="bg-white dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 rounded-lg px-2 py-1 text-[12px] font-bold text-gray-700 dark:text-zinc-300 outline-none focus:ring-2 focus:ring-blue-500/20"
                            >
                                <option value={3}>3</option>
                                <option value={5}>5</option>
                                <option value={10}>10</option>
                                <option value={20}>20</option>
                                <option value={50}>50</option>
                            </select>
                        </div>
                    </div>

                    {totalPages > 1 && (
                        <div className="flex items-center gap-2 bg-white dark:bg-zinc-900 p-1 rounded-2xl shadow-sm border border-gray-100 dark:border-zinc-800">
                            <button
                                onClick={() => setPage(prev => Math.max(prev - 1, 1))}
                                disabled={page === 1}
                                className={`px-4 py-2 text-[13px] font-semibold rounded-xl transition-all ${page === 1 ? 'text-gray-300 dark:text-zinc-700 cursor-not-allowed' : 'text-gray-700 dark:text-zinc-300 hover:bg-gray-50 dark:hover:bg-zinc-800 active:scale-95'}`}
                            >
                                Prev
                            </button>
                            <div className="flex items-center gap-1">
                                {(() => {
                                    const getPageNumbers = (currentPage, totalPages) => {
                                        if (totalPages <= 7) return [...Array(totalPages)].map((_, i) => i + 1);
                                        if (currentPage <= 4) return [1, 2, 3, 4, 5, '...', totalPages];
                                        if (currentPage >= totalPages - 3) return [1, '...', totalPages - 4, totalPages - 3, totalPages - 2, totalPages - 1, totalPages];
                                        return [1, '...', currentPage - 1, currentPage, currentPage + 1, '...', totalPages];
                                    };
                                    return getPageNumbers(page, totalPages).map((p, i) => (
                                        p === '...' ? (
                                            <span key={`dots-${i}`} className="w-9 h-9 flex items-center justify-center text-[13px] font-bold text-gray-400 dark:text-zinc-500">...</span>
                                        ) : (
                                            <button
                                                key={p}
                                                onClick={() => setPage(p)}
                                                className={`w-9 h-9 flex items-center justify-center text-[13px] font-bold rounded-xl transition-all ${page === p ? 'text-white bg-[var(--sbc-primary-600)] dark:bg-[var(--sbc-primary-600)] shadow-md shadow-[#2e3d8e]/20 dark:shadow-blue-900/20' : 'text-gray-700 dark:text-zinc-300 hover:bg-gray-50 dark:hover:bg-zinc-800'}`}
                                            >
                                                {p}
                                            </button>
                                        )
                                    ));
                                })()}
                            </div>
                            <button
                                onClick={() => setPage(prev => Math.min(prev + 1, totalPages))}
                                disabled={page === totalPages}
                                className={`px-4 py-2 text-[13px] font-semibold rounded-xl transition-all ${page === totalPages ? 'text-gray-300 dark:text-zinc-700 cursor-not-allowed' : 'text-gray-700 dark:text-zinc-300 hover:bg-gray-50 dark:hover:bg-zinc-800 active:scale-95'}`}
                            >
                                Next
                            </button>
                        </div>
                    )}
                </div>
            )}

            {selectedVideoIndex !== null && (() => {
                const video = displayVideos[selectedVideoIndex];
                const files = video.allFiles.map(file => {
                    const displayName = file.name || video.title || 'video';
                    const fileName = displayName.includes('.') ? displayName : `${displayName}.mp4`;
                    const hlsMaster = file.qualities?.find(q => q.label === 'HLS_Master');
                    const activeKey = hlsMaster?.key || file.key;
                    const srcUrl = file.streamUrl || buildStreamUrl(video.shortId || video.id, activeKey);
                    
                    return {
                        ...file,
                        name: fileName,
                        type: file.mimeType || 'video/mp4',
                        size: file.size || 0,
                        url: srcUrl,
                        key: file.key || file.objectKey,
                        objectKey: file.objectKey || file.key,
                        qualities: (file.qualities || []).map(q => ({
                            ...q,
                            url: q.url || buildStreamUrl(video.shortId || video.id, q.key)
                        })),
                        resolution: file.resolution,
                        _originalSrc: srcUrl
                    };
                });

                return (
                    <Suspense fallback={null}>
                        <PreviewModal
                            isOpen={true}
                            onClose={() => setSelectedVideoIndex(null)}
                            files={files}
                            transferId={video.shortId || video.id}
                            isDownloadAble={false} // The owner can always download their own files
                            password={video.password}
                            isDriveTransfer={video.importedFrom === 'Google Drive'}
                            status={video?.status}
                        />
                    </Suspense>
                );
            })()}



        </div>
    );
};

export default VideosTab;
