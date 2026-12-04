/* eslint-disable */
import {
    useState,
    useRef,
    useEffect,
    useCallback
} from 'react';
import { useSelector } from 'react-redux';
import {
    Play,
    Pause,
    Volume2,
    VolumeX,
    Maximize,
    Minimize,
    Settings,
    ChevronLeft,
    ChevronRight,
    Check,
    SkipBack,
    X,
    Gauge,
    Layers
} from 'lucide-react';
import {
    motion,
    AnimatePresence
} from 'framer-motion';
import Hls from 'hls.js';
import {
    selectCurrentToken
} from '../../store/authSlice';
import {
    isHlsSource,
    getProgressiveMovPlaybackBlockReason,
    messageForVideoElementError,
    isMovUnsupportedError,
    MOV_UNSUPPORTED_UI,
} from '../utils/videoPlaybackSupport';
import { applyTrustedStreamXhrAuth } from '../utils/isTrustedStreamRequestUrl';
import { logBlockedUrl, resolveMediaPlaybackUrl } from '../utils/safeUrlPolicy';
import {
    classifyTransferAccessMessage,
    shouldReopenTransferPasswordPrompt,
} from '../utils/transferAccessSession';

const playbackTimeCache = new Map();

const resolvePlaybackCacheKey = (playbackCacheKey, src) => playbackCacheKey || src;

const readCachedPlaybackState = (playbackCacheKey, src) => {
    const key = resolvePlaybackCacheKey(playbackCacheKey, src);
    if (!key) return { time: -1, playing: true };
    const saved = playbackTimeCache.get(key);
    if (typeof saved === 'number') {
        return { time: saved >= 0 ? saved : -1, playing: true };
    }
    if (saved && typeof saved === 'object' && Number.isFinite(saved.time)) {
        return { time: saved.time, playing: saved.playing !== false };
    }
    return { time: -1, playing: true };
};

const writeCachedPlaybackState = (cacheKey, time, playing) => {
    if (!cacheKey || !Number.isFinite(time) || time < 0) return;
    playbackTimeCache.set(cacheKey, { time, playing: !!playing });
};


const beginPlaybackAfterResume = (video, shouldPlay, onSettled) => {
    if (!video) return;
    let settled = false;
    const finish = () => {
        if (settled) return;
        settled = true;
        onSettled?.();
        if (shouldPlay) {
            const promise = video.play();
            if (promise?.catch) promise.catch(() => { });
        } else {
            try { video.pause(); } catch { /* ignore */ }
        }
    };
    try { video.pause(); } catch { /* ignore */ }

    const whenBuffered = () => {
        if (video.readyState >= HTMLMediaElement.HAVE_FUTURE_DATA) {
            finish();
            return;
        }
        video.addEventListener('canplay', finish, { once: true });
    };
    video.addEventListener('seeked', whenBuffered, { once: true });
    if (video.readyState >= HTMLMediaElement.HAVE_METADATA) {
        whenBuffered();
    } else {
        video.addEventListener('loadedmetadata', whenBuffered, { once: true });
    }
    window.setTimeout(finish, 4000);
};

const makeHlsConfig = (xhrSetup, startPosition = -1) => ({
    startLevel: 0,
    capLevelToPlayerSize: false,
    enableWorker: true,
    startFragPrefetch: true,
    startPosition,
    maxBufferLength: 60,
    maxMaxBufferLength: 600,
    abrEwmaDefaultEstimate: 500000,
    abrFastSwitch: true,

    xhrSetup,
});

const COMPACT_CONTROLS_QUERY = '(max-width: 767px), (max-height: 520px)';

const useCompactControls = () => {
    const [compact, setCompact] = useState(() =>
        typeof window !== 'undefined' && window.matchMedia(COMPACT_CONTROLS_QUERY).matches
    );
    useEffect(() => {
        const mq = window.matchMedia(COMPACT_CONTROLS_QUERY);
        const onChange = () => setCompact(mq.matches);
        onChange();
        mq.addEventListener('change', onChange);
        return () => mq.removeEventListener('change', onChange);
    }, []);
    return compact;
};

const usePortrait = () => {
    const [portrait, setPortrait] = useState(() =>
        typeof window !== 'undefined' ? window.matchMedia('(orientation: portrait)').matches : true
    );
    useEffect(() => {
        if (typeof window === 'undefined') return;
        const mq = window.matchMedia('(orientation: portrait)');
        const onChange = () => setPortrait(mq.matches);
        onChange();
        mq.addEventListener('change', onChange);
        return () => mq.removeEventListener('change', onChange);
    }, []);
    return portrait;
};

const getFullscreenElement = () =>
    document.fullscreenElement ?? document.webkitFullscreenElement ?? null;

const isNativeVideoFullscreen = (video) =>
    Boolean(video?.webkitDisplayingFullscreen);

const requestElementFullscreen = (el) => {
    if (!el) return Promise.reject(new Error('No element'));
    const method =
        el.requestFullscreen ??
        el.webkitRequestFullscreen ??
        el.webkitRequestFullScreen ??
        el.mozRequestFullScreen ??
        el.msRequestFullscreen;
    if (method) return method.call(el);
    return Promise.reject(new Error('Fullscreen API unavailable'));
};

const exitDocumentFullscreen = () => {
    const method =
        document.exitFullscreen ??
        document.webkitExitFullscreen ??
        document.mozCancelFullScreen ??
        document.msExitFullscreen;
    if (method && getFullscreenElement()) return method.call(document);
    return Promise.resolve();
};

const YT_MENU_SHELL =
    'overflow-hidden rounded-2xl bg-[#282828]/95 shadow-[0_8px_32px_rgba(0,0,0,0.55)] backdrop-blur-md';

const YtSettingsOption = ({ selected, label, onClick, dense }) => (
    <button
        type="button"
        onClick={onClick}
        className={`flex w-full items-center text-left transition-colors hover:bg-white/10 active:bg-white/10 ${dense ? 'gap-2 px-2.5 py-1.5' : 'gap-4 px-4 py-3.5'}`}
    >
        <span className={`flex shrink-0 items-center justify-center ${dense ? 'h-4 w-4' : 'h-6 w-6'}`}>
            {selected ? <Check className={dense ? 'h-3.5 w-3.5 text-white' : 'h-5 w-5 text-white'} strokeWidth={2.5} /> : null}
        </span>
        <span className={`${dense ? 'text-[11px] leading-tight' : 'text-[15px]'} ${selected ? 'font-medium text-white' : 'text-white/90'}`}>{label}</span>
    </button>
);

const YtSettingsRow = ({ icon: Icon, label, value, onClick, dense }) => (
    <button
        type="button"
        onClick={onClick}
        className={`flex w-full items-center text-left transition-colors hover:bg-white/10 active:bg-white/10 ${dense ? 'gap-2 px-2.5 py-1.5' : 'gap-4 px-4 py-3.5'}`}
    >
        <Icon className={`shrink-0 text-white ${dense ? 'h-4 w-4' : 'h-6 w-6'}`} strokeWidth={1.5} />
        <span className={`min-w-0 flex-1 text-white ${dense ? 'text-[11px] leading-tight' : 'text-[15px]'}`}>{label}</span>
        {value ? <span className={`max-w-[42%] truncate text-white/55 ${dense ? 'text-[10px]' : 'text-sm'}`}>{value}</span> : null}
        <ChevronRight className={`shrink-0 text-white/55 ${dense ? 'h-3.5 w-3.5' : 'h-5 w-5'}`} />
    </button>
);

