/* eslint-disable */
import {
    useState,
    useEffect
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
import {
    motion,
    AnimatePresence
} from 'framer-motion';
import { useSelector, useDispatch } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { baseApi } from '../../app/baseApi';
import { selectCurrentUser, logOut } from '../../store/authSlice';
import { persistor } from '../../store/store';
import { useAuthLogoutMutation } from '../../features/auth/api/auth';
import { getBlogSeoForPathname } from '../../features/info/pages/blog/blogMetadata';
import logoDark from '../../assets/sbc-logo-dark1.svg';
import logoBright from '../../assets/sbc-logo-bright.svg';

const navItemsPublic = [
    { name: "Pricing", path: "/pricing" },
    { name: "Features", path: "/secure-file-sharing" },
    { name: "Solutions", path: "/file-sharing-for-video-editors" },
    { name: "Blog", path: "/blog" },
    { name: "About", path: "/about" },
    { name: "Contact", path: "/contact" },
];

const navItemDashboard = { name: "Dashboard", path: "/my-account" };

const Navbar = ({ onMenuToggle }) => {
    const { isUploading, uploadProgress } = useUpload() || {};
    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const [isUserDropdownOpen, setIsUserDropdownOpen] = useState(false);
    const [isImageLoaded, setIsImageLoaded] = useState(false);
    const [imageError, setImageError] = useState(false);

    const location = useLocation();
    const dispatch = useDispatch();
    const navigate = useNavigate();

    const currentUser = useSelector(selectCurrentUser);

    const getProfileImageUrl = () => {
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
            persistedAuth?.profilePicture,
            persistedAuth?.profileImage,
            persistedAuth?.avatar,
            persistedAuth?.photoURL,
            persistedAuth?.picture,
            persistedAuth?.image,
            persistedAuth?.imageUrl,
            typeof window !== 'undefined' ? window.localStorage.getItem('profileImage') : null,
            typeof window !== 'undefined' ? window.localStorage.getItem('profilePicture') : null,
        ];

        return candidates.find((value) => typeof value === 'string' && value.trim()) || '';
    };

    const tokenFromLocalStorageKey =
        typeof window !== 'undefined' ? window.localStorage.getItem('token') : null;
    const nameFromLocalStorageKey =
        typeof window !== 'undefined' ? window.localStorage.getItem('name') : null;

    const getPersistedAuthState = () => {
        const candidateKeys = ['persist:root', 'root'];
        for (const key of candidateKeys) {
            const raw = typeof window !== 'undefined' ? window.localStorage.getItem(key) : null;
            if (!raw) continue;
            try {
                const parsed = JSON.parse(raw);
                const authState = parsed?.auth ?? parsed;
                if (authState && typeof authState === 'object') return authState;
            } catch {
            }
        }
        return null;
    };

    const token = useSelector((state) => state.auth.token);
    const isAuthenticated = useSelector((state) => state.auth.isAuthenticated);
    const persistedAuth = getPersistedAuthState();
    const hasTokenInLocalStorage = isAuthenticated;
    const profileImageUrl = getProfileImageUrl();
    const displayName = nameFromLocalStorageKey || currentUser?.name || currentUser?.user?.name || 'User';

    useEffect(() => {
        if (profileImageUrl && typeof window !== 'undefined') {
            const currentStored = window.localStorage.getItem('profileImage');
            if (currentStored !== profileImageUrl) {
                window.localStorage.setItem('profileImage', profileImageUrl);
            }
        }
    }, [profileImageUrl]);

    useEffect(() => {
        const blogSeo = getBlogSeoForPathname(location.pathname);
        if (blogSeo) {
            return undefined;
        }

        const originalTitle = 'SendByCloud';
        const originalFavicon = '/fevicon-white.png';

        let faviconLink = document.querySelector('link[rel="icon"]') || document.querySelector('link[rel*="icon"]');
        if (!faviconLink) {
            faviconLink = document.createElement('link');
            faviconLink.rel = 'icon';
            document.head.appendChild(faviconLink);
        }

        if (isUploading) {
            const roundedProgress = Math.round(uploadProgress || 0);
            document.title = `SendByCloud · ${roundedProgress}%`;
            if (faviconLink.getAttribute('href') !== originalFavicon) {
                faviconLink.href = originalFavicon;
            }
        } else {
            document.title = originalTitle;
            if (faviconLink.getAttribute('href') !== originalFavicon) {
                faviconLink.href = originalFavicon;
            }
        }

        return () => {
            document.title = originalTitle;
            if (faviconLink) {
                faviconLink.href = originalFavicon;
            }
        };
    }, [isUploading, uploadProgress, location.pathname]);

    const navItems = hasTokenInLocalStorage 
        ? [navItemDashboard, ...navItemsPublic.filter(item => item.name !== 'Features' && item.name !== 'Solutions')] 
        : navItemsPublic;

    useEffect(() => {
        setIsMenuOpen(false);
        setIsUserDropdownOpen(false);
        if (onMenuToggle) onMenuToggle(false);
    }, [location.pathname]);

    useEffect(() => {
        setIsImageLoaded(false);
        setImageError(false);
    }, [profileImageUrl]);

    const handleToggle = () => {
        const newState = !isMenuOpen;
        setIsMenuOpen(newState);
        if (onMenuToggle) onMenuToggle(newState);
    };

    const [authLogout] = useAuthLogoutMutation();

    const handleLogout = async () => {
        try {
            try {
                await authLogout().unwrap();
            } catch {
                /* still clear local state */
            }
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

            if (persistor) {
                persistor.purge();
            }
            window.sessionStorage.removeItem('sbc_sso_cookie_synced');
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

    return (
        <nav className={`global-navbar fixed top-0 left-0 right-0 z-50 h-12 px-4 md:h-auto md:px-8 md:py-2.5 transition-all duration-300 ${isTransparentNavbar
            ? 'bg-white dark:bg-zinc-950 border-b border-gray-100 dark:border-zinc-900 md:bg-transparent md:border-none md:dark:bg-transparent md:dark:border-transparent'
            : 'bg-white dark:bg-zinc-950 border-b border-gray-100 dark:border-zinc-900'
            }`}>
            <div className="flex h-12 w-full items-center justify-between relative md:h-auto">
                {/* Mobile + tablet: hamburger + compact left dropdown */}
                <div className="relative z-[100] flex shrink-0 md:hidden">
                    <button
                        onClick={handleToggle}
                        className="flex items-center justify-center w-9 h-9 transition-transform active:scale-90"
                        aria-label="Toggle menu"
                        aria-expanded={isMenuOpen}
                    >
                        {isMenuOpen ? (
                            <X className="w-5 h-5 text-black/70 dark:text-white/70" />
                        ) : (
                            <Menu className="w-5 h-5 text-black/70 dark:text-white/70" />
                        )}
                    </button>

                    <AnimatePresence>
                        {isMenuOpen && (
                            <motion.div
                                initial={{ opacity: 0, scale: 0.96, y: -6 }}
                                animate={{ opacity: 1, scale: 1, y: 0 }}
                                exit={{ opacity: 0, scale: 0.96, y: -6 }}
                                transition={{ duration: 0.2, ease: 'easeOut' }}
                                className="absolute left-0 top-[calc(100%+8px)] z-[110] w-[min(17rem,calc(100vw-2rem))] overflow-hidden rounded-[20px] border border-gray-100 bg-white shadow-[0_16px_40px_rgba(0,0,0,0.18)] dark:border-zinc-800 dark:bg-zinc-900"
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
                                    {!hasTokenInLocalStorage ? (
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
                                    ) : (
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
                                    )}
                                </div>
                            </motion.div>
                        )}
                    </AnimatePresence>
                </div>

                <Link
                    to="/"
                    style={{ transition: 'transform 1.5s ease-in-out' }}
                    className="flex shrink-0 items-center justify-center hover:scale-[1.02] active:scale-95 z-10 absolute left-1/2 -translate-x-1/2 md:static md:translate-x-0 md:h-12 logo-shadow-dynamic"
                >
                    <img src={logoBright} alt="Logo" className="h-[28px] w-auto object-contain transition-all dark:hidden" title="SendByCloud" />
                    <img src={logoDark} alt="Logo" className="h-[28px] w-auto object-contain transition-all hidden dark:block" title="SendByCloud" />
                </Link>

                {/* Right Side Actions */}
                <div className="flex items-center gap-2 lg:gap-4">
                    {/* Desktop nav (md+ only — mobile uses hamburger) */}
                    <div className="hidden md:flex items-center h-12 bg-white dark:bg-zinc-900 rounded-full shadow-[0_8px_32px_rgba(0,0,0,0.08)] px-1.5 md:px-2 border border-gray-100 dark:border-zinc-800">
                        {navItems.map((item) => (
                            <Link
                                key={item.path}
                                to={item.path}
                                className={`flex items-center h-9 px-3 lg:px-5.5 rounded-full text-[12px] lg:text-[14px] font-bold whitespace-nowrap transition-all duration-200 ${isActive(item.path)
                                    ? 'text-white bg-[var(--sbc-primary-600)] shadow-sm'
                                    : 'text-[#334155] dark:text-gray-300 hover:text-[#2e3d8e] dark:hover:text-white hover:bg-gray-50/50 dark:hover:bg-white/5'
                                    }`}
                            >
                                {item.name}
                            </Link>
                        ))}
                    </div>

                    {!hasTokenInLocalStorage ? (
                        <>
                            <Link
                                to={mobileCornerAuth.to}
                                className="flex md:hidden h-12 items-center text-[15px] font-bold leading-none text-zinc-900 dark:text-zinc-100 hover:opacity-70 transition-opacity"
                            >
                                {mobileCornerAuth.label}
                            </Link>

                            <div className="hidden md:flex items-center h-12 bg-white dark:bg-zinc-900 rounded-full shadow-[0_8px_32px_rgba(0,0,0,0.08)] px-1.5 border border-gray-100 dark:border-zinc-800 gap-1">
                                <Link
                                    to="/login"
                                    className={`flex items-center h-9 px-3 lg:px-5.5 rounded-full text-[12px] lg:text-[14px] font-bold whitespace-nowrap transition-all duration-200 ${isActive('/login')
                                        ? 'text-white bg-[var(--sbc-primary-600)] shadow-md'
                                        : 'text-[#1e2a6a] dark:text-gray-300 hover:text-[#2e3d8e] dark:hover:text-white hover:bg-gray-50/50 dark:hover:bg-white/5'
                                        }`}
                                >
                                    Sign in
                                </Link>
                                <Link
                                    to="/register"
                                    className={`flex items-center h-9 px-3 lg:px-5.5 rounded-full text-[12px] lg:text-[14px] font-bold whitespace-nowrap transition-all duration-200 ${isActive('/register') || (!isActive('/login') && !isActive('/register'))
                                        ? 'text-white bg-[var(--sbc-primary-600)] shadow-md'
                                        : 'text-[#1e2a6a] dark:text-gray-300 hover:text-[#2e3d8e] dark:hover:text-white hover:bg-gray-50/50 dark:hover:bg-white/5'
                                        }`}
                                >
                                    Sign up
                                </Link>
                            </div>
                        </>
                    ) : (
                        <div
                            className="relative flex items-center h-12"
                            onMouseEnter={() => setIsUserDropdownOpen(true)}
                            onMouseLeave={() => setIsUserDropdownOpen(false)}
                        >
                            <div className="flex cursor-pointer items-center h-12 md:gap-2 md:rounded-full md:border md:border-gray-100 md:bg-white md:px-2.5 md:shadow-[0_8px_32px_rgba(0,0,0,0.08)] dark:md:border-zinc-800 dark:md:bg-zinc-900 group">
                                <div
                                    className="flex h-9 w-9 md:h-8 md:w-8 shrink-0 items-center justify-center overflow-hidden rounded-full bg-gray-100 text-white shadow-sm relative dark:bg-zinc-800"
                                    style={{
                                        background: !profileImageUrl ? 'linear-gradient(to bottom right, #2C50CC, #4F70FF)' : undefined
                                    }}
                                >
                                    {profileImageUrl && !imageError ? (
                                        <>
                                            {!isImageLoaded && (
                                                <div className="absolute inset-0 bg-gray-200/80 dark:bg-zinc-700/80 animate-pulse z-20" />
                                            )}
                                            <img
                                                key={profileImageUrl}
                                                src={profileImageUrl}
                                                alt={displayName}
                                                referrerPolicy="no-referrer"
                                                className={`w-full h-full object-cover relative z-10 transition-opacity duration-300 ${isImageLoaded ? 'opacity-100' : 'opacity-0'}`}
                                                onLoad={() => setIsImageLoaded(true)}
                                                onError={() => {
                                                    setImageError(true);
                                                    setIsImageLoaded(false);
                                                }}
                                            />
                                        </>
                                    ) : (
                                        <span className="text-[14px] font-black uppercase leading-none tracking-tighter relative z-10 md:text-[16px]">
                                            {displayName?.charAt(0) || 'U'}
                                        </span>
                                    )}
                                </div>
                                <span className="hidden md:block text-[12px] lg:text-[15px] font-bold leading-none text-[#1e2a6a] dark:text-white max-w-[100px] lg:max-w-[120px] truncate whitespace-nowrap">
                                    {displayName}
                                </span>
                                <ChevronDown className={`hidden md:block w-3.5 h-3.5 text-gray-400 transition-transform duration-300 ${isUserDropdownOpen ? 'rotate-180' : ''}`} />
                            </div>

                            <AnimatePresence>
                                {isUserDropdownOpen && (
                                    <motion.div
                                        initial={{ opacity: 0, y: 10, scale: 0.95 }}
                                        animate={{ opacity: 1, y: 0, scale: 1 }}
                                        exit={{ opacity: 0, y: 10, scale: 0.95 }}
                                        transition={{ duration: 0.2 }}
                                        className="absolute right-0 top-full mt-2 w-56 bg-white dark:bg-zinc-900 rounded-2xl shadow-2xl border border-gray-100 dark:border-zinc-800 overflow-hidden z-[120]"
                                    >
                                        <div className="p-4 border-b border-gray-50 dark:border-zinc-800">
                                            <p className="text-[11px] font-black text-gray-400 uppercase tracking-widest mb-1">Signed in as</p>
                                            <p className="text-[14px] font-bold text-gray-900 dark:text-white truncate">
                                                {currentUser?.email || displayName}
                                            </p>
                                        </div>
                                        <div className="p-1.5">
                                            <Link
                                                to="/my-account"
                                                onClick={() => setIsUserDropdownOpen(false)}
                                                className="w-full flex items-center justify-between px-3 py-2.5 mb-1 rounded-xl text-[14px] font-bold text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-zinc-800 transition-colors group"
                                            >
                                                <span>Dashboard</span>
                                                <LayoutDashboard className="w-4 h-4 text-gray-400 group-hover:text-[#2e3d8e] dark:group-hover:text-blue-400 transition-colors" />
                                            </Link>
                                            <Link
                                                to="/my-account/settings"
                                                onClick={() => setIsUserDropdownOpen(false)}
                                                className="w-full flex items-center justify-between px-3 py-2.5 mb-1 rounded-xl text-[14px] font-bold text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-zinc-800 transition-colors group"
                                            >
                                                <span>My Profile</span>
                                                <User className="w-4 h-4 text-gray-400 group-hover:text-[#2e3d8e] dark:group-hover:text-blue-400 transition-colors" />
                                            </Link>
                                            <button
                                                onClick={handleLogout}
                                                className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-[14px] font-bold text-red-600 hover:bg-red-50 dark:hover:bg-red-500/10 transition-colors group"
                                            >
                                                <span>Sign out</span>
                                                <LogOut className="w-4 h-4 text-red-400 group-hover:translate-x-0.5 transition-transform" />
                                            </button>
                                        </div>
                                    </motion.div>
                                )}
                            </AnimatePresence>
                        </div>
                    )}
                </div>
            </div>

            <AnimatePresence>
                {isMenuOpen && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.15 }}
                        className="fixed inset-0 top-12 z-[90] bg-black/25 md:hidden"
                        onClick={handleToggle}
                        aria-hidden
                    />
                )}
            </AnimatePresence>
        </nav>
    );
};

export default Navbar;