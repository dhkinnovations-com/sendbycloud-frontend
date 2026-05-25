import {
    useCallback,
    useEffect,
    useLayoutEffect,
    useMemo,
    useRef,
    useState
}
    from 'react';
import { useSelector } from 'react-redux';
import {
    useAllBgQuery,
    useGlobalBgQuery
} from '../../myAccount/api/myBg';
import {
    selectCurrentToken
} from '../../../store/authSlice';
import {
    useUpload
} from '../../../shared/context/UploadContext';
import {
    BASE_URL,
    bg_url as bg_url_api
} from '../../../app/constant';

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
const MOBILE_VIEWPORT_QUERY = '(max-width: 767px)';
const CROSSFADE_MS_MOBILE = 600;
const CROSSFADE_MS_DESKTOP = 900;
const CROSSFADE_EASING = 'ease-in-out';

const useIsMobileViewport = () => {
    const [mobile, setMobile] = useState(() =>
        typeof window !== 'undefined' && window.matchMedia(MOBILE_VIEWPORT_QUERY).matches
    );
    useEffect(() => {
        const mq = window.matchMedia(MOBILE_VIEWPORT_QUERY);
        const onChange = () => setMobile(mq.matches);
        onChange();
        mq.addEventListener('change', onChange);
        return () => mq.removeEventListener('change', onChange);
    }, []);
    return mobile;
};

const BackgroundMedia = ({
    bg,
    slot,
    isTransferBg,
    onLoadedData,
    onCanPlay,
    onTimeUpdate,
    onEnded,
    onError,
}) => {
    const url = bg?.url;
    if (!url) return null;
    const type = String(bg?.type || '').toLowerCase();
    const isVideo = isVideoLikeType(type);

    if (isVideo) {
        return (
            <video
                src={url}
                className="h-full w-full object-cover"
                autoPlay
                muted
                loop={isTransferBg || slot <= 0}
                playsInline
                preload="auto"
                disablePictureInPicture
                disableRemotePlayback
                x-webkit-airplay="deny"
                onContextMenu={(e) => e.preventDefault()}
                onLoadedData={onLoadedData}
                onCanPlay={onCanPlay}
                onTimeUpdate={onTimeUpdate}
                onEnded={onEnded}
                onError={onError}
                style={{
                    pointerEvents: 'none',
                    userSelect: 'none',
                    transform: 'translateZ(0)',
                    WebkitTransform: 'translateZ(0)',
                    willChange: 'transform',
                    backfaceVisibility: 'hidden',
                    WebkitBackfaceVisibility: 'hidden',
                }}
            />
        );
    }

    return (
        <img
            src={url}
            alt=""
            className="h-full w-full object-cover"
            draggable={false}
            fetchPriority="high"
            decoding="async"
            onContextMenu={(e) => e.preventDefault()}
            onError={onError}
        />
    );
};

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

const ensureAbsoluteUrl = (url) => {
    if (!url) return '';
    const s = String(url).trim();
    if (/^(https?:\/\/)/i.test(s)) return s;
    return `https://${s}`;
};

