import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSelector } from 'react-redux';
import { motion } from 'framer-motion';
import { useAllBgQuery } from '../../myAccount/api/myBg';
import { selectCurrentToken } from '../../../store/authSlice';

const LAST_BG_STORAGE_KEY = 'sendbycloud:last-home-background';
const LAST_BG_URL_STORAGE_KEY = 'sendbycloud:last-home-background-url';
const LAST_BG_TYPE_STORAGE_KEY = 'sendbycloud:last-home-background-type';

const getSlotDurationSec = (bg) => {
    const n = Number(bg?.duration ?? bg?.displayDuration);
    if (Number.isFinite(n) && n > 0) return n;
    return 10;
};

const getRandomDifferentIndex = (length, currentIndex = -1) => {
    if (length <= 1) return 0;

    let nextIndex = currentIndex;
    let guard = 0;

    while (nextIndex === currentIndex && guard < 10) {
        nextIndex = Math.floor(Math.random() * length);
        guard += 1;
    }

    if (nextIndex === currentIndex) {
        nextIndex = (currentIndex + 1) % length;
    }

    return nextIndex;
};

const shuffleArray = (items = []) => {
    const next = [...items];

    for (let i = next.length - 1; i > 0; i -= 1) {
        const j = Math.floor(Math.random() * (i + 1));
        [next[i], next[j]] = [next[j], next[i]];
    }

    return next;
};

const getBackgroundIdentity = (bg) => (
    bg?._id ||
    bg?.id ||
    bg?.url ||
    bg?.publicUrl ||
    bg?.fileUrl ||
    bg?.background ||
    bg?.src ||
    ''
);

const safeGetLocalStorageItem = (key) => {
    try {
        if (typeof window === 'undefined') return '';
        return window.localStorage.getItem(key) || '';
    } catch {
        return '';
    }
};

const safeSetLocalStorageItem = (key, value) => {
    try {
        if (typeof window === 'undefined') return;
        window.localStorage.setItem(key, value);
    } catch {
        // ignore
    }
};

const getInitialBackgroundIndex = (items = []) => {
    if (!items.length) return 0;
    if (items.length === 1) return 0;

    const lastIdentity = safeGetLocalStorageItem(LAST_BG_STORAGE_KEY);

    const candidates = items
        .map((bg, index) => ({ bg, index, identity: getBackgroundIdentity(bg) }))
        .filter(({ identity }) => !identity || identity !== lastIdentity);

    if (candidates.length > 0) {
        return candidates[Math.floor(Math.random() * candidates.length)].index;
    }

    return Math.floor(Math.random() * items.length);
};

