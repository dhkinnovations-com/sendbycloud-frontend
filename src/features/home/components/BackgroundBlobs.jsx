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

const parseDurationStr = (raw) => {
    if (!raw) return 0;
    if (typeof raw === 'number') return raw;
    const s = String(raw).trim();
    if (!s) return 0;
    const parts = s.split(':').map(Number);
    if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
    if (parts.length === 2) return parts[0] * 60 + parts[1];
    return Number(s) || 0;
};

const getSlotDurationSec = (bg) => {
    const raw = bg?.duration ?? bg?.displayDuration;
    return parseDurationStr(raw);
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

const isHlsSource = (url) => {
    if (!url) return false;
    const s = String(url);
    if (s.includes('.m3u8')) return true;
    try {
        const parsed = new URL(s, typeof window !== 'undefined' ? window.location.origin : 'http://localhost');
        const key = parsed.searchParams.get('key') || '';
        return key.includes('.m3u8');
    } catch {
        return false;
    }
};

const ensureAbsoluteUrl = (url) => {
    if (!url) return '';
    const s = String(url).trim();
    if (/^(https?:\/\/)/i.test(s)) return s;
    return `https://${s}`;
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
        { skip: isTransferBg }
    );

    const userBgs = useMemo(() => {
        const d = userBgsData?.data || userBgsData;
        return Array.isArray(d) ? d : [];
    }, [userBgsData]);

    const globalBgs = useMemo(() => {
        const d = globalBgsData?.data || globalBgsData;
        return Array.isArray(d) ? d : [];
    }, [globalBgsData]);

    const backgrounds = useMemo(() => {
        const all = [...userBgs, ...globalBgs];
        const seen = new Set();
        return all.filter(bg => {
            const id = resolveBackgroundIdentity(bg);
            if (!id || seen.has(id)) return false;
            seen.add(id);
            return true;
        });
    }, [userBgs, globalBgs]);

    const isLoadingBgs = (hasToken && isLoadingUserBgs) || isLoadingGlobalBgs;

    const activeBackgrounds = useMemo(
        () => backgrounds.filter(isBackgroundMarkedActive),
        [backgrounds]
    );

    const playbackPool = useMemo(() => {
        const pool = activeBackgrounds.length > 0 ? activeBackgrounds : backgrounds;
        console.log('[BackgroundBlobs] Pool updated:', pool.length, 'items');
        return pool;
    }, [activeBackgrounds, backgrounds]);

    const [playbackIdentity, setPlaybackIdentity] = useState('');
    const [videoCycle, setVideoCycle] = useState(0);
    const poolRef = useRef(playbackPool);
    poolRef.current = playbackPool;

    const [displayBg, setDisplayBg] = useState(null);
    const [displayCycle, setDisplayCycle] = useState(0);
    const preloadTokenRef = useRef(0);
    const isFrozenRef = useRef(false);

    useEffect(() => {
        isFrozenRef.current = false;
    }, [displayCycle, videoCycle, playbackIdentity]);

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

        // Try to avoid the background that was shown before the refresh
        const lastPid = typeof window !== 'undefined' ? window.localStorage.getItem('last_bg_id') : '';
        const next = pickRandomBackground(playbackPool, lastPid || '');
        const nextId = next ? resolveBackgroundIdentity(next) : '';
        
        setPlaybackIdentity(nextId);
    }, [isTransferBg, playbackPool, playbackIdentity]);

    // Persist current background to localStorage so we can avoid it on refresh
    useEffect(() => {
        if (playbackIdentity && !isTransferBg) {
            window.localStorage.setItem('last_bg_id', playbackIdentity);
        }
    }, [playbackIdentity, isTransferBg]);

    const currentBg = useMemo(() => {
        if (transferDetails?.background) {
            return {
                url: transferDetails.background,
                type: transferDetails.backgroundType,
                link: transferDetails.backgroundLink,
                CTAText: transferDetails.CTAText,
                duration: transferDetails.backgroundDuration,
                orignalDuration: transferDetails.backgroundOrignalDuration,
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

        let key = currentBg.objectKey;
        const rawUrl = currentBg.publicUrl || currentBg.url || currentBg.fileUrl || currentBg.background || '';

        // DEBUG:
        console.log('[BackgroundBlobs] Resolving URL for:', currentBg._id || currentBg.id, 'Raw URL:', rawUrl);

        // If we have an absolute URL and no explicit objectKey, prefer it if it looks like a view URL
        if (!key && typeof rawUrl === 'string' && rawUrl.startsWith('http')) {
            // If it already looks like a proxied URL or is a full remote URL, just use it
            if (rawUrl.includes('/view/') || !rawUrl.includes(window.location.hostname)) {
                return rawUrl;
            }
        }

        // Try to find an object key (either directly or by extracting from a proxy URL)
        if (!key && typeof rawUrl === 'string' && rawUrl.includes('/view/')) {
            key = rawUrl.split('/view/').pop();
        }

        // If we have a key, construct the URL using the local BASE_URL and proxy API
        if (key) {
            return `${BASE_URL}${bg_url_api}/view/${key}`;
        }

        // Fallback to any available full URL
        return rawUrl;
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
        if (!currentBg) return;
        if (displayUrl && bgUrl && displayUrl !== bgUrl) return;

        const slot = getSlotDurationSec(currentBg);
        
        // If we're in transfer mode and no custom slot duration is set, we don't need a cycle timer
        if (isTransferBg && slot <= 0) return;

        // Use slot duration or a sensible default for rotation
        const effectiveSlot = slot > 0 ? slot : (isCurrentVideo ? 15 : 10);
        const timeoutMs = effectiveSlot * 1000;

        const timer = window.setTimeout(() => {
            if (isTransferBg) {
                // For transfer backgrounds, just restart the same video
                setVideoCycle((c) => c + 1);
                return;
            }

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
        videoCycle,
        bgUrl,
        playbackIdentity,
        displayUrl,
        currentBg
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
            if (bridgeGapRef.current || isFrozenRef.current) return;
            const v = e.target;
            if (!v || v.readyState < 1) return;

            const slot = getSlotDurationSec(currentBg);
            if (slot <= 0) return;

            const vLen = v.duration;
            const metaLen = parseDurationStr(currentBg?.orignalDuration || currentBg?.originalDuration);
            
            // Use meta duration if it exists and is close to the actual video duration
            const actualLen = (metaLen > 0 && Math.abs(vLen - metaLen) < 2) ? metaLen : vLen;

            if (!Number.isFinite(actualLen) || actualLen <= 0) return;
            
            // Freeze at the earlier of: video end or slot duration end
            const cutoff = Math.min(actualLen, slot);

            // If we are within a tiny margin of the cutoff, freeze it perfectly
            if (v.currentTime >= cutoff - 0.05) {
                isFrozenRef.current = true;
                v.pause();
                v.currentTime = cutoff;
            }
        },
        [currentBg]
    );

    const handleVideoEnded = useCallback(
        (e) => {
            if (bridgeGapRef.current || isFrozenRef.current) return;
            const v = e.target;
            if (!v) return;

            const slot = getSlotDurationSec(currentBg);
            if (slot <= 0) return;

            const vLen = v.duration;
            const metaLen = parseDurationStr(currentBg?.orignalDuration || currentBg?.originalDuration);
            const actualLen = (metaLen > 0 && Math.abs(vLen - metaLen) < 2) ? metaLen : vLen;
            
            const cutoff = Math.min(actualLen, slot);
            
            isFrozenRef.current = true;
            v.pause();
            v.currentTime = cutoff;
        },
        [currentBg]
    );

    const tryPlayBackgroundVideo = useCallback((e) => {
        const el = e?.target;
        if (!el?.play) return;
        el.play().catch(() => {});
    }, []);

    useEffect(() => {
        if (!currentBg || !bgUrl) return;

        console.log('[BackgroundBlobs] Preloading background:', bgUrl);

        if (isTransferBg) {
            setDisplayBg(currentBg);
            setDisplayCycle((c) => c + 1);
            return;
        }

        if (displayBg?.url === bgUrl) return;

        const token = preloadTokenRef.current + 1;
        preloadTokenRef.current = token;

        const nextBg = { ...currentBg, url: bgUrl, type: bgType };
        const isVideo = isVideoLikeType(bgType);

        let fallbackTimerId;

        const commitDisplay = () => {
            if (preloadTokenRef.current !== token) return;
            if (fallbackTimerId != null) window.clearTimeout(fallbackTimerId);
            console.log('[BackgroundBlobs] Committing display:', bgUrl);
            setDisplayBg(nextBg);
            setDisplayCycle((c) => c + 1);
        };

        if (!isVideo) {
            const img = new Image();
            img.onload = () => {
                console.log('[BackgroundBlobs] Image loaded:', bgUrl);
                commitDisplay();
            };
            img.onerror = () => {
                console.error('[BackgroundBlobs] Image failed to load:', bgUrl);
                if (preloadTokenRef.current !== token) return;
                if (fallbackTimerId != null) window.clearTimeout(fallbackTimerId);
                handleBgLoadError();
            };
            fallbackTimerId = window.setTimeout(() => {
                console.warn('[BackgroundBlobs] Image preload timeout, falling back:', bgUrl);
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
            console.log('[BackgroundBlobs] Video ready:', bgUrl);
            if (preloadTokenRef.current !== token) return;
            cleanup();
            commitDisplay();
        };
        const onError = () => {
            console.error('[BackgroundBlobs] Video failed to load:', bgUrl);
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
            console.warn('[BackgroundBlobs] Video preload timeout, falling back:', bgUrl);
            cleanup();
            commitDisplay();
        }, PRELOAD_FALLBACK_MS);
        video.src = bgUrl;

        return () => cleanup();
    }, [bgUrl, bgType, currentBg, displayBg?.url, isTransferBg, handleBgLoadError]);

    // Persistence removed

    const renderBackground = () => {
        if (hasToken && !isTransferBg && !isLoadingBgs && backgrounds.length === 0) return null;

        if (!displayUrl) return null;

        const isVideo = isVideoLikeType(displayType);
        const slot = getSlotDurationSec(currentBg);
        
        // Use a unique key for the animation container to trigger cross-fade/restart
        const animKey = isTransferBg 
            ? `transfer-${videoCycle}` 
            : `${playbackIdentity}-${displayCycle}-${videoCycle}`;

        return (
            <AnimatePresence mode="wait">
                <motion.div
                    key={animKey}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ 
                        duration: poolRef.current.length <= 1 ? 0.8 : 1.5, 
                        ease: "easeInOut" 
                    }}
                    className="absolute inset-0 w-full h-full overflow-hidden"
                >
                    {isVideo ? (
                        <video
                            src={displayUrl}
                            className="w-full h-full object-cover"
                            autoPlay
                            muted
                            loop={slot <= 0} // Only loop natively if no custom duration is set
                            playsInline
                            preload="auto"
                            disablePictureInPicture
                            onLoadedData={tryPlayBackgroundVideo}
                            onCanPlay={tryPlayBackgroundVideo}
                            onTimeUpdate={slot > 0 ? handleVideoTimeUpdate : undefined}
                            onEnded={slot > 0 ? handleVideoEnded : undefined}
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

    const rawHref = displayBg?.link || displayBg?.ctaLink;
    const href = rawHref ? ensureAbsoluteUrl(rawHref) : null;

    return (
        <div className={`fixed inset-0 z-0 bg-transparent ${href ? 'pointer-events-auto cursor-pointer' : 'pointer-events-none'}`}>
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