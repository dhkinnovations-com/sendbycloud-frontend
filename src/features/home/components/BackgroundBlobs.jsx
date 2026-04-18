import React from 'react';
import { motion } from 'framer-motion';
import { useSelector } from 'react-redux';
import { selectIsAuthenticated } from '../../../store/authSlice';
import { useAllBgQuery } from '../../myAccount/api/myBg';

const BackgroundBlobs = ({ transferDetails }) => {
    const isAuthenticated = useSelector(selectIsAuthenticated);
    
    // Only fetch backgrounds if the user is authenticated and we aren't already overriding with a specific transfer link
    const { data: bgsData } = useAllBgQuery({ page: 1, limit: 50 }, { skip: !isAuthenticated || !!transferDetails?.background });
    
    const backgrounds = bgsData?.data || [];
    const activeBg = backgrounds.find(bg => bg.isActive);

    const bgUrl = transferDetails?.background || activeBg?.url;
    const bgType = transferDetails?.background ? transferDetails.backgroundType : activeBg?.type;
    const bgLink = transferDetails?.background ? transferDetails.backgroundLink : (activeBg?.ctaLink || activeBg?.link);
    const bgCtaText = transferDetails?.CTAText || activeBg?.CTAText;
    const bgCtaNewTab = activeBg?.ctaNewTab !== false;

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
                                    loop 
                                    playsInline 
                                    disablePictureInPicture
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
                                    loop 
                                    playsInline 
                                    disablePictureInPicture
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
