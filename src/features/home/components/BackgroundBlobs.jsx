import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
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

const isBackgroundMarkedActive = (bg) => {
    const v = bg?.isActive;
    if (v === true) return true;
    if (v === false || v == null || v === '') return false;
    if (v === 1) return true;
    if (v === 0) return false;
    if (typeof v === 'string') {
        const s = v.trim().toLowerCase();
        return ['true', '1', 'yes', 'active', 'enabled'].includes(s);
    }
    return false;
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

const resolveBackgroundIdentity = (bg) => {
    const raw = getBackgroundIdentity(bg);
    return raw === undefined || raw === null ? '' : String(raw);
};

const pickRandomBackground = (pool, excludeIdentity = '') => {
    if (!Array.isArray(pool) || pool.length === 0) return undefined;
    const ex = excludeIdentity !== undefined && excludeIdentity !== null ? String(excludeIdentity) : '';
    let candidates = pool.length > 1 && ex
        ? pool.filter((b) => resolveBackgroundIdentity(b) !== ex)
        : pool;
    if (!candidates.length) candidates = pool;
    return candidates[Math.floor(Math.random() * candidates.length)];
};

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

/** Last session’s media URL — shown on first paint so refresh never punches a hole through to the pastel page gradient. */
const readStoredDisplayDraft = () => {
    const url = String(safeGetLocalStorageItem(LAST_BG_URL_STORAGE_KEY) || '').trim();
    if (!url) return null;
    const rawType = safeGetLocalStorageItem(LAST_BG_TYPE_STORAGE_KEY) || 'image';
    const typeLower = String(rawType).toLowerCase();
    const type = typeLower.includes('video') ? 'video' : 'image';
    return { url, type };
};

const BackgroundBlobs = ({ transferDetails }) => {
    const reduxToken = useSelector(selectCurrentToken);
    const hasToken =
        Boolean(reduxToken) ||
        (typeof window !== 'undefined' ? Boolean(window.localStorage.getItem('token')) : false);

    // FIX 1: On transfer pages that have their own background, skip fetching account bgs.
    // On home page (no transferDetails.background), always fetch if we have a token.
    const isTransferBg = Boolean(transferDetails?.background);

    const { data: bgsData, isLoading: isLoadingBgs } = useAllBgQuery(
        { page: 1, limit: 50 },
        { skip: isTransferBg || !hasToken }
    );

    const backgrounds = Array.isArray(bgsData?.data) ? bgsData.data : [];
    const activeBackgrounds = useMemo(
        () => backgrounds.filter(isBackgroundMarkedActive),
        [backgrounds]
    );

    // Empty on every full page load so we always choose a new random bg (avoid last shown via LS below).
    const [playbackIdentity, setPlaybackIdentity] = useState('');
    const [videoCycle, setVideoCycle] = useState(0);
    const poolRef = useRef(activeBackgrounds);
    poolRef.current = activeBackgrounds;

    // Account home: show last session’s media on the very first paint (bridges API + preload gap).
    // Transfer page: no stale account frame — transfer layout effect sets the branded asset before paint.
    const [displayBg, setDisplayBg] = useState(() => {
        if (typeof window === 'undefined') return null;
        if (transferDetails?.background) return null;
        return readStoredDisplayDraft();
    });
    const [displayCycle, setDisplayCycle] = useState(0);
    const preloadTokenRef = useRef(0);

    const prevTransferBgRef = useRef(isTransferBg);
    useEffect(() => {
        const wasTransferBg = prevTransferBgRef.current;
        prevTransferBgRef.current = isTransferBg;

        // Only reset when we just switched INTO transfer bg mode
        if (isTransferBg && !wasTransferBg) {
            setVideoCycle(0);
            setPlaybackIdentity('');
        }
    }, [isTransferBg]);

    // On each full reload: playbackIdentity starts empty → pick uniformly at random from active bgs,
    // excluding LAST_BG_STORAGE_KEY when ≥2 exist so the background always changes vs last session.
    useEffect(() => {
        if (isTransferBg) return;
        if (!activeBackgrounds.length) return;

        const pid = playbackIdentity;
        const valid = pid && activeBackgrounds.some((b) => resolveBackgroundIdentity(b) === pid);
        if (valid) return;

        // Avoid showing the same bg twice in a row across refreshes
        const lastIdentity = String(safeGetLocalStorageItem(LAST_BG_STORAGE_KEY) || '').trim();
        let avoid = '';
        if (
            activeBackgrounds.length > 1 &&
            lastIdentity &&
            activeBackgrounds.some((b) => resolveBackgroundIdentity(b) === lastIdentity)
        ) {
            avoid = lastIdentity;
        }
        const next = pickRandomBackground(activeBackgrounds, avoid);
        const nextId = next ? resolveBackgroundIdentity(next) : '';
        setPlaybackIdentity(nextId);
    }, [isTransferBg, activeBackgrounds, playbackIdentity]);

    const currentBg = useMemo(() => {
        if (transferDetails?.background) {
            return {
                url: transferDetails.background,
                type: transferDetails.backgroundType,
                link: transferDetails.backgroundLink,
                CTAText: transferDetails.CTAText,
                ctaNewTab: true,
            };
        }
        const pid = playbackIdentity;
        if (!pid || !activeBackgrounds.length) return undefined;
        return activeBackgrounds.find((b) => resolveBackgroundIdentity(b) === pid);
    }, [
        transferDetails?.background,
        transferDetails?.backgroundType,
        transferDetails?.backgroundLink,
        transferDetails?.CTAText,
        activeBackgrounds,
        playbackIdentity,
    ]);

    const bgUrl = currentBg?.url || currentBg?.publicUrl || currentBg?.fileUrl || currentBg?.background || '';
    const bgType = String(currentBg?.type || '').toLowerCase();
    const useNativeVideoLoop = isTransferBg;
    const nActive = activeBackgrounds.length;
    const slotSecForCurrent = getSlotDurationSec(currentBg);
    const isCurrentVideo = bgType === 'video';

    const displayUrl = displayBg?.url || '';
    const displayType = String(displayBg?.type || '').toLowerCase();

    /** True while showing last-session preview but `currentBg` already targets the next random asset. */
    const bridgePlaybackGap = !isTransferBg && Boolean(displayUrl && bgUrl && displayUrl !== bgUrl);
    const bridgeGapRef = useRef(false);
    bridgeGapRef.current = bridgePlaybackGap;

    // Branded transfer backgrounds: apply synchronously before paint (no account placeholder).
    useLayoutEffect(() => {
        if (!transferDetails?.background) return;
        const t = String(transferDetails.backgroundType || '').toLowerCase();
        setDisplayBg({
            url: transferDetails.background,
            type: t.includes('video') ? 'video' : 'image',
            link: transferDetails.backgroundLink,
            CTAText: transferDetails.CTAText,
            ctaNewTab: true,
        });
        setDisplayCycle((c) => c + 1);
    }, [
        transferDetails?.background,
        transferDetails?.backgroundType,
        transferDetails?.backgroundLink,
        transferDetails?.CTAText,
    ]);

    // Cycle to next background after the slot duration expires
    useEffect(() => {
        if (isTransferBg || !currentBg) return;
        // While last-session preview is on screen, don’t start the slot for the *next* asset yet.
        if (displayUrl && bgUrl && displayUrl !== bgUrl) return;

        const timeoutMs = isCurrentVideo
            ? Math.max(1000, slotSecForCurrent * 1000)
            : Math.max(3000, slotSecForCurrent * 1000);

        const timer = window.setTimeout(() => {
            const pool = poolRef.current;
            if (!pool?.length) return;

            if (pool.length <= 1) {
                // Only one bg — just restart the video cycle
                setVideoCycle((c) => c + 1);
                return;
            }

            setVideoCycle(0);
            setPlaybackIdentity((prev) => {
                const next = pickRandomBackground(pool, prev);
                return next ? resolveBackgroundIdentity(next) : prev;
            });
        }, timeoutMs);

        return () => window.clearTimeout(timer);
    }, [
        isTransferBg,
        nActive,
        isCurrentVideo,
        slotSecForCurrent,
        videoCycle,
        bgUrl,
        playbackIdentity,
        displayUrl,
    ]);

    // FIX 5: Stable ref for handleBgLoadError so it doesn't cause stale closure issues
    const handleBgLoadError = useCallback(() => {
        if (isTransferBg || poolRef.current.length <= 1) return;
        setVideoCycle(0);
        setPlaybackIdentity((prev) => {
            const next = pickRandomBackground(poolRef.current, prev);
            return next ? resolveBackgroundIdentity(next) : prev;
        });
    }, [isTransferBg]);

    const handleVideoTimeUpdate = useCallback(
        (e) => {
            if (isTransferBg) return;
            if (bridgeGapRef.current) return;
            const v = e.target;
            if (!v || v.readyState < 1) return;
            const slot = getSlotDurationSec(currentBg);
            const len = v.duration;
            if (!Number.isFinite(len) || len <= 0) return;
            const end = Math.min(len, slot);
            if (v.currentTime < end) return;
            v.pause();
            try { v.currentTime = end; } catch { /* ignore */ }
        },
        [currentBg, isTransferBg]
    );

    const handleVideoEnded = useCallback(
        (e) => {
            if (isTransferBg) return;
            if (bridgeGapRef.current) return;
            const v = e.target;
            if (!v) return;
            const slot = getSlotDurationSec(currentBg);
            const len = v.duration;
            if (Number.isFinite(len) && len > 0 && len <= slot) {
                v.pause();
                try { v.currentTime = len; } catch { /* ignore */ }
            }
        },
        [currentBg, isTransferBg]
    );

    // Preload next background before swapping — prevents flash between transitions
    useEffect(() => {
        if (!currentBg || !bgUrl) return;

        if (isTransferBg) {
            setDisplayBg(currentBg);
            setDisplayCycle((c) => c + 1);
            return;
        }

        // Already displaying this bg — nothing to do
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

        // Video preload
        const video = document.createElement('video');
        video.preload = 'auto';
        video.muted = true;
        video.playsInline = true;

        const cleanup = () => {
            video.removeEventListener('loadeddata', onReady);
            video.removeEventListener('canplay', onReady);
            video.removeEventListener('error', onError);
            try { video.src = ''; } catch { /* ignore */ }
        };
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

        video.addEventListener('loadeddata', onReady, { once: true });
        video.addEventListener('canplay', onReady, { once: true });
        video.addEventListener('error', onError, { once: true });
        video.src = bgUrl;

        return () => cleanup();
    }, [bgUrl, bgType, currentBg, displayBg?.url, isTransferBg, handleBgLoadError]);

    // Persist current background to localStorage for next refresh
    useEffect(() => {
        if (isTransferBg || !currentBg) return;
        const identity = getBackgroundIdentity(currentBg);
        if (!identity) return;
        safeSetLocalStorageItem(LAST_BG_STORAGE_KEY, identity);
        if (bgUrl) safeSetLocalStorageItem(LAST_BG_URL_STORAGE_KEY, bgUrl);
        if (bgType) safeSetLocalStorageItem(LAST_BG_TYPE_STORAGE_KEY, bgType);
    }, [currentBg, isTransferBg, bgUrl, bgType]);

    const renderBackground = () => {
        // Logged in, no transfer bg, API returned but zero active bgs — show nothing
        if (hasToken && !isTransferBg && !isLoadingBgs && activeBackgrounds.length === 0) return null;

        // No media yet (first visit, no cache): show soft blobs — never return null (avoids pale page gradient flash).
        if (!displayUrl) {
            return (
                <>
                    <motion.div
                        animate={{ rotate: [0, 90, 180, 270, 360], scale: [1, 1.1, 1] }}
                        transition={{ duration: 20, repeat: Infinity, ease: 'linear' }}
                        className="absolute top-[-10%] right-[-5%] w-[600px] h-[600px] bg-blue-400 opacity-20 rounded-full blur-[100px] pointer-events-none"
                    />
                    <motion.div
                        animate={{ rotate: [360, 270, 180, 90, 0], scale: [1, 1.2, 1] }}
                        transition={{ duration: 25, repeat: Infinity, ease: 'linear' }}
                        className="absolute bottom-[-10%] left-[-10%] w-[500px] h-[500px] bg-indigo-500 opacity-15 rounded-full blur-[80px] pointer-events-none"
                    />
                </>
            );
        }

        const isVideo = displayType === 'video';
        const videoKey = isTransferBg ? displayUrl : `${playbackIdentity}-${displayCycle}`;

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
                        alt=""
                        className="w-full h-full object-cover"
                        draggable={false}
                        fetchPriority="high"
                        decoding="async"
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