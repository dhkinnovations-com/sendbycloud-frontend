/* eslint-disable */
import {
    useState,
    useEffect,
    useLayoutEffect,
    useRef,
    useCallback,
} from 'react';
import { useUpload } from '../context/UploadContext';
import {
    Link,
    useLocation
} from 'react-router-dom';
import {
    Menu,
    X,
    ChevronDown,
    LogOut,
    User,
    LayoutDashboard
} from 'lucide-react';
import { useSelector, useDispatch } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { baseApi } from '../../app/baseApi';
import { useLogoutMutation } from '../../features/auth/api/auth';
import { selectCurrentUser, logOut, selectSessionGenId } from '../../store/authSlice';
import { authDebugLog, maskEmail, snapshotFromAuthState } from '../../features/auth/utils/authDebug';
import { persistor } from '../../store/store';
import { allowGoogleOneTapAfterLogout } from '../../features/auth/utils/googleOneTapGate';
import {
    clearExternalAuthSessions,
    hasAuthStorageHint,
    hasValidAuthSession,
    readCachedProfileImageUrl,
    readCachedUserName,
    readPersistedAuthSlice,
} from '../../features/auth/utils/authSession';
import { clearLoggedInClient, markLoggedInClient } from '../../features/auth/utils/bootstrapAuthClient';
import logoDark from '../../assets/sbc-logo-dark1.svg';
import logoBright from '../../assets/sbc-logo-bright.svg';

const navItemsPublic = [
    { name: "Features", path: "/secure-file-sharing" },
    { name: "Solutions", path: "/solutions" },
    { name: "Blog", path: "/blog" },
    { name: "About", path: "/about" },
    { name: "Contact", path: "/contact" },
];

const navItemDashboard = { name: "Dashboard", path: "/my-account" };

