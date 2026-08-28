/* eslint-disable */
import React, { useRef, useState, useEffect } from 'react';
import { Play, Pause, Volume2, VolumeX, Settings, Maximize2, Minimize2 } from 'lucide-react';


const SkipBack15Icon = ({ className = '' }) => (
    <svg className={className} viewBox="0 0 36 36" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M6 18a12 12 0 1 1 3.5 8.5L6 29v-6" />
        <text x="18.5" y="19" fontSize="9" fontWeight="bold" fill="currentColor" stroke="none"
            textAnchor="middle" dominantBaseline="middle" fontFamily="system-ui, sans-serif">15</text>
    </svg>
);

const SkipForward15Icon = ({ className = '' }) => (
    <svg className={className} viewBox="0 0 36 36" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M30 18a12 12 0 1 0-3.5 8.5L30 29v-6" />
        <text x="17.5" y="19" fontSize="9" fontWeight="bold" fill="currentColor" stroke="none"
            textAnchor="middle" dominantBaseline="middle" fontFamily="system-ui, sans-serif">15</text>
    </svg>
);


const NUM_PEAKS = 800;
const ACCENT = '#f59e0b';
const ACCENT_DIM = '#78350f';
const ACCENT_PLAYED_MID = '#d97706';

const generatePeaks = (seed) => {
    let h = 0;
    const s = String(seed || 'default');
    for (let i = 0; i < s.length; i++) h = s.charCodeAt(i) + ((h << 5) - h);
    return Array.from({ length: NUM_PEAKS }, (_, i) => {
        const noise = Math.abs(Math.sin(h * i * 1.34) * 0.8 + Math.cos(h * i * 2.7) * 0.2);
        const raw = Math.abs(Math.sin(h + i * 0.18) * 0.55 + Math.cos(h + i * 0.08) * 0.3 + Math.sin(h + i * 0.35) * 0.15);
        const env = Math.sin((i / NUM_PEAKS) * Math.PI);
        const combined = (raw * 0.4 + noise * 0.6);
        return Math.max(8, Math.min(95, (combined * 0.8 + 0.2) * env * 95));
    });
};


const stableUrl = (url) => {
    try { return new URL(url).pathname; } catch (_) { return String(url || ''); }
};

const cacheKey = (url) => {
    let h = 0;
    const s = stableUrl(url);
    for (let i = 0; i < s.length; i++) h = s.charCodeAt(i) + ((h << 5) - h);
    return `sbc_peaks_v7_${h >>> 0}`;
};

const PEAKS_TTL_MS = 30 * 24 * 60 * 60 * 1000; 
const MAX_PEAKS_ENTRIES = 50;

const readPeaksCache = (url) => {
    try {
        const raw = window.localStorage.getItem(cacheKey(url));
        if (!raw) return null;
        const entry = JSON.parse(raw);
        if (Date.now() - (entry.ts || 0) > PEAKS_TTL_MS) {
            window.localStorage.removeItem(cacheKey(url));
            return null;
        }
        return entry;
    } catch (_) { return null; }
};

const writePeaksCache = (url, l, r) => {
    try {
        // Evict oldest entries if we're at the limit
        const allKeys = Object.keys(localStorage).filter(k => k.startsWith('sbc_peaks_v7_'));
        if (allKeys.length >= MAX_PEAKS_ENTRIES) {
            const entries = allKeys.map(k => {
                try { return { k, ts: JSON.parse(localStorage.getItem(k))?.ts || 0 }; } catch (_) { return { k, ts: 0 }; }
            }).sort((a, b) => a.ts - b.ts);
            entries.slice(0, allKeys.length - MAX_PEAKS_ENTRIES + 1).forEach(e => localStorage.removeItem(e.k));
        }
        window.localStorage.setItem(cacheKey(url), JSON.stringify({ l, r, ts: Date.now() }));
    } catch (_) { }
};

const isFlat = (arr) => {
    if (!arr || arr.length < 10) return true;
    const min = Math.min(...arr);
    const closeToMinCount = arr.filter(v => v <= min + 1).length;
    const percentMin = closeToMinCount / arr.length;
    return percentMin > 0.80;
};

const pad = (n) => String(Math.floor(n)).padStart(2, '0');
const fmtTime = (t) => {
    if (!Number.isFinite(t) || t < 0) return '00:00';
    return `${pad(t / 60)}:${pad(t % 60)}`;
};
const fmtRemaining = (duration, current) => {
    if (!duration) return '-00:00';
    const rem = duration - current;
    return `-${fmtTime(rem)}`;
};

