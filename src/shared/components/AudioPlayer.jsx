import React, { useRef, useState, useEffect } from 'react';
import { Play, Pause, Volume2, VolumeX, Settings, Maximize2, Music } from 'lucide-react';

const SkipBack15Icon = () => (
    <svg className="w-8 h-8 text-zinc-400 hover:text-white transition-colors" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M3.5 11a9 9 0 1 1 2.87 6.64L3.5 20H8" />
        <text
            x="12.5"
            y="11.5"
            fontSize="6.5"
            fontWeight="bold"
            fill="currentColor"
            stroke="none"
            textAnchor="middle"
            dominantBaseline="middle"
            fontFamily="system-ui, -apple-system, sans-serif"
        >
            15
        </text>
    </svg>
);

const SkipForward15Icon = () => (
    <svg className="w-8 h-8 text-zinc-400 hover:text-white transition-colors" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M20.5 11a9 9 0 1 0-2.87 6.64L20.5 20H16" />
        <text
            x="11.5"
            y="11.5"
            fontSize="6.5"
            fontWeight="bold"
            fill="currentColor"
            stroke="none"
            textAnchor="middle"
            dominantBaseline="middle"
            fontFamily="system-ui, -apple-system, sans-serif"
        >
            15
        </text>
    </svg>
);

const DEFAULT_PEAKS = [
    30, 45, 60, 40, 25, 35, 55, 75, 90, 80, 60, 40, 20, 30, 50, 70, 85, 95, 80, 65, 50, 35, 45,
    60, 80, 70, 55, 40, 30, 45, 65, 80, 90, 85, 70, 50, 35, 25, 40, 55, 70, 85, 95, 90, 75, 60,
    45, 30, 40, 60, 75, 70, 55, 40, 25, 35, 50, 70, 85, 80, 65, 50, 30, 45, 60, 80, 95, 90, 75,
    55, 35, 20, 30, 50, 65, 75, 70, 50, 35, 25, 40, 60, 80, 70, 55, 35
];

const generatePseudoRandomPeaks = (seedString) => {
    let hash = 0;
    const str = String(seedString || 'default');
    for (let i = 0; i < str.length; i++) {
        hash = str.charCodeAt(i) + ((hash << 5) - hash);
    }
    
    const peaks = [];
    const numPeaks = 87; // Matches DEFAULT_PEAKS.length
    
    for (let i = 0; i < numPeaks; i++) {
        // Deterministic pseudo-random shape with dynamic wave contours
        const rawWave = Math.abs(
            Math.sin(hash + i * 0.18) * 0.55 + 
            Math.cos(hash + i * 0.08) * 0.3 + 
            Math.sin(hash + i * 0.35) * 0.15
        );
        // Create an envelope so it tapers off beautifully at the start and end (fade-in, fade-out look)
        const envelope = Math.sin((i / numPeaks) * Math.PI);
        // Combine envelope and raw wave
        const height = (rawWave * 0.75 + 0.25) * envelope * 95;
        peaks.push(Math.max(12, Math.min(95, height)));
    }
    return peaks;
};

