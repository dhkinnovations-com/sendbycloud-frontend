import React, {
    useCallback,
    useEffect,
    useLayoutEffect,
    useMemo,
    useRef,
    useState
}
    from 'react';
import { useSelector } from 'react-redux';
import { motion, AnimatePresence } from 'framer-motion';
import {
    useAllBgQuery,
    useGlobalBgQuery
} from '../../myAccount/api/myBg';
import { selectCurrentToken } from '../../../store/authSlice';
import { useUpload } from '../../../shared/context/UploadContext';
import { BASE_URL, bg_url as bg_url_api } from '../../../app/constant';

// Removed storage keys for persistence as per request

const getSlotDurationSec = (bg) => {
    const n = Number(bg?.duration ?? bg?.displayDuration);
    if (Number.isFinite(n) && n > 0) return n;
    return 10;
};

const isVideoLikeType = (raw) => {
    const s = String(raw || '').toLowerCase().trim();
    return s === 'video' || s.startsWith('video/');
};

const PRELOAD_FALLBACK_MS = 15000;

const isBackgroundMarkedActive = (bg) => {
    if (bg?.isActive !== undefined && bg?.isActive !== null) {
        const a = bg.isActive;
        if (a === true || a === 1) return true;
        if (a === false || a === 0) return false;
        if (typeof a === 'string') {
            const s = a.trim().toLowerCase();
            if (['false', '0', 'no', 'inactive', 'disabled'].includes(s)) return false;
            if (['true', '1', 'yes', 'active', 'enabled'].includes(s)) return true;
            return true;
        }
        return Boolean(a);
    }
    const st = bg?.status;
    if (st === true || st === 1) return true;
    if (st === false || st === 0) return false;
    if (st == null || st === '') return true;
    if (typeof st === 'string') {
        const s = st.trim().toLowerCase();
        if (['false', '0', 'no', 'inactive', 'disabled'].includes(s)) return false;
        if (['true', '1', 'yes', 'active', 'enabled'].includes(s)) return true;
        return true;
    }
    return true;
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

// Unused storage helpers removed

// readStoredDisplayDraft removed

const BackgroundBlobs = ({ transferDetails }) => {
    const reduxToken = useSelector(selectCurrentToken);
    const hasToken =
        Boolean(reduxToken) ||
        (typeof window !== 'undefined' ? Boolean(window.localStorage.getItem('token')) : false);

    const { syncTransferBackgroundForSend } = useUpload();
    const isTransferBg = Boolean(transferDetails?.background);

    const { data: userBgsData, isLoading: isLoadingUserBgs } = useAllBgQuery(
        { page: 1, limit: 50 },
        { skip: isTransferBg || !hasToken }
    );

    const { data: globalBgsData, isLoading: isLoadingGlobalBgs } = useGlobalBgQuery(
        undefined,
        { skip: isTransferBg || hasToken }
    );

    const isLoadingBgs = hasToken ? isLoadingUserBgs : isLoadingGlobalBgs;
    const bgsData = hasToken ? userBgsData : globalBgsData;

    const backgrounds = Array.isArray(bgsData?.data) ? bgsData.data : (Array.isArray(bgsData) ? bgsData : []);
    const activeBackgrounds = useMemo(
        () => backgrounds.filter(isBackgroundMarkedActive),
        [backgrounds]
    );

    const playbackPool = useMemo(() => {
        if (activeBackgrounds.length > 0) return activeBackgrounds;
        return backgrounds;
    }, [activeBackgrounds, backgrounds]);

    const [playbackIdentity, setPlaybackIdentity] = useState('');
    const [videoCycle, setVideoCycle] = useState(0);
    const poolRef = useRef(playbackPool);
    poolRef.current = playbackPool;

    const [displayBg, setDisplayBg] = useState(null);
    const [displayCycle, setDisplayCycle] = useState(0);
    const preloadTokenRef = useRef(0);

    const prevTransferBgRef = useRef(isTransferBg);
    useEffect(() => {
        const wasTransferBg = prevTransferBgRef.current;
        prevTransferBgRef.current = isTransferBg;

        if (isTransferBg && !wasTransferBg) {
            setVideoCycle(0);
            setPlaybackIdentity('');
        }
    }, [isTransferBg]);

    useEffect(() => {
        if (isTransferBg) return;
        if (!playbackPool.length) return;

        const pid = playbackIdentity;
        const valid = pid && playbackPool.some((b) => resolveBackgroundIdentity(b) === pid);
        if (valid) return;

        const avoid = '';
        const next = pickRandomBackground(playbackPool, avoid);
        const nextId = next ? resolveBackgroundIdentity(next) : '';
        setPlaybackIdentity(nextId);
    }, [isTransferBg, playbackPool, playbackIdentity]);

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
        if (!pid || !playbackPool.length) return undefined;
        return playbackPool.find((b) => resolveBackgroundIdentity(b) === pid);
    }, [
        transferDetails?.background,
        transferDetails?.backgroundType,
        transferDetails?.backgroundLink,
        transferDetails?.CTAText,
        playbackPool,
        playbackIdentity,
    ]);

    const bgUrl = useMemo(() => {
        if (!currentBg) return '';

        // Try to find an object key (either directly or by extracting from a proxy URL)
        let key = currentBg.objectKey;
        if (!key && currentBg.publicUrl?.includes('/view/')) {
            key = currentBg.publicUrl.split('/view/').pop();
        } else if (!key && currentBg.url?.includes('/view/')) {
            key = currentBg.url.split('/view/').pop();
        }

        // If we have a key, construct the URL using the local BASE_URL and proxy API
        if (key) {
            return `${BASE_URL}${bg_url_api}/view/${key}`;
        }

        // Fallback to any available full URL
        return currentBg.publicUrl || currentBg.url || currentBg.fileUrl || currentBg.background || '';
    }, [currentBg]);

    const bgType = String(currentBg?.type || '').toLowerCase();
    const useNativeVideoLoop = isTransferBg;
    const nPool = playbackPool.length;
    const slotSecForCurrent = getSlotDurationSec(currentBg);
    const isCurrentVideo = isVideoLikeType(bgType);

    const displayUrl = displayBg?.url || '';
    const displayType = String(displayBg?.type || '').toLowerCase();

    const bridgePlaybackGap = !isTransferBg && Boolean(displayUrl && bgUrl && displayUrl !== bgUrl);
    const bridgeGapRef = useRef(false);
    bridgeGapRef.current = bridgePlaybackGap;

    useEffect(() => {
        if (!syncTransferBackgroundForSend) return;
        if (!displayBg?.url) {
            syncTransferBackgroundForSend(null);
            return;
        }
        syncTransferBackgroundForSend({
            url: displayBg.url,
            type: displayBg.type,
            link: displayBg.link,
            ctaLink: displayBg.ctaLink,
        });
    }, [displayBg, syncTransferBackgroundForSend]);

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

    useEffect(() => {
        if (isTransferBg || !currentBg) return;
        if (displayUrl && bgUrl && displayUrl !== bgUrl) return;

        const timeoutMs = isCurrentVideo
            ? Math.max(1000, slotSecForCurrent * 1000)
            : Math.max(3000, slotSecForCurrent * 1000);

        const timer = window.setTimeout(() => {
            const pool = poolRef.current;
            if (!pool?.length) return;

            if (pool.length <= 1) {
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
        nPool,
        isCurrentVideo,
        slotSecForCurrent,
        videoCycle,
        bgUrl,
        playbackIdentity,
        displayUrl,
    ]);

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

    const tryPlayBackgroundVideo = useCallback((e) => {
        const el = e?.target;
        if (!el?.play) return;
        el.play().catch(() => {});
    }, []);

    useEffect(() => {
        if (!currentBg || !bgUrl) return;

        if (isTransferBg) {
            setDisplayBg(currentBg);
            setDisplayCycle((c) => c + 1);
            return;
        }

        if (displayBg?.url === bgUrl) return;

        // Removed setDisplayBg(null) to avoid white flash. 
        // The old background will stay until the new one is preloaded.

        const token = preloadTokenRef.current + 1;
        preloadTokenRef.current = token;

        const nextBg = { ...currentBg, url: bgUrl, type: bgType };
        const isVideo = isVideoLikeType(bgType);

        let fallbackTimerId;

        const commitDisplay = () => {
            if (preloadTokenRef.current !== token) return;
            if (fallbackTimerId != null) window.clearTimeout(fallbackTimerId);
            setDisplayBg(nextBg);
            setDisplayCycle((c) => c + 1);
        };

        if (!isVideo) {
            const img = new Image();
            img.onload = () => {
                if (preloadTokenRef.current !== token) return;
                commitDisplay();
            };
            img.onerror = () => {
                if (preloadTokenRef.current !== token) return;
                if (fallbackTimerId != null) window.clearTimeout(fallbackTimerId);
                handleBgLoadError();
            };
            fallbackTimerId = window.setTimeout(() => {
                if (preloadTokenRef.current !== token) return;
                commitDisplay();
            }, PRELOAD_FALLBACK_MS);
            img.src = bgUrl;
            return () => {
                if (fallbackTimerId != null) window.clearTimeout(fallbackTimerId);
            };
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
            if (fallbackTimerId != null) window.clearTimeout(fallbackTimerId);
            video.removeEventListener('loadeddata', onReady);
            video.removeEventListener('loadedmetadata', onReady);
            video.removeEventListener('canplay', onReady);
            video.removeEventListener('canplaythrough', onReady);
            video.removeEventListener('error', onError);
            try { video.src = ''; } catch { /* ignore */ }
        };

        video.addEventListener('loadeddata', onReady, { once: true });
        video.addEventListener('loadedmetadata', onReady, { once: true });
        video.addEventListener('canplay', onReady, { once: true });
        video.addEventListener('canplaythrough', onReady, { once: true });
        video.addEventListener('error', onError, { once: true });
        fallbackTimerId = window.setTimeout(() => {
            if (preloadTokenRef.current !== token) return;
            cleanup();
            setDisplayBg(nextBg);
            setDisplayCycle((c) => c + 1);
        }, PRELOAD_FALLBACK_MS);
        video.src = bgUrl;

        return () => cleanup();
    }, [bgUrl, bgType, currentBg, displayBg?.url, isTransferBg, handleBgLoadError]);

    // Persistence removed

    const renderBackground = () => {
        if (hasToken && !isTransferBg && !isLoadingBgs && backgrounds.length === 0) return null;

        if (!displayUrl) return null;

        const isVideo = isVideoLikeType(displayType);
        // Use a unique key for the animation container to trigger cross-fade
        const animKey = isTransferBg ? 'transfer' : `${playbackIdentity}-${displayCycle}`;

        return (
            <AnimatePresence mode="wait">
                <motion.div
                    key={animKey}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 1.5, ease: "easeInOut" }}
                    className="absolute inset-0 w-full h-full overflow-hidden"
                >
                    {isVideo ? (
                        <video
                            src={displayUrl}
                            className="w-full h-full object-cover"
                            autoPlay
                            muted
                            loop={useNativeVideoLoop}
                            playsInline
                            preload="auto"
                            disablePictureInPicture
                            onLoadedData={tryPlayBackgroundVideo}
                            onCanPlay={tryPlayBackgroundVideo}
                            onTimeUpdate={!useNativeVideoLoop ? handleVideoTimeUpdate : undefined}
                            onEnded={!useNativeVideoLoop ? handleVideoEnded : undefined}
                            onError={handleBgLoadError}
                        />
                    ) : (
                        <img
                            src={displayUrl}
                            alt=""
                            className="w-full h-full object-cover"
                            draggable={false}
                            fetchPriority="high"
                            decoding="async"
                            onError={handleBgLoadError}
                        />
                    )}
                </motion.div>
            </AnimatePresence>
        );
    };

    const href = displayBg?.link || displayBg?.ctaLink;

    return (
        <div className={`fixed inset-0 z-0 bg-white ${href ? 'pointer-events-auto cursor-pointer' : 'pointer-events-none'}`}>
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