const YtPlayerSettings = ({
    settingsView,
    setSettingsView,
    setShowSettings,
    quality,
    autoResolution,
    qualityLabel,
    playbackRate,
    hasMultipleQualities,
    hlsLevels,
    availableQualities,
    handleQualityChange,
    getActiveVideo,
    setPlaybackRate,
    floatingOnVideo,
    isExpanded,
    inlinePosition = false,
}) => {
    const dense = floatingOnVideo || inlinePosition;
    const qualitySummary =
        quality === 'Auto' ? (autoResolution ? `Auto (${autoResolution})` : 'Auto') : qualityLabel(quality);
    const speedSummary = playbackRate === 1 ? 'Normal' : `${playbackRate}x`;
    const positionClass = inlinePosition
        ? 'absolute bottom-full right-0 z-50 mb-3 w-[min(11.5rem,calc(100vw-1rem))]'
        : floatingOnVideo
            ? 'absolute bottom-[3.5rem] right-2 z-50 w-[min(11.5rem,calc(100vw-1rem))]'
            : 'absolute bottom-full right-0 z-50 mb-3 w-72 max-w-[calc(100vw-2rem)]';

    const subHeader = (title) => (
        <div className={`flex items-center gap-0.5 border-b border-white/10 ${dense ? 'px-0.5 py-0.5' : 'px-1 py-1.5'}`}>
            <button
                type="button"
                onClick={() => setSettingsView('main')}
                className={`rounded-full text-white transition-colors hover:bg-white/10 ${dense ? 'p-1' : 'p-2'}`}
                aria-label="Back"
            >
                <ChevronLeft className={dense ? 'h-4 w-4' : 'h-6 w-6'} />
            </button>
            <span className={`font-medium text-white ${dense ? 'text-[11px]' : 'text-base'}`}>{title}</span>
        </div>
    );

    return (
        <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 6 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 6 }}
            transition={{ duration: 0.18 }}
            className={`${YT_MENU_SHELL} flex flex-col ${positionClass} ${inlinePosition ? 'rounded-xl max-h-[50vh]' : dense ? 'rounded-xl max-h-[calc(100%-4rem)]' : 'max-h-[70vh]'}`}
            onClick={(e) => e.stopPropagation()}
        >
            {settingsView === 'main' && !isExpanded && (
                <div className={`flex flex-col flex-1 min-h-0 overflow-y-auto no-scrollbar ${dense ? 'py-0.5' : 'py-1'}`}>
                    {hasMultipleQualities && (
                        <YtSettingsRow
                            dense={dense}
                            icon={Layers}
                            label="Quality"
                            value={qualitySummary}
                            onClick={() => setSettingsView('quality')}
                        />
                    )}
                    <YtSettingsRow
                        dense={dense}
                        icon={Gauge}
                        label="Speed"
                        value={speedSummary}
                        onClick={() => setSettingsView('speed')}
                    />
                </div>
            )}

            {(settingsView === 'main' && isExpanded) && (
                <div className={`flex flex-col flex-1 min-h-0 py-1 overflow-y-auto no-scrollbar`}>
                    {hasMultipleQualities && (
                        <>
                            <div className="px-4 py-2 flex items-center gap-2 border-b border-white/5 mb-1 shrink-0">
                                <Layers className="h-4 w-4 text-white/70" />
                                <span className="text-[12px] font-bold text-white/70 uppercase tracking-wider">Quality</span>
                            </div>
                            <YtSettingsOption
                                dense={dense}
                                selected={quality === 'Auto'}
                                label="Auto"
                                onClick={() => handleQualityChange('Auto')}
                            />
                            {hlsLevels.length > 0 &&
                                [...hlsLevels].sort((a, b) => b.height - a.height).map((level, idx) => {
                                    const label = `${level.height}p`;
                                    const origIdx = hlsLevels.indexOf(level);
                                    return (
                                        <YtSettingsOption
                                            key={idx}
                                            dense={dense}
                                            selected={quality === label}
                                            label={qualityLabel(label)}
                                            onClick={() => handleQualityChange(label, origIdx)}
                                        />
                                    );
                                })}
                            {hlsLevels.length === 0 &&
                                availableQualities.map((q, idx) => (
                                    <YtSettingsOption
                                        key={idx}
                                        dense={dense}
                                        selected={quality === q.label}
                                        label={qualityLabel(q.label)}
                                        onClick={() => handleQualityChange(q.label, undefined, q.url)}
                                    />
                                ))}
                            <div className="h-px bg-white/5 my-2 w-full mx-auto shrink-0" />
                        </>
                    )}

                    <div className="px-4 py-2 flex items-center gap-2 border-b border-white/5 mb-1 shrink-0">
                        <Gauge className="h-4 w-4 text-white/70" />
                        <span className="text-[12px] font-bold text-white/70 uppercase tracking-wider">Speed</span>
                    </div>
                    <div className="flex flex-wrap gap-1 px-3 pb-2 shrink-0">
                        {[0.5, 0.75, 1, 1.25, 1.5, 2].map((rate) => (
                            <button
                                key={rate}
                                onClick={() => {
                                    setPlaybackRate(rate);
                                    const v = getActiveVideo();
                                    if (v) v.playbackRate = rate;
                                    setShowSettings(false);
                                }}
                                className={`px-2.5 py-1.5 rounded-lg text-[12px] font-medium transition-colors ${playbackRate === rate ? 'bg-white text-black' : 'bg-white/10 text-white/80 hover:bg-white/20 hover:text-white'}`}
                            >
                                {rate === 1 ? 'Normal' : `${rate}x`}
                            </button>
                        ))}
                    </div>
                </div>
            )}

            {settingsView === 'quality' && (
                <div className="flex flex-col flex-1 min-h-0">
                    {subHeader('Quality')}
                    <div className="flex-1 min-h-0 overflow-y-auto no-scrollbar">
                        <YtSettingsOption
                            dense={dense}
                            selected={quality === 'Auto'}
                            label="Auto"
                            onClick={() => handleQualityChange('Auto')}
                        />
                        {hlsLevels.length > 0 &&
                            [...hlsLevels].sort((a, b) => b.height - a.height).map((level, idx) => {
                                const label = `${level.height}p`;
                                const origIdx = hlsLevels.indexOf(level);
                                return (
                                    <YtSettingsOption
                                        key={idx}
                                        dense={dense}
                                        selected={quality === label}
                                        label={qualityLabel(label)}
                                        onClick={() => handleQualityChange(label, origIdx)}
                                    />
                                );
                            })}
                        {hlsLevels.length === 0 &&
                            availableQualities.map((q, idx) => (
                                <YtSettingsOption
                                    key={idx}
                                    dense={dense}
                                    selected={quality === q.label}
                                    label={qualityLabel(q.label)}
                                    onClick={() => handleQualityChange(q.label, undefined, q.url)}
                                />
                            ))}
                    </div>
                </div>
            )}

            {settingsView === 'speed' && (
                <div className="flex flex-col flex-1 min-h-0">
                    {subHeader('Speed')}
                    <div className="flex-1 min-h-0 overflow-y-auto no-scrollbar">
                        {[0.5, 0.75, 1, 1.25, 1.5, 2].map((rate) => (
                            <YtSettingsOption
                                key={rate}
                                dense={dense}
                                selected={playbackRate === rate}
                                label={rate === 1 ? 'Normal' : `${rate}x`}
                                onClick={() => {
                                    setPlaybackRate(rate);
                                    const v = getActiveVideo();
                                    if (v) v.playbackRate = rate;
                                    setShowSettings(false);
                                    setSettingsView('main');
                                }}
                            />
                        ))}
                    </div>
                </div>
            )}
        </motion.div>
    );
};

const renderTruncatedTitle = (text) => {
    if (!text) return null;
    const lastDot = text.lastIndexOf('.');
    if (lastDot === -1 || lastDot === 0) return <span className="truncate">{text}</span>;
    const namePart = text.substring(0, lastDot);
    const extPart = text.substring(lastDot);
    return (
        <>
            <span className="truncate">{namePart}</span>
            <span className="shrink-0">{extPart}</span>
        </>
    );
};

