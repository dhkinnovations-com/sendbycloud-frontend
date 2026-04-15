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
    const bgLink = transferDetails?.background ? transferDetails.backgroundLink : activeBg?.link;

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
                    </a>
                ) : (
                    isVideo ? (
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
                    )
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
