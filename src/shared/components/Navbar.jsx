/* eslint-disable */
import {
    useState,
    useEffect,
    useLayoutEffect,
    useRef,
    useCallback,
    useMemo,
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
import { selectCurrentUser, logOut } from '../../store/authSlice';
import { persistor } from '../../store/store';
import {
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
    { name: "Solutions", path: "/file-sharing-for-video-editors" },
    { name: "Blog", path: "/blog" },
    { name: "About", path: "/about" },
    { name: "Contact", path: "/contact" },
];

const navItemDashboard = { name: "Dashboard", path: "/my-account" };

/** Same footprint as the logged-in account pill (avatar + name + chevron). */
const UserNavSlotShimmer = ({ pillTrackClass = '' }) => (
    <div
        className={`flex items-center min-h-12 h-12 md:gap-2 md:h-11 md:rounded-full md:border md:border-white/[0.08] md:bg-[#131316] md:px-2.5 md:shadow-[0_4px_24px_rgba(0,0,0,0.35)] shrink-0 ${pillTrackClass}`}
        aria-busy="true"
        aria-label="Loading account"
    >
        <div className="h-11 w-11 md:h-9 md:w-9 shrink-0 rounded-full bg-white/10 dark:bg-white/10 animate-pulse" />
        <div className="hidden md:block h-3.5 w-[5.5rem] lg:w-[6.25rem] max-w-[120px] rounded-full bg-white/10 animate-pulse" />
        <div className="hidden md:block h-3.5 w-3.5 shrink-0 rounded bg-white/10 animate-pulse" />
    </div>
);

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
    const navigate = useNavigate();

    const currentUser = useSelector(selectCurrentUser);
    const token = useSelector((state) => state.auth.token);
    const isAuthenticated = useSelector((state) => state.auth.isAuthenticated);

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
    const showAsLoggedIn = hasSession || storageHint;

    /** Guest Sign in/up only after redux-persist rehydrate confirms logged-out. */
    const [guestAuthAllowed, setGuestAuthAllowed] = useState(false);

    useEffect(() => {
        if (!authResolved) return;
        setGuestAuthAllowed(!showAsLoggedIn);
    }, [authResolved, showAsLoggedIn]);

    const authSlot = useMemo(() => {
        if (showAsLoggedIn) return 'user';
        if (!guestAuthAllowed) return 'loading';
        return 'guest';
    }, [showAsLoggedIn, guestAuthAllowed]);

    useEffect(() => {
        if (showAsLoggedIn) {
            markLoggedInClient();
        }
        document.documentElement.dataset.sbcReactReady = '1';
        const bootShim = document.getElementById('sbc-auth-boot-shim');
        if (bootShim) bootShim.remove();
    }, [showAsLoggedIn]);

    const getProfileImageUrl = () => {
        const cached = readCachedProfileImageUrl();
        const candidates = [
            cached,
            typeof window !== 'undefined' ? window.localStorage.getItem('profileImage') : null,
            typeof window !== 'undefined' ? window.localStorage.getItem('profilePicture') : null,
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
        ];

        return candidates.find((value) => typeof value === 'string' && value.trim()) || '';
    };

    const profileImageUrl = getProfileImageUrl();
    const displayName =
        readCachedUserName() ||
        nameFromLocalStorageKey ||
        currentUser?.name ||
        currentUser?.user?.name ||
        persistedUser?.name ||
        'User';

    const cachedProfileUrl = readCachedProfileImageUrl();
    const avatarFromCache = Boolean(
        profileImageUrl && cachedProfileUrl && profileImageUrl === cachedProfileUrl,
    );

    const cachedName = readCachedUserName();
    const nameReady = Boolean(cachedName || currentUser?.name || currentUser?.user?.name || persistedUser?.name);
    const showNameShimmer = showAsLoggedIn && !nameReady;
    const showAvatarShimmer =
        showAsLoggedIn &&
        (
            (Boolean(profileImageUrl) && !imageError && !avatarFromCache && !isImageLoaded) ||
            (!profileImageUrl && !nameReady)
        );

    useEffect(() => {
        if (profileImageUrl && typeof window !== 'undefined') {
            const currentStored = window.localStorage.getItem('profileImage');
            if (currentStored !== profileImageUrl) {
                window.localStorage.setItem('profileImage', profileImageUrl);
                window.localStorage.setItem('profilePicture', profileImageUrl);
            }
        }
    }, [profileImageUrl]);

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

    const navItems = showAsLoggedIn
        ? [navItemDashboard, ...navItemsPublic.filter(item => item.name !== 'Features' && item.name !== 'Solutions')]
        : navItemsPublic;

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
        try {
            dispatch(logOut());
            dispatch(baseApi.util.resetApiState());
            
            const termsAgreed = window.localStorage.getItem('sbc_agreed_to_terms');
            const cookieConsent = window.localStorage.getItem('sbc_cookie_consent');
            
            window.localStorage.clear();
            window.sessionStorage.clear();
            
            const keys = Object.keys(localStorage);
            for (const key of keys) {
                localStorage.removeItem(key);
            }

            // Restore preserved keys
            if (termsAgreed) window.localStorage.setItem('sbc_agreed_to_terms', termsAgreed);
            if (cookieConsent) window.localStorage.setItem('sbc_cookie_consent', cookieConsent);

            clearLoggedInClient();

            if (persistor) {
                persistor.purge();
            }
        } catch (error) {
            console.error("Logout storage clearing error:", error);
        }

        navigate('/login');
    };

    const isActive = (path) => {
        if (path === '/' && location.pathname !== '/') return false;
        return location.pathname === path || location.pathname.startsWith(path + '/');
    };

    const pathSegments = location.pathname.split('/').filter(Boolean);
    const firstSegment = pathSegments[0] || '';

    const isHomePage = location.pathname === '/';
    const isTransferDownloadPage = location.pathname.startsWith('/transfer/');
    const isShortIdDownloadPage =
        pathSegments.length === 1 &&
        !['login', 'register', 'my-account', 'about', 'terms', 'contact', 'blog'].includes(firstSegment);

    const isLoginPage = location.pathname === '/login';
    const isRegisterPage = location.pathname === '/register';
    const isAuthPage = isLoginPage || isRegisterPage;
    const isTransparentNavbar = isAuthPage || isHomePage || isTransferDownloadPage || isShortIdDownloadPage;
    const mobileCornerAuth = isLoginPage
        ? { to: '/register', label: 'Sign up' }
        : { to: '/login', label: 'Sign in' };

    /** Dark capsule tracks (reference: split nav + auth pills) */
    const pillTrack =
        'flex items-center h-11 shrink-0 rounded-full bg-[#131316] px-1.5 border border-white/[0.08] shadow-[0_4px_24px_rgba(0,0,0,0.35)]';

    const navLinkClass = (path) =>
        `flex items-center h-9 px-4 lg:px-[1.35rem] rounded-full text-[13px] lg:text-[14px] font-bold whitespace-nowrap transition-all duration-200 ${isActive(path)
            ? 'text-white bg-[var(--sbc-primary-600)]'
            : 'text-white/90 hover:text-white hover:bg-white/10'
        }`;

    const authPillClass = (path, { ctaWhenIdle = false } = {}) => {
        const selected =
            isActive(path) || (ctaWhenIdle && !isLoginPage && !isRegisterPage && path === '/register');
        return `flex items-center h-9 px-4 lg:px-5 rounded-full text-[13px] lg:text-[14px] font-bold whitespace-nowrap transition-all duration-200 ${selected
            ? 'text-white bg-[var(--sbc-primary-600)] hover:bg-[var(--sbc-primary-700)]'
            : 'text-white/90 hover:text-white hover:bg-white/10'
            }`;
    };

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
                                    {authSlot === 'guest' ? (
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
                                    ) : showAsLoggedIn ? (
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
                    <div className={`hidden md:flex ${pillTrack}`}>
                        {navItems.map((item) => (
                            <Link key={item.path} to={item.path} className={navLinkClass(item.path)}>
                                {item.name}
                            </Link>
                        ))}
                    </div>

                    {authSlot === 'loading' ? (
                        <UserNavSlotShimmer />
                    ) : authSlot === 'guest' ? (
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
                    ) : (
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
                                className={`flex cursor-pointer items-center min-h-12 h-12 md:gap-2 md:h-11 md:rounded-full md:border md:border-white/[0.08] md:bg-[#131316] md:px-2.5 md:shadow-[0_4px_24px_rgba(0,0,0,0.35)] group bg-transparent border-0 p-0`}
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
                                    <span className="hidden md:block h-3.5 w-[5.5rem] lg:w-[6.25rem] max-w-[120px] rounded-full bg-white/10 animate-pulse" />
                                ) : (
                                    <span className="hidden md:block text-[12px] lg:text-[14px] font-bold leading-none text-white/90 max-w-[100px] lg:max-w-[120px] truncate whitespace-nowrap">
                                        {displayName}
                                    </span>
                                )}
                                <ChevronDown className={`hidden md:block w-3.5 h-3.5 text-gray-400 transition-transform duration-500 ease-out ${isUserDropdownOpen ? 'rotate-180' : ''}`} />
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
                                                {currentUser?.email || displayName}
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
                    )}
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