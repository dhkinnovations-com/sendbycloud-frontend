import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { useAllBgQuery } from '../../myAccount/api/myBg';

const BackgroundBlobs = ({ transferDetails }) => {
    // Fetch backgrounds for the home page unless a specific transfer background is already provided.
    const { data: bgsData } = useAllBgQuery(
        { page: 1, limit: 50 },
        { skip: !!transferDetails?.background }
    );
    
    const backgrounds = Array.isArray(bgsData?.data) ? bgsData.data : [];
    const activeBackgrounds = useMemo(() => {
        const selected = backgrounds.filter((bg) => bg?.isActive);
        return selected.length > 0 ? selected : backgrounds;
    }, [backgrounds]);
    const [activeIndex, setActiveIndex] = useState(0);

    useEffect(() => {
        setActiveIndex(0);
    }, [activeBackgrounds.length, transferDetails?.background]);

    const currentBg = transferDetails?.background
        ? {
            url: transferDetails.background,
            type: transferDetails.backgroundType,
            link: transferDetails.backgroundLink,
            CTAText: transferDetails.CTAText,
            ctaNewTab: true,
        }
        : activeBackgrounds[activeIndex % Math.max(activeBackgrounds.length, 1)];

    const bgUrl = currentBg?.url || currentBg?.publicUrl || currentBg?.fileUrl || currentBg?.background || '';
    const bgType = String(currentBg?.type || '').toLowerCase();
    const shouldLoopVideo = transferDetails?.background ? true : activeBackgrounds.length <= 1;

    useEffect(() => {
        if (transferDetails?.background || !currentBg) return;
        if (activeBackgrounds.length <= 1) return;
        if (currentBg.type === 'video') return;

        const durationSeconds = Number(currentBg.duration || currentBg.displayDuration || 10);
        const timeoutMs = Math.max(3000, (Number.isFinite(durationSeconds) && durationSeconds > 0 ? durationSeconds : 10) * 1000);

        const timer = window.setTimeout(() => {
            setActiveIndex((prev) => (prev + 1) % activeBackgrounds.length);
        }, timeoutMs);

        return () => window.clearTimeout(timer);
    }, [activeBackgrounds.length, currentBg, transferDetails?.background]);

    const handleVideoEnded = () => {
        if (transferDetails?.background || activeBackgrounds.length <= 1) return;
        setActiveIndex((prev) => (prev + 1) % activeBackgrounds.length);
    };

    const handleBgLoadError = () => {
        if (transferDetails?.background || activeBackgrounds.length <= 1) return;
        setActiveIndex((prev) => (prev + 1) % activeBackgrounds.length);
    };

    const renderBackground = () => {
        if (!bgUrl) {
            return (
                <>
                    <motion.div
                        animate={{ rotate: [0, 90, 180, 270, 360], scale: [1, 1.1, 1] }}
                        transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
                        className="absolute top-[-10%] right-[-5%] w-[600px] h-[600px] bg-blue-400 opacity-20 rounded-full blur-[100px] pointer-events-none"
                    />
                    <motion.div
                        animate={{ rotate: [360, 270, 180, 90, 0], scale: [1, 1.2, 1] }}
                        transition={{ duration: 25, repeat: Infinity, ease: "linear" }}
                        className="absolute bottom-[-10%] left-[-10%] w-[500px] h-[500px] bg-indigo-500 opacity-15 rounded-full blur-[80px] pointer-events-none"
                    />
                </>
            );
        }

        const isVideo = bgType === 'video';

        return (
            <div className="absolute inset-0 w-full h-full overflow-hidden">
                {isVideo ? (
                    <video
                        key={bgUrl}
                        src={bgUrl}
                        className="w-full h-full object-cover"
                        autoPlay
                        muted
                        loop={shouldLoopVideo}
                        playsInline
                        preload="auto"
                        disablePictureInPicture
                        onEnded={handleVideoEnded}
                        onError={handleBgLoadError}
                    />
                ) : (
                    <img
                        key={bgUrl}
                        src={bgUrl}
                        className="w-full h-full object-cover"
                        alt="Background"
                        onError={handleBgLoadError}
                    />
                )}
            </div>
        );
    };

    return (
        <div className="fixed inset-0 z-0 pointer-events-none">
            {renderBackground()}
        </div>
    );
};

export default BackgroundBlobs;
