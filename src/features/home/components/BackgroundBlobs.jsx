import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useSelector } from 'react-redux';
import { motion } from 'framer-motion';
import { useAllBgQuery } from '../../myAccount/api/myBg';
import { selectCurrentToken } from '../../../store/authSlice';

const getSlotDurationSec = (bg) => {
    const n = Number(bg?.duration ?? bg?.displayDuration);
    if (Number.isFinite(n) && n > 0) return n;
    return 10;
};

const BackgroundBlobs = ({ transferDetails }) => {
    const reduxToken = useSelector(selectCurrentToken);
    const hasToken =
        Boolean(reduxToken) ||
        (typeof window !== 'undefined' ? Boolean(window.localStorage.getItem('token')) : false);

    // Only fetch a logged-in user’s backgrounds. After login, this runs and shows their bgs.
    // Skip when the transfer has its own background or the viewer is not signed in.
    const { data: bgsData } = useAllBgQuery(
        { page: 1, limit: 50 },
        { skip: Boolean(transferDetails?.background) || !hasToken }
    );

    console.log("bgsData", bgsData);
    
    const backgrounds = Array.isArray(bgsData?.data) ? bgsData.data : [];
    const activeBackgrounds = useMemo(() => {
        const selected = backgrounds.filter((bg) => bg?.isActive);
        return selected.length > 0 ? selected : backgrounds;
    }, [backgrounds]);
    console.log("activeBackgrounds", activeBackgrounds);
    const [activeIndex, setActiveIndex] = useState(0);
    const [videoCycle, setVideoCycle] = useState(0);

    useEffect(() => {
        setActiveIndex(0);
        setVideoCycle(0);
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
    const isTransferBg = Boolean(transferDetails?.background);
    // Transfer page: simple loop. Account backgrounds: we drive timing (play + last-frame hold + rotation).
    const useNativeVideoLoop = isTransferBg;

    const nActive = activeBackgrounds.length;
    const slotSecForCurrent = getSlotDurationSec(currentBg);
    const isCurrentVideo = bgType === 'video';

    // Advance after the configured slot: images (multi) rotate; one video on loop re-seeds cycle; many videos advance index.
    useEffect(() => {
        if (isTransferBg || !currentBg) return;
        if (nActive <= 1 && !isCurrentVideo) {
            return;
        }

        const timeoutMs = isCurrentVideo
            ? Math.max(1000, slotSecForCurrent * 1000)
            : Math.max(3000, slotSecForCurrent * 1000);

        const timer = window.setTimeout(() => {
            if (nActive > 1) {
                setVideoCycle(0);
                setActiveIndex((prev) => (prev + 1) % nActive);
            } else {
                setVideoCycle((c) => c + 1);
            }
        }, timeoutMs);

        return () => window.clearTimeout(timer);
    }, [
        isTransferBg,
        nActive,
        isCurrentVideo,
        slotSecForCurrent,
        videoCycle,
        bgUrl,
        activeIndex,
    ]);

    const handleVideoTimeUpdate = useCallback(
        (e) => {
            if (isTransferBg) return;
            const v = e.target;
            if (!v || v.readyState < 1) return;
            const slot = getSlotDurationSec(currentBg);
            const len = v.duration;
            if (!Number.isFinite(len) || len <= 0) return;
            // Play until we hit the shorter of: media end, or the user's slot (then hold last frame).
            const end = Math.min(len, slot);
            if (v.currentTime < end) return;
            v.pause();
            try {
                v.currentTime = end;
            } catch {
                // ignore
            }
        },
        [currentBg, isTransferBg]
    );

    const handleVideoEnded = useCallback(
        (e) => {
            if (isTransferBg) return;
            const v = e.target;
            if (!v) return;
            const slot = getSlotDurationSec(currentBg);
            const len = v.duration;
            if (Number.isFinite(len) && len > 0 && len <= slot) {
                v.pause();
                try {
                    v.currentTime = len;
                } catch {
                    // ignore
                }
            }
        },
        [currentBg, isTransferBg]
    );

    const handleBgLoadError = () => {
        if (isTransferBg || activeBackgrounds.length <= 1) return;
        setVideoCycle(0);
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
        const videoKey = isTransferBg ? bgUrl : `${activeIndex}-${videoCycle}`;

        return (
            <div className="absolute inset-0 w-full h-full overflow-hidden">
                {isVideo ? (
                    <video
                        key={videoKey}
                        src={bgUrl}
                        className="w-full h-full object-cover"
                        autoPlay
                        muted
                        loop={useNativeVideoLoop}
                        playsInline
                        preload="auto"
                        disablePictureInPicture
                        onTimeUpdate={!useNativeVideoLoop ? handleVideoTimeUpdate : undefined}
                        onEnded={!useNativeVideoLoop ? handleVideoEnded : undefined}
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
