/* eslint-disable */
import {
    useCallback,
    useEffect,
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
    poolLength = 1,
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
                className="h-full w-full object-cover hide-safari-play-btn"
                autoPlay
                muted
                loop={poolLength <= 1}
                playsInline
                webkit-playsinline="true"
                controls={false}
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

const getRandomItemWithHistory = (list, storageKey, identityAccessor = (item) => item) => {
    if (!list || list.length === 0) return null;
    
    let playedIds = [];
    if (typeof window !== 'undefined' && storageKey) {
        try {
            const stored = window.localStorage.getItem(storageKey);
            if (stored) {
                if (stored.startsWith('[')) {
                    playedIds = JSON.parse(stored);
                } else {
                    // Handle old string format gracefully
                    playedIds = [stored];
                }
            }
        } catch (e) {
            playedIds = [];
        }
    }

    const playedSet = new Set(playedIds);
    let unplayedList = list.filter(item => !playedSet.has(identityAccessor(item)));
    
    // If we've played everything, reset the bag
    if (unplayedList.length === 0) {
        const lastId = playedIds.length > 0 ? playedIds[playedIds.length - 1] : null;
        if (lastId && list.length > 1) {
            // Keep the last played one in the set so we don't pick it immediately again
            playedIds = [lastId];
            unplayedList = list.filter(item => identityAccessor(item) !== lastId);
        } else {
            playedIds = [];
            unplayedList = list;
        }
    }

    const nextIndex = Math.floor(Math.random() * unplayedList.length);
    const nextItem = unplayedList[nextIndex];
    const nextId = identityAccessor(nextItem);
    
    if (typeof window !== 'undefined' && storageKey) {
        playedIds.push(nextId);
        window.localStorage.setItem(storageKey, JSON.stringify(playedIds));
    }

    return nextItem;
};

const getInitialPlaybackId = (playbackPool, userPool, hasTransferBg) => {
    if (!playbackPool.length) return '';
    
    // If it's a transfer, ALWAYS start with the transfer's custom background first,
    // ignoring history, so on every refresh it plays first.
    if (hasTransferBg && userPool && userPool.length > 0) {
        return resolveBackgroundIdentity(userPool[0]);
    }

    // Filter active user backgrounds to prioritize on refresh
    const activeUserBgs = (userPool || []).filter(isBackgroundMarkedActive);
    const hasUserBgs = activeUserBgs.length > 0;
    const initialPool = hasUserBgs ? activeUserBgs : playbackPool;
    
    const randomBg = getRandomItemWithHistory(initialPool, 'sbc_bg_history', resolveBackgroundIdentity);
    return resolveBackgroundIdentity(randomBg) || resolveBackgroundIdentity(initialPool[0]);
};

const BackgroundBlobs = ({ transferDetails }) => {
    const isMobileViewport = useIsMobileViewport();
    const crossfadeMs = isMobileViewport ? CROSSFADE_MS_MOBILE : CROSSFADE_MS_DESKTOP;
    const reduxToken = useSelector(selectCurrentToken);
    const hasToken =
        Boolean(reduxToken) ||
        (typeof window !== 'undefined' ? Boolean(window.localStorage.getItem('token')) : false);

    const { syncTransferBackgroundForSend } = useUpload();
    const hasTransferBg = Boolean(transferDetails?.background);

    const { data: userBgsData, isLoading: isLoadingUserBgs } = useAllBgQuery(
        { page: 1, limit: 50 },
        { skip: hasTransferBg || !hasToken }
    );

    const { data: globalBgsData, isLoading: isLoadingGlobalBgs } = useGlobalBgQuery();

    const transferBgObj = useMemo(() => {
        if (!hasTransferBg) return null;
        return {
            _id: 'transfer-bg-id',
            id: 'transfer-bg-id',
            url: transferDetails.background,
            type: transferDetails.backgroundType,
            link: transferDetails.backgroundLink,
            CTAText: transferDetails.CTAText,
            duration: transferDetails.backgroundDuration,
            originalDuration: transferDetails.backgroundOrignalDuration,
            orignalDuration: transferDetails.backgroundOrignalDuration,
            ctaNewTab: true,
            isActive: true,
        };
    }, [hasTransferBg, transferDetails]);

    const userBgs = useMemo(() => {
        if (transferBgObj) return [transferBgObj];
        if (transferDetails !== undefined) return [];
        const d = userBgsData?.data || userBgsData;
        return Array.isArray(d) ? d : [];
    }, [userBgsData, transferBgObj, transferDetails]);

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
        (hasToken && isLoadingUserBgs);

    const [playbackIdentity, setPlaybackIdentity] = useState('');
    const playbackIdentityRef = useRef(playbackIdentity);
    playbackIdentityRef.current = playbackIdentity;
    
    const [videoCycle, setVideoCycle] = useState(0);
    const poolRef = useRef(playbackPool);
    poolRef.current = playbackPool;
    
    const userPoolRef = useRef(userPool);
    userPoolRef.current = userPool;
    const globalPoolRef = useRef(globalPool);
    globalPoolRef.current = globalPool;

    const [displayBg, setDisplayBg] = useState(null);
    const [incomingBg, setIncomingBg] = useState(null);
    const [fadeToIncoming, setFadeToIncoming] = useState(false);
    const [displayCycle, setDisplayCycle] = useState(0);

    const [floorBg, setFloorBg] = useState(null);

    // Track whether the very first bg has dissolved in yet.
    // Starts true (invisible). Flipped to false after the first bg preloads,
    // which triggers the CSS transition from opacity 0 → 1 (the dissolve-in).
    const [isInitialFadeIn, setIsInitialFadeIn] = useState(true);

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

    const prevTransferBgRef = useRef(hasTransferBg);

    useEffect(() => {
        const wasTransferBg = prevTransferBgRef.current;
        prevTransferBgRef.current = hasTransferBg;

        if (hasTransferBg && !wasTransferBg) {
            setVideoCycle(0);
            setPlaybackIdentity('');
        }
    }, [hasTransferBg]);

    const initialBgSetRef = useRef(false);

    useEffect(() => {
        if (isLoadingGlobalBgs || (hasToken && !hasTransferBg && isLoadingUserBgs)) return;
        if (!playbackPool.length) return;

        const pid = playbackIdentity;
        const valid = pid && playbackPool.some((b) => resolveBackgroundIdentity(b) === pid);
        if (!valid || !initialBgSetRef.current) {
            initialBgSetRef.current = true;
            const firstId = getInitialPlaybackId(playbackPool, userPool, hasTransferBg);
            setPlaybackIdentity(firstId);
        }
    // NOTE: userPool intentionally excluded — adding it would reset the cycle every
    // time user data reloads and always force a user-bg to be shown first.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [hasTransferBg, playbackPool, playbackIdentity, isLoadingGlobalBgs, isLoadingUserBgs, hasToken]);

    useEffect(() => {
        if (playbackIdentity && typeof window !== 'undefined') {
            window.localStorage.setItem('sbc_last_seen_bg', playbackIdentity);
        }
    }, [playbackIdentity]);

    const currentBg = useMemo(() => {
        const pid = playbackIdentity;
        if (!pid || !playbackPool.length) return undefined;
        return playbackPool.find((b) => resolveBackgroundIdentity(b) === pid);
    }, [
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

    const bridgePlaybackGap = Boolean(displayUrl && bgUrl && displayUrl !== bgUrl);
    const bridgeGapRef = useRef(false);
    bridgeGapRef.current = bridgePlaybackGap;

    useEffect(() => {
        if (!syncTransferBackgroundForSend) return;

        if (hasTransferBg) {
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

        syncTransferBackgroundForSend(null);
    }, [displayBg, syncTransferBackgroundForSend, hasUserBgs, userBgForSend, hasTransferBg]);

    const triggerAdvance = useCallback((currentIdentity) => {
        const globalPool = globalPoolRef.current;
        const pool = poolRef.current;

        console.log('[BackgroundBlobs] triggerAdvance called', { currentIdentity, poolLength: pool?.length, globalPoolLength: globalPool?.length });

        if (!pool?.length) return;

        if (pool.length <= 1) {
            console.log('[BackgroundBlobs] pool length <= 1, not advancing');
            setVideoCycle((c) => c + 1);
            const nextId = resolveBackgroundIdentity(pool[0]);
            if (nextId && nextId !== playbackIdentityRef.current) {
                setPlaybackIdentity(nextId);
            }
            return;
        }

        setVideoCycle(0);
        
        const nextBg = getRandomItemWithHistory(pool, 'sbc_bg_history', resolveBackgroundIdentity);
        console.log('[BackgroundBlobs] Next background picked:', nextBg);
        if (nextBg) {
            setPlaybackIdentity(resolveBackgroundIdentity(nextBg));
        }
    }, []);

    useEffect(() => {
        if (!currentBg) return;
        if (displayUrl && bgUrl && displayUrl !== bgUrl) return;

        const slot = getSlotDurationSec(currentBg);

        const effectiveSlot = slot > 0 ? slot : (isCurrentVideo ? 15 : 10);
        const identityAtStart = resolveBackgroundIdentity(currentBg);

        console.log('[BackgroundBlobs] Setting up timer for background:', { identityAtStart, slot, effectiveSlot, isCurrentVideo });

        if (isCurrentVideo) {
            const fallbackTimer = window.setTimeout(() => {
                console.log('[BackgroundBlobs] Video fallback timer fired');
                triggerAdvance(identityAtStart);
            }, (effectiveSlot + 60) * 1000);
            return () => {
                console.log('[BackgroundBlobs] Clearing video fallback timer');
                window.clearTimeout(fallbackTimer);
            };
        }

        const timer = window.setTimeout(() => {
            console.log('[BackgroundBlobs] Image timer fired');
            triggerAdvance(identityAtStart);
        }, effectiveSlot * 1000);

        return () => {
            console.log('[BackgroundBlobs] Clearing image timer');
            window.clearTimeout(timer);
        };
    }, [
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
        
        if (slot <= 0) {
            if (v.ended) {
                isFrozenRef.current = true;
                triggerAdvance(resolveBackgroundIdentity(currentBg));
            }
            return;
        }

        const effectiveSlot = slot;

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



        if (displayBg?.url === bgUrl) return;

        const token = preloadTokenRef.current + 1;
        preloadTokenRef.current = token;

        const nextBg = { ...currentBg, url: bgUrl, type: bgType };
        const isVideo = isVideoLikeType(bgType);

        let fallbackTimerId;

        const commitDisplay = () => {
            if (preloadTokenRef.current !== token) return;
            if (fallbackTimerId != null) window.clearTimeout(fallbackTimerId);

            if (!displayBg?.url || displayBg.url === nextBg.url) {
                // First bg ever shown — set it, then dissolve it in via
                // two rAFs so the browser paints one frame at opacity:0
                // before the CSS transition kicks in (opacity 0 → 1).
                setFloorBg(nextBg);
                setIncomingBg(null);
                setFadeToIncoming(false);
                setDisplayBg(nextBg);
                setDisplayCycle((c) => c + 1);
                requestAnimationFrame(() => {
                    requestAnimationFrame(() => setIsInitialFadeIn(false));
                });
                return;
            }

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
    }, [bgUrl, bgType, currentBg, displayBg?.url, handleBgLoadError, startCrossfade]);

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
        if (isLoadingBgs) return null;
        if (!isLoadingBgs && backgrounds.length === 0) return null;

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

        const showFloor = floorBg?.url && floorBg.url !== displayBg?.url;

        // Outermost div fades the entire background stack in on first load.
        // While isInitialFadeIn=true  → opacity:0, no transition (invisible instantly).
        // Once flipped to false       → transition kicks in, dissolves from 0→1
        // using ease-out so it feels like it's materialising from the white page.
        return (
            <div
                className="absolute inset-0 h-full w-full overflow-hidden bg-transparent"
                style={{
                    opacity: isInitialFadeIn ? 0 : 1,
                    transition: isInitialFadeIn
                        ? 'none'
                        : `opacity ${crossfadeMs}ms ease-out`,
                }}
            >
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
                            isTransferBg={hasTransferBg}
                            poolLength={backgrounds.length}
                            onError={handleBgLoadError}
                        />
                    </div>
                )}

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
                            isTransferBg={hasTransferBg}
                            poolLength={backgrounds.length}
                            onLoadedData={layer.isIncoming ? handleIncomingVideoReady : tryPlayBackgroundVideo}
                            onCanPlay={layer.isIncoming ? handleIncomingVideoReady : tryPlayBackgroundVideo}
                            onTimeUpdate={!layer.isIncoming && slot > 0 && !fadeToIncoming ? handleVideoTimeUpdate : undefined}
                            onEnded={!layer.isIncoming && !fadeToIncoming ? handleVideoEnded : undefined}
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
            {/* Safari: hide native media controls overlay (play/pause button etc.) */}
            <style>{`
                video.hide-safari-play-btn::-webkit-media-controls,
                video.hide-safari-play-btn::-webkit-media-controls-enclosure,
                video.hide-safari-play-btn::-webkit-media-controls-panel,
                video.hide-safari-play-btn::-webkit-media-controls-play-button,
                video.hide-safari-play-btn::-webkit-media-controls-overlay-play-button,
                video.hide-safari-play-btn::-webkit-media-controls-start-playback-button,
                video.hide-safari-play-btn::-webkit-media-controls-fullscreen-button,
                video.hide-safari-play-btn::-webkit-media-controls-timeline,
                video.hide-safari-play-btn::-webkit-media-controls-current-time-display,
                video.hide-safari-play-btn::-webkit-media-controls-time-remaining-display,
                video.hide-safari-play-btn::-webkit-media-controls-mute-button,
                video.hide-safari-play-btn::-webkit-media-controls-volume-slider {
                    display: none !important;
                    -webkit-appearance: none !important;
                    opacity: 0 !important;
                    visibility: hidden !important;
                    pointer-events: none !important;
                }
            `}</style>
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