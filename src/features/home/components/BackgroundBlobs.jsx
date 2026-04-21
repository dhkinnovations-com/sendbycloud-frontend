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

    const bgUrl = currentBg?.url;
    const bgType = currentBg?.type;
    const bgLink = transferDetails?.background ? currentBg?.link : (currentBg?.ctaLink || currentBg?.link);
    const bgCtaText = transferDetails?.background ? currentBg?.CTAText : currentBg?.CTAText;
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
                {bgLink ? (
                    <a 
                        href={bgLink} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="block w-full h-full cursor-pointer relative z-[1]"
                    >
                        {isVideo ? (
                            <div className="relative w-full h-full">
                                <video 
                                    src={bgUrl} 
                                    className="w-full h-full object-cover" 
                                    autoPlay 
                                    muted 
                                    loop={shouldLoopVideo}
                                    playsInline 
                                    disablePictureInPicture
                                    onEnded={handleVideoEnded}
                                />
                                <div className="absolute inset-0 z-10" />
                            </div>
                        ) : (
                            <img 
                                src={bgUrl} 
                                className="w-full h-full object-cover" 
                                alt="Background" 
                            />
                        )}
                        {bgCtaText && (
                            <div className="absolute inset-0 z-20 pointer-events-none">
                                {/* Mobile version */}
                                <div className="absolute bottom-6 left-1/2 -translate-x-1/2 sm:hidden pointer-events-auto">
                                    <div className="flex items-center gap-2 px-5 py-3 bg-black/40 hover:bg-black/60 backdrop-blur-md rounded-xl text-white text-[13px] font-bold tracking-wide border border-white/20 shadow-xl shadow-black/20 whitespace-nowrap transition-all transform origin-bottom hover:scale-105">
                                        {bgCtaText}
                                    </div>
                                </div>
                                {/* Desktop version (Next to Uploader but with clear space) */}
                                <div className="hidden sm:flex absolute inset-0 items-center justify-start px-4 sm:px-6 md:px-12 lg:px-32">
                                    <div className="w-full max-w-[330px] flex-shrink-0 pointer-events-none" />
                                    <div className="ml-10 lg:ml-16 xl:ml-24 pointer-events-auto">
                                        <div className="flex items-center gap-2 px-6 py-3.5 bg-black/40 hover:bg-black/60 backdrop-blur-md rounded-2xl text-white text-[14px] font-bold border border-white/20 shadow-xl shadow-black/20 whitespace-nowrap cursor-pointer transition-all transform hover:scale-105">
                                            {bgCtaText}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}
                    </a>
                ) : (
                    <>
                        {isVideo ? (
                            <div className="relative w-full h-full">
                                <video 
                                    src={bgUrl} 
                                    className="w-full h-full object-cover" 
                                    autoPlay 
                                    muted 
                                    loop={shouldLoopVideo}
                                    playsInline 
                                    disablePictureInPicture
                                    onEnded={handleVideoEnded}
                                />
                                <div className="absolute inset-0 z-10" />
                            </div>
                        ) : (
                            <img 
                                src={bgUrl} 
                                className="w-full h-full object-cover" 
                                alt="Background" 
                            />
                        )}
                        {bgCtaText && (
                            <div className="absolute inset-0 z-20 pointer-events-none">
                                {/* Mobile version */}
                                <div className="absolute bottom-6 left-1/2 -translate-x-1/2 sm:hidden pointer-events-auto">
                                    <div className="flex items-center gap-2 px-5 py-3 bg-black/40 backdrop-blur-md rounded-xl text-white text-[13px] font-bold tracking-wide border border-white/20 shadow-xl shadow-black/20 whitespace-nowrap pointer-events-none">
                                        {bgCtaText}
                                    </div>
                                </div>
                                {/* Desktop version (Next to Uploader but with clear space) */}
                                <div className="hidden sm:flex absolute inset-0 items-center justify-start px-4 sm:px-6 md:px-12 lg:px-32">
                                    <div className="w-full max-w-[330px] flex-shrink-0 pointer-events-none" />
                                    <div className="ml-10 lg:ml-16 xl:ml-24 pointer-events-auto">
                                        <div className="flex items-center gap-2 px-6 py-3.5 bg-black/40 backdrop-blur-md rounded-2xl text-white text-[14px] font-bold border border-white/20 shadow-xl shadow-black/20 whitespace-nowrap pointer-events-none">
                                            {bgCtaText}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}
                    </>
                )}
            </div>
        );
    };

    return (
        <div className="fixed inset-0 pointer-events-auto">
            {renderBackground()}
        </div>
    );
};

export default BackgroundBlobs;