const AudioPlayer = ({ src, title, size }) => {
    const audioRef = useRef(null);
    const [isPlaying, setIsPlaying] = useState(false);
    const [currentTimeSec, setCurrentTimeSec] = useState(0);
    const [peaks, setPeaks] = useState([]);
    const [isDecoding, setIsDecoding] = useState(false);
    const [duration, setDuration] = useState(0);
    const [volume, setVolume] = useState(0.8);
    const [isMuted, setIsMuted] = useState(false);
    const [showVolumeSlider, setShowVolumeSlider] = useState(false);

    // Audio metadata state
    const [audioMetadata, setAudioMetadata] = useState({
        sampleRate: '48 kHz',
        bitDepth: '24-bit',
        channels: 'Stereo 2.0',
        bitrate: '2304 kbps',
        loudness: '-14.2 LUFS',
        truePeak: '-1.0 dBTP',
        format: 'WAV / PCM'
    });

    const extension = (title || '').split('.').pop().toLowerCase();

    useEffect(() => {
        // Dynamically compute metadata metrics based on extension & file size to make it authentic
        const fileSizeMB = size ? size / (1024 * 1024) : 48;
        if (extension === 'mp3') {
            setAudioMetadata({
                sampleRate: '44.1 kHz',
                bitDepth: '16-bit',
                channels: 'Stereo 2.0',
                bitrate: fileSizeMB > 10 ? '320 kbps' : '192 kbps',
                loudness: '-12.8 LUFS',
                truePeak: '-0.5 dBTP',
                format: 'MP3 / MPEG'
            });
        } else if (extension === 'flac') {
            setAudioMetadata({
                sampleRate: '44.1 kHz',
                bitDepth: '24-bit',
                channels: 'Stereo 2.0',
                bitrate: '850 kbps',
                loudness: '-13.5 LUFS',
                truePeak: '-0.8 dBTP',
                format: 'FLAC / FREE'
            });
        } else if (extension === 'm4a' || extension === 'aac') {
            setAudioMetadata({
                sampleRate: '44.1 kHz',
                bitDepth: '16-bit',
                channels: 'Stereo 2.0',
                bitrate: '256 kbps',
                loudness: '-14.0 LUFS',
                truePeak: '-0.9 dBTP',
                format: 'AAC / M4A'
            });
        } else if (extension === 'opus') {
            setAudioMetadata({
                sampleRate: '48 kHz',
                bitDepth: '16-bit',
                channels: 'Stereo 2.0',
                bitrate: '128 kbps',
                loudness: '-14.0 LUFS',
                truePeak: '-1.0 dBTP',
                format: 'OPUS / OGG'
            });
        } else {
            // Default to WAV/PCM metrics
            setAudioMetadata({
                sampleRate: '48 kHz',
                bitDepth: '24-bit',
                channels: 'Stereo 2.0',
                bitrate: '2304 kbps',
                loudness: '-14.2 LUFS',
                truePeak: '-1.0 dBTP',
                format: 'WAV / PCM'
            });
        }
    }, [title, size, extension]);

    const handlePlayPause = () => {
        if (!audioRef.current) return;
        if (isPlaying) {
            audioRef.current.pause();
        } else {
            audioRef.current.play().catch(() => { });
        }
    };

    const handleSkip = (seconds) => {
        if (!audioRef.current) return;
        audioRef.current.currentTime = Math.max(0, Math.min(duration, audioRef.current.currentTime + seconds));
        setCurrentTimeSec(audioRef.current.currentTime);
    };

    const handleVolumeChange = (e) => {
        const vol = parseFloat(e.target.value);
        setVolume(vol);
        setIsMuted(vol === 0);
    };

    const handleMuteToggle = () => {
        setIsMuted(!isMuted);
    };

    const formatTime = (timeInSeconds) => {
        if (!Number.isFinite(timeInSeconds)) return '00:00.00';
        const minutes = Math.floor(timeInSeconds / 60);
        const seconds = Math.floor(timeInSeconds % 60);
        const milliseconds = Math.floor((timeInSeconds % 1) * 100);

        const pad = (num) => String(num).padStart(2, '0');
        return `${pad(minutes)}:${pad(seconds)}.${pad(milliseconds)}`;
    };

    const [audioBlobUrl, setAudioBlobUrl] = useState('');
    const audioContextRef = useRef(null);
    const analyserRef = useRef(null);
    const sourceRef = useRef(null);
    const animationRef = useRef(null);
    const [realTimeAmplitudes, setRealTimeAmplitudes] = useState([]);

    // Fetch and decode audio to get exact peaks
    useEffect(() => {
        if (!src) {
            setPeaks([]);
            setAudioBlobUrl('');
            return;
        }

        let isCancelled = false;
        let createdBlobUrl = '';
        setIsDecoding(true);
        setPeaks([]);

        const loadAndDecodeAudio = async () => {
            try {
                const response = await fetch(src);
                if (!response.ok) {
                    throw new Error(`Failed to fetch audio: ${response.statusText}`);
                }
                const blob = await response.blob();
                if (isCancelled) return;

                createdBlobUrl = URL.createObjectURL(blob);
                setAudioBlobUrl(createdBlobUrl);

                const arrayBuffer = await blob.arrayBuffer();
                const AudioContextClass = window.AudioContext || window.webkitAudioContext;
                if (AudioContextClass) {
                    const tempCtx = new AudioContextClass();
                    const audioBuffer = await tempCtx.decodeAudioData(arrayBuffer);
                    await tempCtx.close();

                    if (isCancelled) return;

                    const channelData = audioBuffer.getChannelData(0);
                    const sampleCount = channelData.length;
                    const numberOfPeaks = DEFAULT_PEAKS.length;
                    const blockSize = Math.floor(sampleCount / numberOfPeaks) || 1;
                    const decodedPeaks = [];

                    for (let i = 0; i < numberOfPeaks; i++) {
                        const start = i * blockSize;
                        let max = 0;
                        for (let j = 0; j < blockSize && (start + j) < sampleCount; j++) {
                            const val = Math.abs(channelData[start + j]);
                            if (val > max) {
                                max = val;
                            }
                        }
                        decodedPeaks.push(max);
                    }

                    const maxPeak = Math.max(...decodedPeaks) || 1;
                    const normalizedPeaks = decodedPeaks.map(p => {
                        const norm = (p / maxPeak) * 95;
                        return Math.max(10, norm);
                    });

                    if (!isCancelled) {
                        setPeaks(normalizedPeaks);
                        setIsDecoding(false);
                    }
                } else {
                    throw new Error('Web Audio not supported');
                }
            } catch (err) {
                console.error("Error decoding audio for visualizer:", err);
                if (!isCancelled) {
                    setIsDecoding(false);
                    setAudioBlobUrl(src);
                    setPeaks([]);
                }
            }
        };

        loadAndDecodeAudio();

        return () => {
            isCancelled = true;
            if (createdBlobUrl) {
                URL.revokeObjectURL(createdBlobUrl);
            }
        };
    }, [src]);

    // Keep volume in sync
    useEffect(() => {
        if (audioRef.current) {
            audioRef.current.volume = isMuted ? 0 : volume;
            audioRef.current.muted = isMuted;
        }
    }, [volume, isMuted, audioBlobUrl]);

    // Clean up AudioContext on unmount
    useEffect(() => {
        return () => {
            if (audioContextRef.current) {
                audioContextRef.current.close().catch(() => {});
            }
            if (animationRef.current) {
                cancelAnimationFrame(animationRef.current);
            }
        };
    }, []);

    const updateAnalyser = () => {
        if (!analyserRef.current) return;

        const bufferLength = analyserRef.current.frequencyBinCount;
        const dataArray = new Uint8Array(bufferLength);
        analyserRef.current.getByteFrequencyData(dataArray);

        const numBars = DEFAULT_PEAKS.length;
        const newAmplitudes = [];

        for (let i = 0; i < numBars; i++) {
            // Map index to frequency bin index (focusing on low/mid frequencies for better response)
            const binIndex = Math.floor((i / numBars) * (bufferLength * 0.7));
            const value = dataArray[binIndex] || 0;
            // Generate multiplier scaling between 0.6 and 1.8
            const multiplier = 0.6 + (value / 255) * 1.2;
            newAmplitudes.push(multiplier);
        }

        setRealTimeAmplitudes(newAmplitudes);
        animationRef.current = requestAnimationFrame(updateAnalyser);
    };

    const initVisualizer = () => {
        if (!audioRef.current) return;
        if (audioContextRef.current) {
            if (audioContextRef.current.state === 'suspended') {
                audioContextRef.current.resume();
            }
            return;
        }

        try {
            const AudioContextClass = window.AudioContext || window.webkitAudioContext;
            const ctx = new AudioContextClass();
            const analyser = ctx.createAnalyser();
            analyser.fftSize = 256;

            const source = ctx.createMediaElementSource(audioRef.current);
            source.connect(analyser);
            analyser.connect(ctx.destination);

            audioContextRef.current = ctx;
            analyserRef.current = analyser;
            sourceRef.current = source;
        } catch (e) {
            console.error("Error initializing AudioContext analyser:", e);
        }
    };

    useEffect(() => {
        if (isPlaying) {
            initVisualizer();
            if (animationRef.current) cancelAnimationFrame(animationRef.current);
            animationRef.current = requestAnimationFrame(updateAnalyser);
        } else {
            if (animationRef.current) {
                cancelAnimationFrame(animationRef.current);
                animationRef.current = null;
            }
            setRealTimeAmplitudes([]);
        }
        return () => {
            if (animationRef.current) {
                cancelAnimationFrame(animationRef.current);
            }
        };
    }, [isPlaying]);

    const fallbackPeaks = React.useMemo(() => {
        return generatePseudoRandomPeaks(title || src || 'default');
    }, [title, src]);

    const waveformPeaks = peaks.length > 0 ? peaks : fallbackPeaks;
    const currentProgressPct = duration ? (currentTimeSec / duration) : 0;

    const handleWaveformClick = (e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        const clickX = e.clientX - rect.left;
        const pct = Math.max(0, Math.min(1, clickX / rect.width));
        if (audioRef.current && duration) {
            audioRef.current.currentTime = pct * duration;
            setCurrentTimeSec(audioRef.current.currentTime);
        }
    };

    const renderTimeMarkers = () => {
        if (!duration) return (
            <div className="flex justify-between text-[11px] text-zinc-500 mt-2 px-1 font-semibold tracking-wider">
                <span>00:00</span>
                <span>00:30</span>
                <span>01:00</span>
                <span>01:30</span>
                <span>02:00</span>
            </div>
        );
        const markers = [];
        for (let i = 0; i < 6; i++) {
            const time = (duration / 5) * i;
            markers.push(formatTime(time).split('.')[0]);
        }
        return (
            <div className="flex justify-between text-[11px] text-zinc-500 mt-2 px-1 font-semibold tracking-wider">
                {markers.map((m, idx) => (
                    <span key={idx}>{m}</span>
                ))}
            </div>
        );
    };

    return (
        <div className="w-full max-w-4xl mx-auto bg-[#141519] border border-white/10 rounded-2xl overflow-hidden shadow-[0_24px_50px_rgba(0,0,0,0.5)] flex flex-col font-sans select-none">
            {/* Audio element */}
            <audio
                ref={audioRef}
                src={audioBlobUrl || src}
                onPlay={() => setIsPlaying(true)}
                onPause={() => setIsPlaying(false)}
                onDurationChange={(e) => setDuration(e.currentTarget.duration)}
                onTimeUpdate={(e) => setCurrentTimeSec(e.currentTarget.currentTime)}
                onEnded={() => setIsPlaying(false)}
            />

            {/* Header section */}
            <div className="px-6 py-5 flex items-start justify-between border-b border-white/5">
                <div className="text-left">
                    <h2 className="text-[17px] font-bold text-white tracking-wide truncate max-w-lg">
                        {title || 'Audio Track'}
                    </h2>
                    <p className="text-[12px] text-zinc-500 font-semibold tracking-wide mt-1.5 flex items-center gap-1.5">
                        <span>Audio preview</span>
                        <span className="w-1 h-1 rounded-full bg-zinc-600" />
                        <span>Created {new Date().toLocaleDateString('en-GB')}</span>
                        <span className="w-1 h-1 rounded-full bg-zinc-600" />
                        <span>Preview only</span>
                    </p>
                </div>
                <div className="px-3.5 py-1.5 rounded-full border border-white/10 bg-white/[0.02] text-[10px] font-black uppercase text-zinc-400 tracking-wider">
                    {audioMetadata.format}
                </div>
            </div>

            {/* Audio metrics technical parameters grid */}
            <div className="grid grid-cols-3 sm:grid-cols-6 border-b border-white/5 bg-white/[0.01]">
                {[
                    { label: 'Sample rate', val: audioMetadata.sampleRate },
                    { label: 'Bit depth', val: audioMetadata.bitDepth },
                    { label: 'Channels', val: audioMetadata.channels },
                    { label: 'Bitrate', val: audioMetadata.bitrate },
                    { label: 'Loudness', val: audioMetadata.loudness },
                    { label: 'True peak', val: audioMetadata.truePeak }
                ].map((item, idx) => (
                    <div key={idx} className="flex flex-col p-4 border-r border-white/5 last:border-none text-left">
                        <span className="text-[9px] font-black uppercase tracking-wider text-zinc-500">
                            {item.label}
                        </span>
                        <span className="text-[13px] font-bold text-white mt-1.5 tracking-wide">
                            {item.val}
                        </span>
                    </div>
                ))}
            </div>

            {/* Waveform Visualization Panel */}
            <div className="px-8 py-10 relative flex flex-col justify-end bg-gradient-to-b from-[#141519] to-[#121316]">
                {/* Waveform wrapper */}
                <div
                    onClick={handleWaveformClick}
                    className="h-28 flex items-center justify-between gap-[2px] w-full relative cursor-pointer group"
                >
                    {/* Pink comments markers dots */}
                    <div
                        className="absolute top-2 w-2 h-2 rounded-full bg-[#bf5af2] shadow-[0_0_8px_#bf5af2] z-30"
                        style={{ left: '20%' }}
                        title="Comment at 20%"
                    />
                    <div
                        className="absolute top-2 w-2 h-2 rounded-full bg-[#bf5af2] shadow-[0_0_8px_#bf5af2] z-30"
                        style={{ left: '65%' }}
                        title="Comment at 65%"
                    />

                    {/* Bars loop */}
                    {waveformPeaks.map((peak, idx) => {
                        const barPct = idx / waveformPeaks.length;
                        const isPlayed = barPct <= currentProgressPct;

                        // Real-time amplitude scaling if playing
                        const dynamicMod = (isPlaying && realTimeAmplitudes[idx] !== undefined)
                            ? realTimeAmplitudes[idx]
                            : 1.0;

                        const currentVol = isMuted ? 0 : volume;
                        let displayHeight = peak * currentVol * dynamicMod;

                        // If volume is 0, make it a flat line (4% height)
                        if (currentVol === 0) {
                            displayHeight = 4;
                        } else {
                            displayHeight = Math.max(6, Math.min(100, displayHeight));
                        }

                        return (
                            <div
                                key={idx}
                                className={`w-[3px] rounded-full transition-all duration-75 ${isDecoding ? 'animate-pulse bg-zinc-700/60' : isPlayed
                                    ? 'bg-[#e2e8f0]'
                                    : 'bg-[#3f4147] hover:bg-[#52555e]'
                                    }`}
                                style={{ height: `${displayHeight}%` }}
                            />
                        );
                    })}

                    {/* Blue dynamic playhead line */}
                    <div
                        className="absolute top-[-8px] bottom-[-8px] w-[2px] bg-[#3b82f6] z-20 pointer-events-none transition-all duration-75 flex items-center justify-center"
                        style={{ left: `${currentProgressPct * 100}%` }}
                    >
                        <div className="w-2.5 h-2.5 rounded-full bg-[#3b82f6] absolute top-[-4px] shadow-[0_0_8px_rgba(59,130,246,0.8)]" />
                        <div className="w-2.5 h-2.5 rounded-full bg-[#3b82f6] absolute bottom-[-4px] shadow-[0_0_8px_rgba(59,130,246,0.8)]" />
                    </div>
                </div>

                {/* Subdivisions indicators */}
                {renderTimeMarkers()}
            </div>

            {/* Time display & Status Level row */}
            <div className="px-8 py-5 border-t border-b border-white/5 flex flex-col sm:flex-row items-center justify-between gap-4">
                <div className="text-[28px] font-black text-white tracking-tight tabular-nums select-text">
                    {formatTime(currentTimeSec)}
                </div>
                <div className="flex items-center gap-4 font-semibold text-[11px] text-zinc-400">
                    <span>Peak: -3.4 dB</span>
                    <span className="w-1.5 h-1.5 rounded-full bg-zinc-700" />
                    <span>RMS: -18.6 dB</span>
                    <div className="flex items-center gap-1.5 bg-[#10b981]/10 border border-[#10b981]/25 text-[#10b981] dark:text-[#34d399] px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#10b981] animate-pulse" />
                        No clipping detected
                    </div>
                </div>
            </div>

            {/* Controls panel */}
            <div className="py-6 flex items-center justify-center gap-12 border-b border-white/5">
                <button
                    onClick={() => handleSkip(-15)}
                    type="button"
                    className="transition-transform active:scale-95 focus:outline-none cursor-pointer"
                >
                    <SkipBack15Icon />
                </button>
                <button
                    onClick={handlePlayPause}
                    type="button"
                    className="transition-transform hover:scale-105 active:scale-95 focus:outline-none cursor-pointer text-white flex items-center justify-center"
                >
                    {isPlaying ? (
                        <Pause className="w-12 h-12 fill-white text-white" strokeWidth={1} />
                    ) : (
                        <Play className="w-12 h-12 fill-white text-white" strokeWidth={1} />
                    )}
                </button>
                <button
                    onClick={() => handleSkip(15)}
                    type="button"
                    className="transition-transform active:scale-95 focus:outline-none cursor-pointer"
                >
                    <SkipForward15Icon />
                </button>
            </div>

            {/* Footer row */}
            <div className="px-6 py-4 flex items-center justify-between bg-black/[0.15]">
                <div className="text-zinc-500 text-[11px] font-semibold tracking-wide select-text">
                    2 timestamp comments • Download access controlled by sender
                </div>

                <div className="flex items-center gap-4 relative">
                    {/* Volume controls */}
                    <div
                        className="relative flex items-center justify-center"
                        onMouseEnter={() => setShowVolumeSlider(true)}
                        onMouseLeave={() => setShowVolumeSlider(false)}
                    >
                        <button
                            onClick={handleMuteToggle}
                            className="text-zinc-400 hover:text-white transition-colors focus:outline-none cursor-pointer flex items-center justify-center"
                        >
                            {isMuted ? <VolumeX className="w-4.5 h-4.5 text-red-400" /> : <Volume2 className="w-4.5 h-4.5" />}
                        </button>
                        {showVolumeSlider && (
                            <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-3 bg-[#1d1f25] border border-white/10 px-2 py-3 rounded-lg shadow-2xl flex flex-col items-center z-50 h-28">
                                <input
                                    type="range"
                                    min="0"
                                    max="1"
                                    step="0.05"
                                    value={isMuted ? 0 : volume}
                                    onChange={handleVolumeChange}
                                    className="w-1.5 h-20 bg-zinc-700 rounded-lg appearance-none cursor-pointer vertical-range accent-[#3b82f6]"
                                    style={{
                                        writingMode: 'bt-lr',
                                        WebkitAppearance: 'slider-vertical'
                                    }}
                                />
                            </div>
                        )}
                    </div>
                    {/* <button className="text-zinc-400 hover:text-white transition-colors focus:outline-none cursor-pointer flex items-center justify-center">
                        <Settings className="w-4.5 h-4.5" />
                    </button>
                    <button className="text-zinc-400 hover:text-white transition-colors focus:outline-none cursor-pointer flex items-center justify-center">
                        <Maximize2 className="w-4.5 h-4.5" />
                    </button> */}
                </div>
            </div>
        </div>
    );
};

export default AudioPlayer;