const VideoPlayer = ({
    src,
    title,
    qualities = [],
    onClose,
    poster,
    showTopBar = true,
    layout = 'default',
    onVideoReady,
    autoFullscreenOnRotate = false,
    fileSize,
    onDownload,
    fullBleed = false,
    playbackCacheKey,
    onTransferAccessLost,
}) => {
    const isTheaterLayout = layout === 'theater';
    const isCompactUi = useCompactControls();
    const isPortrait = usePortrait();
    const isSplitLayout = isCompactUi && (!isPortrait || !fullBleed);
    const reduxToken = useSelector(selectCurrentToken);
    const authToken = reduxToken || (typeof window !== 'undefined' ? window.localStorage.getItem('token') : null);

    // Auto native fullscreen on rotate for single files
    useEffect(() => {
        if (!autoFullscreenOnRotate || !isCompactUi) return;
        const video = activeSlotRef.current === 0 ? videoSlot0Ref.current : videoSlot1Ref.current;
        if (!isPortrait) {
            if (video?.webkitEnterFullscreen) {
                try { video.webkitEnterFullscreen(); } catch { }
            }
        } else {
            if (video?.webkitExitFullscreen && (document.fullscreenElement || video.webkitDisplayingFullscreen)) {
                try { video.webkitExitFullscreen(); } catch { }
            }
        }
    }, [isPortrait, autoFullscreenOnRotate, isCompactUi]);

    // Keep token in a ref — XHR callbacks always read the latest value without
    // needing authToken in any dependency array (avoids re-creating hls instances)
    const authTokenRef = useRef(authToken);
    const onTransferAccessLostRef = useRef(onTransferAccessLost);
    useEffect(() => { authTokenRef.current = authToken; }, [authToken]);
    useEffect(() => { onTransferAccessLostRef.current = onTransferAccessLost; }, [onTransferAccessLost]);

    const [isPlaying, setIsPlaying] = useState(false);
    const [progress, setProgress] = useState(0);
    const [isHovered, setIsHovered] = useState(false);
    const [currentTime, setCurrentTime] = useState('0:00');
    const [duration, setDuration] = useState('0:00');
    const [durationSec, setDurationSec] = useState(0);
    const [isMuted, setIsMuted] = useState(() => {
        if (typeof window !== 'undefined') {
            return window.localStorage.getItem('sbc_video_muted') === 'true';
        }
        return false;
    });
    const [volume, setVolume] = useState(() => {
        if (typeof window !== 'undefined') {
            const saved = window.localStorage.getItem('sbc_video_volume');
            return saved !== null ? parseFloat(saved) : 1;
        }
        return 1;
    });
    const [isFullscreen, setIsFullscreen] = useState(false);
    const [mobileViewportFullscreen, setMobileViewportFullscreen] = useState(false);
    const [showSettings, setShowSettings] = useState(false);
    const [settingsView, setSettingsView] = useState('main');
    const [playbackRate, setPlaybackRate] = useState(() => {
        if (typeof window !== 'undefined') {
            const saved = window.localStorage.getItem('sbc_video_speed');
            return saved !== null ? parseFloat(saved) : 1;
        }
        return 1;
    });
    const [quality, setQuality] = useState('Auto');
    const [currentSrc, setCurrentSrc] = useState(src);
    const [bufferedProgress, setBufferedProgress] = useState(0);
    const [isLoading, setIsLoading] = useState(true);
    const [retryCount, setRetryCount] = useState(0);
    const [error, setError] = useState(null);
    const notifyTransferAccessLostFromXhr = useCallback((xhr) => {
        const status = xhr?.status;
        if (status !== 401 && status !== 403) return false;
        let message = '';
        try {
            message = xhr.responseText || '';
        } catch {
            message = '';
        }
        const kind = classifyTransferAccessMessage(status, message);
        if (shouldReopenTransferPasswordPrompt(kind)) {
            onTransferAccessLostRef.current?.();
            setError('Transfer session expired. Re-enter the transfer password to continue watching.');
            setIsLoading(false);
            return true;
        }
        return false;
    }, []);

    const xhrSetup = useCallback((xhr, url) => {
        applyTrustedStreamXhrAuth(xhr, url, authTokenRef.current);
        xhr.addEventListener('loadend', function transferAccessCheck() {
            notifyTransferAccessLostFromXhr(this);
        });
    }, [notifyTransferAccessLostFromXhr]);

    const [showControls, setShowControls] = useState(true);
    const [hlsLevels, setHlsLevels] = useState([]);
    const [autoResolution, setAutoResolution] = useState('');
    const [isEnding, setIsEnding] = useState(false);
    const [isChangingQuality, setIsChangingQuality] = useState(false);
    const [snapshotUrl, setSnapshotUrl] = useState(null);
    const [shouldShowSpinner, setShouldShowSpinner] = useState(false);
    const [activeSlot, setActiveSlot] = useState(0);
    const [showVolumeSlider, setShowVolumeSlider] = useState(false);
    const [isSeeking, setIsSeeking] = useState(false);
    const [isDraggingVolume, setIsDraggingVolume] = useState(false);
    const [downloadSpeedMbps, setDownloadSpeedMbps] = useState(null);

    const prevBufferedRef = useRef(0);
    const lastCheckTimeRef = useRef(Date.now());
    const speedHistoryRef = useRef([]);
    const restoreTimeRef = useRef(0);
    const hasRestoredRef = useRef(false);

    useEffect(() => {
        if (qualities && qualities.length > 0) return;
        if (!fileSize || !durationSec || durationSec === 0) return;

        const interval = setInterval(() => {
            const video = activeSlotRef.current === 0 ? videoSlot0Ref.current : videoSlot1Ref.current;
            if (!video) return;

            let currentBuffered = 0;
            for (let i = 0; i < video.buffered.length; i++) {
                currentBuffered += video.buffered.end(i) - video.buffered.start(i);
            }

            const now = Date.now();
            const timeDiff = (now - lastCheckTimeRef.current) / 1000;

            if (timeDiff > 0) {
                const bufferDiff = currentBuffered - prevBufferedRef.current;
                if (bufferDiff > 0) {
                    const estimatedBitrate = fileSize / durationSec;
                    const bytesDownloaded = bufferDiff * estimatedBitrate;
                    const bytesPerSecond = bytesDownloaded / timeDiff;
                    const mbps = (bytesPerSecond * 8) / 1000000;

                    speedHistoryRef.current.push(mbps);
                    if (speedHistoryRef.current.length > 5) speedHistoryRef.current.shift();

                    const avgMbps = speedHistoryRef.current.reduce((a, b) => a + b, 0) / speedHistoryRef.current.length;
                    setDownloadSpeedMbps(avgMbps.toFixed(1));
                } else if (timeDiff >= 1) {
                    if (!video.paused && currentBuffered < durationSec - 1) {
                        speedHistoryRef.current.push(0);
                        if (speedHistoryRef.current.length > 5) speedHistoryRef.current.shift();
                        const avgMbps = speedHistoryRef.current.reduce((a, b) => a + b, 0) / speedHistoryRef.current.length;
                        if (avgMbps < 0.1) setDownloadSpeedMbps(null);
                        else setDownloadSpeedMbps(avgMbps.toFixed(1));
                    }
                }
            }

            prevBufferedRef.current = currentBuffered;
            lastCheckTimeRef.current = now;
        }, 1000);

        return () => clearInterval(interval);
    }, [qualities, fileSize, durationSec]);

    const videoSlot0Ref = useRef(null);
    const videoSlot1Ref = useRef(null);
    const activeSlotRef = useRef(0);
    const hlsSlot0Ref = useRef(null);
    const hlsSlot1Ref = useRef(null);
    const qualityPreloadTokenRef = useRef(0);
    const containerRef = useRef(null);
    const controlsTimeoutRef = useRef(null);
    const loadingTimeoutRef = useRef(null);
    const isChangingQualityRef = useRef(false);
    const bufferingTimeoutRef = useRef(null);
    const seekingRef = useRef(false);
    const progressBarRef = useRef(null);
    const hlsFatalCountRef = useRef(0);
    const MAX_HLS_FATAL_RETRIES = 3;


    const volumeRef = useRef(volume);
    useEffect(() => { volumeRef.current = volume; }, [volume]);

    // Persist settings to localStorage
    useEffect(() => {
        if (typeof window !== 'undefined') {
            window.localStorage.setItem('sbc_video_volume', volume);
            window.localStorage.setItem('sbc_video_muted', isMuted);
        }
    }, [volume, isMuted]);

    useEffect(() => {
        if (typeof window !== 'undefined') {
            window.localStorage.setItem('sbc_video_speed', playbackRate);
        }
    }, [playbackRate]);

    const destroyHlsSlot = useCallback((slot) => {
        const r = slot === 0 ? hlsSlot0Ref : hlsSlot1Ref;
        if (r.current) { try { r.current.destroy(); } catch { } r.current = null; }
    }, []);

    const persistPlaybackTime = useCallback(() => {
        const cacheKey = resolvePlaybackCacheKey(playbackCacheKey, src);
        if (!cacheKey) return;
        const video = activeSlotRef.current === 0 ? videoSlot0Ref.current : videoSlot1Ref.current;
        if (!video || !Number.isFinite(video.currentTime)) return;
        if (video.currentTime > 0.25 || playbackTimeCache.has(cacheKey)) {
            writeCachedPlaybackState(cacheKey, video.currentTime, !video.paused);
        }
    }, [playbackCacheKey, src]);

    const getActiveVideo = useCallback(() =>
        activeSlotRef.current === 0 ? videoSlot0Ref.current : videoSlot1Ref.current, []);

    const getActiveHls = useCallback(() =>
        activeSlotRef.current === 0 ? hlsSlot0Ref.current : hlsSlot1Ref.current, []);

    const slotIndexFromEl = useCallback((el) => {
        if (el === videoSlot0Ref.current) return 0;
        if (el === videoSlot1Ref.current) return 1;
        return -1;
    }, []);

    // Sync settings to active video element
    const activeVideoEl = getActiveVideo();
    useEffect(() => {
        const v = getActiveVideo();
        if (v) {
            // Apply volume, muted state and speed
            v.volume = volume;
            v.muted = isMuted;
            // Only set playbackRate if it differs to avoid redundant/noisy updates
            if (v.playbackRate !== playbackRate) {
                v.playbackRate = playbackRate;
            }
        }
    }, [volume, isMuted, playbackRate, activeVideoEl, getActiveVideo, src, activeSlot]);

    useEffect(() => {
        const v0 = videoSlot0Ref.current;
        const v1 = videoSlot1Ref.current;
        return () => {
            destroyHlsSlot(0); destroyHlsSlot(1);
            if (v0) {
                try {
                    v0.pause();
                    v0.removeAttribute('src');
                    v0.load();
                } catch (e) {}
            }
            if (v1) {
                try {
                    v1.pause();
                    v1.removeAttribute('src');
                    v1.load();
                } catch (e) {}
            }
            if (controlsTimeoutRef.current) clearTimeout(controlsTimeoutRef.current);
            if (loadingTimeoutRef.current) clearTimeout(loadingTimeoutRef.current);
            if (bufferingTimeoutRef.current) clearTimeout(bufferingTimeoutRef.current);
        };
    }, [destroyHlsSlot]);

    useEffect(() => {
        const handleWaiting = (e) => {
            if (slotIndexFromEl(e.target) !== activeSlotRef.current || isChangingQualityRef.current) return;
            if (bufferingTimeoutRef.current) clearTimeout(bufferingTimeoutRef.current);
            bufferingTimeoutRef.current = setTimeout(() => {
                if (!isChangingQualityRef.current) setShouldShowSpinner(true);
            }, 300);
        };
        const handlePlaying = (e) => {
            if (slotIndexFromEl(e.target) !== activeSlotRef.current) return;
            if (bufferingTimeoutRef.current) { clearTimeout(bufferingTimeoutRef.current); bufferingTimeoutRef.current = null; }
            setShouldShowSpinner(false);
            setIsLoading(false);
            isChangingQualityRef.current = false;
            setIsChangingQuality(false);
            requestAnimationFrame(() => requestAnimationFrame(() => setSnapshotUrl(null)));
        };
        const handlePause = (e) => {
            if (slotIndexFromEl(e.target) !== activeSlotRef.current) return;
            if (bufferingTimeoutRef.current) { clearTimeout(bufferingTimeoutRef.current); bufferingTimeoutRef.current = null; }
            setShouldShowSpinner(false);
        };
        const slots = [videoSlot0Ref.current, videoSlot1Ref.current].filter(Boolean);
        slots.forEach(v => { v.addEventListener('waiting', handleWaiting); v.addEventListener('playing', handlePlaying); v.addEventListener('pause', handlePause); });
        return () => {
            slots.forEach(v => { v.removeEventListener('waiting', handleWaiting); v.removeEventListener('playing', handlePlaying); v.removeEventListener('pause', handlePause); });
            if (bufferingTimeoutRef.current) clearTimeout(bufferingTimeoutRef.current);
        };
    }, [slotIndexFromEl]);

    const captureFrame = useCallback(() => {
        const video = getActiveVideo();
        if (!video) return null;
        try {
            const canvas = document.createElement('canvas');
            canvas.width = video.videoWidth || 640;
            canvas.height = video.videoHeight || 360;
            canvas.getContext('2d').drawImage(video, 0, 0, canvas.width, canvas.height);
            return canvas.toDataURL('image/jpeg', 0.85);
        } catch { return null; }
    }, [getActiveVideo]);

    const resetControlsTimeout = useCallback((isTouchEvent = false) => {
        setShowControls(true);
        if (controlsTimeoutRef.current) clearTimeout(controlsTimeoutRef.current);
        if (isPlaying) {
            controlsTimeoutRef.current = setTimeout(() => {
                if (isFullscreen || isTouchEvent) {
                    setShowControls(false);
                    setShowSettings(false);
                }
            }, 5000);
        }
    }, [isPlaying, isFullscreen]);

    useEffect(() => { resetControlsTimeout(); }, [resetControlsTimeout]);

    // ── HLS initialization — YouTube-style instant start ─────────────────────
    //
    // 1. Load manifest → find the lowest bitrate level.
    // 2. Lock hls to that level + set maxBufferLength=4s.
    //    Result: play() fires after the FIRST segment (~2s on any connection).
    // 3. On FRAG_LOADED (first segment received):
    //    a. Unlock ABR (currentLevel = -1).
    //    b. Expand buffer targets to 30s so hls.js buffers ahead comfortably.
    
    useEffect(() => {
        const video0 = videoSlot0Ref.current;
        const video1 = videoSlot1Ref.current;
        if (!video0 || !src) return;

        const safeSrc = resolveMediaPlaybackUrl(src);
        if (!safeSrc) {
            logBlockedUrl('video-playback-src', src);
            setError('Failed to load video source.');
            setIsLoading(false);
            return;
        }

        setError(null); setIsLoading(true); setHlsLevels([]); setAutoResolution('');
        setQuality('Auto'); setCurrentSrc(safeSrc); hlsFatalCountRef.current = 0;

        const progressiveMovBlock = getProgressiveMovPlaybackBlockReason(safeSrc, title);
        if (progressiveMovBlock) {
            setError(progressiveMovBlock);
            setIsLoading(false);
            return;
        }

        destroyHlsSlot(0); destroyHlsSlot(1);
        video0.removeAttribute('src'); video0.load();
        if (video1) { video1.removeAttribute('src'); video1.load(); }
        activeSlotRef.current = 0; setActiveSlot(0);

        if (isHlsSource(safeSrc) && Hls.isSupported()) {
            const { time: savedTime, playing: resumeShouldPlay } = readCachedPlaybackState(playbackCacheKey, safeSrc);
            const resumeAt = savedTime > 0 ? savedTime : -1;
            restoreTimeRef.current = savedTime > 0 ? savedTime : 0;
            hasRestoredRef.current = resumeAt > 0;

            const hls = new Hls(makeHlsConfig(xhrSetup, resumeAt));
            hlsSlot0Ref.current = hls;
            hls.loadSource(safeSrc);
            hls.attachMedia(video0);

            hls.on(Hls.Events.MANIFEST_PARSED, (_, data) => {
                const levels = data.levels || [];
                setHlsLevels(levels);
                hlsFatalCountRef.current = 0;

                // Let the hls.startLevel = 0 config handle the initial level
                if (levels.length > 0 && levels[0]) {
                    setAutoResolution(`${levels[0].height}p`);
                }

                if (resumeAt > 0) {
                    beginPlaybackAfterResume(video0, resumeShouldPlay, () => setIsLoading(false));
                } else {
                    setIsLoading(false);
                    video0.play().catch(() => { });
                }
            });

            hls.on(Hls.Events.LEVEL_SWITCHED, (_, data) => {
                const lv = hls.levels[data.level];
                if (lv) setAutoResolution(`${lv.height}p`);
            });

            hls.on(Hls.Events.ERROR, (_, data) => {
                const httpCode = data?.response?.code;
                if (httpCode === 401 || httpCode === 403) {
                    const kind = classifyTransferAccessMessage(httpCode, data?.response?.text || '');
                    if (shouldReopenTransferPasswordPrompt(kind)) {
                        onTransferAccessLostRef.current?.();
                        setIsLoading(false);
                        setError('Transfer session expired. Re-enter the transfer password to continue watching.');
                        destroyHlsSlot(0);
                        return;
                    }
                }
                if (!data.fatal) return;
                hlsFatalCountRef.current++;
                if (hlsFatalCountRef.current > MAX_HLS_FATAL_RETRIES) {
                    setIsLoading(false);
                    setError(`Stream failed after ${MAX_HLS_FATAL_RETRIES} retries: ${data.details}`);
                    destroyHlsSlot(0); return;
                }
                if (data.type === Hls.ErrorTypes.NETWORK_ERROR) setTimeout(() => hls.startLoad(), 1000 * hlsFatalCountRef.current);
                else if (data.type === Hls.ErrorTypes.MEDIA_ERROR) hls.recoverMediaError();
                else { setIsLoading(false); setError(`Playback error: ${data.details}`); destroyHlsSlot(0); }
            });

        } else if (isHlsSource(safeSrc) && video0.canPlayType('application/vnd.apple.mpegurl')) {
            // Safari native HLS fallback
            const { time: savedTime, playing: resumeShouldPlay } = readCachedPlaybackState(playbackCacheKey, safeSrc);
            restoreTimeRef.current = savedTime > 0 ? savedTime : 0;
            hasRestoredRef.current = savedTime > 0;

            video0.src = safeSrc;
            try { video0.load(); } catch { }
            let safariStarted = false;
            const handleSafariReady = () => {
                if (safariStarted) return;
                safariStarted = true;
                if (restoreTimeRef.current > 0) {
                    try { video0.currentTime = restoreTimeRef.current; } catch { /* ignore */ }
                    beginPlaybackAfterResume(video0, resumeShouldPlay, () => setIsLoading(false));
                } else {
                    setIsLoading(false);
                    video0.play().catch(() => { });
                }
            };
            video0.addEventListener('loadedmetadata', handleSafariReady, { once: true });
            video0.onerror = () => {
                setIsLoading(false);
                setError(messageForVideoElementError({ src: safeSrc, title, isHls: true }));
            };
        } else {
            const { time: savedTime, playing: resumeShouldPlay } = readCachedPlaybackState(playbackCacheKey, safeSrc);
            restoreTimeRef.current = savedTime > 0 ? savedTime : 0;
            hasRestoredRef.current = savedTime > 0;

            video0.src = safeSrc;
            try { video0.load(); } catch { }
            let progressiveStarted = false;
            const handleProgressiveReady = () => {
                if (progressiveStarted) return;
                progressiveStarted = true;
                if (restoreTimeRef.current > 0) {
                    try { video0.currentTime = restoreTimeRef.current; } catch { /* ignore */ }
                    beginPlaybackAfterResume(video0, resumeShouldPlay, () => setIsLoading(false));
                } else {
                    setIsLoading(false);
                    video0.play().catch(() => { });
                }
            };
            video0.addEventListener('loadedmetadata', handleProgressiveReady, { once: true });
            video0.onerror = () => {
                setIsLoading(false);
                setError(messageForVideoElementError({ src, title, isHls: false }));
            };
        }

        return () => {
            try {
                video0?.pause();
                video1?.pause();
            } catch { /* ignore */ }
            persistPlaybackTime();
            destroyHlsSlot(0);
            destroyHlsSlot(1);
        };
    }, [src, title, xhrSetup, destroyHlsSlot, retryCount, playbackCacheKey, persistPlaybackTime]);

    const beginBackgroundQualitySwitch = useCallback((qUrlRaw, opts) => {
        const qUrl = resolveMediaPlaybackUrl(qUrlRaw);
        if (!qUrl) {
            logBlockedUrl('video-quality-src', qUrlRaw);
            return;
        }
        const lockedLevel = typeof opts?.hlsLevel === 'number' ? opts.hlsLevel : null;
        qualityPreloadTokenRef.current++;
        const token = qualityPreloadTokenRef.current;

        const activeIdx = activeSlotRef.current;
        const inactiveIdx = 1 - activeIdx;
        const activeEl = activeIdx === 0 ? videoSlot0Ref.current : videoSlot1Ref.current;
        const inactiveEl = inactiveIdx === 0 ? videoSlot0Ref.current : videoSlot1Ref.current;
        if (!activeEl || !inactiveEl || !qUrl) return;

        destroyHlsSlot(inactiveIdx);
        inactiveEl.pause();
        try { inactiveEl.removeAttribute('src'); inactiveEl.load?.(); } catch { }

        const wasPlaying = !activeEl.paused;
        const vol = volumeRef.current;
        const muted = activeEl.muted;
        const pbRate = activeEl.playbackRate;

        inactiveEl.muted = true;
        inactiveEl.volume = 0;

        let swapDone = false;

        // ── Step 3-6: atomic swap, called when inactive slot has data ─────────
        const doAtomicSwap = () => {
            if (swapDone || qualityPreloadTokenRef.current !== token) return;
            swapDone = true;

            // Freeze current frame as visual bridge (hides any seek gap)
            const bridge = captureFrame();
            if (bridge) setSnapshotUrl(bridge);

            // Read LIVE timestamp — this is the critical difference vs old code
            const liveTime = activeEl.currentTime;
            const dur = inactiveEl.duration;
            const safeT = Number.isFinite(dur) && dur > 0 ? Math.min(Math.max(0, liveTime), dur - 0.05) : liveTime;

            // Restore audio before swap — no volume pop
            inactiveEl.volume = vol;
            inactiveEl.muted = muted;
            inactiveEl.playbackRate = pbRate;

            const commitFlip = () => {
                if (qualityPreloadTokenRef.current !== token) return;
                activeSlotRef.current = inactiveIdx;
                setActiveSlot(inactiveIdx);
                setCurrentSrc(qUrl);
                setIsChangingQuality(false);
                isChangingQualityRef.current = false;

                const nhls = inactiveIdx === 0 ? hlsSlot0Ref.current : hlsSlot1Ref.current;
                if (nhls?.levels?.length) {
                    setHlsLevels(nhls.levels);
                    const ci = nhls.currentLevel;
                    const lv = ci >= 0 ? nhls.levels[ci] : nhls.levels[0];
                    if (lv) setAutoResolution(`${lv.height}p`);
                    nhls.off(Hls.Events.LEVEL_SWITCHED);
                    nhls.on(Hls.Events.LEVEL_SWITCHED, (_, d) => {
                        const level = nhls.levels[d.level];
                        if (level) setAutoResolution(`${level.height}p`);
                    });
                }

                activeEl.pause();
                destroyHlsSlot(activeIdx);
                try { activeEl.removeAttribute('src'); activeEl.load?.(); } catch { }
                if (!wasPlaying) inactiveEl.pause();
                // snapshot cleared by handlePlaying via double-rAF
            };

            // If already within 1s of live time, skip seek → instant swap
            if (Math.abs(inactiveEl.currentTime - safeT) <= 1.0) {
                if (wasPlaying) inactiveEl.play().catch(() => { });
                commitFlip();
            } else {
                inactiveEl.currentTime = safeT;
                const onSeeked = () => { inactiveEl.removeEventListener('seeked', onSeeked); if (wasPlaying) inactiveEl.play().catch(() => { }); commitFlip(); };
                inactiveEl.addEventListener('seeked', onSeeked, { once: true });
                // Fallback: 500ms max wait for seeked
                setTimeout(() => { inactiveEl.removeEventListener('seeked', onSeeked); if (!swapDone && qualityPreloadTokenRef.current === token) { if (wasPlaying) inactiveEl.play().catch(() => { }); commitFlip(); } }, 500);
            }
        };

        // ── Step 2: wait until inactive slot has a full buffered segment ──────
        //
        // FRAG_LOADED = hls.js has fetched and appended a real segment.
        // We then use requestVideoFrameCallback to confirm a frame is decoded.
        // This is far more reliable than waiting for 'canplay' or 'seeked'.
        //
        const waitForBufferedData = (hlsInstance) => {
            let resolved = false;
            const resolve = () => {
                if (resolved) return;
                resolved = true;
                if (hlsInstance) hlsInstance.off(Hls.Events.FRAG_LOADED, onFrag);
                if (typeof inactiveEl.requestVideoFrameCallback === 'function') {
                    inactiveEl.requestVideoFrameCallback(() => requestAnimationFrame(doAtomicSwap));
                } else {
                    requestAnimationFrame(() => requestAnimationFrame(doAtomicSwap));
                }
            };
            const onFrag = () => resolve();
            if (hlsInstance) {
                hlsInstance.on(Hls.Events.FRAG_LOADED, onFrag);
            } else {
                inactiveEl.addEventListener('canplay', resolve, { once: true });
            }
            setTimeout(() => { if (!resolved && qualityPreloadTokenRef.current === token) resolve(); }, 6000);
        };

        if (isHlsSource(qUrl) && Hls.isSupported()) {
            const hls = new Hls(makeHlsConfig(xhrSetup, activeEl.currentTime));
            if (inactiveIdx === 0) hlsSlot0Ref.current = hls;
            else hlsSlot1Ref.current = hls;

            hls.loadSource(qUrl);
            hls.attachMedia(inactiveEl);

            hls.once(Hls.Events.MANIFEST_PARSED, () => {
                if (qualityPreloadTokenRef.current !== token) return;

                // Lock to requested quality level
                if (lockedLevel != null && lockedLevel >= 0 && hls.levels?.[lockedLevel]) {
                    hls.loadLevel = lockedLevel;
                    hls.currentLevel = lockedLevel;
                }

                // Pre-seek to approximate current time so buffered segment is useful at swap time
                const approxTime = activeEl.currentTime;
                const dur = inactiveEl.duration;
                if (Number.isFinite(dur) && dur > 0 && approxTime > 0) {
                    inactiveEl.currentTime = Math.min(approxTime, Math.max(0, dur - 0.05));
                }

                // Trigger buffering silently (play+immediate pause fetches segments without audio)
                inactiveEl.play().catch(() => { });
                inactiveEl.pause();

                waitForBufferedData(hls);
            });

            hls.on(Hls.Events.ERROR, (_, data) => {
                if (qualityPreloadTokenRef.current !== token || !data.fatal) return;
                destroyHlsSlot(inactiveIdx);
                qualityPreloadTokenRef.current++;
                setIsChangingQuality(false);
                isChangingQualityRef.current = false;
                setError('Quality switch failed. Still playing previous quality.');
                setTimeout(() => setError(null), 4000);
            });

        } else {
            const qualityMovBlock = getProgressiveMovPlaybackBlockReason(qUrl, title);
            if (qualityMovBlock) {
                destroyHlsSlot(inactiveIdx);
                qualityPreloadTokenRef.current++;
                setIsChangingQuality(false);
                isChangingQualityRef.current = false;
                setError(qualityMovBlock);
                setIsLoading(false);
                return;
            }
            inactiveEl.src = qUrl;
            inactiveEl.load();
            waitForBufferedData(null);
            inactiveEl.addEventListener('error', () => {
                destroyHlsSlot(inactiveIdx);
                qualityPreloadTokenRef.current++;
                setIsChangingQuality(false);
                isChangingQualityRef.current = false;
                setError(messageForVideoElementError({ src: qUrl, title, isHls: false }));
            }, { once: true });
        }
    }, [captureFrame, destroyHlsSlot, xhrSetup, title]);

    const handleQualityChange = (qLabel, levelIndex, qUrl) => {
        if (!getActiveVideo()) return;
        setQuality(qLabel); setShowSettings(false);

        const activeHls = getActiveHls();
        if (activeHls && activeHls.levels.length > 0) {
            if (qLabel === 'Auto') {
                activeHls.currentLevel = -1; activeHls.loadLevel = -1;
                setIsChangingQuality(false); isChangingQualityRef.current = false; setSnapshotUrl(null); return;
            }
            let targetLevel = levelIndex;
            if (targetLevel === undefined) {
                const h = parseInt(qLabel, 10);
                targetLevel = activeHls.levels.findIndex(l => (!Number.isNaN(h) && Math.abs(l.height - h) < 10) || (qLabel.includes('4k') && l.height >= 2160));
            }
            if (targetLevel !== -1 && activeHls.levels[targetLevel]) {
                if (activeHls.currentLevel === targetLevel) { setIsChangingQuality(false); isChangingQualityRef.current = false; setSnapshotUrl(null); return; }

                // Let HLS.js handle quality switching natively and seamlessly on the same video element!
                activeHls.currentLevel = targetLevel;
                setIsChangingQuality(false); isChangingQualityRef.current = false; setSnapshotUrl(null); return;
            }
        }
        if (!qUrl || qUrl === currentSrc) return;
        setIsChangingQuality(true); isChangingQualityRef.current = true;
        beginBackgroundQualitySwitch(qUrl);
    };

    const fmt = (t) => {
        if (!Number.isFinite(t)) return '0:00';
        const h = Math.floor(t / 3600), m = Math.floor((t % 3600) / 60), s = Math.floor(t % 60);
        if (h > 0) return `${h}:${m < 10 ? '0' : ''}${m}:${s < 10 ? '0' : ''}${s}`;
        return `${m}:${s < 10 ? '0' : ''}${s}`;
    };

    const togglePlay = useCallback((e) => {
        e?.stopPropagation();
        const v = getActiveVideo();
        if (!v) return;
        if (v.paused) v.play().catch(() => { }); else v.pause();
        resetControlsTimeout();
    }, [getActiveVideo, resetControlsTimeout]);

    // ── Drag-to-seek progress bar ─────────────────────────────────────────────
    const getPointerClientX = (e) =>
        e?.touches?.[0]?.clientX ?? e?.changedTouches?.[0]?.clientX ?? e?.clientX ?? 0;

    const computeSeekPct = (clientX) => {
        const rect = progressBarRef.current?.getBoundingClientRect();
        if (!rect) return 0;
        return Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    };

    const handleSeekStart = (e) => {
        e?.stopPropagation();
        seekingRef.current = true; setIsSeeking(true);
        const pct = computeSeekPct(getPointerClientX(e));
        setProgress(pct * 100);
        const v = getActiveVideo();
        if (v?.duration) setCurrentTime(fmt(pct * v.duration));
    };

    useEffect(() => {
        if (!isSeeking) return;
        const onMove = (e) => {
            if (!seekingRef.current) return;
            const pct = computeSeekPct(getPointerClientX(e));
            setProgress(pct * 100);
            const v = getActiveVideo();
            if (v?.duration) setCurrentTime(fmt(pct * v.duration));
        };
        const onUp = (e) => {
            if (!seekingRef.current) return;
            seekingRef.current = false; setIsSeeking(false);
            const pct = computeSeekPct(getPointerClientX(e));
            const v = getActiveVideo();
            if (v?.duration) { v.currentTime = pct * v.duration; setProgress(pct * 100); }
        };
        window.addEventListener('mousemove', onMove);
        window.addEventListener('mouseup', onUp);
        window.addEventListener('touchmove', onMove, { passive: true });
        window.addEventListener('touchend', onUp);
        return () => {
            window.removeEventListener('mousemove', onMove);
            window.removeEventListener('mouseup', onUp);
            window.removeEventListener('touchmove', onMove);
            window.removeEventListener('touchend', onUp);
        };
    }, [isSeeking, getActiveVideo]);

    const handleVolumeChange = (e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        const val = Math.max(0, Math.min(1, 1 - (e.clientY - rect.top) / rect.height));
        setVolume(val);
        const v = getActiveVideo();
        if (v) { v.volume = val; v.muted = val === 0; setIsMuted(val === 0); }
    };

    useEffect(() => {
        if (!isDraggingVolume) return;
        const onMove = (e) => {
            const bar = containerRef.current?.querySelector('.volume-slider-bar');
            if (!bar) return;
            const rect = bar.getBoundingClientRect();
            const val = Math.max(0, Math.min(1, 1 - (e.clientY - rect.top) / rect.height));
            setVolume(val);
            const v = getActiveVideo();
            if (v) { v.volume = val; v.muted = val === 0; setIsMuted(val === 0); }
        };
        const onUp = () => setIsDraggingVolume(false);
        window.addEventListener('mousemove', onMove); window.addEventListener('mouseup', onUp);
        return () => { window.removeEventListener('mousemove', onMove); window.removeEventListener('mouseup', onUp); };
    }, [isDraggingVolume, getActiveVideo]);

    const toggleMute = useCallback((e) => {
        e?.stopPropagation();
        const v = getActiveVideo();
        if (!v) return;
        const nm = !isMuted; v.muted = nm; setIsMuted(nm);
        if (!nm && volume === 0) { setVolume(0.5); v.volume = 0.5; }
    }, [getActiveVideo, isMuted, volume]);

    const syncFullscreenState = useCallback(() => {
        const video = getActiveVideo();
        const active =
            Boolean(getFullscreenElement()) ||
            isNativeVideoFullscreen(video) ||
            mobileViewportFullscreen;
        setIsFullscreen(active);
    }, [getActiveVideo, mobileViewportFullscreen]);

    const toggleFullscreen = useCallback((e) => {
        e?.stopPropagation();
        e?.preventDefault();

        const container = containerRef.current;
        const video = getActiveVideo();
        const mobile = window.matchMedia(COMPACT_CONTROLS_QUERY).matches;

        const inNativeFs =
            Boolean(getFullscreenElement()) || isNativeVideoFullscreen(video);

        if (inNativeFs || mobileViewportFullscreen) {
            if (isNativeVideoFullscreen(video) && video.webkitExitFullscreen) {
                try { video.webkitExitFullscreen(); } catch { /* ignore */ }
            }
            exitDocumentFullscreen().catch(() => { });
            setMobileViewportFullscreen(false);
            setIsFullscreen(false);
            return;
        }

        const enterNativeVideoFullscreen = () => {
            if (!video?.webkitEnterFullscreen) return false;
            try {
                video.webkitEnterFullscreen();
                setIsFullscreen(true);
                return true;
            } catch {
                return false;
            }
        };

        if (mobile) {
            requestElementFullscreen(container)
                .then(() => {
                    setMobileViewportFullscreen(false);
                    setIsFullscreen(true);
                })
                .catch(() => {
                    if (enterNativeVideoFullscreen()) return;
                    requestElementFullscreen(video)
                        .then(() => {
                            setMobileViewportFullscreen(false);
                            setIsFullscreen(true);
                        })
                        .catch(() => {
                            setMobileViewportFullscreen(true);
                            setIsFullscreen(true);
                        });
                });
            return;
        }

        requestElementFullscreen(container)
            .then(() => setIsFullscreen(true))
            .catch(() => { });
    }, [getActiveVideo, mobileViewportFullscreen]);

    const skip = useCallback((s) => {
        const v = getActiveVideo();
        if (v) v.currentTime = Math.max(0, Math.min(v.duration || Infinity, v.currentTime + s));
    }, [getActiveVideo]);

    useEffect(() => {
        const onFull = () => syncFullscreenState();
        document.addEventListener('fullscreenchange', onFull);
        document.addEventListener('webkitfullscreenchange', onFull);

        const attachVideoFullscreenEvents = (el) => {
            if (!el) return () => { };
            const onBegin = () => setIsFullscreen(true);
            const onEnd = () => {
                setIsFullscreen(false);
                setMobileViewportFullscreen(false);
            };
            el.addEventListener('webkitbeginfullscreen', onBegin);
            el.addEventListener('webkitendfullscreen', onEnd);
            return () => {
                el.removeEventListener('webkitbeginfullscreen', onBegin);
                el.removeEventListener('webkitendfullscreen', onEnd);
            };
        };

        const cleanup0 = attachVideoFullscreenEvents(videoSlot0Ref.current);
        const cleanup1 = attachVideoFullscreenEvents(videoSlot1Ref.current);

        const onKey = (e) => {
            if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
            switch (e.key.toLowerCase()) {
                case ' ': case 'k': e.preventDefault(); togglePlay(); break;
                case 'f': e.preventDefault(); toggleFullscreen(); break;
                case 'm': e.preventDefault(); toggleMute(); break;
                case 'arrowright': e.preventDefault(); skip(10); break;
                case 'arrowleft': e.preventDefault(); skip(-10); break;
                case 'arrowup': e.preventDefault(); setVolume(p => { const n = Math.min(1, p + 0.1); const v = getActiveVideo(); if (v) v.volume = n; return n; }); break;
                case 'arrowdown': e.preventDefault(); setVolume(p => { const n = Math.max(0, p - 0.1); const v = getActiveVideo(); if (v) v.volume = n; return n; }); break;
                default: break;
            }
        };
        window.addEventListener('keydown', onKey);
        return () => {
            document.removeEventListener('fullscreenchange', onFull);
            document.removeEventListener('webkitfullscreenchange', onFull);
            cleanup0();
            cleanup1();
            window.removeEventListener('keydown', onKey);
        };
    }, [togglePlay, toggleMute, toggleFullscreen, skip, getActiveVideo, syncFullscreenState, activeSlot]);

    const availableQualities = qualities
        .filter(q => q.label !== 'HLS_Master' && q.label !== 'Original')
        .sort((a, b) => (parseInt(b.label) || 0) - (parseInt(a.label) || 0));

    const currentRes = quality === 'Auto' ? autoResolution : quality;
    const isHD = currentRes && (parseInt(currentRes) >= 720 || currentRes.toLowerCase().includes('4k'));
    const hasMultipleQualities = hlsLevels.length > 1 || availableQualities.length > 1;
    const getActualResLabel = () => {
        const h = getActiveVideo()?.videoHeight;
        if (!h) return '';
        if (h >= 2160) return '4K'; if (h >= 1440) return '2K'; if (h >= 1080) return '1080p';
        if (h >= 720) return '720p'; if (h >= 480) return '480p'; return `${h}p`;
    };
    const actualRes = getActualResLabel();
    const qualityLabel = (l) => l === '2160p' ? '4K' : l;
    const showTitleChrome = showTopBar && !mobileViewportFullscreen && !isTheaterLayout && !isSplitLayout && !fullBleed;
    const controlIconClass = 'w-5 h-5';
    const timeClass = 'text-[12px] sm:text-[13px]';
    const useYtSettingsMenu = isCompactUi || isTheaterLayout;

    const activeVideo = getActiveVideo();
    const videoRatio = activeVideo?.videoWidth && activeVideo?.videoHeight
        ? activeVideo.videoWidth / activeVideo.videoHeight
        : 1.777;

    useEffect(() => {
        if (showSettings) setShowControls(true);
    }, [showSettings]);

    return (
        <div
            ref={containerRef}
            className={`${mobileViewportFullscreen
                ? 'fixed inset-0 z-[300] h-[100dvh] w-screen max-w-none overflow-hidden rounded-none bg-black'
                : (isTheaterLayout || fullBleed)
                    ? 'relative h-full w-full overflow-hidden'
                    : 'relative h-full w-full overflow-hidden'
                } group select-none ${!showControls && isPlaying ? 'cursor-none' : ''} ${(isTheaterLayout || mobileViewportFullscreen || fullBleed) ? 'border-0 shadow-none rounded-none bg-black' : 'shadow-[0_20px_50px_rgba(0,0,0,0.5)] border border-white/5 rounded-2xl bg-transparent'} ${isSplitLayout ? 'flex flex-col justify-center rounded-[20px] bg-black overflow-hidden shadow-2xl' : ''}`}
            onMouseMove={() => resetControlsTimeout(false)}
            onMouseLeave={() => isPlaying && !mobileViewportFullscreen && !isCompactUi && setShowControls(false)}
            onTouchStart={() => resetControlsTimeout(true)}
            onContextMenu={(e) => e.preventDefault()}
        >
            <div className={isSplitLayout ? 'relative w-full flex-1 bg-black overflow-hidden min-h-0' : 'absolute inset-0'}>
                {[0, 1].map((slot) => (
                    <video
                        key={slot}
                        ref={slot === 0 ? videoSlot0Ref : videoSlot1Ref}
                        className={`absolute inset-0 h-full w-full ${isSplitLayout ? 'object-cover' : 'object-contain'} cursor-default ${activeSlot === slot ? 'z-10 opacity-100' : 'z-0 opacity-0 pointer-events-none'}`}
                        onContextMenu={(e) => e.preventDefault()}
                        onTimeUpdate={(e) => {
                            if (slot !== activeSlotRef.current || seekingRef.current) return;
                            const c = e.target;
                            if (c) {
                                setCurrentTime(fmt(c.currentTime));
                                
                                // Only save to cache if we have successfully bypassed the initial zero state
                                if (hasRestoredRef.current || c.currentTime > 0.5) {
                                    hasRestoredRef.current = true;
                                    const cacheKey = resolvePlaybackCacheKey(playbackCacheKey, src);
                                    if (cacheKey) writeCachedPlaybackState(cacheKey, c.currentTime, !c.paused);
                                }
                                
                                if (c.duration > 0) setProgress((c.currentTime / c.duration) * 100);
                                // Guarantee the spinner hides if time is actively advancing
                                if (!c.paused && !isChangingQualityRef.current) {
                                    setShouldShowSpinner(false);
                                    setIsLoading(false);
                                }
                            }
                            if (c?.buffered.length > 0 && c.duration > 0) setBufferedProgress((c.buffered.end(c.buffered.length - 1) / c.duration) * 100);
                        }}
                        onLoadedMetadata={(e) => {
                            if (slot !== activeSlotRef.current) return;
                            const c = e.target;
                            if (c) {
                                setDuration(fmt(c.duration));
                                setDurationSec(c.duration);
                                if (onVideoReady && c.videoWidth > 0 && c.videoHeight > 0) {
                                    onVideoReady(c.videoWidth, c.videoHeight);
                                }
                            }
                        }}
                        onResize={(e) => {
                            const c = e.target;
                            if (c && c.videoWidth > 0 && c.videoHeight > 0 && onVideoReady) {
                                onVideoReady(c.videoWidth, c.videoHeight);
                            }
                        }}
                        onCanPlay={(e) => {
                            const c = e.target;
                            if (c && c.videoWidth > 0 && c.videoHeight > 0 && onVideoReady) {
                                onVideoReady(c.videoWidth, c.videoHeight);
                            }
                        }}
                        onPlay={() => { setIsPlaying(true); setIsEnding(false); }}
                        onPause={(e) => {
                            if (slot !== activeSlotRef.current) return;
                            setIsPlaying(false);
                            const c = e.target;
                            if (c) {
                                const cacheKey = resolvePlaybackCacheKey(playbackCacheKey, src);
                                if (cacheKey && c.currentTime > 0) {
                                    writeCachedPlaybackState(cacheKey, c.currentTime, false);
                                }
                            }
                        }}
                        onEnded={() => { setIsPlaying(false); setIsEnding(true); }}
                        onClick={(e) => { if (!seekingRef.current) { e.stopPropagation(); togglePlay(e); } }}
                        poster={slot === 0 ? poster : undefined}
                        playsInline preload="auto" crossOrigin="anonymous"
                    />
                ))}

                {/* Spinner — only for initial load and genuine buffering stalls.
                Quality switching is invisible (handled by dual-slot + snapshot).
                When a poster is present we show a small unobtrusive indicator instead
                of a full-screen overlay, so the thumbnail acts as the visible state. */}
                {(isLoading || shouldShowSpinner) && !error && (
                    poster ? (
                        <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center">
                            <div className="flex items-center gap-2 px-4 py-2 bg-black/60 backdrop-blur-md rounded-full border border-white/10">
                                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                <span className="text-white text-[11px] font-semibold tracking-wider uppercase">Loading</span>
                            </div>
                        </div>
                    ) : (
                        <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center bg-black/20 backdrop-blur-[2px]">
                            <div className="flex flex-col items-center gap-3">
                                <div className="w-10 h-10 border-4 border-white/20 border-t-white rounded-full animate-spin" />
                                <span className="text-white text-xs font-medium tracking-wider uppercase">Loading Stream...</span>
                            </div>
                        </div>
                    )
                )}

                {/* Error */}
                {error && (
                    <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#121316]/95 p-6 text-center backdrop-blur-sm">
                        <div className="flex max-w-[min(20rem,calc(100vw-2rem))] flex-col items-center gap-5">
                            <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-amber-500/25 bg-amber-500/10">
                                <X className="h-7 w-7 text-amber-400" strokeWidth={2.25} />
                            </div>
                            {isMovUnsupportedError(error) ? (
                                <div className="space-y-2.5">
                                    <h3 className="text-[17px] font-bold tracking-tight text-white sm:text-lg">
                                        {MOV_UNSUPPORTED_UI.title}
                                    </h3>
                                    <p className="text-[13px] leading-relaxed text-zinc-400 sm:text-sm">
                                        {MOV_UNSUPPORTED_UI.description}
                                    </p>
                                </div>
                            ) : (
                                <div className="space-y-2.5">
                                    <h3 className="text-[17px] font-bold tracking-tight text-white sm:text-lg">
                                        Playback failed
                                    </h3>
                                    <p className="text-[13px] leading-relaxed text-zinc-400 sm:text-sm">{error}</p>
                                    <button
                                        type="button"
                                        onClick={() => setRetryCount((c) => c + 1)}
                                        className="mt-2 rounded-xl bg-white px-5 py-2.5 text-sm font-bold text-black transition-colors hover:bg-zinc-200"
                                    >
                                        Retry
                                    </button>
                                </div>
                            )}
                        </div>
                    </div>
                )}

                {/* Snapshot bridge — hides the sub-frame gap during quality swap */}
                <AnimatePresence>
                    {snapshotUrl && (
                        <motion.img src={snapshotUrl} alt=""
                            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                            transition={{ duration: 0.15 }}
                            className="absolute inset-0 w-full h-full object-contain z-[25] pointer-events-none"
                        />
                    )}
                </AnimatePresence>

                {/* Big play button */}
                <AnimatePresence>
                    {!isPlaying && !isLoading && !isChangingQuality && !error && (
                        <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }}
                            className="absolute inset-0 flex items-center justify-center z-10 pointer-events-none"
                        >
                            <div
                                className={`${isCompactUi ? 'h-[60px] w-[60px] bg-[#2A5BD7]' : 'h-[68px] w-[68px] bg-[#2A5BD7]'} rounded-full flex items-center justify-center pointer-events-auto cursor-pointer active:scale-95 transition-all shadow-lg`}
                                onClick={togglePlay}
                            >
                                {isEnding ? (
                                    <div className="flex flex-col items-center gap-0.5"><SkipBack className="h-5 w-5 text-white rotate-180" /><span className="text-[10px] font-bold text-white uppercase">Replay</span></div>
                                ) : (
                                    <Play className={`${isCompactUi ? 'h-7 w-7' : 'h-8 w-8'} fill-white text-white ml-1`} />
                                )}
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>

                {/* Quality pill — theater (title shown in overlay header) */}
                {isTheaterLayout && !showTitleChrome && actualRes && (
                    <div className="pointer-events-none absolute top-2 right-2 z-20 sm:top-3 sm:right-3">
                        <span className="rounded bg-black/50 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-white/90">
                            {actualRes}
                        </span>
                    </div>
                )}




                {/* Quality pill — split layout: top-left inside video */}
                {isSplitLayout && actualRes && (
                    <div className="pointer-events-none absolute top-3 left-3 z-20">
                        <span className="rounded-[8px] bg-black/55 backdrop-blur-sm px-[10px] py-[4px] text-[11px] font-[700] uppercase tracking-wider text-white">
                            {actualRes}
                        </span>
                    </div>
                )}

                {/* Download icon — split layout: top-right inside video */}
                {isSplitLayout && onDownload && (
                    <div className="pointer-events-auto absolute top-3 right-3 z-20">
                        <button type="button" onClick={onDownload} className="w-8 h-8 flex items-center justify-center text-white/90 hover:text-white">
                            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M12 2a10 10 0 100 20A10 10 0 0012 2z" />
                                <path d="M12 8v4m0 0l-2-2m2 2l2-2M8 16h8" />
                            </svg>
                        </button>
                    </div>
                )}

                {/* Progress bar — overlaid at bottom of video, exactly like reference */}
                {isSplitLayout && (
                    <div className="absolute left-0 right-0 bottom-0 px-0 pointer-events-auto z-30">
                        <div
                            ref={progressBarRef}
                            className="relative flex h-8 w-full cursor-pointer items-center touch-manipulation px-3"
                            onMouseDown={handleSeekStart}
                            onTouchStart={(e) => { e.stopPropagation(); handleSeekStart(e); }}
                        >
                            <div className="relative h-[3px] w-full overflow-hidden rounded-full bg-white/25 pointer-events-none">
                                <div className="absolute inset-y-0 left-0 bg-white/20 transition-all duration-300" style={{ width: `${bufferedProgress}%` }} />
                                <div className="absolute inset-y-0 left-0 z-10 bg-[#2A5BD7]" style={{ width: `${progress}%` }} />
                            </div>
                            <div className="absolute h-[14px] w-[14px] rounded-full bg-[#2A5BD7] shadow-lg z-20 border-2 border-white"
                                style={{ left: `calc(${progress}% - 7px + 12px)`, top: '50%', transform: 'translateY(-50%)' }} />
                        </div>
                    </div>
                )}



            </div> {/* END OF VIDEO WRAPPER */}

            {showSettings && (
                <button
                    type="button"
                    aria-label="Close settings"
                    className="absolute inset-0 z-30 bg-black/40 pointer-events-auto"
                    onClick={() => { setShowSettings(false); setSettingsView('main'); }}
                />
            )}

            {/* Controls */}
            <div className={`${isSplitLayout ? 'relative z-40 w-full flex-none pointer-events-auto bg-black' : `absolute inset-0 z-40 flex flex-col justify-end transition-opacity duration-300 pointer-events-none ${showControls || showSettings ? 'opacity-100' : 'opacity-0'}`}`}>

                {showTitleChrome && (
                    <div className="absolute top-0 left-0 w-full p-4 sm:p-6 flex items-center pointer-events-auto bg-gradient-to-b from-black/70 to-transparent">
                        <div className="flex min-w-0 max-w-[90%] items-center gap-2">
                            <h3 className="flex items-center min-w-0 text-base font-bold text-white drop-shadow-md sm:text-lg">
                                {renderTruncatedTitle(title)}
                            </h3>
                            {actualRes && (
                                <span className="shrink-0 rounded bg-[var(--sbc-primary-600)] px-2 py-0.5 text-[10px] font-black uppercase tracking-tighter text-white">{actualRes}</span>
                            )}
                        </div>
                    </div>
                )}

                {isSplitLayout ? (
                    /* Controls bar below video — time left, gear+expand right */
                    <div className="flex items-center px-4 py-3 bg-black text-white">
                        <button
                            type="button"
                            onClick={(e) => { e.stopPropagation(); togglePlay(e); }}
                            className="mr-3 touch-manipulation active:scale-95 transition-transform"
                            aria-label={isPlaying ? "Pause" : "Play"}
                        >
                            {isPlaying ? (
                                <Pause className="h-5 w-5 fill-white text-white" />
                            ) : (
                                <Play className="h-5 w-5 fill-white text-white" />
                            )}
                        </button>
                        <span className="text-[13px] tabular-nums tracking-wide">
                            <span className="font-bold">{currentTime}</span>
                            <span className="text-white/45 font-medium"> / {duration}</span>
                        </span>
                        <div className="flex-1" />
                        <div className="flex items-center gap-5">
                            <div className="relative">
                                <button
                                    type="button"
                                    onClick={(e) => { e.stopPropagation(); setShowSettings(s => !s); setSettingsView('main'); }}
                                    className={`touch-manipulation transition-colors ${showSettings ? 'text-[#2A5BD7]' : 'text-white/75 hover:text-white'}`}
                                    aria-label="Settings"
                                >
                                    <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
                                        <path d="M19.4 13a7.8 7.8 0 000-2l2-1.6-2-3.4-2.4 1a7.6 7.6 0 00-1.7-1l-.4-2.6h-4l-.4 2.6a7.6 7.6 0 00-1.7 1l-2.4-1-2 3.4L4.6 11a7.8 7.8 0 000 2l-2 1.6 2 3.4 2.4-1a7.6 7.6 0 001.7 1l.4 2.6h4l.4-2.6a7.6 7.6 0 001.7-1l2.4 1 2-3.4-2.1-1.6zM12 15.4A3.4 3.4 0 1112 8.6a3.4 3.4 0 010 6.8z"></path>
                                    </svg>
                                </button>
                                <AnimatePresence>
                                    {showSettings && (
                                        <YtPlayerSettings
                                            settingsView={settingsView}
                                            setSettingsView={setSettingsView}
                                            setShowSettings={setShowSettings}
                                            quality={quality}
                                            autoResolution={autoResolution}
                                            qualityLabel={qualityLabel}
                                            playbackRate={playbackRate}
                                            hasMultipleQualities={hasMultipleQualities}
                                            hlsLevels={hlsLevels}
                                            availableQualities={availableQualities}
                                            handleQualityChange={handleQualityChange}
                                            getActiveVideo={getActiveVideo}
                                            setPlaybackRate={setPlaybackRate}
                                            floatingOnVideo={false}
                                            inlinePosition={true}
                                        />
                                    )}
                                </AnimatePresence>
                            </div>
                            <button
                                type="button"
                                onClick={toggleFullscreen}
                                className="touch-manipulation text-white/75 hover:text-white transition-colors"
                                aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
                            >
                                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                                    {isFullscreen ? (
                                        <>
                                            <polyline points="4 14 10 14 10 20" />
                                            <polyline points="20 10 14 10 14 4" />
                                            <line x1="10" y1="14" x2="3" y2="21" />
                                            <line x1="21" y1="3" x2="14" y2="10" />
                                        </>
                                    ) : (
                                        <>
                                            <polyline points="15 3 21 3 21 9" />
                                            <polyline points="9 21 3 21 3 15" />
                                            <line x1="21" y1="3" x2="14" y2="10" />
                                            <line x1="3" y1="21" x2="10" y2="14" />
                                        </>
                                    )}
                                </svg>
                            </button>
                        </div>
                    </div>
                ) : isCompactUi ? (
                    <div className="pointer-events-auto w-full bg-gradient-to-t from-black/90 via-black/40 to-transparent px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-10 sm:px-4">
                        <div className="flex items-center gap-2">
                            <button type="button" onClick={togglePlay} className="shrink-0 touch-manipulation p-1.5 text-white active:scale-95">
                                {isPlaying ? <Pause className={`${controlIconClass} fill-current`} /> : <Play className={`${controlIconClass} fill-current ml-0.5`} />}
                            </button>
                            <div
                                ref={progressBarRef}
                                className="relative flex h-8 min-w-0 flex-1 cursor-pointer items-center touch-manipulation"
                                onMouseDown={handleSeekStart}
                                onTouchStart={(e) => { e.stopPropagation(); handleSeekStart(e); }}
                            >
                                <div className="relative h-1 w-full overflow-hidden rounded-full bg-white/20 pointer-events-none">
                                    <div className="absolute inset-y-0 left-0 bg-white/35 transition-all duration-300" style={{ width: `${bufferedProgress}%` }} />
                                    <div className="absolute inset-y-0 left-0 z-10 bg-[var(--sbc-primary-600)]" style={{ width: `${progress}%` }} />
                                </div>
                            </div>
                            <span className={`shrink-0 font-medium tabular-nums text-white/90 ${timeClass}`}>{currentTime}/{duration}</span>
                            <button
                                type="button"
                                onClick={(e) => { e.stopPropagation(); setShowSettings(s => !s); setSettingsView('main'); }}
                                className={`shrink-0 touch-manipulation rounded-lg p-1.5 text-white/90 ${showSettings ? 'bg-white/15 text-blue-300' : ''}`}
                                aria-label="Settings"
                            >
                                <Settings className={controlIconClass} />
                            </button>
                            <button type="button" onClick={toggleFullscreen} className="shrink-0 touch-manipulation p-1.5 text-white/90" aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}>
                                {isFullscreen ? <Minimize className={controlIconClass} /> : <Maximize className={controlIconClass} />}
                            </button>
                        </div>
                    </div>
                ) : (
                    <div className="pointer-events-auto flex w-full items-center gap-4 bg-gradient-to-t from-black/90 to-transparent p-4 sm:p-6">

                        <button type="button" onClick={togglePlay} className="shrink-0 touch-manipulation p-1 text-white transition-transform active:scale-95">
                            {isPlaying ? <Pause className={`${controlIconClass} fill-current`} /> : <Play className={`${controlIconClass} fill-current`} />}
                        </button>

                        <div ref={progressBarRef} className="relative flex-grow group/slider cursor-pointer flex h-5 items-center" onMouseDown={handleSeekStart}>
                            <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10 relative pointer-events-none">
                                <div className="absolute top-0 left-0 h-full bg-white/40 transition-all duration-300" style={{ width: `${bufferedProgress}%` }} />
                                <div className="absolute top-0 left-0 h-full bg-[var(--sbc-primary-600)] shadow-[0_0_15px_rgba(43,58,140,0.5)] z-10" style={{ width: `${progress}%` }} />
                            </div>
                            <div className="absolute h-3 w-3 rounded-full bg-[var(--sbc-primary-600)] shadow-lg opacity-0 transition-opacity group-hover/slider:opacity-100 z-20"
                                style={{ left: `calc(${progress}% - 6px)`, top: '50%', transform: 'translateY(-50%)' }} />
                        </div>

                        <div className={`shrink-0 whitespace-nowrap font-semibold tabular-nums text-white ${timeClass}`}>{currentTime}/{duration}</div>

                        <div className="flex shrink-0 items-center gap-4">

                            <div className="relative" onMouseEnter={() => setShowVolumeSlider(true)} onMouseLeave={() => setShowVolumeSlider(false)}>
                                <AnimatePresence>
                                    {(showVolumeSlider || isDraggingVolume) && (
                                        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 10 }}
                                            className="absolute bottom-full left-1/2 -translate-x-1/2 mb-4 p-2 bg-zinc-900/95 backdrop-blur-md rounded-xl border border-white/10 flex flex-col items-center z-50 shadow-2xl select-none"
                                            onMouseDown={(e) => e.stopPropagation()}
                                        >
                                            <div className="w-8 h-32 flex items-center justify-center cursor-pointer volume-slider-bar"
                                                onMouseDown={(e) => { setIsDraggingVolume(true); handleVolumeChange(e); }}>
                                                <div className="w-1.5 h-24 bg-white/10 rounded-full relative overflow-hidden pointer-events-none">
                                                    <div className="absolute bottom-0 left-0 w-full bg-blue-500 transition-all duration-75" style={{ height: `${isMuted ? 0 : volume * 100}%` }} />
                                                </div>
                                            </div>
                                            <span className="text-[10px] font-bold text-white tabular-nums mb-2">{isMuted ? 0 : Math.round(volume * 100)}%</span>
                                        </motion.div>
                                    )}
                                </AnimatePresence>
                                <button type="button" onClick={toggleMute} className="p-1 text-white/90 transition-opacity hover:text-white">
                                    {isMuted ? <VolumeX className={controlIconClass} /> : <Volume2 className={controlIconClass} />}
                                </button>
                            </div>

                            {/* Settings */}
                            {(!qualities || qualities.length === 0) && downloadSpeedMbps && (
                                <div className="flex shrink-0 items-center gap-1.5 px-2 py-1 bg-black/40 rounded-[6px] text-white/90 border border-white/10 hidden sm:flex" title="Original video buffering speed">
                                    <div className="w-1.5 h-1.5 rounded-full bg-blue-500 animate-pulse"></div>
                                    <span className="text-[10px] font-bold tabular-nums tracking-wide">{downloadSpeedMbps} Mbps</span>
                                </div>
                            )}
                            <div className="relative">
                                <button type="button" onClick={(e) => { e.stopPropagation(); setShowSettings(s => !s); setSettingsView('main'); }}
                                    className={`touch-manipulation rounded-lg p-2 transition-all ${showSettings ? 'bg-white/5 text-blue-400' : 'text-white/80 hover:bg-white/5 hover:text-white'}`}>
                                    <Settings className={controlIconClass} />
                                    {isHD && <span className="absolute -top-1 -right-1 bg-red-600 text-[7px] font-black text-white px-1 rounded-[2px] shadow-sm leading-none flex items-center justify-center h-[9px] border border-black/20">HD</span>}
                                </button>

                                <AnimatePresence>
                                    {!useYtSettingsMenu && showSettings && (
                                        <YtPlayerSettings
                                            settingsView={settingsView}
                                            setSettingsView={setSettingsView}
                                            setShowSettings={setShowSettings}
                                            quality={quality}
                                            autoResolution={autoResolution}
                                            qualityLabel={qualityLabel}
                                            playbackRate={playbackRate}
                                            hasMultipleQualities={hasMultipleQualities}
                                            hlsLevels={hlsLevels}
                                            availableQualities={availableQualities}
                                            handleQualityChange={handleQualityChange}
                                            getActiveVideo={getActiveVideo}
                                            setPlaybackRate={setPlaybackRate}
                                            floatingOnVideo={false}
                                            isExpanded={false}
                                        />
                                    )}
                                </AnimatePresence>
                            </div>

                            <button
                                type="button"
                                onClick={toggleFullscreen}
                                className="touch-manipulation p-2 text-white transition-transform"
                                aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
                            >
                                {isFullscreen ? <Minimize className={controlIconClass} /> : <Maximize className={controlIconClass} />}
                            </button>
                        </div>
                    </div>
                )}
            </div>

            <AnimatePresence>
                {useYtSettingsMenu && !isSplitLayout && showSettings && (
                    <YtPlayerSettings
                        settingsView={settingsView}
                        setSettingsView={setSettingsView}
                        setShowSettings={setShowSettings}
                        quality={quality}
                        autoResolution={autoResolution}
                        qualityLabel={qualityLabel}
                        playbackRate={playbackRate}
                        hasMultipleQualities={hasMultipleQualities}
                        hlsLevels={hlsLevels}
                        availableQualities={availableQualities}
                        handleQualityChange={handleQualityChange}
                        getActiveVideo={getActiveVideo}
                        setPlaybackRate={setPlaybackRate}
                        floatingOnVideo={isTheaterLayout || isCompactUi}
                    />
                )}
            </AnimatePresence>

            <style jsx>{`
                .no-scrollbar::-webkit-scrollbar { display: none; }
                .no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
            `}</style>
        </div>
    );
};

export default VideoPlayer;