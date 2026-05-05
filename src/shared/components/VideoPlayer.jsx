import React, { useState, useRef, useEffect, useCallback } from 'react';
import { useSelector } from 'react-redux';
import { Play, Pause, Volume2, VolumeX, Maximize, Minimize, Settings, ChevronLeft, ChevronRight, Check, SkipForward, SkipBack, Loader2 } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import Hls from 'hls.js';
import { selectCurrentToken } from '../../store/authSlice';

// Only use hls.js for real HLS manifests. The same /api/transfer/stream/:id?key=... path
// is also used for progressive MP4 (e.g. uploadType "File"), which must use native <video>.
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

const VideoPlayer = ({ src, title, qualities = [], onClose }) => {
    const reduxToken = useSelector(selectCurrentToken);
    const authToken =
        reduxToken ||
        (typeof window !== 'undefined' ? window.localStorage.getItem('token') : null);
    const [isPlaying, setIsPlaying] = useState(false);
    const [progress, setProgress] = useState(0);
    const [currentTime, setCurrentTime] = useState('0:00');
    const [duration, setDuration] = useState('0:00');
    const [durationSec, setDurationSec] = useState(0);
    const [isMuted, setIsMuted] = useState(false);
    const [volume, setVolume] = useState(1);
    const [isFullscreen, setIsFullscreen] = useState(false);
    const [showSettings, setShowSettings] = useState(false);
    const [settingsView, setSettingsView] = useState('main');
    const [playbackRate, setPlaybackRate] = useState(1);
    const [quality, setQuality] = useState('Auto');
    const [currentSrc, setCurrentSrc] = useState(src);
    const [bufferedProgress, setBufferedProgress] = useState(0);
    const [isLoading, setIsLoading] = useState(true);
    const [showControls, setShowControls] = useState(true);
    const [hlsLevels, setHlsLevels] = useState([]);
    const [autoResolution, setAutoResolution] = useState('');
    const [isEnding, setIsEnding] = useState(false);
    const [isChangingQuality, setIsChangingQuality] = useState(false);
    const [snapshotUrl, setSnapshotUrl] = useState(null);
    const [shouldShowSpinner, setShouldShowSpinner] = useState(false);
    const [activeSlot, setActiveSlot] = useState(0);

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

    const destroyHlsSlot = useCallback((slot) => {
        const r = slot === 0 ? hlsSlot0Ref : hlsSlot1Ref;
        if (r.current) {
            try {
                r.current.destroy();
            } catch {
                /* ignore */
            }
            r.current = null;
        }
    }, []);

    const getActiveVideo = useCallback(() => (
        activeSlotRef.current === 0 ? videoSlot0Ref.current : videoSlot1Ref.current
    ), []);

    const getActiveHls = useCallback(() => (
        activeSlotRef.current === 0 ? hlsSlot0Ref.current : hlsSlot1Ref.current
    ), []);

    const slotIndexFromEl = useCallback((el) => {
        if (el === videoSlot0Ref.current) return 0;
        if (el === videoSlot1Ref.current) return 1;
        return -1;
    }, []);

    const makeHls = useCallback(() => new Hls({
        capLevelToPlayerSize: true,
        startLevel: -1,
        abrEwmaDefaultEstimate: 500000,
        abrBandWidthFactor: 0.8,
        abrBandWidthUpFactor: 0.5,
        abrEwmaFastLive: 3,
        abrEwmaSlowLive: 9,
        maxBufferLength: 30,
        maxMaxBufferLength: 60,
        backBufferLength: 30,
        maxBufferHole: 0.3,
        enableWorker: true,
        lowLatencyMode: false,
        progressive: true,
        appendErrorMaxRetry: 3,
        xhrSetup: (xhr) => {
            if (authToken) {
                xhr.setRequestHeader('Authorization', `Bearer ${authToken}`);
            }
        },
    }), [authToken]);

    useEffect(() => {
        return () => {
            destroyHlsSlot(0);
            destroyHlsSlot(1);
            if (controlsTimeoutRef.current) clearTimeout(controlsTimeoutRef.current);
            if (loadingTimeoutRef.current) clearTimeout(loadingTimeoutRef.current);
            if (bufferingTimeoutRef.current) clearTimeout(bufferingTimeoutRef.current);
        };
    }, [destroyHlsSlot]);

    useEffect(() => {
        const handleWaiting = (e) => {
            const slot = slotIndexFromEl(e.target);
            if (slot === -1 || slot !== activeSlotRef.current) return;
            if (isChangingQualityRef.current) return;
            if (bufferingTimeoutRef.current) clearTimeout(bufferingTimeoutRef.current);
            bufferingTimeoutRef.current = setTimeout(() => {
                if (!isChangingQualityRef.current) setShouldShowSpinner(true);
            }, 300);
        };

        const handlePlaying = (e) => {
            const slot = slotIndexFromEl(e.target);
            if (slot === -1 || slot !== activeSlotRef.current) return;
            if (bufferingTimeoutRef.current) {
                clearTimeout(bufferingTimeoutRef.current);
                bufferingTimeoutRef.current = null;
            }
            setShouldShowSpinner(false);
            setIsLoading(false);
            isChangingQualityRef.current = false;
            setIsChangingQuality(false);
            setTimeout(() => setSnapshotUrl(null), 200);
        };

        const handlePause = (e) => {
            const slot = slotIndexFromEl(e.target);
            if (slot === -1 || slot !== activeSlotRef.current) return;
            if (bufferingTimeoutRef.current) {
                clearTimeout(bufferingTimeoutRef.current);
                bufferingTimeoutRef.current = null;
            }
            setShouldShowSpinner(false);
        };

        const v0 = videoSlot0Ref.current;
        const v1 = videoSlot1Ref.current;
        const slots = [v0, v1].filter(Boolean);
        slots.forEach((video) => {
            video.addEventListener('waiting', handleWaiting);
            video.addEventListener('playing', handlePlaying);
            video.addEventListener('pause', handlePause);
        });

        return () => {
            slots.forEach((video) => {
                video.removeEventListener('waiting', handleWaiting);
                video.removeEventListener('playing', handlePlaying);
                video.removeEventListener('pause', handlePause);
            });
            if (bufferingTimeoutRef.current) clearTimeout(bufferingTimeoutRef.current);
        };
    }, [slotIndexFromEl]);

    const captureFrame = () => {
        const video = getActiveVideo();
        if (!video) return null;
        try {
            const canvas = document.createElement('canvas');
            canvas.width = video.videoWidth || 640;
            canvas.height = video.videoHeight || 360;
            const ctx = canvas.getContext('2d');
            ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
            return canvas.toDataURL('image/jpeg', 0.8);
        } catch (e) {
            return null;
        }
    };

    const resetControlsTimeout = useCallback(() => {
        setShowControls(true);
        if (controlsTimeoutRef.current) clearTimeout(controlsTimeoutRef.current);
        if (isPlaying) {
            controlsTimeoutRef.current = setTimeout(() => {
                setShowControls(false);
                setShowSettings(false);
            }, 3000);
        }
    }, [isPlaying]);

    useEffect(() => {
        resetControlsTimeout();
    }, [resetControlsTimeout]);

    // ── HLS initialization ────────────────────────────────────────────────────
    useEffect(() => {
        const video0 = videoSlot0Ref.current;
        const video1 = videoSlot1Ref.current;
        if (!video0 || !src) return;

        qualityPreloadTokenRef.current += 1;

        destroyHlsSlot(0);
        destroyHlsSlot(1);

        if (video1) {
            video1.pause();
            try {
                video1.removeAttribute('src');
                video1.load?.();
            } catch {
                /* ignore */
            }
        }

        activeSlotRef.current = 0;
        setActiveSlot(0);

        setIsLoading(true);
        setQuality('Auto');
        setCurrentSrc(src);

        const video = video0;
        const isHLS = isHlsSource(src);

        if (isHLS && Hls.isSupported()) {
            const hls = makeHls();
            hlsSlot0Ref.current = hls;
            hls.loadSource(src);
            hls.attachMedia(video);

            hls.on(Hls.Events.MANIFEST_PARSED, (event, data) => {
                setHlsLevels(data.levels);
                if (data.levels && data.levels.length > 0) {
                    setAutoResolution(`${data.levels[0].height}p`);
                }
                video.play().catch(() => { });
            });

            hls.on(Hls.Events.LEVEL_SWITCHED, (event, data) => {
                const level = hls.levels[data.level];
                if (level) setAutoResolution(`${level.height}p`);
            });

            hls.on(Hls.Events.ERROR, (event, data) => {
                if (data.fatal) {
                    switch (data.type) {
                        case Hls.ErrorTypes.NETWORK_ERROR:
                            hls.startLoad();
                            break;
                        case Hls.ErrorTypes.MEDIA_ERROR:
                            hls.recoverMediaError();
                            break;
                        default:
                            hls.destroy();
                            break;
                    }
                }
            });
        } else {
            video.src = src;
            video.play().catch(() => { });
        }
    }, [src, authToken, destroyHlsSlot, makeHls]);

    const beginBackgroundQualitySwitch = useCallback((qUrl) => {
        qualityPreloadTokenRef.current += 1;
        const token = qualityPreloadTokenRef.current;

        const activeIdx = activeSlotRef.current;
        const inactiveIdx = 1 - activeIdx;
        const activeEl = activeIdx === 0 ? videoSlot0Ref.current : videoSlot1Ref.current;
        const inactiveEl = inactiveIdx === 0 ? videoSlot0Ref.current : videoSlot1Ref.current;

        if (!activeEl || !inactiveEl || !qUrl) return;

        destroyHlsSlot(inactiveIdx);
        inactiveEl.pause();
        try {
            inactiveEl.removeAttribute('src');
            inactiveEl.load?.();
        } catch {
            /* ignore */
        }

        const t = activeEl.currentTime;
        const wasPlaying = !activeEl.paused;
        const vol = activeEl.volume;
        const muted = activeEl.muted;
        const pbRate = activeEl.playbackRate;

        inactiveEl.muted = true;
        inactiveEl.volume = 0;

        let finalized = false;
        const finalizeSwap = () => {
            if (finalized || qualityPreloadTokenRef.current !== token) return;
            finalized = true;

            inactiveEl.volume = vol;
            inactiveEl.muted = muted;
            inactiveEl.playbackRate = pbRate;

            activeSlotRef.current = inactiveIdx;
            setActiveSlot(inactiveIdx);
            setCurrentSrc(qUrl);

            const nhls = inactiveIdx === 0 ? hlsSlot0Ref.current : hlsSlot1Ref.current;
            if (nhls?.levels?.length) {
                setHlsLevels(nhls.levels);
                const ci = nhls.currentLevel;
                const lv = ci >= 0 ? nhls.levels[ci] : nhls.levels[0];
                if (lv) setAutoResolution(`${lv.height}p`);
                nhls.off(Hls.Events.LEVEL_SWITCHED);
                nhls.on(Hls.Events.LEVEL_SWITCHED, (event, data) => {
                    const level = nhls.levels[data.level];
                    if (level) setAutoResolution(`${level.height}p`);
                });
            }

            activeEl.pause();
            destroyHlsSlot(activeIdx);
            try {
                activeEl.removeAttribute('src');
                activeEl.load?.();
            } catch {
                /* ignore */
            }

            if (!wasPlaying) {
                inactiveEl.pause();
            }
        };

        let seekHandled = false;
        let seekFallbackTimer;

        const afterSeek = () => {
            if (seekHandled || qualityPreloadTokenRef.current !== token) return;
            seekHandled = true;
            if (seekFallbackTimer != null) window.clearTimeout(seekFallbackTimer);

            inactiveEl.volume = vol;
            inactiveEl.muted = muted;
            inactiveEl.playbackRate = pbRate;

            if (wasPlaying) {
                inactiveEl.play().catch(() => finalizeSwap());
                inactiveEl.addEventListener('playing', finalizeSwap, { once: true });
                window.setTimeout(() => finalizeSwap(), 2500);
            } else {
                finalizeSwap();
            }
        };

        const runSeekChain = () => {
            if (qualityPreloadTokenRef.current !== token) return;
            const dur = inactiveEl.duration;
            const safeT = Number.isFinite(dur) && dur > 0
                ? Math.min(Math.max(0, t), Math.max(0, dur - 0.05))
                : t;
            inactiveEl.currentTime = safeT;
            inactiveEl.addEventListener('seeked', afterSeek, { once: true });
            seekFallbackTimer = window.setTimeout(() => {
                if (seekHandled || qualityPreloadTokenRef.current !== token) return;
                if (!inactiveEl.seeking) {
                    afterSeek();
                }
            }, 750);
        };

        if (isHlsSource(qUrl) && Hls.isSupported()) {
            const hls = makeHls();
            if (inactiveIdx === 0) {
                hlsSlot0Ref.current = hls;
            } else {
                hlsSlot1Ref.current = hls;
            }

            hls.loadSource(qUrl);
            hls.attachMedia(inactiveEl);

            hls.once(Hls.Events.MANIFEST_PARSED, () => {
                if (qualityPreloadTokenRef.current !== token) return;
                runSeekChain();
            });

            hls.on(Hls.Events.ERROR, (event, data) => {
                if (qualityPreloadTokenRef.current !== token) return;
                if (!data.fatal) return;
                destroyHlsSlot(inactiveIdx);
                qualityPreloadTokenRef.current += 1;
            });
        } else {
            inactiveEl.src = qUrl;
            const onMeta = () => {
                inactiveEl.removeEventListener('loadedmetadata', onMeta);
                if (qualityPreloadTokenRef.current !== token) return;
                runSeekChain();
            };
            inactiveEl.addEventListener('loadedmetadata', onMeta);
            inactiveEl.addEventListener('error', () => {
                inactiveEl.removeEventListener('loadedmetadata', onMeta);
                destroyHlsSlot(inactiveIdx);
                qualityPreloadTokenRef.current += 1;
            }, { once: true });
        }
    }, [destroyHlsSlot, makeHls]);

    const handleQualityChange = (qLabel, levelIndex, qUrl) => {
        const activeVideo = getActiveVideo();
        if (!activeVideo) return;

        const video = activeVideo;
        const wasPlaying = !video.paused;
        const time = video.currentTime;
        const restorePlayback = () => {
            video.currentTime = time;
            if (wasPlaying) {
                video.play().catch(() => { });
            }
        };

        setQuality(qLabel);
        setShowSettings(false);

        if (qLabel === 'Auto') {
            const hls = getActiveHls();
            if (hls) {
                hls.currentLevel = -1;
                hls.loadLevel = -1;
                hls.nextLevel = -1;
            }
            isChangingQualityRef.current = false;
            setIsChangingQuality(false);
            setSnapshotUrl(null);
            restorePlayback();
            return;
        }

        const activeHls = getActiveHls();
        if (activeHls && activeHls.levels.length > 0) {
            let targetLevel = levelIndex;
            if (targetLevel === undefined || targetLevel === -1) {
                const h = parseInt(qLabel, 10);
                targetLevel = activeHls.levels.findIndex(l =>
                    (!Number.isNaN(h) && Math.abs(l.height - h) < 10) ||
                    (String(qLabel).toLowerCase().includes('4k') && l.height >= 2160)
                );
            }
            if (targetLevel !== -1 && activeHls.levels[targetLevel]) {
                activeHls.currentLevel = targetLevel;
                activeHls.loadLevel = targetLevel;
                isChangingQualityRef.current = false;
                setIsChangingQuality(false);
                setSnapshotUrl(null);
                restorePlayback();
                return;
            }
        }

        if (!qUrl || qUrl === currentSrc) return;

        beginBackgroundQualitySwitch(qUrl);
    };

    const fmt = (t) => {
        if (isNaN(t)) return '0:00';
        const h = Math.floor(t / 3600);
        const m = Math.floor((t % 3600) / 60);
        const s = Math.floor(t % 60);
        if (h > 0) return `${h}:${m < 10 ? '0' : ''}${m}:${s < 10 ? '0' : ''}${s}`;
        return `${m}:${s < 10 ? '0' : ''}${s}`;
    };

    const togglePlay = (e) => {
        e?.stopPropagation();
        const v = getActiveVideo();
        if (!v) return;
        if (v.paused) {
            v.play().catch(() => { });
        } else {
            v.pause();
        }
        resetControlsTimeout();
    };

    const handleSeek = (e) => {
        e?.stopPropagation();
        const bar = e.currentTarget;
        const rect = bar.getBoundingClientRect();
        const pct = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
        const v = getActiveVideo();
        if (v && v.duration) {
            v.currentTime = pct * v.duration;
            setProgress(pct * 100);
        }
    };

    const [isDraggingVolume, setIsDraggingVolume] = useState(false);

    const handleVolumeChange = (e) => {
        e?.stopPropagation();
        const bar = e.currentTarget;
        const rect = bar.getBoundingClientRect();
        const val = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
        setVolume(val);
        const v = getActiveVideo();
        if (v) {
            v.volume = val;
            v.muted = val === 0;
            setIsMuted(val === 0);
        }
    };

    const onVolumeMouseDown = (e) => {
        setIsDraggingVolume(true);
        handleVolumeChange(e);
    };

    useEffect(() => {
        if (!isDraggingVolume) return;
        const onMouseMove = (e) => {
            const bar = containerRef.current?.querySelector('.volume-slider-bar');
            if (bar) {
                const rect = bar.getBoundingClientRect();
                const val = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
                setVolume(val);
                const v = getActiveVideo();
                if (v) {
                    v.volume = val;
                    v.muted = val === 0;
                    setIsMuted(val === 0);
                }
            }
        };
        const onMouseUp = () => setIsDraggingVolume(false);
        window.addEventListener('mousemove', onMouseMove);
        window.addEventListener('mouseup', onMouseUp);
        return () => {
            window.removeEventListener('mousemove', onMouseMove);
            window.removeEventListener('mouseup', onMouseUp);
        };
    }, [isDraggingVolume, getActiveVideo]);

    const toggleMute = (e) => {
        e?.stopPropagation();
        const v = getActiveVideo();
        if (v) {
            const newMuted = !isMuted;
            v.muted = newMuted;
            setIsMuted(newMuted);
            if (!newMuted && volume === 0) {
                setVolume(0.5);
                v.volume = 0.5;
            }
        }
    };

    const toggleFullscreen = (e) => {
        e?.stopPropagation();
        if (!document.fullscreenElement) {
            containerRef.current?.requestFullscreen().catch(() => { });
        } else {
            document.exitFullscreen();
        }
    };

    const skip = (seconds) => {
        const v = getActiveVideo();
        if (v) {
            v.currentTime += seconds;
        }
    };

    useEffect(() => {
        const handler = () => setIsFullscreen(!!document.fullscreenElement);
        document.addEventListener('fullscreenchange', handler);

        const handleKeyDown = (e) => {
            if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
            switch (e.key.toLowerCase()) {
                case ' ':
                case 'k':
                    e.preventDefault();
                    togglePlay();
                    break;
                case 'f':
                    e.preventDefault();
                    toggleFullscreen();
                    break;
                case 'm':
                    e.preventDefault();
                    toggleMute();
                    break;
                case 'arrowright':
                    e.preventDefault();
                    skip(10);
                    break;
                case 'arrowleft':
                    e.preventDefault();
                    skip(-10);
                    break;
                case 'arrowup':
                    e.preventDefault();
                    setVolume(prev => {
                        const next = Math.min(1, prev + 0.1);
                        const v = getActiveVideo();
                        if (v) v.volume = next;
                        return next;
                    });
                    break;
                case 'arrowdown':
                    e.preventDefault();
                    setVolume(prev => {
                        const next = Math.max(0, prev - 0.1);
                        const v = getActiveVideo();
                        if (v) v.volume = next;
                        return next;
                    });
                    break;
                default:
                    break;
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => {
            document.removeEventListener('fullscreenchange', handler);
            window.removeEventListener('keydown', handleKeyDown);
        };
    }, [togglePlay, toggleMute, toggleFullscreen, getActiveVideo]);

    const lastClickTime = useRef(0);
    const handleVideoClick = (e) => {
        const now = Date.now();
        if (now - lastClickTime.current < 300) {
            toggleFullscreen(e);
        } else {
            togglePlay(e);
        }
        lastClickTime.current = now;
    };

    // Sort qualities highest → lowest so 2160p appears at top
    const availableQualities = qualities
        .filter(q => q.label !== 'HLS_Master' && q.label !== 'Original')
        .sort((a, b) => {
            const ha = parseInt(a.label) || 0;
            const hb = parseInt(b.label) || 0;
            return hb - ha;
        });

    const currentRes = quality === 'Auto' ? autoResolution : quality;
    const isHD = currentRes && (
        parseInt(currentRes) >= 720 ||
        currentRes.toLowerCase().includes('4k') ||
        currentRes.toLowerCase().includes('original')
    );

    const hasMultipleQualities = hlsLevels.length > 1 || availableQualities.length > 1;

    // Actual video stats helper
    const getActualResLabel = () => {
        const height = getActiveVideo()?.videoHeight;
        if (!height) return '';
        if (height >= 2160) return '4K';
        if (height >= 1440) return '2K';
        if (height >= 1080) return '1080p';
        if (height >= 720) return '720p';
        if (height >= 480) return '480p';
        return `${height}p`;
    };

    const actualRes = getActualResLabel();

    // Label helper — show "4K" badge for 2160p
    const qualityLabel = (label) => {
        if (label === '2160p') return '4K';
        if (label === '1440p') return '1440p';
        return label;
    };

    return (
        <div
            ref={containerRef}
            className="relative w-full aspect-video bg-black rounded-2xl overflow-hidden group shadow-[0_20px_50px_rgba(0,0,0,0.5)] border border-white/5 select-none"
            onMouseMove={resetControlsTimeout}
            onMouseLeave={() => isPlaying && setShowControls(false)}
            onContextMenu={(e) => e.preventDefault()}
        >
            {[0, 1].map((slot) => (
                <video
                    key={slot}
                    ref={slot === 0 ? videoSlot0Ref : videoSlot1Ref}
                    className={`absolute inset-0 w-full h-full object-contain cursor-default transition-opacity duration-150 ${activeSlot === slot ? 'z-10 opacity-100' : 'z-0 opacity-0 pointer-events-none'}`}
                    onContextMenu={(e) => e.preventDefault()}
                    onTimeUpdate={(e) => {
                        if (slot !== activeSlotRef.current) return;
                        const cur = e.target;
                        if (cur) {
                            setCurrentTime(fmt(cur.currentTime));
                            if (cur.duration > 0) setProgress((cur.currentTime / cur.duration) * 100);
                        }
                        if (cur && cur.buffered.length > 0 && cur.duration > 0) {
                            const end = cur.buffered.end(cur.buffered.length - 1);
                            setBufferedProgress((end / cur.duration) * 100);
                        }
                    }}
                    onLoadedMetadata={(e) => {
                        if (slot !== activeSlotRef.current) return;
                        const cur = e.target;
                        if (cur) {
                            setDuration(fmt(cur.duration));
                            setDurationSec(cur.duration);
                            setIsLoading(false);
                        }
                    }}
                    onPlay={() => { setIsPlaying(true); setIsEnding(false); }}
                    onPause={() => setIsPlaying(false)}
                    onEnded={() => { setIsPlaying(false); setIsEnding(true); }}
                    onClick={handleVideoClick}
                    playsInline
                    preload="auto"
                    crossOrigin="anonymous"
                    autoPlay={false}
                />
            ))}

            <AnimatePresence>
                {snapshotUrl && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.2 }}
                        className="absolute inset-0 z-10"
                    >
                        <img src={snapshotUrl} className="w-full h-full object-contain" alt="" />
                    </motion.div>
                )}
            </AnimatePresence>

            <AnimatePresence>
                {shouldShowSpinner && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="absolute inset-0 flex items-center justify-center z-30 pointer-events-none bg-black/5"
                    >
                        <Loader2 className="w-12 h-12 text-blue-500 animate-spin" />
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Big play overlay */}
            <AnimatePresence>
                {!isPlaying && !isLoading && (
                    <motion.div
                        initial={{ opacity: 0, scale: 0.9 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.9 }}
                        className="absolute inset-0 flex items-center justify-center z-10 pointer-events-none"
                    >
                        <div
                            className="w-20 h-20 rounded-full bg-blue-600/90 backdrop-blur-md flex items-center justify-center pointer-events-auto cursor-pointer hover:scale-110 active:scale-95 transition-all shadow-[0_0_40px_rgba(37,99,235,0.4)] border border-white/30"
                            onClick={togglePlay}
                        >
                            {isEnding ? (
                                <div className="flex flex-col items-center gap-1">
                                    <SkipBack className="w-8 h-8 text-white rotate-180" />
                                    <span className="text-[10px] font-bold text-white uppercase">Replay</span>
                                </div>
                            ) : (
                                <Play className="w-8 h-8 text-white fill-white ml-1" />
                            )}
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Controls Overlay */}
            <div className={`absolute inset-0 z-20 transition-opacity duration-500 bg-gradient-to-t from-black/80 via-transparent to-black/30 pointer-events-none ${showControls ? 'opacity-100' : 'opacity-0'}`}>

                {/* Top bar */}
                <div className="absolute top-0 left-0 w-full p-6 flex items-center justify-between pointer-events-auto">
                    <div className="flex flex-col">
                        <h3 className="text-white font-bold text-lg drop-shadow-md truncate max-w-md">{title}</h3>
                        <div className="flex items-center gap-2 mt-1">
                            {actualRes && (
                                <span className="px-2 py-0.5 bg-blue-600 text-[10px] font-black text-white rounded uppercase tracking-tighter shadow-lg shadow-blue-500/30">
                                    {actualRes}
                                </span>
                            )}
                        </div>
                    </div>
                </div>

                {/* Bottom controls */}
                <div className="absolute bottom-0 left-0 w-full p-4 sm:p-6 flex items-center gap-4 pointer-events-auto bg-gradient-to-t from-black/90 to-transparent">

                    <button onClick={togglePlay} className="text-white hover:scale-110 transition-transform active:scale-95 flex-shrink-0">
                        {isPlaying ? <Pause className="w-5 h-5 fill-current" /> : <Play className="w-5 h-5 fill-current" />}
                    </button>

                    <div className="relative flex-grow group/slider cursor-pointer h-1.5 flex items-center" onClick={handleSeek}>
                        <div className="h-1.5 w-full bg-white/10 rounded-full overflow-hidden relative">
                            <div
                                className="absolute top-0 left-0 h-full bg-white/40 transition-all duration-300"
                                style={{ width: `${bufferedProgress}%` }}
                            />
                            <div
                                className="absolute top-0 left-0 h-full bg-[#2b3a8c] shadow-[0_0_15px_rgba(43,58,140,0.5)] z-10"
                                style={{ width: `${progress}%` }}
                            />
                        </div>
                        <div
                            className="absolute w-3 h-3 bg-[#2b3a8c] rounded-full shadow-lg opacity-0 group-hover/slider:opacity-100 transition-opacity z-20"
                            style={{ left: `calc(${progress}% - 6px)` }}
                        />
                    </div>

                    <div className="text-white font-medium text-[13px] tabular-nums flex-shrink-0 whitespace-nowrap">
                        {currentTime}/{duration}
                    </div>

                    <div className="flex items-center gap-4 flex-shrink-0">
                        {/* Volume controls with expandable slider */}
                        <div className="flex items-center group/volume gap-2">
                            <button onClick={toggleMute} className="text-white/90 hover:text-white transition-opacity flex-shrink-0">
                                {isMuted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
                            </button>
                            
                            <div 
                                className={`${isDraggingVolume ? 'w-20' : 'w-0 group-hover/volume:w-20'} overflow-hidden transition-all duration-300 h-1 flex items-center cursor-pointer volume-slider-bar`}
                                onMouseDown={onVolumeMouseDown}
                            >
                                <div className="w-20 h-1 bg-white/20 rounded-full relative">
                                    <div 
                                        className="absolute top-0 left-0 h-full bg-white rounded-full"
                                        style={{ width: `${isMuted ? 0 : volume * 100}%` }}
                                    />
                                </div>
                            </div>
                        </div>

                        <div className="relative">
                            <button
                                onClick={(e) => { e.stopPropagation(); setShowSettings(s => !s); setSettingsView('main'); }}
                                className={`relative transition-all ${showSettings ? 'text-blue-400' : 'text-white/90 hover:text-white'}`}
                            >
                                <Settings className="w-5 h-5" />
                                {isHD && (
                                    <span className="absolute -top-1.5 -right-1.5 bg-red-600 text-[8px] font-black text-white px-0.5 rounded-[2px] shadow-sm leading-none flex items-center justify-center min-w-[12px] h-[10px] border-[0.5px] border-black/20">
                                        HD
                                    </span>
                                )}
                            </button>

                            <AnimatePresence>
                                {showSettings && (
                                    <motion.div
                                        initial={{ opacity: 0, y: 10, scale: 0.95 }}
                                        animate={{ opacity: 1, y: 0, scale: 1 }}
                                        exit={{ opacity: 0, y: 10, scale: 0.95 }}
                                        className="absolute bottom-full right-0 mb-6 bg-[#161618]/95 backdrop-blur-2xl rounded-2xl border border-white/10 w-64 overflow-hidden z-50 shadow-[0_10px_40px_rgba(0,0,0,0.6)]"
                                        onClick={e => e.stopPropagation()}
                                    >
                                        {settingsView === 'main' && (
                                            <div className="p-2 flex flex-col divide-y divide-white/5">
                                                <div className="px-4 py-3 text-xs font-bold text-white/40 uppercase tracking-widest">Settings</div>
                                                
                                                {hasMultipleQualities && (
                                                    <button
                                                        className="w-full px-4 py-3.5 hover:bg-white/5 flex items-center justify-between text-sm transition-colors text-white"
                                                        onClick={() => setSettingsView('quality')}
                                                    >
                                                        <div className="flex items-center gap-3">
                                                            <div className="w-8 h-8 rounded-lg bg-blue-500/10 flex items-center justify-center">
                                                                <Maximize className="w-4 h-4 text-blue-400" />
                                                            </div>
                                                            <span>Quality</span>
                                                        </div>
                                                        <div className="flex items-center text-blue-400 font-bold gap-1">
                                                            {quality === 'Auto' ? (autoResolution ? `Auto ${autoResolution}` : 'Auto') : qualityLabel(quality)}
                                                            <ChevronRight className="w-4 h-4 opacity-50" />
                                                        </div>
                                                    </button>
                                                )}
                                                <button
                                                    className="w-full px-4 py-3.5 hover:bg-white/5 flex items-center justify-between text-sm transition-colors text-white"
                                                    onClick={() => setSettingsView('speed')}
                                                >
                                                    <div className="flex items-center gap-3">
                                                        <div className="w-8 h-8 rounded-lg bg-emerald-500/10 flex items-center justify-center">
                                                            <Settings className="w-4 h-4 text-emerald-400" />
                                                        </div>
                                                        <span>Speed</span>
                                                    </div>
                                                    <div className="flex items-center text-emerald-400 font-bold gap-1">
                                                        {playbackRate === 1 ? 'Normal' : `${playbackRate}x`}
                                                        <ChevronRight className="w-4 h-4 opacity-50" />
                                                    </div>
                                                </button>
                                            </div>
                                        )}

                                        {settingsView === 'quality' && (
                                            <div className="p-2 flex flex-col">
                                                <button
                                                    className="w-full px-4 py-3.5 flex items-center gap-3 text-sm font-bold text-white/40 hover:text-white transition-colors"
                                                    onClick={() => setSettingsView('main')}
                                                >
                                                    <ChevronLeft className="w-4 h-4" /> Qualities
                                                </button>
                                                <div className="flex flex-col gap-1 max-h-64 overflow-y-auto no-scrollbar">

                                                    {/* Auto option */}
                                                    <button
                                                        className={`w-full px-4 py-3 rounded-xl flex items-center justify-between text-sm transition-all ${quality === 'Auto' ? 'bg-blue-600 text-white' : 'hover:bg-white/5 text-white/70'}`}
                                                        onClick={() => handleQualityChange('Auto')}
                                                    >
                                                        <div className="flex flex-col items-start leading-none">
                                                            <span className="font-bold">Auto</span>
                                                            <span className="text-[10px] opacity-60 mt-1">Adjusts to your connection</span>
                                                        </div>
                                                        {quality === 'Auto' && <Check className="w-4 h-4" />}
                                                    </button>

                                                    {/* Quality levels from master playlist (hls.js ABR levels) */}
                                                    {hlsLevels.length > 0 && [...hlsLevels]
                                                        .sort((a, b) => b.height - a.height)
                                                        .map((level, idx) => {
                                                            const label = `${level.height}p`;
                                                            const originalIdx = hlsLevels.indexOf(level);
                                                            return (
                                                                <button
                                                                    key={`level-${idx}`}
                                                                    className={`w-full px-4 py-3 rounded-xl flex items-center justify-between text-sm transition-all ${quality === label ? 'bg-blue-600 text-white' : 'hover:bg-white/5 text-white/70'}`}
                                                                    onClick={() => handleQualityChange(label, originalIdx)}
                                                                >
                                                                    <div className="flex items-center gap-2">
                                                                        <span className="font-bold">{qualityLabel(label)}</span>
                                                                        {level.height >= 1080 && (
                                                                            <span className="text-[9px] bg-white/10 px-1.5 py-0.5 rounded font-bold">
                                                                                {level.height >= 2160 ? '4K' : 'HD'}
                                                                            </span>
                                                                        )}
                                                                    </div>
                                                                    {quality === label && <Check className="w-4 h-4" />}
                                                                </button>
                                                            );
                                                        })
                                                    }

                                                    {/* Fallback: separate quality files (no master playlist) */}
                                                    {hlsLevels.length === 0 && availableQualities.map((q, idx) => (
                                                        <button
                                                            key={idx}
                                                            className={`w-full px-4 py-3 rounded-xl flex items-center justify-between text-sm transition-all ${quality === q.label ? 'bg-blue-600 text-white' : 'hover:bg-white/5 text-white/70'}`}
                                                            onClick={() => handleQualityChange(q.label, undefined, q.url)}
                                                        >
                                                            <div className="flex items-center gap-2">
                                                                <span className="font-bold">{qualityLabel(q.label)}</span>
                                                                {parseInt(q.label) >= 1080 && (
                                                                    <span className="text-[9px] bg-white/10 px-1.5 py-0.5 rounded font-bold">
                                                                        {parseInt(q.label) >= 2160 ? '4K' : 'HD'}
                                                                    </span>
                                                                )}
                                                            </div>
                                                            {quality === q.label && <Check className="w-4 h-4" />}
                                                        </button>
                                                    ))}
                                                </div>
                                            </div>
                                        )}

                                        {settingsView === 'speed' && (
                                            <div className="p-2 flex flex-col">
                                                <button
                                                    className="w-full px-4 py-3.5 flex items-center gap-3 text-sm font-bold text-white/40 hover:text-white transition-colors"
                                                    onClick={() => setSettingsView('main')}
                                                >
                                                    <ChevronLeft className="w-4 h-4" /> Playback Speed
                                                </button>
                                                <div className="flex flex-col gap-1">
                                                    {[0.5, 0.75, 1, 1.25, 1.5, 2].map(rate => (
                                                        <button
                                                            key={rate}
                                                            className={`w-full px-4 py-3 rounded-xl flex items-center justify-between text-sm transition-all ${playbackRate === rate ? 'bg-emerald-600 text-white' : 'hover:bg-white/5 text-white/70'}`}
                                                            onClick={() => {
                                                                setPlaybackRate(rate);
                                                                const v = getActiveVideo();
                                                                if (v) v.playbackRate = rate;
                                                                setShowSettings(false);
                                                            }}
                                                        >
                                                            <span className="font-bold">{rate === 1 ? 'Normal' : `${rate}x`}</span>
                                                            {playbackRate === rate && <Check className="w-4 h-4" />}
                                                        </button>
                                                    ))}
                                                </div>
                                            </div>
                                        )}
                                    </motion.div>
                                )}
                            </AnimatePresence>
                        </div>

                        <button onClick={toggleFullscreen} className="text-white hover:scale-110 transition-transform">
                            {isFullscreen ? <Minimize className="w-5 h-5" /> : <Maximize className="w-5 h-5" />}
                        </button>
                    </div>
                </div>
            </div>

            <style jsx>{`
                .no-scrollbar::-webkit-scrollbar { display: none; }
                .no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
            `}</style>
        </div>
    );
};

export default VideoPlayer;