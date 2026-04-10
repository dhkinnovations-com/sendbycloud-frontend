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

    const videoRef = useRef(null);
    const containerRef = useRef(null);
    const hlsRef = useRef(null);
    const controlsTimeoutRef = useRef(null);

    // Initial setup and clean up
    useEffect(() => {
        return () => {
            if (hlsRef.current) {
                hlsRef.current.destroy();
                hlsRef.current = null;
            }
            if (controlsTimeoutRef.current) clearTimeout(controlsTimeoutRef.current);
            if (loadingTimeoutRef.current) clearTimeout(loadingTimeoutRef.current);
        };
    }, []);

    const loadingTimeoutRef = useRef(null);
    const [shouldShowSpinner, setShouldShowSpinner] = useState(false);

    useEffect(() => {
        if (isLoading && !isChangingQuality) {
            loadingTimeoutRef.current = setTimeout(() => {
                setShouldShowSpinner(true);
            }, 800); // Only show spinner if stalled for 800ms
        } else {
            setShouldShowSpinner(false);
            if (loadingTimeoutRef.current) clearTimeout(loadingTimeoutRef.current);
        }
        return () => {
            if (loadingTimeoutRef.current) clearTimeout(loadingTimeoutRef.current);
        };
    }, [isLoading, isChangingQuality]);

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

    // HLS initialization
    useEffect(() => {
        const video = videoRef.current;
        if (!video || !src) return;

        // Reset state
        setIsLoading(true);
        setQuality('Auto');

        if (hlsRef.current) {
            hlsRef.current.destroy();
            hlsRef.current = null;
        }

        const isHLS = src.includes('.m3u8');

        if (isHLS && Hls.isSupported()) {
            const hls = new Hls({
                capLevelToPlayerSize: false, // Prevents capping quality based on window size
                autoStartLoad: true,
                startLevel: -1,
                abrEwmaDefaultEstimate: 500000,
                abrBandWidthFactor: 0.9, 
                abrBandWidthUpFactor: 0.7,
                maxBufferLength: 30,
                maxMaxBufferLength: 60,
                maxBufferHole: 0.5,
                backBufferLength: 30,
                enableWorker: true,
                lowLatencyMode: true,
                // Critical for no-load switching
                fPMLog: false,
                progressive: true,
                appendErrorMaxRetry: 3,
                // Don't clear buffer on quality change
                currPlaylistRetryMaxIntvl: 0,
                manualLevelSelectionId: -1,
            });

            hlsRef.current = hls;
            hls.loadSource(src);
            hls.attachMedia(video);

            hls.on(Hls.Events.MANIFEST_PARSED, (event, data) => {
                setHlsLevels(data.levels);
                // Set initial resolution display for Auto mode
                if (data.levels && data.levels.length > 0) {
                    const initialLevel = data.levels[hls.startLevel === -1 ? 0 : hls.startLevel];
                    if (initialLevel) setAutoResolution(`${initialLevel.height}p`);
                }
                if (isPlaying) video.play().catch(() => {});
            });

            hls.on(Hls.Events.LEVEL_SWITCHED, (event, data) => {
                const level = hls.levels[data.level];
                if (level) {
                    setAutoResolution(`${level.height}p`);
                }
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
            if (isPlaying) video.play().catch(() => {});
        }
    }, [src]);

    const handleQualityChange = (qLabel, levelIndex, qUrl) => {
        if (!videoRef.current) return;
        const video = videoRef.current;
        const wasPlaying = isPlaying;
        const time = video.currentTime;

        setQuality(qLabel);
        setShowSettings(false);

        if (qLabel === 'Auto') {
            if (hlsRef.current) {
                hlsRef.current.currentLevel = -1;
                hlsRef.current.loadLevel = -1;
                hlsRef.current.nextLevel = -1;
                hlsRef.current.startLoad();
            }
            setIsChangingQuality(false);
            setSnapshotUrl(null);
            return;
        }

        let targetLevel = levelIndex;
        if (targetLevel === undefined && hlsRef.current) {
            const h = parseInt(qLabel);
            targetLevel = hlsRef.current.levels.findIndex(l => {
                if (!isNaN(h) && (l.height === h || Math.abs(l.height - h) < 10)) return true;
                if (qLabel.toLowerCase().includes('4k') && l.height >= 2160) return true;
                return false;
            });

            if (targetLevel === -1 && qUrl) {
                const getBaseName = (url) => url.split(/[?#]/)[0].split('/').pop();
                const targetBase = getBaseName(qUrl);
                targetLevel = hlsRef.current.levels.findIndex(l => {
                    const levelUrl = l.url?.[0] || '';
                    return getBaseName(levelUrl) === targetBase || levelUrl.includes(targetBase) || qUrl.includes(getBaseName(levelUrl));
                });
            }
            
            if (targetLevel === -1 && qLabel.toLowerCase().includes('original')) {
                targetLevel = hlsRef.current.levels.length - 1;
            }
        }

        // Seamless switch using HLS levels (YouTube style)
        if (targetLevel !== undefined && targetLevel !== -1 && hlsRef.current && hlsRef.current.levels[targetLevel]) {
            // nextLevel is the holy grail for seamlessness. 
            // It downloads the new quality in the background without clearing the current buffer.
            hlsRef.current.nextLevel = targetLevel;
            
            // For seamless switches, we DO NOT want to show a loader or freeze frame.
            setIsChangingQuality(false);
            setSnapshotUrl(null);
            return;
        }

        // Capture frame ONLY for non-seamless switches (hard URL reloads)
        const frame = captureFrame();
        if (frame) setSnapshotUrl(frame);
        setIsChangingQuality(true);
        setTimeout(() => setIsChangingQuality(false), 5000);

        // Non-seamless: only if we must switch to a different file/URL
        if (qUrl && qUrl !== currentSrc) {
            setIsLoading(true);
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
                const onLoaded = () => {
                    video.currentTime = time;
                    if (wasPlaying) video.play().catch(() => { });
                    video.removeEventListener('loadedmetadata', onLoaded);
                };
                video.addEventListener('loadedmetadata', onLoaded);
            }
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
            videoRef.current.play().catch(() => {});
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

    // Double tap/click to seek
    const lastClickTime = useRef(0);
    const handleVideoClick = (e) => {
        const now = Date.now();
        if (now - lastClickTime.current < 300) {
            // Double click: toggle fullscreen
            toggleFullscreen(e);
        } else {
            togglePlay(e);
        }
        lastClickTime.current = now;
    };

    // Filter qualities to only show available ones
    const availableQualities = qualities.filter(q => q.label !== 'HLS_Master' && q.label !== 'Original');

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
                onWaiting={() => setIsLoading(true)}
                onPlaying={() => {
                    setIsLoading(false);
                    // Clear snapshot after a tiny delay once playing starts
                    setTimeout(() => setSnapshotUrl(null), 150);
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
                autoPlay={false}
            />

            {/* Freeze frame overlay to prevent black screen */}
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
                        {/* Optional subtle loader on top of the frozen frame */}
                        <div className="absolute inset-0 flex items-center justify-center bg-black/20">
                            <Loader2 className="w-8 h-8 text-white/50 animate-spin" />
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Loading Spinner - Suppressed during seamless quality change or short buffers */}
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
                <div className="absolute bottom-0 left-0 w-full p-4 sm:p-6 flex flex-col gap-4 pointer-events-auto">
                    
                    {/* Progress slider */}
                    <div className="relative w-full group/slider cursor-pointer" onClick={handleSeek}>
                        <div className="h-1.5 w-full bg-white/10 rounded-full overflow-hidden relative">
                            <div 
                                className="absolute top-0 left-0 h-full bg-white/20 transition-all duration-300" 
                                style={{ width: `${bufferedProgress}%` }} 
                            />
                            <div 
                                className="absolute top-0 left-0 h-full bg-blue-500 shadow-[0_0_10px_rgba(37,99,235,0.6)]" 
                                style={{ width: `${progress}%` }} 
                            />
                        </div>
                        <div 
                            className="absolute top-1/2 -translate-y-1/2 w-4 h-4 bg-white rounded-full shadow-xl opacity-0 group-hover/slider:opacity-100 transition-opacity"
                            style={{ left: `calc(${progress}% - 8px)` }}
                        />
                    </div>

                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-4 sm:gap-6">
                            <div className="flex items-center gap-4">
                                <button onClick={() => skip(-10)} className="text-white/80 hover:text-white transition-colors" title="Back 10s">
                                    <SkipBack className="w-5 h-5" />
                                </button>
                                <button onClick={togglePlay} className="w-10 h-10 flex items-center justify-center bg-white/10 hover:bg-white/20 rounded-full text-white transition-all transform active:scale-90">
                                    {isPlaying ? <Pause className="w-5 h-5 fill-current" /> : <Play className="w-5 h-5 fill-current ml-0.5" />}
                                </button>
                                <button onClick={() => skip(10)} className="text-white/80 hover:text-white transition-colors" title="Forward 10s">
                                    <SkipForward className="w-5 h-5" />
                                </button>
                            </div>

                            <div className="flex items-center gap-3">
                                <button onClick={toggleMute} className="text-white/80 hover:text-white transition-colors">
                                    {isMuted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
                                </button>
                                <div className="hidden sm:block w-20 h-1 bg-white/10 rounded-full relative cursor-pointer" onClick={handleVolumeChange}>
                                    <div className="absolute top-0 left-0 h-full bg-white rounded-full" style={{ width: `${volume * 100}%` }} />
                                    <div 
                                        className="absolute top-1/2 -translate-y-1/2 w-2.5 h-2.5 bg-white rounded-full shadow-lg" 
                                        style={{ left: `calc(${volume * 100}% - 5px)` }} 
                                    />
                                </div>
                            </div>

                            <div className="text-white font-medium text-sm tabular-nums flex items-center gap-1">
                                <span className="text-white">{currentTime}</span>
                                <span className="text-white/40">/</span>
                                <span className="text-white/60">{duration}</span>
                            </div>
                        </div>

                        <div className="flex items-center gap-3 sm:gap-5">
                            {/* Adaptive Settings */}
                            <div className="relative">
                                <button
                                    onClick={(e) => { e.stopPropagation(); setShowSettings(s => !s); setSettingsView('main'); }}
                                    className={`w-10 h-10 flex items-center justify-center rounded-full transition-all ${showSettings ? 'bg-blue-600 text-white' : 'text-white/80 hover:bg-white/10 hover:text-white'}`}
                                    title="Playback Settings"
                                >
                                    <Settings className={`w-5 h-5 ${showSettings ? 'animate-spin-slow' : ''}`} />
                                </button>
                                
                                <AnimatePresence>
                                    {showSettings && (
                                        <motion.div
                                            initial={{ opacity: 0, y: 10, scale: 0.95 }}
                                            animate={{ opacity: 1, y: 0, scale: 1 }}
                                            exit={{ opacity: 0, y: 10, scale: 0.95 }}
                                            className="absolute bottom-full right-0 mb-4 bg-[#161618]/95 backdrop-blur-2xl rounded-2xl border border-white/10 w-64 overflow-hidden z-50 shadow-[0_10px_40px_rgba(0,0,0,0.6)]"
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
                                                            {quality} <ChevronRight className="w-4 h-4 opacity-50" />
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
                                                        <ChevronLeft className="w-4 h-4" /> Quality Settings
                                                    </button>
                                                    <div className="flex flex-col gap-1 max-h-64 overflow-y-auto no-scrollbar">
                                                        <button 
                                                            className={`w-full px-4 py-3 rounded-xl flex items-center justify-between text-sm transition-all ${quality === 'Auto' ? 'bg-blue-600 text-white' : 'hover:bg-white/5 text-white/70'}`}
                                                            onClick={() => handleQualityChange('Auto')}
                                                        >
                                                            <div className="flex flex-col items-start leading-none">
                                                                <span className="font-bold">Auto</span>
                                                                <span className="text-[10px] opacity-60 mt-1">Recommended for your speed</span>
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
                                                                    {q.isOriginal && <span className="text-[9px] bg-white/20 px-1.5 py-0.5 rounded uppercase font-black">Master</span>}
                                                                </div>
                                                                {quality === q.label && <Check className="w-4 h-4" />}
                                                            </button>
                                                        ))}

                                                        {/* Fallback to HLS levels if no qualities prop provided or to complement it */}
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

                            <button onClick={toggleFullscreen} className="w-10 h-10 flex items-center justify-center text-white/80 hover:bg-white/10 hover:text-white rounded-full transition-all">
                                {isFullscreen ? <Minimize className="w-5 h-5" /> : <Maximize className="w-5 h-5" />}
                            </button>
                        </div>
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