const BackgroundBlobs = ({ transferDetails }) => {
    const reduxToken = useSelector(selectCurrentToken);
    const hasToken =
        Boolean(reduxToken) ||
        (typeof window !== 'undefined' ? Boolean(window.localStorage.getItem('token')) : false);

    const { data: bgsData, isLoading: isLoadingBgs } = useAllBgQuery(
        { page: 1, limit: 50 },
        { skip: Boolean(transferDetails?.background) || !hasToken }
    );

    const backgrounds = Array.isArray(bgsData?.data) ? bgsData.data : [];
    const activeBackgrounds = useMemo(() => {
        return backgrounds.filter((bg) => bg?.isActive);
    }, [backgrounds]);
    const shuffledBackgrounds = useMemo(
        () => shuffleArray(activeBackgrounds),
        [activeBackgrounds]
    );

    const [activeIndex, setActiveIndex] = useState(0);
    const [videoCycle, setVideoCycle] = useState(0);
    const hasSetInitialIndexRef = useRef(false);
    const isTransferBg = Boolean(transferDetails?.background);
    const shouldHideUntilLoaded = hasToken && !isTransferBg && isLoadingBgs && !bgsData;

    useEffect(() => {
        setVideoCycle(0);
        hasSetInitialIndexRef.current = false;
    }, [transferDetails?.background]);

    useEffect(() => {
        if (isTransferBg || hasSetInitialIndexRef.current) return;
        if (shuffledBackgrounds.length === 0) return;

        setActiveIndex(getInitialBackgroundIndex(shuffledBackgrounds));
        hasSetInitialIndexRef.current = true;
    }, [isTransferBg, shuffledBackgrounds]);

    const currentBg = transferDetails?.background
        ? {
            url: transferDetails.background,
            type: transferDetails.backgroundType,
            link: transferDetails.backgroundLink,
            CTAText: transferDetails.CTAText,
            ctaNewTab: true,
        }
        : shuffledBackgrounds[activeIndex % Math.max(shuffledBackgrounds.length, 1)];

    const bgUrl = currentBg?.url || currentBg?.publicUrl || currentBg?.fileUrl || currentBg?.background || '';
    const bgType = String(currentBg?.type || '').toLowerCase();
    // Transfer page: simple loop. Account backgrounds: we drive timing (play + last-frame hold + rotation).
    const useNativeVideoLoop = isTransferBg;

    const nActive = shuffledBackgrounds.length;
    const slotSecForCurrent = getSlotDurationSec(currentBg);
    const isCurrentVideo = bgType === 'video';

    // Keep the currently displayed background until the next one is ready.
    const [displayBg, setDisplayBg] = useState(() => {
        // On refresh, immediately show the last bg we had (prevents any flash).
        const lastUrl = safeGetLocalStorageItem(LAST_BG_URL_STORAGE_KEY);
        if (!lastUrl) return null;
        const lastType = safeGetLocalStorageItem(LAST_BG_TYPE_STORAGE_KEY) || '';
        return { url: lastUrl, type: lastType || 'image' };
    });
    const [displayCycle, setDisplayCycle] = useState(0);
    const preloadTokenRef = useRef(0);

    const displayUrl = displayBg?.url || '';
    const displayType = String(displayBg?.type || '').toLowerCase();

    // Advance after the configured slot: images and videos keep cycling forever.
    useEffect(() => {
        if (isTransferBg || !currentBg) return;

        const timeoutMs = isCurrentVideo
            ? Math.max(1000, slotSecForCurrent * 1000)
            : Math.max(3000, slotSecForCurrent * 1000);

        const timer = window.setTimeout(() => {
            if (nActive > 1) {
                setVideoCycle(0);
                setActiveIndex((prev) => getRandomDifferentIndex(nActive, prev));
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
            const end = Math.min(len, slot);
            if (v.currentTime < end) return;
            v.pause();
            try {
                v.currentTime = end;
            } catch {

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
        if (isTransferBg || shuffledBackgrounds.length <= 1) return;
        setVideoCycle(0);
        setActiveIndex((prev) => getRandomDifferentIndex(shuffledBackgrounds.length, prev));
    };

    // Preload the next background and only swap when ready (prevents default background flash).
    useEffect(() => {
        if (!currentBg || !bgUrl) return;

        if (isTransferBg) {
            setDisplayBg(currentBg);
            setDisplayCycle((c) => c + 1);
            return;
        }

        if (displayBg?.url === bgUrl) return;

        const token = preloadTokenRef.current + 1;
        preloadTokenRef.current = token;

        const nextBg = { ...currentBg, url: bgUrl, type: bgType };
        const isVideo = bgType === 'video';

        if (!isVideo) {
            const img = new Image();
            img.onload = () => {
                if (preloadTokenRef.current !== token) return;
                setDisplayBg(nextBg);
                setDisplayCycle((c) => c + 1);
            };
            img.onerror = () => {
                if (preloadTokenRef.current !== token) return;
                handleBgLoadError();
            };
            img.src = bgUrl;
            return;
        }

        const video = document.createElement('video');
        video.preload = 'auto';
        video.muted = true;
        video.playsInline = true;
        const onReady = () => {
            if (preloadTokenRef.current !== token) return;
            cleanup();
            setDisplayBg(nextBg);
            setDisplayCycle((c) => c + 1);
        };
        const onError = () => {
            if (preloadTokenRef.current !== token) return;
            cleanup();
            handleBgLoadError();
        };
        const cleanup = () => {
            video.removeEventListener('loadeddata', onReady);
            video.removeEventListener('canplay', onReady);
            video.removeEventListener('error', onError);
            try {
                video.src = '';
            } catch {
                // ignore
            }
        };
        video.addEventListener('loadeddata', onReady, { once: true });
        video.addEventListener('canplay', onReady, { once: true });
        video.addEventListener('error', onError, { once: true });
        video.src = bgUrl;

        return () => cleanup();
    }, [bgUrl, bgType, currentBg, displayBg?.url, isTransferBg]);

    useEffect(() => {
        if (isTransferBg || !currentBg) return;

        const identity = getBackgroundIdentity(currentBg);
        if (!identity) return;

        safeSetLocalStorageItem(LAST_BG_STORAGE_KEY, identity);
        if (bgUrl) safeSetLocalStorageItem(LAST_BG_URL_STORAGE_KEY, bgUrl);
        if (bgType) safeSetLocalStorageItem(LAST_BG_TYPE_STORAGE_KEY, bgType);
    }, [currentBg, isTransferBg]);

    const renderBackground = () => {
        // If we have a cached/previous bg to show, do NOT hide it while loading.
        if (shouldHideUntilLoaded && !displayUrl) {
            return null;
        }

        if (hasToken && !isTransferBg && activeBackgrounds.length === 0) {
            return null;
        }

        // If we have backgrounds but haven't displayed one yet, wait (prevents flashing fallback).
        if (!isTransferBg && hasToken && activeBackgrounds.length > 0 && !displayUrl) {
            return null;
        }

        if (!displayUrl) {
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

        const isVideo = displayType === 'video';
        const videoKey = isTransferBg ? displayUrl : `${activeIndex}-${displayCycle}`;

        return (
            <div className="absolute inset-0 w-full h-full overflow-hidden">
                {isVideo ? (
                    <video
                        key={videoKey}
                        src={displayUrl}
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
                        key={displayUrl}
                        src={displayUrl}
                        className="w-full h-full object-cover"
                        alt="Background"
                        onError={handleBgLoadError}
                    />
                )}
            </div>
        );
    };

    const href = displayBg?.link || displayBg?.ctaLink;

    return (
        <div className={`fixed inset-0 z-0 ${href ? 'pointer-events-auto cursor-pointer' : 'pointer-events-none'}`}>
            {href ? (
                <a href={href} target="_blank" rel="noopener noreferrer" className="block w-full h-full">
                    {renderBackground()}
                </a>
            ) : (
                renderBackground()
            )}
        </div>
    );
};

export default BackgroundBlobs;