const Navbar = ({ onMenuToggle }) => {
    const { isUploading, uploadProgress } = useUpload() || {};
    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const [isUserDropdownOpen, setIsUserDropdownOpen] = useState(false);
    const userMenuCloseTimerRef = useRef(null);
    const cachedAvatarOnMount =
        typeof window !== 'undefined' ? readCachedProfileImageUrl() : '';
    const [isImageLoaded, setIsImageLoaded] = useState(() => Boolean(cachedAvatarOnMount));
    const [imageError, setImageError] = useState(false);

    const openUserMenu = useCallback(() => {
        if (userMenuCloseTimerRef.current) {
            clearTimeout(userMenuCloseTimerRef.current);
            userMenuCloseTimerRef.current = null;
        }
        setIsUserDropdownOpen(true);
    }, []);

    const scheduleCloseUserMenu = useCallback(() => {
        if (typeof window !== 'undefined' && window.matchMedia('(hover: none)').matches) {
            return;
        }
        if (userMenuCloseTimerRef.current) {
            clearTimeout(userMenuCloseTimerRef.current);
        }
        userMenuCloseTimerRef.current = setTimeout(() => {
            setIsUserDropdownOpen(false);
            userMenuCloseTimerRef.current = null;
        }, 220);
    }, []);

    const closeUserMenu = useCallback(() => {
        if (userMenuCloseTimerRef.current) {
            clearTimeout(userMenuCloseTimerRef.current);
            userMenuCloseTimerRef.current = null;
        }
        setIsUserDropdownOpen(false);
    }, []);

    const toggleUserMenu = useCallback(() => {
        if (userMenuCloseTimerRef.current) {
            clearTimeout(userMenuCloseTimerRef.current);
            userMenuCloseTimerRef.current = null;
        }
        setIsMenuOpen(false);
        if (onMenuToggle) onMenuToggle(false);
        setIsUserDropdownOpen((prev) => !prev);
    }, [onMenuToggle]);

    useEffect(() => () => {
        if (userMenuCloseTimerRef.current) {
            clearTimeout(userMenuCloseTimerRef.current);
        }
    }, []);

    const location = useLocation();
    const dispatch = useDispatch();
    const [logoutMutation] = useLogoutMutation();
    const navigate = useNavigate();

    const currentUser = useSelector(selectCurrentUser);
    const token = useSelector((state) => state.auth.token);
    const isAuthenticated = useSelector((state) => state.auth.isAuthenticated);
    const sessionGenId = useSelector(selectSessionGenId);

    const tokenFromLocalStorageKey =
        typeof window !== 'undefined' ? window.localStorage.getItem('token') : null;
    const nameFromLocalStorageKey =
        typeof window !== 'undefined' ? window.localStorage.getItem('name') : null;

    const persistedAuth = readPersistedAuthSlice();
    const persistedUser = persistedAuth?.user;

    const authResolved = useSelector((state) => state._persist?.rehydrated === true);

    const hasSession = hasValidAuthSession({
        isAuthenticated,
        reduxToken: token,
        localToken: tokenFromLocalStorageKey,
        persistedAuth,
    });

    const storageHint = hasAuthStorageHint();

    const sessionActive = Boolean(storageHint || hasSession || isAuthenticated);
    const onAuthPage = [
        '/login',
        '/register',
        '/verify-email',
        '/forgot-password',
        '/reset-password',
    ].includes(location.pathname);

    /**
     * Guest chrome only after persist rehydrate confirms there is no session.
     * On auth pages, never show the avatar capsule unless Redux says authenticated —
     * leftover profileImage keys used to keep the ghost avatar after logout.
     */
    const showGuestAuth = Boolean(
        onAuthPage ? !isAuthenticated : (authResolved && !sessionActive),
    );
    const showUserCapsule = onAuthPage
        ? Boolean(isAuthenticated)
        : Boolean(sessionActive || !authResolved);
    const showMarketingNav = !showUserCapsule;

    useLayoutEffect(() => {
        document.getElementById('sbc-auth-boot-shim')?.remove();
        document.documentElement.dataset.sbcReactReady = '1';
    }, []);

    useEffect(() => {
        if (isAuthenticated && (storageHint || hasSession)) {
            markLoggedInClient();
        }
        if (!isAuthenticated && onAuthPage) {
            clearLoggedInClient();
        }
    }, [storageHint, hasSession, isAuthenticated, onAuthPage]);

    const getProfileImageUrl = () => {
        const cached = readCachedProfileImageUrl();
        // Live user first — cached avatar from a previous Google account caused mismatches.
        const candidates = [
            currentUser?.profilePicture,
            currentUser?.profileImage,
            currentUser?.avatar,
            currentUser?.photoURL,
            currentUser?.picture,
            currentUser?.image,
            currentUser?.imageUrl,
            currentUser?.user?.profilePicture,
            currentUser?.user?.profileImage,
            currentUser?.user?.avatar,
            currentUser?.user?.photoURL,
            currentUser?.user?.picture,
            currentUser?.user?.image,
            currentUser?.user?.imageUrl,
            persistedUser?.profilePicture,
            persistedUser?.profileImage,
            persistedUser?.avatar,
            persistedUser?.photoURL,
            persistedUser?.picture,
            persistedUser?.image,
            persistedUser?.imageUrl,
            cached,
            typeof window !== 'undefined' ? window.localStorage.getItem('profileImage') : null,
            typeof window !== 'undefined' ? window.localStorage.getItem('profilePicture') : null,
        ];

        return candidates.find((value) => typeof value === 'string' && value.trim()) || '';
    };

    const profileImageUrl = getProfileImageUrl();
    // Prefer live Redux user over localStorage — cached name was showing the
    // previous Google account while "Signed in as" showed a different email.
    const displayName =
        currentUser?.name ||
        currentUser?.user?.name ||
        persistedUser?.name ||
        nameFromLocalStorageKey ||
        readCachedUserName() ||
        'User';
    const signedInEmail =
        currentUser?.email ||
        currentUser?.user?.email ||
        persistedUser?.email ||
        '';

    useEffect(() => {
        authDebugLog('navbar.identity', {
            displayName,
            signedInEmailMasked: maskEmail(signedInEmail),
            userId: currentUser?._id || currentUser?.id || persistedUser?._id || persistedUser?.id || null,
            showUserCapsule,
            authResolved,
            redux: snapshotFromAuthState(
                { user: currentUser, token, isAuthenticated, sessionGenId },
                'navbar-redux',
            ),
        });
    }, [
        displayName,
        signedInEmail,
        currentUser,
        token,
        isAuthenticated,
        sessionGenId,
        showUserCapsule,
        authResolved,
        persistedUser,
    ]);

    const cachedProfileUrl = readCachedProfileImageUrl();
    const avatarFromCache = Boolean(
        profileImageUrl && cachedProfileUrl && profileImageUrl === cachedProfileUrl,
    );

    const cachedName = readCachedUserName();
    const nameReady = Boolean(cachedName || currentUser?.name || currentUser?.user?.name || persistedUser?.name);
    const showNameShimmer = showUserCapsule && !nameReady;
    const showAvatarShimmer =
        showUserCapsule &&
        (
            (Boolean(profileImageUrl) && !imageError && !avatarFromCache && !isImageLoaded) ||
            (!profileImageUrl && !nameReady)
        );

    useEffect(() => {
        if (!isAuthenticated || !profileImageUrl || typeof window === 'undefined') return;
        const currentStored = window.localStorage.getItem('profileImage');
        if (currentStored !== profileImageUrl) {
            window.localStorage.setItem('profileImage', profileImageUrl);
            window.localStorage.setItem('profilePicture', profileImageUrl);
        }
    }, [profileImageUrl, isAuthenticated]);

    useEffect(() => {
        if (!isUploading) {
            return undefined;
        }

        const originalFavicon = '/fevicon-white.png';
        let faviconLink = document.querySelector('link[rel="icon"]') || document.querySelector('link[rel*="icon"]');
        if (!faviconLink) {
            faviconLink = document.createElement('link');
            faviconLink.rel = 'icon';
            document.head.appendChild(faviconLink);
        }

        const roundedProgress = Math.round(uploadProgress || 0);
        document.title = `SendByCloud · ${roundedProgress}%`;
        if (faviconLink.getAttribute('href') !== originalFavicon) {
            faviconLink.href = originalFavicon;
        }

        return () => {
            if (faviconLink) {
                faviconLink.href = originalFavicon;
            }
        };
    }, [isUploading, uploadProgress]);

    const navItemsAuthenticated = [
        navItemDashboard,
        ...navItemsPublic.filter((item) => item.name !== 'Features' && item.name !== 'Solutions'),
    ];
    const navItems = showUserCapsule ? navItemsAuthenticated : navItemsPublic;

    useEffect(() => {
        setIsMenuOpen(false);
        setIsUserDropdownOpen(false);
        if (onMenuToggle) onMenuToggle(false);
    }, [location.pathname]);

    useLayoutEffect(() => {
        if (!profileImageUrl) {
            setIsImageLoaded(false);
            setImageError(false);
            return;
        }

        setImageError(false);
        const img = new Image();
        img.referrerPolicy = 'no-referrer';

        const markLoaded = () => setIsImageLoaded(true);
        const markError = () => {
            setImageError(true);
            setIsImageLoaded(false);
        };

        img.onload = markLoaded;
        img.onerror = markError;
        img.src = profileImageUrl;

        if (img.complete && img.naturalWidth > 0) {
            markLoaded();
        } else if (profileImageUrl === readCachedProfileImageUrl()) {
            markLoaded();
        } else {
            setIsImageLoaded(false);
        }
    }, [profileImageUrl]);

    const handleToggle = () => {
        closeUserMenu();
        const newState = !isMenuOpen;
        setIsMenuOpen(newState);
        if (onMenuToggle) onMenuToggle(newState);
    };

    const handleLogout = async () => {
        // SEC-15: Revoke the session on the backend before clearing local state.
        // Always clears local credentials regardless of backend success/failure.
        // Bounded 5-second timeout so a slow network doesn't block the logout UI.
        try {
            await Promise.race([
                logoutMutation().unwrap(),
                new Promise((_, reject) => setTimeout(() => reject(new Error("timeout")), 5000)),
            ]);
        } catch {
            // Backend revocation failed or timed out — still clear local session.
        }
        try {
            allowGoogleOneTapAfterLogout();
            await clearExternalAuthSessions();
            dispatch(logOut());
            dispatch(baseApi.util.resetApiState());

            const termsAgreed = window.localStorage.getItem('sbc_agreed_to_terms');
            const cookieConsent = window.localStorage.getItem('sbc_cookie_consent');

            clearLoggedInClient();

            if (persistor) {
                await persistor.purge();
            }

            window.localStorage.clear();
            window.sessionStorage.clear();

            // Restore preserved keys
            if (termsAgreed) window.localStorage.setItem('sbc_agreed_to_terms', termsAgreed);
            if (cookieConsent) window.localStorage.setItem('sbc_cookie_consent', cookieConsent);

            // Purge can race with persist writes — wipe auth keys again.
            clearLoggedInClient();
            window.localStorage.removeItem('persist:root');
            window.localStorage.removeItem('root');
        } catch (error) {
            console.error("Logout storage clearing error:", error);
        }

        setIsImageLoaded(false);
        setImageError(false);
        navigate('/login');
    };

    const isActive = (path) => {
        if (path === '/' && location.pathname !== '/') return false;
        if (path === '/solutions') {
            return (
                location.pathname === '/solutions' ||
                location.pathname.startsWith('/file-sharing-for-')
            );
        }
        return location.pathname === path || location.pathname.startsWith(path + '/');
    };

    const pathSegments = location.pathname.split('/').filter(Boolean);
    const firstSegment = pathSegments[0] || '';

    const isHomePage = location.pathname === '/';
    const isTransferDownloadPage = location.pathname.startsWith('/transfer/');
    const isShortIdDownloadPage =
        pathSegments.length === 1 &&
        !['login', 'register', 'my-account', 'about', 'terms', 'contact', 'blog', 'solutions'].includes(firstSegment);

    const isLoginPage = location.pathname === '/login';
    const isRegisterPage = location.pathname === '/register';
    const isAuthPage = isLoginPage || isRegisterPage;
    const isTransparentNavbar = isAuthPage || isHomePage || isTransferDownloadPage || isShortIdDownloadPage;
    const mobileCornerAuth = isLoginPage
        ? { to: '/register', label: 'Sign up' }
        : { to: '/login', label: 'Sign in' };

    /** Nav + auth capsule tracks — light surface in light mode, dark capsule in dark mode */
    const pillTrack =
        'flex items-center h-11 shrink-0 rounded-full px-1.5 ' +
        'bg-white border border-gray-200/90 shadow-[0_4px_20px_rgba(15,23,42,0.08)] ' +
        'dark:bg-[#131316] dark:border-white/[0.08] dark:shadow-[0_4px_24px_rgba(0,0,0,0.35)]';

    const navLinkClass = (path) =>
        `flex items-center h-9 px-4 lg:px-[1.35rem] rounded-full text-[13px] lg:text-[14px] font-bold whitespace-nowrap transition-all duration-200 ${isActive(path)
            ? 'text-white bg-[var(--sbc-primary-600)]'
            : 'text-zinc-800 hover:text-zinc-900 hover:bg-zinc-100 dark:text-white/90 dark:hover:text-white dark:hover:bg-white/10'
        }`;

    const authPillClass = (path, { ctaWhenIdle = false } = {}) => {
        const selected =
            isActive(path) || (ctaWhenIdle && !isLoginPage && !isRegisterPage && path === '/register');
        return `flex items-center h-9 px-4 lg:px-5 rounded-full text-[13px] lg:text-[14px] font-bold whitespace-nowrap transition-all duration-200 ${selected
            ? 'text-white bg-[var(--sbc-primary-600)] hover:bg-[var(--sbc-primary-700)]'
            : 'text-zinc-800 hover:text-zinc-900 hover:bg-zinc-100 dark:text-white/90 dark:hover:text-white dark:hover:bg-white/10'
            }`;
    };

    const userCapsuleClass =
        'flex cursor-pointer items-center min-h-12 h-12 md:gap-2 md:h-11 md:rounded-full md:px-2.5 group bg-transparent border-0 p-0 ' +
        'md:border md:border-gray-200/90 md:bg-white md:shadow-[0_4px_20px_rgba(15,23,42,0.08)] ' +
        'dark:md:border-white/[0.08] dark:md:bg-[#131316] dark:md:shadow-[0_4px_24px_rgba(0,0,0,0.35)]';

    return (
        <nav className={`global-navbar fixed top-0 left-0 right-0 z-50 h-14 px-4 md:h-auto md:px-8 md:py-2.5 transition-all duration-300 ${isTransparentNavbar
            ? 'bg-white dark:bg-zinc-950 border-b border-gray-100 dark:border-zinc-900 md:bg-transparent md:border-none md:dark:bg-transparent md:dark:border-transparent'
            : 'bg-white dark:bg-zinc-950 border-b border-gray-100 dark:border-zinc-900'
            }`}>
            <div className="flex h-14 w-full items-center justify-between gap-3 relative md:h-auto md:min-h-0 md:gap-4">
                {/* Mobile + tablet: hamburger + compact left dropdown */}
                <div className={`relative flex shrink-0 md:hidden ${isMenuOpen ? 'z-[200]' : 'z-[100]'}`}>
                    <button
                        type="button"
                        onClick={handleToggle}
                        className="flex items-center justify-center min-w-12 min-h-12 w-12 h-12 transition-transform active:scale-90"
                        aria-label="Toggle menu"
                        aria-expanded={isMenuOpen}
                    >
                        {isMenuOpen ? (
                            <X className="w-5 h-5 text-black/70 dark:text-white/70" />
                        ) : (
                            <Menu className="w-5 h-5 text-black/70 dark:text-white/70" />
                        )}
                    </button>

                    {isMenuOpen && (
                            <div
                                className="fixed left-4 top-[calc(3.5rem+8px)] z-[200] w-[min(17rem,calc(100vw-2rem))] overflow-hidden rounded-[20px] border border-gray-100 bg-white shadow-[0_16px_40px_rgba(0,0,0,0.18)] dark:border-zinc-800 dark:bg-zinc-900 md:absolute md:left-0 md:top-[calc(100%+8px)] md:z-[110]"
                            >
                                <div className="flex flex-col py-2">
                                    {navItems.map((item, index) => (
                                        <div key={item.path} className="flex flex-col">
                                            <Link
                                                to={item.path}
                                                onClick={handleToggle}
                                                className={`flex items-center px-5 py-3.5 transition-colors ${isActive(item.path)
                                                    ? 'bg-gray-100/90 text-[#2e3d8e] dark:bg-white/10 dark:text-blue-400'
                                                    : 'text-zinc-800 hover:bg-gray-50 dark:text-zinc-200 dark:hover:bg-white/5'
                                                    }`}
                                            >
                                                <span className="text-[15px] font-semibold tracking-tight">
                                                    {item.name}
                                                </span>
                                            </Link>
                                            {index < navItems.length - 1 && (
                                                <div className="mx-5 h-px bg-gray-100/90 dark:bg-zinc-800/80" />
                                            )}
                                        </div>
                                    ))}
                                    {showGuestAuth ? (
                                        <>
                                            <div className="mx-5 h-px bg-gray-100/90 dark:bg-zinc-800/80" />
                                            <Link
                                                to="/login"
                                                onClick={handleToggle}
                                                className={`flex items-center px-5 py-3.5 transition-colors hover:bg-gray-50 dark:hover:bg-white/5 ${isActive('/login') ? 'text-[#2e3d8e] dark:text-blue-400' : 'text-zinc-800 dark:text-zinc-200'
                                                    }`}
                                            >
                                                <span className="text-[15px] font-semibold tracking-tight">Sign in</span>
                                            </Link>
                                            <Link
                                                to="/register"
                                                onClick={handleToggle}
                                                className={`flex items-center px-5 py-3.5 transition-colors hover:bg-gray-50 dark:hover:bg-white/5 ${isActive('/register') ? 'text-[#2e3d8e] dark:text-blue-400' : 'text-zinc-800 dark:text-zinc-200'
                                                    }`}
                                            >
                                                <span className="text-[15px] font-semibold tracking-tight">Sign up</span>
                                            </Link>
                                        </>
                                    ) : showUserCapsule ? (
                                        <>
                                            <div className="mx-5 h-px bg-gray-100/90 dark:bg-zinc-800/80" />
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    handleToggle();
                                                    handleLogout();
                                                }}
                                                className="flex w-full items-center justify-between px-5 py-3.5 text-red-600 transition-colors hover:bg-gray-50 dark:hover:bg-white/5"
                                            >
                                                <span className="text-[15px] font-semibold tracking-tight">Log out</span>
                                                <LogOut className="h-4 w-4" />
                                            </button>
                                        </>
                                    ) : null}
                                </div>
                            </div>
                    )}
                </div>

                <Link
                    to="/"
                    style={{ transition: 'transform 1.5s ease-in-out' }}
                    className="flex shrink-0 items-center justify-center min-h-12 min-w-[104px] hover:scale-[1.02] active:scale-95 z-10 absolute left-1/2 -translate-x-1/2 md:static md:translate-x-0 md:h-12 logo-shadow-dynamic"
                >
                    <img src={logoBright} alt="SendByCloud" className="h-[28px] w-auto object-contain transition-all dark:hidden" title="SendByCloud" width="104" height="28" />
                    <img src={logoDark} alt="SendByCloud" className="h-[28px] w-auto object-contain transition-all hidden dark:block" title="SendByCloud" width="104" height="28" />
                </Link>

                {/* Desktop pills + mobile auth */}
                <div className="flex items-center gap-2 lg:gap-3 md:ml-auto">
                    {showMarketingNav ? (
                        <div className={`hidden md:flex sbc-nav-marketing-pill ${pillTrack}`}>
                            {navItemsPublic.map((item) => (
                                <Link key={item.path} to={item.path} className={navLinkClass(item.path)}>
                                    {item.name}
                                </Link>
                            ))}
                        </div>
                    ) : showUserCapsule ? (
                        <div className={`hidden md:flex sbc-nav-authenticated-pill ${pillTrack}`}>
                            {navItemsAuthenticated.map((item) => (
                                <Link key={item.path} to={item.path} className={navLinkClass(item.path)}>
                                    {item.name}
                                </Link>
                            ))}
                        </div>
                    ) : null}

                    {showGuestAuth ? (
                        <>
                            <Link
                                to={mobileCornerAuth.to}
                                className="flex md:hidden min-h-12 h-12 min-w-[64px] items-center justify-center px-2 text-[15px] font-bold leading-none text-zinc-900 dark:text-zinc-100 hover:opacity-70 transition-opacity"
                            >
                                {mobileCornerAuth.label}
                            </Link>

                            <div className={`sbc-nav-guest hidden md:flex ${pillTrack} gap-0.5`}>
                                <Link to="/login" className={authPillClass('/login')}>
                                    Sign in
                                </Link>
                                <Link
                                    to="/register"
                                    className={`${authPillClass('/register', { ctaWhenIdle: true })} lg:px-[1.35rem]`}
                                >
                                    Sign up
                                </Link>
                            </div>
                        </>
                    ) : showUserCapsule ? (
                        <div
                            className={`sbc-nav-user relative flex items-center min-h-12 ${isUserDropdownOpen ? 'z-[200]' : 'z-[100]'}`}
                            onMouseEnter={openUserMenu}
                            onMouseLeave={scheduleCloseUserMenu}
                        >
                            <button
                                type="button"
                                aria-label="Account menu"
                                aria-expanded={isUserDropdownOpen}
                                onClick={toggleUserMenu}
                                className={userCapsuleClass}
                            >
                                <div
                                    className="flex h-11 w-11 md:h-9 md:w-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-gray-100 text-white shadow-sm relative dark:bg-zinc-800"
                                    style={{
                                        background: !profileImageUrl ? 'linear-gradient(to bottom right, #2C50CC, #4F70FF)' : undefined
                                    }}
                                >
                                    {showAvatarShimmer ? (
                                        <div className="absolute inset-0 bg-white/15 animate-pulse z-20" />
                                    ) : profileImageUrl && !imageError ? (
                                        <>
                                            <img
                                                key={profileImageUrl}
                                                src={profileImageUrl}
                                                alt={displayName}
                                                referrerPolicy="no-referrer"
                                                loading="eager"
                                                decoding="async"
                                                fetchPriority="high"
                                                className={`w-full h-full object-cover relative z-10 ${avatarFromCache || isImageLoaded ? 'opacity-100' : 'opacity-0'}`}
                                                onLoad={() => setIsImageLoaded(true)}
                                                onError={() => {
                                                    setImageError(true);
                                                    setIsImageLoaded(false);
                                                }}
                                            />
                                        </>
                                    ) : (
                                        <span className="text-[14px] font-black uppercase leading-none tracking-tighter relative z-10 md:text-[16px]">
                                            {nameReady ? displayName?.charAt(0) || 'U' : ''}
                                        </span>
                                    )}
                                </div>
                                {showNameShimmer ? (
                                    <span className="hidden md:block h-3.5 w-[5.5rem] lg:w-[6.25rem] max-w-[120px] rounded-full bg-zinc-200/80 dark:bg-white/10 animate-pulse" />
                                ) : (
                                    <span className="hidden md:block text-[12px] lg:text-[14px] font-bold leading-none text-zinc-800 dark:text-white/90 max-w-[100px] lg:max-w-[120px] truncate whitespace-nowrap">
                                        {displayName}
                                    </span>
                                )}
                                <ChevronDown className={`hidden md:block w-3.5 h-3.5 text-zinc-500 dark:text-gray-400 transition-transform duration-500 ease-out ${isUserDropdownOpen ? 'rotate-180' : ''}`} />
                            </button>

                            {isUserDropdownOpen && (
                                    <div
                                        className="fixed right-4 top-[calc(3.5rem+8px)] z-[200] w-[min(14rem,calc(100vw-2rem))] md:absolute md:right-0 md:top-full md:w-56 md:pt-2 md:z-[120]"
                                        onMouseEnter={openUserMenu}
                                        onMouseLeave={scheduleCloseUserMenu}
                                    >
                                        <div className="bg-white dark:bg-zinc-900 rounded-2xl shadow-2xl border border-gray-100 dark:border-zinc-800 overflow-hidden transition-[opacity,transform] duration-200 ease-out">
                                        <div className="p-4 border-b border-gray-50 dark:border-zinc-800">
                                            <p className="text-[11px] font-black text-gray-400 uppercase tracking-widest mb-1">Signed in as</p>
                                            <p className="text-[14px] font-bold text-gray-900 dark:text-white truncate">
                                                {signedInEmail || displayName}
                                            </p>
                                        </div>
                                        <div className="p-1.5">
                                            <Link
                                                to="/my-account"
                                                onClick={closeUserMenu}
                                                className="w-full flex items-center justify-between px-3 py-2.5 mb-1 rounded-xl text-[14px] font-bold text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-zinc-800 transition-colors group"
                                            >
                                                <span>Dashboard</span>
                                                <LayoutDashboard className="w-4 h-4 text-gray-400 group-hover:text-[#2e3d8e] dark:group-hover:text-blue-400 transition-colors" />
                                            </Link>
                                            <Link
                                                to="/my-account/settings"
                                                onClick={closeUserMenu}
                                                className="w-full flex items-center justify-between px-3 py-2.5 mb-1 rounded-xl text-[14px] font-bold text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-zinc-800 transition-colors group"
                                            >
                                                <span>My Profile</span>
                                                <User className="w-4 h-4 text-gray-400 group-hover:text-[#2e3d8e] dark:group-hover:text-blue-400 transition-colors" />
                                            </Link>
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    closeUserMenu();
                                                    handleLogout();
                                                }}
                                                className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-[14px] font-bold text-red-600 hover:bg-red-50 dark:hover:bg-red-500/10 transition-colors group"
                                            >
                                                <span>Sign out</span>
                                                <LogOut className="w-4 h-4 text-red-400 group-hover:translate-x-0.5 transition-transform" />
                                            </button>
                                        </div>
                                        </div>
                                    </div>
                            )}
                        </div>
                    ) : null}
                </div>
            </div>

            {(isMenuOpen || isUserDropdownOpen) && (
                    <div
                        className="fixed inset-0 top-14 z-[150] bg-black/25 md:hidden"
                        onClick={() => {
                            if (isMenuOpen) handleToggle();
                            if (isUserDropdownOpen) closeUserMenu();
                        }}
                        aria-hidden
                    />
            )}
        </nav>
    );
};

export default Navbar;