const isValidCtaLink = (url) => {
    if (!url) return false;
    const s = String(url).trim();
    if (!s) return false;
    const lower = s.toLowerCase();
    if (['undefined', 'null', '#', '/', 'http://', 'https://', 'http:/', 'https:/'].includes(lower)) return false;
    if (lower.startsWith('undefined') || lower.startsWith('null')) return false;
    return s.length > 2;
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

const USER_BG_STORAGE_KEY = 'sbc_user_bg_id';

const pickRandomBackground = (pool, excludeIdentity = '') => {
    if (!Array.isArray(pool) || pool.length === 0) return undefined;
    const ex = excludeIdentity !== undefined && excludeIdentity !== null ? String(excludeIdentity) : '';
    let candidates = pool.length > 1 && ex
        ? pool.filter((b) => resolveBackgroundIdentity(b) !== ex)
        : pool;
    if (!candidates.length) candidates = pool;
    return candidates[Math.floor(Math.random() * candidates.length)];
};

/** No user backgrounds → admin/global only. With user bgs → user first, then admin. */
const buildPlaybackPool = (userList, globalList) => {
    const userActive = (userList || []).filter(isBackgroundMarkedActive);
    const globalActive = (globalList || []).filter(isBackgroundMarkedActive);
    const globalPool = globalActive.length > 0 ? globalActive : (globalList || []);
    const hasUserBgs = userActive.length > 0;

    if (!hasUserBgs) {
        return { pool: globalPool, userPool: [], globalPool, hasUserBgs: false };
    }

    const seen = new Set();
    const pool = [];
    for (const bg of [...userActive, ...globalPool]) {
        const id = resolveBackgroundIdentity(bg);
        if (!id || seen.has(id)) continue;
        seen.add(id);
        pool.push(bg);
    }
    return { pool, userPool: userActive, globalPool, hasUserBgs: true };
};

const advancePlaybackRandomly = (pool, prevIdentity) => {
    if (!pool?.length) return '';
    if (pool.length === 1) return resolveBackgroundIdentity(pool[0]);
    const prev = prevIdentity != null ? String(prevIdentity) : '';
    const next = pickRandomBackground(pool, prev);
    return next ? resolveBackgroundIdentity(next) : '';
};

const resolveBackgroundUrl = (bg) => {
    if (!bg) return '';
    let key = bg.objectKey;
    const rawUrl = bg.publicUrl || bg.url || bg.fileUrl || bg.background || bg.src || '';
    if (!key && typeof rawUrl === 'string' && rawUrl.startsWith('http')) {
        if (rawUrl.includes('/view/') || !rawUrl.includes(window.location.hostname)) {
            return rawUrl;
        }
    }
    if (!key && typeof rawUrl === 'string' && rawUrl.includes('/view/')) {
        key = rawUrl.split('/view/').pop();
    }
    if (key) {
        return `${BASE_URL}${bg_url_api}/view/${key}`;
    }
    return rawUrl;
};

const getInitialPlaybackId = (playbackPool, userPool = []) => {
    if (userPool && userPool.length > 0) {
        let lastSeen = '';
        if (typeof window !== 'undefined') {
            lastSeen = window.localStorage.getItem('sbc_last_seen_bg') || '';
        }
        const next = pickRandomBackground(userPool, lastSeen);
        return next ? resolveBackgroundIdentity(next) : resolveBackgroundIdentity(userPool[0]);
    }

    if (!playbackPool.length) return '';
    let lastSeen = '';
    if (typeof window !== 'undefined') {
        lastSeen = window.localStorage.getItem('sbc_last_seen_bg') || '';
    }
    const next = pickRandomBackground(playbackPool, lastSeen);
    return next ? resolveBackgroundIdentity(next) : resolveBackgroundIdentity(playbackPool[0]);
};

const BackgroundBlobs = ({ transferDetails }) => {
    const isMobileViewport = useIsMobileViewport();
    const crossfadeMs = isMobileViewport ? CROSSFADE_MS_MOBILE : CROSSFADE_MS_DESKTOP;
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

    const { pool: playbackPool, userPool, globalPool, hasUserBgs } = useMemo(
        () => buildPlaybackPool(userBgs, globalBgs),
        [userBgs, globalBgs]
    );

    const backgrounds = playbackPool;
    const userActiveCount = useMemo(
        () => userBgs.filter(isBackgroundMarkedActive).length,
        [userBgs]
    );
    const isLoadingBgs =
        isLoadingGlobalBgs ||
        (hasToken && isLoadingUserBgs && userActiveCount > 0);

    const [playbackIdentity, setPlaybackIdentity] = useState('');
    const [videoCycle, setVideoCycle] = useState(0);
    const poolRef = useRef(playbackPool);
    poolRef.current = playbackPool;

    // Keep stable refs to user/global pools so triggerAdvance can read
    // the latest values without them being stale closure captures.
    const userPoolRef = useRef(userPool);
    userPoolRef.current = userPool;
    const globalPoolRef = useRef(globalPool);
    globalPoolRef.current = globalPool;

    const [displayBg, setDisplayBg] = useState(null);
    const [incomingBg, setIncomingBg] = useState(null);
    const [fadeToIncoming, setFadeToIncoming] = useState(false);
    const [displayCycle, setDisplayCycle] = useState(0);

    const [floorBg, setFloorBg] = useState(null);

    const preloadTokenRef = useRef(0);
    const isFrozenRef = useRef(false);
    const freezeTimeoutRef = useRef(null);
    const crossfadeCompleteRef = useRef(() => { });

    const crossfadeDoneRef = useRef(false);

    const finishCrossfade = useCallback(() => {
        if (crossfadeDoneRef.current) return;
        crossfadeDoneRef.current = true;

        setIncomingBg((inc) => {
            if (inc) {
                setFloorBg(inc);
                setDisplayBg(inc);
                setDisplayCycle((c) => c + 1);
            }
            return null;
        });
        setFadeToIncoming(false);
    }, []);

    crossfadeCompleteRef.current = finishCrossfade;

    const startCrossfade = useCallback(() => {
        crossfadeDoneRef.current = false;
        requestAnimationFrame(() => {
            requestAnimationFrame(() => setFadeToIncoming(true));
        });
    }, []);

    useEffect(() => {
        if (!fadeToIncoming || !incomingBg) return;
        const t = window.setTimeout(() => crossfadeCompleteRef.current(), crossfadeMs * 2 + 150);
        return () => window.clearTimeout(t);
    }, [fadeToIncoming, incomingBg, crossfadeMs]);

    useEffect(() => {
        isFrozenRef.current = false;
        if (freezeTimeoutRef.current) {
            window.clearTimeout(freezeTimeoutRef.current);
            freezeTimeoutRef.current = null;
        }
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

    const initialBgSetRef = useRef(false);

    useEffect(() => {
        if (isTransferBg) return;
        if (isLoadingGlobalBgs || (hasToken && isLoadingUserBgs)) return;
        if (!playbackPool.length) return;

        const pid = playbackIdentity;
        const valid = pid && playbackPool.some((b) => resolveBackgroundIdentity(b) === pid);
        if (!valid || !initialBgSetRef.current) {
            initialBgSetRef.current = true;
            setPlaybackIdentity(getInitialPlaybackId(playbackPool, userPool));
        }
    }, [isTransferBg, playbackPool, userPool, playbackIdentity, isLoadingGlobalBgs, isLoadingUserBgs, hasToken]);

    useEffect(() => {
        if (playbackIdentity && typeof window !== 'undefined') {
            window.localStorage.setItem('sbc_last_seen_bg', playbackIdentity);
        }
    }, [playbackIdentity]);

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

    const bgUrl = useMemo(() => resolveBackgroundUrl(currentBg), [currentBg]);

    const userBgForSend = useMemo(() => {
        if (!hasUserBgs || !userPool.length) return null;
        const savedId =
            typeof window !== 'undefined' ? window.localStorage.getItem(USER_BG_STORAGE_KEY) : '';
        if (savedId) {
            const saved = userPool.find((b) => resolveBackgroundIdentity(b) === savedId);
            if (saved) return saved;
        }
        if (
            currentBg &&
            userPool.some((b) => resolveBackgroundIdentity(b) === resolveBackgroundIdentity(currentBg))
        ) {
            return currentBg;
        }
        return userPool[0];
    }, [hasUserBgs, userPool, currentBg]);

    const bgType = String(currentBg?.type || '').toLowerCase();
    const isCurrentVideo = isVideoLikeType(bgType);

    const displayUrl = displayBg?.url || '';

    const bridgePlaybackGap = !isTransferBg && Boolean(displayUrl && bgUrl && displayUrl !== bgUrl);
    const bridgeGapRef = useRef(false);
    bridgeGapRef.current = bridgePlaybackGap;

    useEffect(() => {
        if (!syncTransferBackgroundForSend) return;

        if (isTransferBg) {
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
            return;
        }

        if (hasUserBgs && userBgForSend) {
            const sendUrl = resolveBackgroundUrl(userBgForSend);
            if (sendUrl) {
                syncTransferBackgroundForSend({
                    url: sendUrl,
                    type: userBgForSend.type,
                    link: userBgForSend.link || userBgForSend.ctaLink,
                    ctaLink: userBgForSend.ctaLink || userBgForSend.link,
                });
                return;
            }
        }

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
    }, [displayBg, syncTransferBackgroundForSend, hasUserBgs, userBgForSend, isTransferBg]);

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

    const triggerAdvance = useCallback((currentIdentity) => {
        if (isTransferBg) {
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
            // Use the passed-in identity if provided, otherwise fall back to
            // the state value. This avoids stale closure reads.
            const currentId = currentIdentity ?? prev;
            const uPool = userPoolRef.current;
            const gPool = globalPoolRef.current;
            const isCurrentUserBg =
                uPool.length > 0 &&
                uPool.some((b) => resolveBackgroundIdentity(b) === currentId);

            if (isCurrentUserBg && uPool.length > 1) {
                // Still have more user bgs — pick another user bg (not the current one)
                return advancePlaybackRandomly(uPool, currentId);
            }

            // Either we're on the last user bg, or it's already an admin bg —
            // advance within the full combined pool so admin bgs follow naturally.
            const nextPool = (gPool && gPool.length > 0) ? gPool : pool;
            return advancePlaybackRandomly(nextPool, currentId);
        });
    }, [isTransferBg]);

    useEffect(() => {
        if (!currentBg) return;
        if (displayUrl && bgUrl && displayUrl !== bgUrl) return;

        const slot = getSlotDurationSec(currentBg);
        if (isTransferBg && slot <= 0) return;

        const effectiveSlot = slot > 0 ? slot : (isCurrentVideo ? 15 : 10);
        // Capture the identity of the bg whose timer we are starting.
        // Pass it to triggerAdvance so the pool decision is based on the
        // correct bg, not a potentially stale playbackIdentity closure.
        const identityAtStart = resolveBackgroundIdentity(currentBg);

        if (isCurrentVideo) {
            const fallbackTimer = window.setTimeout(() => {
                triggerAdvance(identityAtStart);
            }, (effectiveSlot + 60) * 1000);
            return () => window.clearTimeout(fallbackTimer);
        }

        const timer = window.setTimeout(() => {
            triggerAdvance(identityAtStart);
        }, effectiveSlot * 1000);

        return () => window.clearTimeout(timer);
    }, [
        isTransferBg,
        isCurrentVideo,
        bgUrl,
        displayUrl,
        currentBg,
        triggerAdvance
    ]);

    const handleBgLoadError = useCallback(() => {
        triggerAdvance(undefined);
    }, [triggerAdvance]);

    const handleVideoFreezeAndAdvance = useCallback((v) => {
        if (bridgeGapRef.current || isFrozenRef.current) return;
        if (!v) return;

        const slot = getSlotDurationSec(currentBg);
        const effectiveSlot = slot > 0 ? slot : 15;

        const vLen = v.duration;
        const metaLen = parseDurationStr(currentBg?.orignalDuration || currentBg?.originalDuration);
        const actualLen = (metaLen > 0 && Math.abs(vLen - metaLen) < 2) ? metaLen : vLen;

        if (!Number.isFinite(actualLen) || actualLen <= 0) return;

        const cutoff = Math.min(actualLen, effectiveSlot);

        if (v.currentTime >= cutoff - 0.05 || v.ended) {
            isFrozenRef.current = true;
            const identityAtEnd = resolveBackgroundIdentity(currentBg);
            const remainingSec = effectiveSlot - cutoff;
            if (remainingSec <= 0.1) {
                triggerAdvance(identityAtEnd);
            } else {
                freezeTimeoutRef.current = window.setTimeout(() => {
                    triggerAdvance(identityAtEnd);
                }, remainingSec * 1000);
            }
        }
    }, [currentBg, triggerAdvance]);

    const handleVideoTimeUpdate = useCallback((e) => {
        const v = e.target;
        if (!v || v.readyState < 1) return;
        handleVideoFreezeAndAdvance(v);
    }, [handleVideoFreezeAndAdvance]);

    const handleVideoEnded = useCallback((e) => {
        const v = e.target;
        if (!v) return;
        handleVideoFreezeAndAdvance(v);
    }, [handleVideoFreezeAndAdvance]);

    const tryPlayBackgroundVideo = useCallback((e) => {
        const el = e?.target;
        if (!el?.play) return;
        el.play().catch(() => { });
    }, []);

    // FIX: When a video becomes the active display layer it may have already
    // buffered a couple of seconds during preload/crossfade. Seek it back to
    // the beginning so it always visually starts from 0 when it appears.
    const handleIncomingVideoReady = useCallback((e) => {
        const el = e?.target;
        if (!el) return;
        if (isVideoLikeType(String(el.tagName || '')) || el.tagName === 'VIDEO') {
            try { el.currentTime = 0; } catch { /* ignore */ }
        }
        if (el?.play) el.play().catch(() => { });
    }, []);

    useEffect(() => {
        if (!currentBg || !bgUrl) return;

        if (isTransferBg) {
            setDisplayBg(currentBg);
            setDisplayCycle((c) => c + 1);
            return;
        }

        if (displayBg?.url === bgUrl) return;

        // Bump token immediately to cancel any in-flight preload for the previous bg
        const token = preloadTokenRef.current + 1;
        preloadTokenRef.current = token;

        const nextBg = { ...currentBg, url: bgUrl, type: bgType };
        const isVideo = isVideoLikeType(bgType);

        let fallbackTimerId;

        const commitDisplay = () => {
            // Stale-preload guard
            if (preloadTokenRef.current !== token) return;
            if (fallbackTimerId != null) window.clearTimeout(fallbackTimerId);

            if (!displayBg?.url || displayBg.url === nextBg.url) {
                // First bg ever shown — skip crossfade and also set as floor
                // so subsequent transitions have something to fall back on.
                setFloorBg(nextBg);
                setIncomingBg(null);
                setFadeToIncoming(false);
                setDisplayBg(nextBg);
                setDisplayCycle((c) => c + 1);
                return;
            }

            // Only place incomingBg is ever set — after preload completes
            setIncomingBg(nextBg);
            setFadeToIncoming(false);
            startCrossfade();
        };

        if (!isVideo) {
            const img = new Image();
            img.onload = () => commitDisplay();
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
    }, [bgUrl, bgType, currentBg, displayBg?.url, isTransferBg, handleBgLoadError, startCrossfade]);

    const layerTransitionStyle = useMemo(
        () => ({
            transitionProperty: 'opacity',
            transitionDuration: `${crossfadeMs}ms`,
            transitionTimingFunction: CROSSFADE_EASING,
            willChange: 'opacity',
            transform: 'translateZ(0)',
            WebkitTransform: 'translateZ(0)',
            WebkitBackfaceVisibility: 'hidden',
            backfaceVisibility: 'hidden',
            isolation: 'isolate',
            contain: 'strict',
        }),
        [crossfadeMs]
    );

    const handleIncomingTransitionEnd = useCallback(
        (e) => {
            if (e.propertyName !== 'opacity' || !fadeToIncoming) return;
            finishCrossfade();
        },
        [fadeToIncoming, finishCrossfade]
    );

    const renderBackground = () => {
        if (!isTransferBg && isLoadingBgs) return null;
        if (!isTransferBg && !isLoadingBgs && backgrounds.length === 0) return null;

        if (!displayUrl && !incomingBg?.url) return null;

        const slot = getSlotDurationSec(currentBg);

        const activeLayers = [];
        if (displayBg?.url) {
            activeLayers.push({
                bg: displayBg,
                key: displayBg.url,
                opacity: fadeToIncoming ? 0 : 1,
                delay: 0,
                isHidden: fadeToIncoming,
                isIncoming: false
            });
        }
        if (incomingBg?.url) {
            activeLayers.push({
                bg: incomingBg,
                key: incomingBg.url,
                opacity: fadeToIncoming ? 1 : 0,
                delay: fadeToIncoming ? crossfadeMs : 0,
                isHidden: false,
                isIncoming: true
            });
        }

        // The floor layer is always the last fully-committed bg at opacity 1.
        // It sits below both crossfade layers so there is never a transparent
        // gap while the display layer fades out and the incoming layer paints
        // its first frame.  Only render it when it differs from displayBg
        // (i.e. during a crossfade) to avoid unnecessary DOM nodes at rest.
        const showFloor = floorBg?.url && floorBg.url !== displayBg?.url;

        return (
            <div className="absolute inset-0 h-full w-full overflow-hidden bg-transparent">
                {/* ── Floor layer: permanent opaque backdrop, never animated ── */}
                {showFloor && (
                    <div
                        key={`floor-${floorBg.url}`}
                        className="absolute inset-0 h-full w-full"
                        style={{
                            opacity: 1,
                            zIndex: 0,
                            transform: 'translateZ(0)',
                            WebkitTransform: 'translateZ(0)',
                        }}
                        aria-hidden
                    >
                        <BackgroundMedia
                            bg={floorBg}
                            slot={0}
                            isTransferBg={isTransferBg}
                            onError={handleBgLoadError}
                        />
                    </div>
                )}

                {/* ── Crossfade layers sit above the floor ── */}
                {activeLayers.map((layer, i) => (
                    <div
                        key={layer.key}
                        className="absolute inset-0 h-full w-full"
                        style={{
                            ...layerTransitionStyle,
                            opacity: layer.opacity,
                            transitionDelay: `${layer.delay}ms`,
                            zIndex: i + 1,
                        }}
                        aria-hidden={layer.isHidden}
                        onTransitionEnd={layer.isIncoming ? handleIncomingTransitionEnd : undefined}
                    >
                        <BackgroundMedia
                            bg={layer.bg}
                            slot={layer.isIncoming ? getSlotDurationSec(layer.bg) : slot}
                            isTransferBg={isTransferBg}
                            onLoadedData={layer.isIncoming ? handleIncomingVideoReady : tryPlayBackgroundVideo}
                            onCanPlay={layer.isIncoming ? handleIncomingVideoReady : tryPlayBackgroundVideo}
                            onTimeUpdate={!layer.isIncoming && slot > 0 && !fadeToIncoming ? handleVideoTimeUpdate : undefined}
                            onEnded={!layer.isIncoming && slot > 0 && !fadeToIncoming ? handleVideoEnded : undefined}
                            onError={handleBgLoadError}
                        />
                    </div>
                ))}
            </div>
        );
    };

    const rawHref = displayBg?.link || displayBg?.ctaLink;
    const href = isValidCtaLink(rawHref) ? ensureAbsoluteUrl(rawHref) : null;

    return (
        <div
            className={`fixed inset-0 z-0 bg-transparent ${href ? 'pointer-events-auto cursor-pointer' : 'pointer-events-none'}`}
            style={{ isolation: 'isolate', transform: 'translateZ(0)', WebkitTransform: 'translateZ(0)' }}
        >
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