const AudioPlayer = ({ src, title, size, file }) => {
    const audioRef = useRef(null);
    const waveRef = useRef(null);
    const containerRef = useRef(null);

    const [isPlaying, setIsPlaying] = useState(false);
    const [currentTime, setCurrentTime] = useState(0);
    const [duration, setDuration] = useState(0);
    const [volume, setVolume] = useState(() => {
        if (typeof window !== 'undefined') {
            const saved = window.localStorage.getItem('sbc_audio_volume');
            return saved !== null ? parseFloat(saved) : 0.8;
        }
        return 0.8;
    });
    const [isMuted, setIsMuted] = useState(() => {
        if (typeof window !== 'undefined') {
            return window.localStorage.getItem('sbc_audio_muted') === 'true';
        }
        return false;
    });
    const [peaks, setPeaks] = useState(() => (file?.peaks && file.peaks.length === NUM_PEAKS && !isFlat(file.peaks)) ? file.peaks : []);
    const [peaksR, setPeaksR] = useState(() => (file?.peaksR && file.peaksR.length === NUM_PEAKS && !isFlat(file.peaksR)) ? file.peaksR : (file?.peaks && file.peaks.length === NUM_PEAKS && !isFlat(file.peaks)) ? file.peaks : []);
    const [isDecoding, setIsDecoding] = useState(false);
    const [showVolumeSlider, setShowVolumeSlider] = useState(false);
    const [dynamicMeta, setDynamicMeta] = useState(null);

    const [downloadProgress, setDownloadProgress] = useState(0);
    const [isLoadingMemory, setIsLoadingMemory] = useState(false);
    const [isBuffering, setIsBuffering] = useState(false);
    const hasAutoPlayed10PercentRef = useRef(false);

    const [showSettings, setShowSettings] = useState(false);
    const [playbackRate, setPlaybackRate] = useState(() => {
        if (typeof window !== 'undefined') {
            const saved = window.localStorage.getItem('sbc_audio_speed');
            return saved !== null ? parseFloat(saved) : 1;
        }
        return 1;
    });
    const [showTechInfo, setShowTechInfo] = useState(() => {
        if (typeof window !== 'undefined') {
            return window.localStorage.getItem('sbc_audio_showTechInfo') === 'true';
        }
        return false;
    });
    const [visualMode, setVisualMode] = useState(() => {
        if (typeof window !== 'undefined') {
            return window.localStorage.getItem('sbc_audio_visualMode') || 'single';
        }
        return 'single';
    });
    const [autoplay, setAutoplay] = useState(() => {
        if (typeof window !== 'undefined') {
            return window.localStorage.getItem('sbc_audio_autoplay') !== 'false';
        }
        return true;
    });
    const [isFullscreen, setIsFullscreen] = useState(false);
    const [isMobileLandscape, setIsMobileLandscape] = useState(false);
    const [isMobile, setIsMobile] = useState(false);

    useEffect(() => {
        if (typeof window === 'undefined') return;
        const query = window.matchMedia('(max-width: 932px) and (orientation: landscape), (max-height: 520px)');
        const update = () => setIsMobileLandscape(query.matches);
        update();
        query.addEventListener('change', update);
        return () => query.removeEventListener('change', update);
    }, []);

    useEffect(() => {
        if (typeof window === 'undefined') return;
        const query = window.matchMedia('(max-width: 640px)');
        const update = () => setIsMobile(query.matches);
        update();
        query.addEventListener('change', update);
        return () => query.removeEventListener('change', update);
    }, []);

    useEffect(() => {
        const audioEl = audioRef.current;
        return () => {
            if (audioEl) {
                try {
                    audioEl.pause();
                    audioEl.removeAttribute('src');
                    audioEl.load();
                } catch (e) {}
            }
        };
    }, []);


    const settingsRef = useRef(null);
    const volumeRef = useRef(null);

    const ext = (title || '').split('.').pop().toLowerCase();
    const baseMeta = (() => {
        const mb = size ? size / (1024 * 1024) : 48;
        if (ext === 'mp3') return { sampleRate: '44.1 kHz', bitDepth: '16-bit', channels: 'Stereo 2.0', bitrate: mb > 10 ? '320 kbps' : '192 kbps', loudness: '-12.8 LUFS', truePeak: '-0.5 dBTP' };
        if (ext === 'flac') return { sampleRate: '44.1 kHz', bitDepth: '24-bit', channels: 'Stereo 2.0', bitrate: '850 kbps', loudness: '-13.5 LUFS', truePeak: '-0.8 dBTP' };
        if (ext === 'm4a' || ext === 'aac') return { sampleRate: '44.1 kHz', bitDepth: '16-bit', channels: 'Stereo 2.0', bitrate: '256 kbps', loudness: '-14.0 LUFS', truePeak: '-0.9 dBTP' };
        if (ext === 'opus') return { sampleRate: '48 kHz', bitDepth: '16-bit', channels: 'Stereo 2.0', bitrate: '128 kbps', loudness: '-14.0 LUFS', truePeak: '-1.0 dBTP' };
        return { sampleRate: '48 kHz', bitDepth: '24-bit', channels: 'Stereo 2.0', bitrate: '2304 kbps', loudness: '-14.2 LUFS', truePeak: '-1.0 dBTP' };
    })();

    const fallbackMeta = { ...baseMeta };
    const titleStr = String(title || '');
    const hzMatch = titleStr.match(/(\d+)(hz|khz)/i);
    if (hzMatch) {
        if (hzMatch[2].toLowerCase() === 'hz') {
            const parsed = (parseInt(hzMatch[1], 10) / 1000).toFixed(2);
            fallbackMeta.sampleRate = `${parsed.endsWith('.00') ? parsed.slice(0, -3) : parsed.replace(/0+$/, '')} kHz`;
        } else {
            fallbackMeta.sampleRate = `${hzMatch[1]} kHz`;
        }
    }
    const kbpsMatch = titleStr.match(/(\d+)kbps/i);
    if (kbpsMatch) {
        fallbackMeta.bitrate = `${kbpsMatch[1]} kbps`;
    }
    const bitMatch = titleStr.match(/(?:bd)?(\d{2})bits?/i);
    if (bitMatch) {
        fallbackMeta.bitDepth = `${bitMatch[1]}-bit`;
    }
    if (titleStr.toLowerCase().includes('_mono_')) {
        fallbackMeta.channels = 'Mono 1.0';
    } else if (titleStr.toLowerCase().includes('_stereo_')) {
        fallbackMeta.channels = 'Stereo 2.0';
    }

    const metadata = dynamicMeta || fallbackMeta;

    useEffect(() => {
        if (!src) {
            setPeaks([]);
            setPeaksR([]);
            setIsLoadingMemory(false);
            return;
        }

        const isFlat = (arr) => {
            if (!arr || arr.length < 10) return true;
            const min = Math.min(...arr);
            const closeToMinCount = arr.filter(v => v <= min + 1).length;
            const percentMin = closeToMinCount / arr.length;
            return percentMin > 0.95;
        };

        console.log('[AudioPlayer] file.peaks:', file?.peaks?.length, '| file.peaksR:', file?.peaksR?.length,
            '| isFlat(peaks):', file?.peaks ? isFlat(file.peaks) : 'no peaks',
            '| file.size:', file?.size);

        let hasPeaks = false;
        if (file?.peaks && file.peaks.length === NUM_PEAKS && !isFlat(file.peaks)) {
            setPeaks(file.peaks);
            setPeaksR((file.peaksR && file.peaksR.length === NUM_PEAKS && !isFlat(file.peaksR)) ? file.peaksR : file.peaks);
            hasPeaks = true;
        } else {
            const cached = readPeaksCache(src);
            if (cached && Array.isArray(cached.l) && cached.l.length === NUM_PEAKS && !isFlat(cached.l)) {
                setPeaks(cached.l);
                setPeaksR(Array.isArray(cached.r) && cached.r.length === NUM_PEAKS && !isFlat(cached.r) ? cached.r : cached.l);
                hasPeaks = true;
            }
        }

        setIsLoadingMemory(true);
        setDownloadProgress(0);
        hasAutoPlayed10PercentRef.current = false;

        const controller = new AbortController();

        if (!hasPeaks) {
            const MAX_DECODE_BYTES = 20 * 1024 * 1024; 
            const fileSizeBytes = file?.size || size || 0;

            if (fileSizeBytes > MAX_DECODE_BYTES) {
                const fallbackWave = generatePeaks(src || title || 'audio');
                setPeaks(fallbackWave);
                setPeaksR(fallbackWave);
                setIsDecoding(false);
            } else {
                setIsDecoding(true);
                const decode = async () => {
                    try {
                        if (!fileSizeBytes) {
                            try {
                                const head = await fetch(src, { method: 'HEAD', signal: controller.signal });
                                const cl = parseInt(head.headers.get('Content-Length') || '0', 10);
                                if (cl > MAX_DECODE_BYTES) {
                                    throw new Error(`File too large for browser decode (${(cl / 1024 / 1024).toFixed(0)} MB)`);
                                }
                            } catch (headErr) {
                                if (headErr.name === 'AbortError') return;
                                if (headErr.message.includes('too large')) throw headErr;
                            }
                        }

                        const response = await fetch(src, { signal: controller.signal });
                        if (!response.ok) throw new Error(`HTTP ${response.status}`);
                        const arrayBuffer = await response.arrayBuffer();
                        if (controller.signal.aborted) return;

                        const audioContext = new (window.AudioContext || window.webkitAudioContext)();
                        const audioBuffer = await audioContext.decodeAudioData(arrayBuffer);
                        audioContext.close();
                        if (controller.signal.aborted) return;

                        const getPeaks = (channel) => {
                            const data = audioBuffer.getChannelData(channel);
                            const step = Math.floor(data.length / NUM_PEAKS) || 1;
                            const amp = new Float32Array(NUM_PEAKS);
                            for (let i = 0; i < NUM_PEAKS; i++) {
                                let max = 0;
                                for (let j = 0; j < step; j++) {
                                    const val = Math.abs(data[i * step + j]);
                                    if (val > max) max = val;
                                }
                                amp[i] = max * 100;
                            }
                            return Array.from(amp);
                        };

                        const l = getPeaks(0);
                        const r = audioBuffer.numberOfChannels > 1 ? getPeaks(1) : l;

                        if (!controller.signal.aborted) {
                            setPeaks(l);
                            setPeaksR(r);
                            writePeaksCache(src, l, r);
                        }
                    } catch (e) {
                        if (e.name === 'AbortError') return;
                        console.warn('[AudioPlayer] Web Audio decode skipped/failed:', e.message);
                        const fallbackWave = generatePeaks(src || title || 'audio');
                        if (!controller.signal.aborted) {
                            setPeaks(fallbackWave);
                            setPeaksR(fallbackWave);
                        }
                    } finally {
                        if (!controller.signal.aborted) setIsDecoding(false);
                    }
                };
                decode();
            }
        }

        return () => controller.abort();
    }, [src]);

    const fallbackPeaks = React.useMemo(() => generatePeaks(title || src), [title, src]);
    const fallbackPeaksR = React.useMemo(() => generatePeaks((title || src) + '_R'), [title, src]);

    const waveformPeaks = React.useMemo(() => {
        if (file?.peaks && file.peaks.length === NUM_PEAKS && !isFlat(file.peaks)) return file.peaks;
        if (peaks.length > 0) return peaks;
        if (isDecoding) return []; 
        return fallbackPeaks;
    }, [peaks, fallbackPeaks, file, isDecoding]);

    const waveformPeaksR = React.useMemo(() => {
        if (file?.peaksR && file.peaksR.length === NUM_PEAKS && !isFlat(file.peaksR)) return file.peaksR;
        if (file?.peaks && file.peaks.length === NUM_PEAKS && !isFlat(file.peaks)) return file.peaks;
        if (peaksR.length > 0) return peaksR;
        if (isDecoding) return []; 
        return fallbackPeaksR;
    }, [peaksR, fallbackPeaksR, file, isDecoding]);

    const progress = duration ? currentTime / duration : 0;

    useEffect(() => {
        if (typeof window !== 'undefined') {
            window.localStorage.setItem('sbc_audio_volume', volume);
            window.localStorage.setItem('sbc_audio_muted', isMuted);
        }
        if (audioRef.current) {
            audioRef.current.volume = isMuted ? 0 : volume;
            audioRef.current.muted = isMuted;
        }
    }, [volume, isMuted]);

    useEffect(() => {
        if (typeof window !== 'undefined') {
            window.localStorage.setItem('sbc_audio_speed', playbackRate);
        }
        if (audioRef.current) {
            audioRef.current.playbackRate = playbackRate;
        }
    }, [playbackRate]);

    useEffect(() => {
        if (typeof window !== 'undefined') {
            window.localStorage.setItem('sbc_audio_showTechInfo', showTechInfo);
        }
    }, [showTechInfo]);

    useEffect(() => {
        if (typeof window !== 'undefined') {
            window.localStorage.setItem('sbc_audio_visualMode', visualMode);
        }
    }, [visualMode]);

    useEffect(() => {
        if (typeof window !== 'undefined') {
            window.localStorage.setItem('sbc_audio_autoplay', autoplay);
        }
    }, [autoplay]);

    useEffect(() => {
        if (audioRef.current) {
            audioRef.current.volume = isMuted ? 0 : volume;
            audioRef.current.muted = isMuted;
            audioRef.current.playbackRate = playbackRate;
            if (autoplay) {
                audioRef.current.play().catch(e => console.log('Autoplay blocked:', e));
            }
        }
    }, [src, autoplay]);

    useEffect(() => {
        const handler = (e) => {
            if (settingsRef.current && !settingsRef.current.contains(e.target)) setShowSettings(false);
            if (volumeRef.current && !volumeRef.current.contains(e.target)) setShowVolumeSlider(false);
        };
        document.addEventListener('mousedown', handler);
        document.addEventListener('touchstart', handler);
        return () => { document.removeEventListener('mousedown', handler); document.removeEventListener('touchstart', handler); };
    }, []);

    // ── Controls ─────────────────────────────────────────────────────────────
    const handleProgress = () => {
        if (!audioRef.current) return;
        const audio = audioRef.current;
        if (audio.duration && audio.buffered.length > 0) {
            let maxBuffered = 0;
            for (let i = 0; i < audio.buffered.length; i++) {
                const end = audio.buffered.end(i);
                if (end > maxBuffered) maxBuffered = end;
            }
            const pct = (maxBuffered / audio.duration) * 100;
            const roundedPct = Math.round(pct);

            setDownloadProgress((prev) => {
                if (Math.abs(prev - roundedPct) < 1) return prev;
                return Math.max(prev, roundedPct);
            });

            if (pct >= 10 && !hasAutoPlayed10PercentRef.current) {
                hasAutoPlayed10PercentRef.current = true;
                audio.play().then(() => setIsPlaying(true)).catch(e => console.log('10% buffered play:', e));
            }

            if (maxBuffered >= audio.duration - 0.5) {
                setIsLoadingMemory(false);
            }
        }
    };

    const handleTimeUpdate = (e) => {
        const time = e.currentTarget.currentTime;
        setCurrentTime((prev) => {
            if (Math.abs(prev - time) < 0.25) return prev;
            return time;
        });
        if (time > 0) setIsBuffering(false);
    };

    const handleCanPlayThrough = () => {
        setIsLoadingMemory(false);
        setDownloadProgress(100);
    };

    const handlePlayPause = () => {
        if (!audioRef.current) return;
        isPlaying ? audioRef.current.pause() : audioRef.current.play().catch(e => console.error('Audio play error:', e));
    };

    const handleSkip = (sec) => {
        if (!audioRef.current) return;
        const targetTime = audioRef.current.currentTime + sec;
        if (isLoadingMemory) {
            const maxSeekable = (downloadProgress / 100) * duration;
            audioRef.current.currentTime = Math.max(0, Math.min(maxSeekable, targetTime));
        } else {
            audioRef.current.currentTime = Math.max(0, Math.min(duration, targetTime));
        }
    };

    const handleWaveClick = (e) => {
        if (!duration) return;
        const rect = e.currentTarget.getBoundingClientRect();
        const pct = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
        if (isLoadingMemory) {
            const loadPct = downloadProgress / 100;
            if (pct <= loadPct) {
                audioRef.current.currentTime = pct * duration;
            }
        } else {
            audioRef.current.currentTime = pct * duration;
        }
    };

    const handleVolumeChange = (e) => {
        const v = parseFloat(e.target.value);
        setVolume(v);
        setIsMuted(v === 0);
    };

    const toggleFullscreen = () => {
        if (!document.fullscreenEnabled) return;
        if (!isFullscreen) {
            containerRef.current?.requestFullscreen?.();
        } else {
            document.exitFullscreen?.();
        }
    };

    useEffect(() => {
        const handler = () => setIsFullscreen(!!document.fullscreenElement);
        document.addEventListener('fullscreenchange', handler);
        return () => document.removeEventListener('fullscreenchange', handler);
    }, []);

    const renderWave = (peaks, fallbackPeaks, heightPx, progressPct, downloadProgress, isDecoding, vol = 1, muted = false) => {
        const totalW = 1000;
        const mid = heightPx / 2;
        const playedX = progressPct * totalW;
        const loadX = (downloadProgress / 100) * totalW;

        const activePeaks = (peaks && peaks.length === NUM_PEAKS) ? peaks : fallbackPeaks;
        const n = activePeaks.length;
        const maxPeak = Math.max(...activePeaks) || 1;

        let pathActual = '';
        for (let i = 0; i < n; i++) {
            const x = (i / (n - 1)) * totalW;
            const hh = Math.max(2, (activePeaks[i] / maxPeak) * (mid * 0.65));
            pathActual += `M${x.toFixed(1)} ${(mid - hh).toFixed(1)} L${x.toFixed(1)} ${(mid + hh).toFixed(1)} `;
        }

        return (
            <div className="relative w-full h-full">
                <svg
                    width="100%"
                    height={heightPx}
                    viewBox={`0 0 ${totalW} ${heightPx}`}
                    preserveAspectRatio="none"
                    className="absolute inset-0 w-full h-full cursor-pointer"
                    onClick={handleWaveClick}
                >
                    <defs>
                        <clipPath id={`clip-played-${heightPx}`}>
                            <rect x={0} y={0} width={playedX} height={heightPx} />
                        </clipPath>
                        <clipPath id={`clip-loaded-${heightPx}`}>
                            <rect x={0} y={0} width={loadX} height={heightPx} />
                        </clipPath>
                        <clipPath id={`clip-unloaded-${heightPx}`}>
                            <rect x={loadX} y={0} width={Math.max(0, totalW - loadX)} height={heightPx} />
                        </clipPath>
                    </defs>

                    {/* ── UNLOADED WAVE (Flat line in the middle) ── */}
                    <path d={`M0 ${mid} L${totalW} ${mid}`} stroke="#2e2e30" strokeWidth="1.5" shapeRendering="crispEdges" fill="none" clipPath={`url(#clip-unloaded-${heightPx})`} />

                    {/* ── UNLOADED REGION OVERLAY MASK & TEXT ── */}
                    {downloadProgress < 100 && (
                        <g clipPath={`url(#clip-unloaded-${heightPx})`}>
                            <rect x={loadX} y={0} width={Math.max(0, totalW - loadX)} height={heightPx} fill="rgba(15, 16, 20, 0.6)" />
                            <text
                                x={loadX + (totalW - loadX) / 2}
                                y={mid + 5}
                                fill="#4b4d56"
                                fontSize="20"
                                fontWeight="800"
                                textAnchor="middle"
                                style={{ letterSpacing: '0.05em', pointerEvents: 'none' }}
                            >
                                Analyzing audio...
                            </text>
                        </g>
                    )}

                    <path d={pathActual} stroke="#58585b" strokeWidth="1.5" shapeRendering="crispEdges" fill="none" clipPath={`url(#clip-loaded-${heightPx})`} />

                    <path d={pathActual} stroke={ACCENT} strokeWidth="1.5" shapeRendering="crispEdges" fill="none" clipPath={`url(#clip-played-${heightPx})`} />

                    {/* Playhead line */}
                    {duration > 0 && (
                        <g transform={`translate(${playedX}, 0)`}>
                            <rect x={-0.75} y={0} width={1.5} height={heightPx} fill={ACCENT} opacity={0.95} />
                            <circle cx={0} cy={0} r={4} fill={ACCENT} />
                            <circle cx={0} cy={heightPx} r={4} fill={ACCENT} />
                        </g>
                    )}
                </svg>
            </div>
        );
    };

    const SPEEDS = [0.75, 1, 1.25, 1.5, 2];

    return (
        <div
            ref={containerRef}
            className={`w-full max-w-4xl mx-auto bg-[#1c1d21] border border-white/[0.08] rounded-2xl flex flex-col font-sans select-none transition-all duration-300 ${isFullscreen ? 'justify-center' : ''}`}
            style={{ minWidth: 0 }}
        >
            {/* Hidden audio element */}
            <audio
                ref={audioRef}
                src={src || ''}
                crossOrigin="anonymous"
                preload="auto"
                onPlay={() => { setIsPlaying(true); setIsBuffering(false); }}
                onPlaying={() => { setIsPlaying(true); setIsBuffering(false); }}
                onPause={() => setIsPlaying(false)}
                onEnded={() => { setIsPlaying(false); setIsBuffering(false); }}
                onWaiting={() => setIsBuffering(true)}
                onLoadStart={() => setIsBuffering(true)}
                onCanPlay={() => setIsBuffering(false)}
                onCanPlayThrough={() => { setIsBuffering(false); setIsLoadingMemory(false); setDownloadProgress(100); }}
                onDurationChange={(e) => setDuration(e.currentTarget.duration)}
                onTimeUpdate={handleTimeUpdate}
                onProgress={handleProgress}
            />

            <div className={`${isMobile ? 'pt-2' : 'pt-4'}`}></div>

            {showTechInfo && (
                <div className="grid grid-cols-3 xl:grid-cols-6 border-b border-white/[0.07] bg-white/[0.015] landscape:hidden xl:landscape:grid">
                    {[
                        { label: 'SAMPLE RATE', val: metadata.sampleRate },
                        { label: 'BIT DEPTH', val: metadata.bitDepth },
                        { label: 'CHANNELS', val: metadata.channels },
                        { label: 'BITRATE', val: metadata.bitrate },
                        { label: 'LOUDNESS', val: metadata.loudness },
                        { label: 'TRUE PEAK', val: metadata.truePeak },
                    ].map((item, idx) => (
                        <div
                            key={idx}
                            className={`flex flex-col p-2 sm:p-4 text-center sm:text-left border-white/[0.07]
                                border-b xl:border-b-0
                                ${idx % 3 !== 2 ? 'border-r' : 'border-r-0'}
                                xl:border-r xl:last:border-r-0
                            `}
                        >
                            <span className="text-[7.5px] sm:text-[9px] font-black uppercase tracking-wider sm:tracking-widest text-zinc-500">{item.label}</span>
                            <span className="text-[11px] sm:text-[14px] font-bold text-white mt-0.5 sm:mt-1 whitespace-nowrap">{item.val}</span>
                        </div>
                    ))}
                </div>
            )}

            <div className={`mx-4 sm:mx-5 relative rounded-xl overflow-hidden ${isMobile ? 'mt-2 mb-0' : isMobileLandscape ? 'mt-1.5' : 'mt-3 mb-0'}`} style={{ background: '#0f1014' }}>
                {visualMode === 'single' ? (
                    /* Single waveform */
                    <div className="relative w-full" style={{ height: isMobile ? '80px' : isMobileLandscape ? '64px' : '140px' }}>
                        {renderWave(waveformPeaks, fallbackPeaks, isMobile ? 80 : isMobileLandscape ? 64 : 140, progress, downloadProgress, isDecoding || isLoadingMemory, volume, isMuted)}
                        {isDecoding && (
                            <div className="absolute inset-0 z-20 overflow-hidden rounded-xl flex items-center justify-center" style={{ background: '#0f1014' }}>
                                {/* Skeleton bars */}
                                <div className="absolute inset-0 flex items-end justify-around px-1" style={{ paddingBottom: '50%', paddingTop: '50%' }}>
                                    {Array.from({ length: 60 }, (_, i) => {
                                        const h = Math.max(12, Math.abs(Math.sin(i * 0.43) * 72 + Math.sin(i * 0.17) * 24));
                                        return (
                                            <div
                                                key={i}
                                                className="flex-1 mx-[0.5px] rounded-[1px]"
                                                style={{
                                                    height: `${h}%`,
                                                    background: '#2c2c30',
                                                    transformOrigin: 'center',
                                                    animation: `sbc-bar-pulse ${1.1 + (i % 6) * 0.13}s ease-in-out infinite`,
                                                    animationDelay: `${(i % 10) * 0.08}s`,
                                                }}
                                            />
                                        );
                                    })}
                                </div>
                                {/* Amber sweep */}
                                <div
                                    className="absolute top-0 bottom-0"
                                    style={{
                                        width: '28%',
                                        background: 'linear-gradient(90deg, transparent 0%, rgba(245,158,11,0.12) 40%, rgba(245,158,11,0.22) 50%, rgba(245,158,11,0.12) 60%, transparent 100%)',
                                        animation: 'sbc-scan-sweep 2s ease-in-out infinite',
                                    }}
                                />
                                {/* Center pill */}
                                <div className="relative z-10 flex items-center gap-2 px-3 py-1.5 rounded-full border border-white/[0.08]" style={{ background: 'rgba(15,16,20,0.75)', backdropFilter: 'blur(8px)' }}>
                                    <div className="flex items-end gap-[3px]" style={{ height: 14 }}>
                                        {[0, 1, 2].map(i => (
                                            <div key={i} className="w-[3px] rounded-full" style={{ height: 14, background: '#f59e0b', animation: 'sbc-dot-bounce 1.1s ease-in-out infinite', animationDelay: `${i * 0.15}s` }} />
                                        ))}
                                    </div>
                                    <span className="text-[10px] font-bold tracking-widest uppercase" style={{ color: '#9ca3af' }}>Analyzing audio</span>
                                </div>
                            </div>
                        )}
                    </div>
                ) : (
                    /* L / R dual waveform */
                    <div className="flex flex-col relative">
                        <div className="relative" style={{ height: isMobile ? '40px' : isMobileLandscape ? '36px' : '72px' }}>
                            <span className="absolute top-1 left-2 text-[9px] font-bold text-zinc-500 z-10 pointer-events-none">L</span>
                            {renderWave(waveformPeaks, fallbackPeaks, isMobile ? 40 : isMobileLandscape ? 36 : 72, progress, downloadProgress, isDecoding || isLoadingMemory, volume, isMuted)}
                        </div>
                        <div className="relative border-t border-white/[0.05]" style={{ height: isMobile ? '40px' : isMobileLandscape ? '36px' : '72px' }}>
                            <span className="absolute top-1 left-2 text-[9px] font-bold text-zinc-500 z-10 pointer-events-none">R</span>
                            {renderWave(waveformPeaksR, fallbackPeaksR, isMobile ? 40 : isMobileLandscape ? 36 : 72, progress, downloadProgress, isDecoding || isLoadingMemory, volume, isMuted)}
                        </div>
                        {isDecoding && (
                            <div className="absolute inset-0 z-20 overflow-hidden rounded-xl flex items-center justify-center" style={{ background: '#0f1014' }}>
                                {/* Skeleton bars */}
                                <div className="absolute inset-0 flex items-end justify-around px-1" style={{ paddingBottom: '50%', paddingTop: '50%' }}>
                                    {Array.from({ length: 60 }, (_, i) => {
                                        const h = Math.max(12, Math.abs(Math.sin(i * 0.43) * 72 + Math.sin(i * 0.17) * 24));
                                        return (
                                            <div
                                                key={i}
                                                className="flex-1 mx-[0.5px] rounded-[1px]"
                                                style={{
                                                    height: `${h}%`,
                                                    background: '#2c2c30',
                                                    transformOrigin: 'center',
                                                    animation: `sbc-bar-pulse ${1.1 + (i % 6) * 0.13}s ease-in-out infinite`,
                                                    animationDelay: `${(i % 10) * 0.08}s`,
                                                }}
                                            />
                                        );
                                    })}
                                </div>
                                {/* Amber sweep */}
                                <div
                                    className="absolute top-0 bottom-0"
                                    style={{
                                        width: '28%',
                                        background: 'linear-gradient(90deg, transparent 0%, rgba(245,158,11,0.12) 40%, rgba(245,158,11,0.22) 50%, rgba(245,158,11,0.12) 60%, transparent 100%)',
                                        animation: 'sbc-scan-sweep 2s ease-in-out infinite',
                                    }}
                                />
                                {/* Center pill */}
                                <div className="relative z-10 flex items-center gap-2 px-3 py-1.5 rounded-full border border-white/[0.08]" style={{ background: 'rgba(15,16,20,0.75)', backdropFilter: 'blur(8px)' }}>
                                    <div className="flex items-end gap-[3px]" style={{ height: 14 }}>
                                        {[0, 1, 2].map(i => (
                                            <div key={i} className="w-[3px] rounded-full" style={{ height: 14, background: '#f59e0b', animation: 'sbc-dot-bounce 1.1s ease-in-out infinite', animationDelay: `${i * 0.15}s` }} />
                                        ))}
                                    </div>
                                    <span className="text-[10px] font-bold tracking-widest uppercase" style={{ color: '#9ca3af' }}>Analyzing audio</span>
                                </div>
                            </div>
                        )}
                    </div>
                )}
            </div>

            <div className="flex items-center justify-between px-5 sm:px-6 pt-2 pb-1">
                <span className="text-[11px] sm:text-[12px] font-semibold text-zinc-400 tabular-nums">{fmtTime(currentTime)}</span>
                <span className="text-[11px] sm:text-[12px] font-semibold text-zinc-400 tabular-nums">{fmtRemaining(duration, currentTime)}</span>
            </div>

            <div className={`flex items-center justify-center gap-8 sm:gap-10 ${isMobile ? 'py-2' : isMobileLandscape ? 'py-1.5' : 'py-4'}`}>
                <button
                    id="audio-skip-back"
                    onClick={() => handleSkip(-15)}
                    className="text-zinc-300 hover:text-white transition-colors cursor-pointer focus:outline-none active:scale-90"
                >
                    <SkipBack15Icon className="w-8 h-8 sm:w-9 sm:h-9" />
                </button>

                <button
                    id="audio-play-pause"
                    onClick={handlePlayPause}
                    disabled={downloadProgress < 10}
                    className={`transition-all focus:outline-none relative flex items-center justify-center min-w-[48px] min-h-[48px] ${downloadProgress < 10
                        ? 'opacity-40 cursor-not-allowed text-zinc-500'
                        : 'text-white hover:scale-105 active:scale-95 cursor-pointer'
                        }`}
                >
                    {downloadProgress < 10 ? (
                        <Pause className="w-10 h-10 sm:w-12 sm:h-12 fill-white" strokeWidth={0} />
                    ) : isPlaying ? (
                        <Pause className="w-10 h-10 sm:w-12 sm:h-12 fill-white" strokeWidth={0} />
                    ) : (
                        <Play className="w-10 h-10 sm:w-12 sm:h-12 fill-white ml-1" strokeWidth={0} />
                    )}
                </button>

                <button
                    id="audio-skip-forward"
                    onClick={() => handleSkip(15)}
                    className="text-zinc-300 hover:text-white transition-colors cursor-pointer focus:outline-none active:scale-90"
                >
                    <SkipForward15Icon className="w-8 h-8 sm:w-9 sm:h-9" />
                </button>
            </div>

            <div className={`flex items-center justify-between px-4 sm:px-5 relative ${isMobile ? 'pb-2 pt-0.5' : isMobileLandscape ? 'pb-2 pt-0.5' : 'pb-4 pt-1'}`}>
                {/* Left: Settings + Volume */}
                <div className="flex items-center gap-3">
                    {/* Settings button */}
                    <div ref={settingsRef} className="relative">
                        <button
                            id="audio-settings-btn"
                            onClick={() => setShowSettings(p => !p)}
                            className={`p-1.5 rounded-lg transition-colors cursor-pointer focus:outline-none ${showSettings ? 'bg-[#f59e0b]/20 text-[#f59e0b]' : 'text-zinc-400 hover:text-white'}`}
                        >
                            <Settings className="w-[18px] h-[18px]" />
                        </button>

                        {/* Settings panel */}
                        {showSettings && (
                            <div
                                id="audio-settings-panel"
                                className={`absolute bottom-full left-0 mb-2 z-50 rounded-xl border border-white/[0.1] shadow-2xl flex flex-col min-w-[200px] ${isMobileLandscape ? 'p-2.5 gap-2.5' : 'p-4 gap-4'}`}
                                style={{ background: '#1c1e26' }}
                            >
                                {/* Playback speed */}
                                <div>
                                    <p className={`font-black uppercase tracking-widest text-zinc-500 ${isMobileLandscape ? 'text-[8px] mb-1' : 'text-[9px] mb-2'}`}>Playback Speed</p>
                                    <div className={`flex items-center flex-wrap ${isMobileLandscape ? 'gap-1' : 'gap-1.5'}`}>
                                        {SPEEDS.map(s => (
                                            <button
                                                key={s}
                                                onClick={() => setPlaybackRate(s)}
                                                className={`rounded-md font-bold cursor-pointer transition-colors focus:outline-none ${isMobileLandscape ? 'px-2 py-0.5 text-[9px]' : 'px-2.5 py-1 text-[11px]'} ${playbackRate === s
                                                    ? 'bg-[#f59e0b] text-black'
                                                    : 'bg-white/[0.07] text-zinc-300 hover:bg-white/[0.12]'
                                                    }`}
                                            >
                                                {s}×
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                {/* Technical info toggle */}
                                <div className="flex items-center justify-between gap-4">
                                    <span className={`text-zinc-300 ${isMobileLandscape ? 'text-[10px]' : 'text-[12px]'}`}>Technical info</span>
                                    <div className="flex items-center gap-1">
                                        {[{ label: 'Show', val: true }, { label: 'Hide', val: false }].map(opt => (
                                            <button
                                                key={opt.label}
                                                onClick={() => setShowTechInfo(opt.val)}
                                                className={`rounded-md font-semibold cursor-pointer transition-colors focus:outline-none ${isMobileLandscape ? 'px-2 py-0.5 text-[9px]' : 'px-2.5 py-1 text-[11px]'} ${showTechInfo === opt.val
                                                    ? 'bg-[#f59e0b] text-black'
                                                    : 'bg-white/[0.07] text-zinc-300 hover:bg-white/[0.12]'
                                                    }`}
                                            >
                                                {opt.label}
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                {/* Visualisation toggle */}
                                <div className="flex items-center justify-between gap-4">
                                    <span className={`text-zinc-300 ${isMobileLandscape ? 'text-[10px]' : 'text-[12px]'}`}>Visualisation</span>
                                    <div className="flex items-center gap-1">
                                        {[{ label: 'Single', val: 'single' }, { label: 'L / R', val: 'lr' }].map(opt => (
                                            <button
                                                key={opt.val}
                                                onClick={() => setVisualMode(opt.val)}
                                                className={`flex flex-row items-center justify-center whitespace-nowrap rounded-md font-semibold cursor-pointer transition-colors focus:outline-none ${isMobileLandscape ? 'px-2 py-0.5 text-[9px]' : 'px-2.5 py-1 text-[11px]'} ${visualMode === opt.val
                                                    ? 'bg-[#f59e0b] text-black'
                                                    : 'bg-white/[0.07] text-zinc-300 hover:bg-white/[0.12]'
                                                    }`}
                                            >
                                                {opt.label}
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                {/* Autoplay toggle */}
                                <div className="flex items-center justify-between gap-4">
                                    <span className={`text-zinc-300 ${isMobileLandscape ? 'text-[10px]' : 'text-[12px]'}`}>Autoplay next</span>
                                    <div className="flex items-center gap-1">
                                        {[{ label: 'On', val: true }, { label: 'Off', val: false }].map(opt => (
                                            <button
                                                key={opt.label}
                                                onClick={() => setAutoplay(opt.val)}
                                                className={`rounded-md font-semibold cursor-pointer transition-colors focus:outline-none ${isMobileLandscape ? 'px-2 py-0.5 text-[9px]' : 'px-2.5 py-1 text-[11px]'} ${autoplay === opt.val
                                                    ? 'bg-[#f59e0b] text-black'
                                                    : 'bg-white/[0.07] text-zinc-300 hover:bg-white/[0.12]'
                                                    }`}
                                            >
                                                {opt.label}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>
                    {/* Volume button */}
                    <div ref={volumeRef} className="relative">
                        <button
                            id="audio-volume-btn"
                            onClick={() => setShowVolumeSlider(true)}
                            className={`text-zinc-400 hover:text-white transition-colors cursor-pointer focus:outline-none p-1.5 ${showVolumeSlider ? 'invisible' : ''}`}
                        >
                            {isMuted
                                ? <VolumeX className="w-[18px] h-[18px] text-red-400" />
                                : <Volume2 className="w-[18px] h-[18px]" />
                            }
                        </button>

                        {showVolumeSlider && (
                            <div className="absolute bottom-[-6px] left-1/2 -translate-x-1/2 bg-[#1d1f26] border border-white/[0.1] w-10 pt-3 pb-1.5 rounded-2xl shadow-2xl flex flex-col items-center z-50 gap-2.5">
                                <input
                                    type="range" min={0} max={1} step={0.05}
                                    value={isMuted ? 0 : volume}
                                    onChange={handleVolumeChange}
                                    className="cursor-pointer accent-[#f59e0b] w-[6px]"
                                    style={{
                                        writingMode: 'bt-lr',
                                        WebkitAppearance: 'slider-vertical',
                                        width: '6px',
                                        height: '80px',
                                        padding: 0,
                                        margin: 0
                                    }}
                                />
                                <button
                                    onClick={() => setIsMuted(p => !p)}
                                    className="text-zinc-400 hover:text-white cursor-pointer focus:outline-none p-1.5 flex items-center justify-center"
                                >
                                    {isMuted ? <VolumeX className="w-[18px] h-[18px] text-red-400" /> : <Volume2 className="w-[18px] h-[18px]" />}
                                </button>
                            </div>
                        )}
                    </div>
                </div>

                {/* Right: Fullscreen */}
                <button
                    id="audio-fullscreen-btn"
                    onClick={toggleFullscreen}
                    className="hidden lg:block text-zinc-400 hover:text-white transition-colors cursor-pointer focus:outline-none p-1.5"
                >
                    {isFullscreen
                        ? <Minimize2 className="w-[18px] h-[18px]" />
                        : <Maximize2 className="w-[18px] h-[18px]" />
                    }
                </button>
            </div>
        </div>
    );
};

export default AudioPlayer;
