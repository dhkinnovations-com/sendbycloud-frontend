/* eslint-disable */
import { useState, useEffect } from 'react';
import {
    motion,
    useAnimationFrame,
    useSpring,
    useTransform,
    useMotionValue
} from 'framer-motion';
import { X } from 'lucide-react';
import ConfirmationModal from '../../../shared/components/ConfirmationModal';

const UploadingCard = ({ uploadProgress, uploadSpeed, uploadedBytes, totalBytes, formatBytes, onCancel, label }) => {
    const [isCancelling, setIsCancelling] = useState(false);
    const [showConfirm, setShowConfirm] = useState(false);
    const rotation = useMotionValue(0);
    const calculateRemainingTime = () => {
        if (uploadSpeed <= 0) return null;
        const remainingBytes = totalBytes - uploadedBytes;
        const seconds = Math.ceil(remainingBytes / uploadSpeed);

        if (seconds < 60) return `± ${seconds} Second(s) remaining`;
        
        const totalMinutes = Math.floor(seconds / 60);
        if (totalMinutes < 60) {
            return `± ${totalMinutes} Minute(s) remaining`;
        }
        
        const hours = Math.floor(totalMinutes / 60);
        const remainingMinutes = totalMinutes % 60;
        
        if (remainingMinutes === 0) {
            return `± ${hours} Hour(s) remaining`;
        }
        return `± ${hours} Hour(s) ${remainingMinutes} Minute(s) remaining`;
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

    const animatedProgress = useSpring(uploadProgress || 0, { stiffness: 30, damping: 20, mass: 1 });
    const animatedBytes = useSpring(uploadedBytes || 0, { stiffness: 30, damping: 20, mass: 1 });

    useEffect(() => {
        animatedBytes.set(uploadedBytes || 0);
    }, [uploadedBytes, animatedBytes]);

    const progressText = useTransform(animatedBytes, (v) => {
        if (!totalBytes) return "0%";
        return `${Math.min(100, Math.max(0, Math.round((v / totalBytes) * 100)))}%`;
    });
    const bytesText = useTransform(animatedBytes, (v) => `${formatBytes(Math.max(0, v))} of ${formatBytes(totalBytes)}`);

    const radius = 88;
    const circumference = 2 * Math.PI * radius;
    const strokeDasharray = useTransform(animatedBytes, (v) => {
        if (!totalBytes) return `0 ${circumference}`;
        const prog = Math.min(100, Math.max(0, (v / totalBytes) * 100));
        const minLength = 0.02;
        const length = circumference * Math.max(minLength, prog / 100);
        return `${length} ${circumference}`;
    });

    const isSlow = uploadProgress > 0 && uploadProgress < 100 && uploadSpeed > 0 && uploadSpeed < 375000;
    const isCompleted = uploadProgress >= 100 || (totalBytes > 0 && uploadedBytes >= totalBytes);

    useAnimationFrame((time, delta) => {
        const degreesPerMs = 360 / (rotationDuration * 1000);
        rotation.set((rotation.get() + degreesPerMs * delta) % 360);
    });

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
                <div className={`absolute inset-4 rounded-full blur-xl transition-colors ${isSlow ? 'bg-red-500/20' : 'bg-[var(--sbc-primary-600)]/10'}`} />
                
                {/* SVG Ring */}
                <svg className="w-full h-full" viewBox="0 0 200 200">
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
                        cx="100"
                        cy="100"
                        r={88}
                        stroke={isSlow ? "#ef4444" : "#2e3d8e"}
                        strokeWidth="8"
                        strokeLinecap="round"
                        fill="transparent"
                        style={{
                            rotate: rotation,
                            originX: "50%",
                            originY: "50%",
                            strokeDasharray
                        }}
                        transition={{ stroke: { duration: 0.5 } }}
                    />
                </svg>

                <div className="absolute flex flex-col items-center">
                    {isCompleted ? (
                        <motion.span
                            initial={{ scale: 0.8, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            className="text-[20px] font-bold tracking-tight leading-none text-[#2e3d8e] dark:text-blue-400 animate-pulse uppercase"
                        >
                            Saving...
                        </motion.span>
                    ) : (
                        <motion.span className={`text-[44px] font-black tracking-tight leading-none transition-colors ${isSlow ? 'text-red-500' : 'text-gray-900 dark:text-white'}`}>
                            {progressText}
                        </motion.span>
                    )}
                </div>
            </div>

            {/* Text Content */}
            <div className="flex flex-col items-center justify-center space-y-1.5 mb-8 w-full">
                <h2 className={`text-xl font-bold tracking-tight transition-colors ${isSlow ? 'text-red-500' : 'text-gray-900 dark:text-white'}`}>
                    {isCompleted ? 'Finalizing your transfer...' : (isSlow ? 'Your speed is slow' : (label || 'Transferring files'))}
                </h2>
                <div className="flex items-center gap-2 text-[14px] font-medium text-gray-500 dark:text-zinc-400">
                    <motion.span>{bytesText}</motion.span>
                    <span className="w-1 h-1 rounded-full bg-gray-300 dark:bg-zinc-600"></span>
                    <span>{formatSpeed(uploadSpeed)}</span>
                </div>
                {remainingTime && !isCompleted && (
                    <p className="text-[13px] font-bold text-[#2e3d8e] dark:text-blue-400 mt-1">
                        {remainingTime}
                    </p>
                )}
            </div>

            {/* Footer & Actions */}
            <div className="mt-auto flex flex-col items-center gap-4 w-full">
                {showConfirm && !isCompleted ? (
                    <div className="flex w-full gap-3 px-2">
                        <button
                            type="button"
                            onClick={() => setShowConfirm(false)}
                            className="flex-1 py-2 border border-gray-300 dark:border-zinc-700 rounded-lg text-[#2e3d8e] dark:text-blue-400 font-semibold text-[14px] hover:bg-gray-50 dark:hover:bg-zinc-800 transition-colors"
                        >
                            No, continue
                        </button>
                        <button
                            type="button"
                            disabled={isCancelling}
                            onClick={async () => {
                                setIsCancelling(true);
                                setShowConfirm(false);
                                try {
                                    await onCancel();
                                } finally {
                                    setIsCancelling(false);
                                }
                            }}
                            className="flex-1 py-2 border border-red-500 rounded-lg text-red-500 font-semibold text-[14px] hover:bg-red-50 dark:hover:bg-red-500/10 transition-colors"
                        >
                            Yes, cancel
                        </button>
                    </div>
                ) : (
                    <>
                        {onCancel && !isCompleted && (
                            <button
                                type="button"
                                disabled={isCancelling}
                                onClick={() => {
                                    if (isCancelling) return;
                                    setShowConfirm(true);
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
                    </>
                )}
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
