import { useState, useRef, useEffect } from 'react';
import { motion, useAnimationFrame, useSpring, useTransform } from 'framer-motion';
import { X } from 'lucide-react';

const UploadingCard = ({ uploadProgress, uploadSpeed, uploadedBytes, totalBytes, formatBytes, onCancel, label }) => {
    const [isCancelling, setIsCancelling] = useState(false);
    const circleRef = useRef(null);
    const rotationRef = useRef(0);

    // Throttle logging
    const lastLogRef = useRef(0);

    useAnimationFrame((time, delta) => {
        if (!uploadSpeed || uploadSpeed <= 0) return;
        const mbps = (uploadSpeed * 8) / 1000000;

        const speedMultiplier = Math.max(0.2, Math.min(10, Math.log10(1 + mbps) * 2.5)); 
        const degreesPerMs = (360 / 3000) * speedMultiplier; 
        
        if (time - lastLogRef.current > 1000) {
            console.log(`[Uploader Speed Test] Mbps: ${mbps.toFixed(2)}, Speed Multiplier: ${speedMultiplier.toFixed(2)}x`);
            lastLogRef.current = time;
        }

        rotationRef.current = (rotationRef.current + degreesPerMs * delta) % 360;
        if (circleRef.current) {
            circleRef.current.style.transform = `rotate(${rotationRef.current}deg)`;
        }
    });
    const calculateRemainingTime = () => {
        if (uploadSpeed <= 0) return null;
        const remainingBytes = totalBytes - uploadedBytes;
        const seconds = Math.ceil(remainingBytes / uploadSpeed);
        
        if (seconds < 60) return `± ${seconds} Second(s) remaining`;
        const minutes = Math.ceil(seconds / 60);
        return `± ${minutes} Minute(s) remaining`;
    };

    const formatSpeed = (bytesPerSecond) => {
        if (!bytesPerSecond || bytesPerSecond <= 0) return '0 Mbps';
        const bitsPerSecond = bytesPerSecond * 8;
        
        if (bitsPerSecond >= 1000000) {
            return `${(bitsPerSecond / 1000000).toFixed(1)} Mbps`;
        } else if (bitsPerSecond >= 1000) {
            return `${(bitsPerSecond / 1000).toFixed(1)} Kbps`;
        }
        return `${Math.round(bitsPerSecond)} bps`;
    };

    const remainingTime = calculateRemainingTime();

    const mbps = uploadSpeed ? (uploadSpeed * 8) / 1000000 : 0;
    const rotationDuration = Math.max(0.4, Math.min(6, 10 / Math.max(mbps, 0.5)));

    // Animated values for smooth incrementing (soft spring for steady visual progress)
    const animatedProgress = useSpring(uploadProgress || 0, { stiffness: 30, damping: 20, mass: 1 });
    const animatedBytes = useSpring(uploadedBytes || 0, { stiffness: 30, damping: 20, mass: 1 });

    useEffect(() => {
        animatedProgress.set(uploadProgress || 0);
        animatedBytes.set(uploadedBytes || 0);
    }, [uploadProgress, uploadedBytes, animatedProgress, animatedBytes]);

    const progressText = useTransform(animatedProgress, (v) => `${Math.min(100, Math.max(0, Math.round(v)))}%`);
    const bytesText = useTransform(animatedBytes, (v) => `${formatBytes(Math.max(0, v))} of ${formatBytes(totalBytes)}`);

    // SVG Circle properties
    const radius = 90;
    const circumference = 2 * Math.PI * radius;
    const offset = circumference - (uploadProgress / 100) * circumference;

    const isSlow = uploadProgress > 0 && uploadProgress < 100 && uploadSpeed > 0 && uploadSpeed < 50000;

    return (
        <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="flex flex-col items-center justify-center relative z-10 bg-transparent rounded-[inherit] w-full h-full min-h-[400px] flex-1 px-6 py-8 text-center"
        >
            {/* Circular Progress Section */}
            <div className="relative w-44 h-44 flex items-center justify-center mb-8 shrink-0">
                {/* Subtle Inner Glow */}
                <div className={`absolute inset-4 rounded-full blur-xl transition-colors ${isSlow ? 'bg-red-500/20' : 'bg-[#2e3d8e]/10'}`} />
                
                {/* SVG Ring */}
                <svg className="w-full h-full transform -rotate-90" viewBox="0 0 200 200">
                    <circle
                        cx="100"
                        cy="100"
                        r={88}
                        stroke="currentColor"
                        className="text-gray-300 dark:text-zinc-700/80"
                        strokeWidth="6"
                        fill="transparent"
                    />
                    <motion.circle
                        ref={circleRef}
                        cx="100"
                        cy="100"
                        r={88}
                        stroke={isSlow ? "#ef4444" : "#2e3d8e"}
                        strokeWidth="8"
                        strokeDasharray={2 * Math.PI * 88}
                        initial={{ strokeDashoffset: 2 * Math.PI * 88 }}
                        animate={{ 
                            strokeDashoffset: (2 * Math.PI * 88) * (1 - uploadProgress / 100),
                            stroke: isSlow ? "#ef4444" : "#2e3d8e"
                        }}
                        transition={{ 
                            strokeDashoffset: { duration: 0.3, ease: "easeOut" },
                            stroke: { duration: 0.5 }
                        }}
                        style={{ transformOrigin: "50% 50%" }}
                        strokeLinecap="round"
                        fill="transparent"
                    />
                </svg>
                
                <div className="absolute flex flex-col items-center">
                    <motion.span className={`text-[44px] font-black tracking-tight leading-none transition-colors ${isSlow ? 'text-red-500' : 'text-gray-900 dark:text-white'}`}>
                        {progressText}
                    </motion.span>
                </div>
            </div>

            {/* Text Content */}
            <div className="flex flex-col items-center justify-center space-y-1.5 mb-8 w-full">
                <h2 className={`text-xl font-bold tracking-tight transition-colors ${isSlow ? 'text-red-500' : 'text-gray-900 dark:text-white'}`}>
                    {isSlow ? 'Slow internet speed' : (label || 'Transferring files')}
                </h2>
                <div className="flex items-center gap-2 text-[14px] font-medium text-gray-500 dark:text-zinc-400">
                    <motion.span>{bytesText}</motion.span>
                    <span className="w-1 h-1 rounded-full bg-gray-300 dark:bg-zinc-600"></span>
                    <span>{formatSpeed(uploadSpeed)}</span>
                </div>
                {remainingTime && (
                    <p className="text-[13px] font-bold text-[#2e3d8e] dark:text-blue-400 mt-1">
                        {remainingTime}
                    </p>
                )}
            </div>

            {/* Footer & Actions */}
            <div className="mt-auto flex flex-col items-center gap-4">
                {onCancel && (
                    <button
                        type="button"
                        disabled={isCancelling}
                        onClick={async () => {
                            if (isCancelling) return;
                            setIsCancelling(true);
                            try {
                                await onCancel();
                            } finally {
                                setIsCancelling(false);
                            }
                        }}
                        className="group flex items-center justify-center w-12 h-12 rounded-full bg-gray-100 hover:bg-gray-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-gray-600 hover:text-red-500 dark:text-zinc-400 dark:hover:text-red-400 transition-all disabled:opacity-50 active:scale-95"
                        title="Cancel upload"
                    >
                        <X className="w-5 h-5 transition-transform group-hover:rotate-90" />
                    </button>
                )}
                
                <p className="text-[13px] text-gray-400 dark:text-zinc-500 font-medium tracking-tight">
                    Please keep this window open
                </p>
            </div>

            <motion.div
                animate={{ rotate: 360 }}
                transition={{ repeat: Infinity, duration: 20, ease: "linear" }}
                className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[300px] h-[300px] rounded-full bg-gradient-to-tr from-[#3b82f6]/5 to-transparent blur-3xl -z-10 pointer-events-none"
            />
        </motion.div>
    );
};

export default UploadingCard;
