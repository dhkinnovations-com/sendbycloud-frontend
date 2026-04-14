import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Play, Pause, Volume2, VolumeX, Maximize, Minimize, Settings, ChevronLeft, ChevronRight, Check, SkipForward, SkipBack, Loader2 } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import Hls from 'hls.js';

const VideoPlayer = ({ src, title, resolution, qualities = [], onClose }) => {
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
    const [currentLevel, setCurrentLevel] = useState(-1);
    const [autoResolution, setAutoResolution] = useState('');
    const [isEnding, setIsEnding] = useState(false);
    const [isChangingQuality, setIsChangingQuality] = useState(false);
    const [snapshotUrl, setSnapshotUrl] = useState(null);
    const [shouldShowSpinner, setShouldShowSpinner] = useState(false);

    const videoRef = useRef(null);
    const containerRef = useRef(null);
    const hlsRef = useRef(null);
    const controlsTimeoutRef = useRef(null);
    const loadingTimeoutRef = useRef(null);
    const isChangingQualityRef = useRef(false);
    const bufferingTimeoutRef = useRef(null);

    useEffect(() => {
        return () => {
            if (hlsRef.current) {
                hlsRef.current.destroy();
                hlsRef.current = null;
            }
            if (controlsTimeoutRef.current) clearTimeout(controlsTimeoutRef.current);
            if (loadingTimeoutRef.current) clearTimeout(loadingTimeoutRef.current);
            if (bufferingTimeoutRef.current) clearTimeout(bufferingTimeoutRef.current);
        };
    }, []);


    useEffect(() => {
        const video = videoRef.current;
        if (!video) return;

        const handleWaiting = () => {
            if (isChangingQualityRef.current) return;
            if (bufferingTimeoutRef.current) clearTimeout(bufferingTimeoutRef.current);
            bufferingTimeoutRef.current = setTimeout(() => {
                if (!isChangingQualityRef.current) setShouldShowSpinner(true);
            }, 300);
        };

        const handlePlaying = () => {
            if (bufferingTimeoutRef.current) {
                clearTimeout(bufferingTimeoutRef.current);
                bufferingTimeoutRef.current = null;
            }
            setShouldShowSpinner(false);
            setIsLoading(false);
            // ✅ Clear quality change flags
            isChangingQualityRef.current = false;
            setIsChangingQuality(false);
            // ✅ Clear freeze frame after video actually starts playing
            setTimeout(() => setSnapshotUrl(null), 200);
        };

        const handlePause = () => {
            if (bufferingTimeoutRef.current) {
                clearTimeout(bufferingTimeoutRef.current);
                bufferingTimeoutRef.current = null;
            }
            setShouldShowSpinner(false);
        };

        video.addEventListener('waiting', handleWaiting);
        video.addEventListener('playing', handlePlaying);
        video.addEventListener('pause', handlePause);

        return () => {
            video.removeEventListener('waiting', handleWaiting);
            video.removeEventListener('playing', handlePlaying);
            video.removeEventListener('pause', handlePause);
            if (bufferingTimeoutRef.current) clearTimeout(bufferingTimeoutRef.current);
        };
    }, []);

    const captureFrame = () => {
        if (!videoRef.current) return null;
        try {
            const canvas = document.createElement('canvas');
            canvas.width = videoRef.current.videoWidth || 640;
            canvas.height = videoRef.current.videoHeight || 360;
            const ctx = canvas.getContext('2d');
            ctx.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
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

    // ✅ HLS initialization
    useEffect(() => {
        const video = videoRef.current;
        if (!video || !src) return;

        setIsLoading(true);
        setQuality('Auto');

        if (hlsRef.current) {
            hlsRef.current.destroy();
            hlsRef.current = null;
        }

        const isHLS = src.includes('.m3u8');

        if (isHLS && Hls.isSupported()) {
            const hls = new Hls({
                capLevelToPlayerSize: false,
                autoStartLoad: true,
                startLevel: 0,                    // ✅ Start at lowest quality immediately (was -1)
                abrEwmaDefaultEstimate: 1000000,  // ✅ Assume 1Mbps initially (was 500k)
                abrBandWidthFactor: 0.9,
                abrBandWidthUpFactor: 0.7,
                maxBufferLength: 8,               // ✅ Only need 8s to start (was 30s)
                maxMaxBufferLength: 30,           // ✅ Max 30s buffer (was 60s)
                maxBufferHole: 0.5,
                backBufferLength: 5,              // ✅ Keep 5s back buffer (was 30s)
                enableWorker: true,
                lowLatencyMode: false,            // ✅ OFF — not live streaming (was true)
                fPMLog: false,
                progressive: true,
                appendErrorMaxRetry: 3,
                currPlaylistRetryMaxIntvl: 0,
                manualLevelSelectionId: -1,
            });

            hlsRef.current = hls;
            hls.loadSource(src);
            hls.attachMedia(video);

            hls.on(Hls.Events.MANIFEST_PARSED, (event, data) => {
                setHlsLevels(data.levels);
                if (data.levels && data.levels.length > 0) {
                    // ✅ Show lowest quality label initially since we start at level 0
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
    }, [src]);

    const handleQualityChange = (qLabel, levelIndex, qUrl) => {
        if (!videoRef.current) return;
        const video = videoRef.current;
        const wasPlaying = !video.paused;
        const time = video.currentTime;

        setQuality(qLabel);
        setShowSettings(false);

        if (qLabel === 'Auto') {
            if (hlsRef.current) {
                hlsRef.current.nextLevel = -1;
                hlsRef.current.currentLevel = -1;
                hlsRef.current.loadLevel = -1;
                hlsRef.current.startLoad(); // ✅ restart ABR engine
            }
            isChangingQualityRef.current = false;
            setIsChangingQuality(false);
            setSnapshotUrl(null);
            return;
        }

        // ✅ Try seamless nextLevel first (master playlist with multiple levels)
        if (hlsRef.current && hlsRef.current.levels.length > 0) {
            let targetLevel = levelIndex;
            if (targetLevel === undefined || targetLevel === -1) {
                const h = parseInt(qLabel);
                targetLevel = hlsRef.current.levels.findIndex(l =>
                    (!isNaN(h) && (l.height === h || Math.abs(l.height - h) < 10)) ||
                    (qLabel.toLowerCase().includes('4k') && l.height >= 2160)
                );
            }
            if (targetLevel !== -1 && hlsRef.current.levels[targetLevel]) {
                // ✅ Seamless — video keeps playing at current quality in background
                hlsRef.current.nextLevel = targetLevel;
                isChangingQualityRef.current = false;
                setIsChangingQuality(false);
                setSnapshotUrl(null);
                return;
            }
        }

        // ✅ Separate playlist URL — capture frame first to avoid black screen
        if (!qUrl || qUrl === currentSrc) return;

        const frame = captureFrame();
        if (frame) setSnapshotUrl(frame);
        isChangingQualityRef.current = true;
        setIsChangingQuality(true);
        setCurrentSrc(qUrl);

        if (qUrl.includes('.m3u8') && hlsRef.current) {
            hlsRef.current.loadSource(qUrl);
            hlsRef.current.once(Hls.Events.MANIFEST_PARSED, () => {
                video.currentTime = time;
                if (wasPlaying) video.play().catch(() => { });
            });
        } else {
            if (hlsRef.current) {
                hlsRef.current.destroy();
                hlsRef.current = null;
            }
            video.src = qUrl;
            video.load();
            const onLoaded = () => {
                video.currentTime = time;
                if (wasPlaying) video.play().catch(() => { });
                video.removeEventListener('loadedmetadata', onLoaded);
            };
            video.addEventListener('loadedmetadata', onLoaded);
        }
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
        if (!videoRef.current) return;
        if (videoRef.current.paused) {
            videoRef.current.play().catch(() => { });
        } else {
            videoRef.current.pause();
        }
        resetControlsTimeout();
    };

    const handleSeek = (e) => {
        e?.stopPropagation();
        const bar = e.currentTarget;
        const rect = bar.getBoundingClientRect();
        const pct = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
        if (videoRef.current && videoRef.current.duration) {
            videoRef.current.currentTime = pct * videoRef.current.duration;
            setProgress(pct * 100);
        }
    };

    const handleVolumeChange = (e) => {
        e?.stopPropagation();
        const bar = e.currentTarget;
        const rect = bar.getBoundingClientRect();
        const val = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
        setVolume(val);
        if (videoRef.current) {
            videoRef.current.volume = val;
            videoRef.current.muted = val === 0;
            setIsMuted(val === 0);
        }
    };

    const toggleMute = (e) => {
        e?.stopPropagation();
        if (videoRef.current) {
            const newMuted = !isMuted;
            videoRef.current.muted = newMuted;
            setIsMuted(newMuted);
            if (!newMuted && volume === 0) {
                setVolume(0.5);
                videoRef.current.volume = 0.5;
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
        if (videoRef.current) {
            videoRef.current.currentTime += seconds;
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
                        if (videoRef.current) videoRef.current.volume = next;
                        return next;
                    });
                    break;
                case 'arrowdown':
                    e.preventDefault();
                    setVolume(prev => {
                        const next = Math.max(0, prev - 0.1);
                        if (videoRef.current) videoRef.current.volume = next;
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
    }, [togglePlay, toggleMute, toggleFullscreen]);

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

    const availableQualities = qualities.filter(q => q.label !== 'HLS_Master' && q.label !== 'Original');

    const currentRes = quality === 'Auto' ? autoResolution : quality;
    const isHD = currentRes && (
        parseInt(currentRes) >= 720 ||
        currentRes.toLowerCase().includes('4k') ||
        currentRes.toLowerCase().includes('original')
    );

    return (
        <div
            ref={containerRef}
            className="relative w-full aspect-video bg-black rounded-2xl overflow-hidden group shadow-[0_20px_50px_rgba(0,0,0,0.5)] border border-white/5 select-none"
            onMouseMove={resetControlsTimeout}
            onMouseLeave={() => isPlaying && setShowControls(false)}
        >
            <video
                ref={videoRef}
                className="w-full h-full object-contain cursor-default"
                onTimeUpdate={() => {
                    const cur = videoRef.current;
                    if (cur) {
                        setCurrentTime(fmt(cur.currentTime));
                        if (cur.duration > 0) setProgress((cur.currentTime / cur.duration) * 100);
                    }
                    if (cur && cur.buffered.length > 0 && cur.duration > 0) {
                        const end = cur.buffered.end(cur.buffered.length - 1);
                        setBufferedProgress((end / cur.duration) * 100);
                    }
                }}
                onLoadedMetadata={() => {
                    if (videoRef.current) {
                        setDuration(fmt(videoRef.current.duration));
                        setDurationSec(videoRef.current.duration);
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
                autoPlay={true}
            />

            {/* ✅ Freeze frame — shown during quality switch, no spinner on top */}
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

            {/* ✅ Spinner — only for real buffering stalls, never during quality change */}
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
                            {(quality !== 'Auto' || autoResolution) && (
                                <span className="px-2 py-0.5 bg-blue-600 text-[10px] font-black text-white rounded uppercase tracking-tighter shadow-lg shadow-blue-500/30">
                                    {quality === 'Auto' ? (autoResolution ? `Auto ${autoResolution}` : 'Auto') : quality}
                                </span>
                            )}
                            <span className="text-white/60 text-xs font-medium">
                                {videoRef.current?.videoHeight >= 2160 ? 'Stunning 4K Reality' :
                                    videoRef.current?.videoHeight >= 1080 ? 'Full HD Experience' :
                                        'Optimized Streaming'}
                            </span>
                        </div>
                    </div>
                </div>

                {/* Bottom section */}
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
                        <button onClick={toggleMute} className="text-white/90 hover:text-white transition-opacity">
                            {isMuted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
                        </button>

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
                                                        {quality === 'Auto' ? (autoResolution || 'Auto') : quality} <ChevronRight className="w-4 h-4 opacity-50" />
                                                    </div>
                                                </button>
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
                                                        {playbackRate === 1 ? 'Normal' : `${playbackRate}x`} <ChevronRight className="w-4 h-4 opacity-50" />
                                                    </div>
                                                </button>
                                            </div>
                                        )}

                                        {settingsView === 'quality' && (
                                            <div className="p-2 flex flex-col">
                                                <button className="w-full px-4 py-3.5 flex items-center gap-3 text-sm font-bold text-white/40 hover:text-white transition-colors" onClick={() => setSettingsView('main')}>
                                                    <ChevronLeft className="w-4 h-4" /> Qualities
                                                </button>
                                                <div className="flex flex-col gap-1 max-h-64 overflow-y-auto no-scrollbar">
                                                    <button
                                                        className={`w-full px-4 py-3 rounded-xl flex items-center justify-between text-sm transition-all ${quality === 'Auto' ? 'bg-blue-600 text-white' : 'hover:bg-white/5 text-white/70'}`}
                                                        onClick={() => handleQualityChange('Auto')}
                                                    >
                                                        <div className="flex flex-col items-start leading-none">
                                                            <span className="font-bold">Auto</span>
                                                            <span className="text-[10px] opacity-60 mt-1">Recommended for combined speed</span>
                                                        </div>
                                                        {quality === 'Auto' && <Check className="w-4 h-4" />}
                                                    </button>

                                                    {availableQualities.map((q, idx) => (
                                                        <button
                                                            key={idx}
                                                            className={`w-full px-4 py-3 rounded-xl flex items-center justify-between text-sm transition-all ${quality === q.label ? 'bg-blue-600 text-white' : 'hover:bg-white/5 text-white/70'}`}
                                                            onClick={() => handleQualityChange(q.label, undefined, q.url)}
                                                        >
                                                            <div className="flex items-center gap-2">
                                                                <span className="font-bold">{q.label}</span>
                                                            </div>
                                                            {quality === q.label && <Check className="w-4 h-4" />}
                                                        </button>
                                                    ))}

                                                    {availableQualities.length === 0 && hlsLevels.map((level, idx) => (
                                                        <button
                                                            key={`level-${idx}`}
                                                            className={`w-full px-4 py-3 rounded-xl flex items-center justify-between text-sm transition-all ${quality === `${level.height}p` ? 'bg-blue-600 text-white' : 'hover:bg-white/5 text-white/70'}`}
                                                            onClick={() => handleQualityChange(`${level.height}p`, idx)}
                                                        >
                                                            <span className="font-bold">{level.height}p</span>
                                                            {quality === `${level.height}p` && <Check className="w-4 h-4" />}
                                                        </button>
                                                    ))}
                                                </div>
                                            </div>
                                        )}

                                        {settingsView === 'speed' && (
                                            <div className="p-2 flex flex-col">
                                                <button className="w-full px-4 py-3.5 flex items-center gap-3 text-sm font-bold text-white/40 hover:text-white transition-colors" onClick={() => setSettingsView('main')}>
                                                    <ChevronLeft className="w-4 h-4" /> Playback Speed
                                                </button>
                                                <div className="flex flex-col gap-1">
                                                    {[0.5, 0.75, 1, 1.25, 1.5, 2].map(rate => (
                                                        <button
                                                            key={rate}
                                                            className={`w-full px-4 py-3 rounded-xl flex items-center justify-between text-sm transition-all ${playbackRate === rate ? 'bg-emerald-600 text-white' : 'hover:bg-white/5 text-white/70'}`}
                                                            onClick={() => { setPlaybackRate(rate); if (videoRef.current) videoRef.current.playbackRate = rate; setShowSettings(false); }}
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
                .animate-spin-slow {
                    animation: spin 3s linear infinite;
                }
                @keyframes spin {
                    from { transform: rotate(0deg); }
                    to { transform: rotate(360deg); }
                }
                .no-scrollbar::-webkit-scrollbar {
                    display: none;
                }
                .no-scrollbar {
                    -ms-overflow-style: none;
                    scrollbar-width: none;
                }
            `}</style>
        </div>
    );
};

export default VideoPlayer;