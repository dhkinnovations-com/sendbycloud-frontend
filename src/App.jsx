/* eslint-disable */
import React, { useEffect, Suspense, lazy } from 'react';
import { HelmetProvider } from 'react-helmet-async';
import { Routes, Route, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { UploadProvider } from './shared/context/UploadContext';
import { ThemeProvider } from './shared/context/ThemeContext';
import Navbar from './shared/components/Navbar';
import ProtectedRoute from './shared/components/ProtectedRoute';
import PublicRoute from './shared/components/PublicRoute';
import PrivacyBanner from './shared/components/PrivacyBanner';
import FloatingLoader from './shared/components/floatingLoader';
import { logOut, selectLoginTimestamp, selectIsAuthenticated, selectCurrentToken } from './store/authSlice';
import { useRefreshAuthSessionCookieMutation } from './features/auth/api/auth';
import BlogRouteSeo from './features/info/pages/blog/BlogRouteSeo';

import Home from './features/home/pages/home';
// Eager-loaded for SSR prerender (lazy + Suspense fallback=null skips these in renderToString)
import About from './features/info/pages/About';
import Contact from './features/info/pages/Contact';
import SendLargeFiles from './features/info/pages/SendLargeFiles';
import SecureFileSharing from './features/info/pages/SecureFileSharing';
import SendLargeVideoFiles from './features/info/pages/SendLargeVideoFiles';
import AudioFileSharing from './features/info/pages/AudioFileSharing';
import VideoEditors from './features/info/pages/VideoEditors';
import Photographers from './features/info/pages/Photographers';
import Agencies from './features/info/pages/Agencies';
import VideoFileSharing from './features/info/pages/VideoFileSharing';
import PasswordProtectedFileSharing from './features/info/pages/PasswordProtectedFileSharing';
import ExpireAndOneTimeDownload from './features/info/pages/ExpireAndOneTimeDownload';
import BlogIndex from './features/info/pages/blog/BlogIndex';
import BlogArticleRouter from './features/info/pages/blog/BlogArticleRouter';
import AuthorSendByCloudTeam from './features/info/pages/blog/AuthorSendByCloudTeam';

const Login = lazy(() => import('./features/auth/pages/login'));
const Register = lazy(() => import('./features/auth/pages/register'));
const ForgotPassword = lazy(() => import('./features/auth/pages/ForgotPassword'));
const ResetPassword = lazy(() => import('./features/auth/pages/ResetPassword'));
const VerifyEmail = lazy(() => import('./features/auth/pages/VerifyEmail'));
const TeamJoin = lazy(() => import('./features/auth/pages/TeamJoin'));
// Account Pages
const Account = lazy(() => import('./features/myAccount/pages/account'));
const UploadsTab = lazy(() => import('./features/myAccount/components/UploadsTab'));
const ReceivedFilesTab = lazy(() => import('./features/myAccount/components/ReceivedFilesTab'));
const VideosTab = lazy(() => import('./features/myAccount/components/VideosTab'));
const BackgroundsTab = lazy(() => import('./features/myAccount/components/BackgroundsTab'));
const SubUsersTab = lazy(() => import('./features/myAccount/components/SubUsersTab'));
const PasswordTab = lazy(() => import('./features/myAccount/components/PasswordTab'));
const SettingsTab = lazy(() => import('./features/myAccount/components/SettingsTab'));
const EarningsTab = lazy(() => import('./features/myAccount/components/EarningsTab'));
const ReferralsTab = lazy(() => import('./features/myAccount/components/ReferralsTab'));
const StatsPage = lazy(() => import('./features/myAccount/components/StatsPage'));
const PaidLinksTab = lazy(() => import('./features/myAccount/components/PaidLinksTab'));
const PublicPaidProductPage = lazy(() => import('./features/paidLinks/pages/PublicPaidProductPage'));
const RedirectShowcaseEditor = lazy(() => import('./features/paidLinks/pages/RedirectShowcaseEditor'));
const NotificationSettings = lazy(() => import('./features/myAccount/components/NotificationSettings'));
// Info Pages
const Terms = lazy(() => import('./features/info/pages/Terms'));
const Privacy = lazy(() => import('./features/info/pages/Privacy'));
const CookiePolicy = lazy(() => import('./features/info/pages/SiteCookiesInfo'));
const AUP = lazy(() => import('./features/info/pages/AUP'));
const Downloads = lazy(() => import('./features/info/pages/Downloads'));
const Pricing = lazy(() => import('./features/pricing/pages/PricingPage'));
const BillingTab = lazy(() => import('./features/myAccount/components/BillingTab'));
const PaymentMethodsTab = lazy(() => import('./features/myAccount/components/PaymentMethodsTab'));
const NotFound = lazy(() => import('./shared/pages/NotFound'));

export const AppProviders = ({ children, helmetContext }) => (
  <HelmetProvider context={helmetContext}>
    <ThemeProvider>
      <UploadProvider>{children}</UploadProvider>
    </ThemeProvider>
  </HelmetProvider>
);

export const AppContent = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [isNavOpen, setIsNavOpen] = React.useState(false);
  const dispatch = useDispatch();
  const loginTimestamp = useSelector(selectLoginTimestamp);
  const isAuthenticated = useSelector(selectIsAuthenticated);
  const token = useSelector(selectCurrentToken);
  const [refreshAuthSessionCookie] = useRefreshAuthSessionCookieMutation();

  useEffect(() => {
    if (!isAuthenticated || !token || typeof window === 'undefined') return;
    if (window.sessionStorage.getItem('sbc_sso_cookie_synced') === '1') return;
    refreshAuthSessionCookie()
      .unwrap()
      .then(() => window.sessionStorage.setItem('sbc_sso_cookie_synced', '1'))
      .catch(() => {});
  }, [isAuthenticated, token, refreshAuthSessionCookie]);

  useEffect(() => {
    if (!loginTimestamp) return;

    const checkLogout = () => {
      const TWENTY_FOUR_HOURS = 24 * 60 * 60 * 1000;
      if (Date.now() - loginTimestamp > TWENTY_FOUR_HOURS) {
        dispatch(logOut());
        if (typeof window !== 'undefined') {
          window.localStorage.removeItem('persist:root');
          window.localStorage.removeItem('token');
          window.localStorage.removeItem('name');
          window.localStorage.removeItem('profileImage');
          window.sessionStorage.clear();
        }
      }
    };

    checkLogout();
    const interval = setInterval(checkLogout, 60000);
    return () => clearInterval(interval);
  }, [loginTimestamp, dispatch]);



  useEffect(() => {
    let scrollTimeout;
    const handleScroll = () => {
      document.documentElement.classList.add('is-scrolling');
      clearTimeout(scrollTimeout);
      scrollTimeout = setTimeout(() => {
        document.documentElement.classList.remove('is-scrolling');
      }, 1500);
    };

    document.documentElement.classList.add('is-scrolling-initial');
    const initialTimeout = setTimeout(() => {
      document.documentElement.classList.remove('is-scrolling-initial');
    }, 5000);

    window.addEventListener('scroll', handleScroll, true);
    return () => {
      window.removeEventListener('scroll', handleScroll, true);
      clearTimeout(scrollTimeout);
      clearTimeout(initialTimeout);
    };
  }, []);


  const isDevSubdomain = typeof window !== 'undefined' && ['test.', 'prarthna.', 'nuts.', 'backend.'].some(sub => window.location.hostname.includes(sub));
  const isPaidProductLanding = location.pathname.startsWith('/paid/');

  return (
    <div className={`w-full min-h-screen relative font-sans transition-colors duration-300 ${isPaidProductLanding ? 'bg-[#07080d]' : 'dark:bg-zinc-950 bg-white'}`}>
      {isDevSubdomain && (
        <Helmet>
          <meta name="robots" content="noindex, nofollow" />
        </Helmet>
      )}
      {!isPaidProductLanding && <Navbar onMenuToggle={setIsNavOpen} />}
      <Suspense fallback={null}>
        <BlogRouteSeo />
        <Routes>
          <Route path="/" element={<Home isNavOpen={isNavOpen} />} />
          <Route path="/transfer/:id" element={<Home isNavOpen={isNavOpen} />} />
          <Route path="/paid/:slug" element={<PublicPaidProductPage />} />
          <Route path="/login" element={<PublicRoute><Login /></PublicRoute>} />
          <Route path="/register" element={<PublicRoute><Register /></PublicRoute>} />
          <Route path="/signup" element={<PublicRoute><Register /></PublicRoute>} />
          <Route path="/verify-email" element={<PublicRoute><VerifyEmail /></PublicRoute>} />
          <Route path="/forgot-password" element={<PublicRoute><ForgotPassword /></PublicRoute>} />
          <Route path="/reset-password" element={<PublicRoute><ResetPassword /></PublicRoute>} />
          <Route path="/team/join" element={<TeamJoin />} />
          <Route
            path="/my-account"
            element={
              <ProtectedRoute>
                <Account />
              </ProtectedRoute>
            }
          >
            <Route index element={<Navigate to="uploads" replace />} />
            <Route path="uploads" element={<UploadsTab />} />
            <Route path="paid-links" element={<PaidLinksTab />} />
            <Route path="paid-links/:id/edit" element={<RedirectShowcaseEditor />} />
            <Route path="received" element={<ReceivedFilesTab />} />
            <Route path="videos" element={<VideosTab />} />
            <Route path="backgrounds" element={<BackgroundsTab />} />
            <Route path="sub-users" element={<SubUsersTab />} />
            <Route path="password" element={<PasswordTab />} />
            <Route path="notifications" element={<NotificationSettings />} />
            <Route path="settings" element={<SettingsTab />} />
            <Route path="earnings" element={<EarningsTab />} />
            <Route path="referrals" element={<ReferralsTab />} />
            <Route path="billing" element={<BillingTab />} />
            <Route path="payment-methods" element={<PaymentMethodsTab />} />
            <Route path="stats/:id" element={<StatsPage />} />
          </Route>
          <Route path="/about" element={<About />} />
          <Route path="/terms" element={<Terms />} />
          <Route path="/privacy" element={<Privacy />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/cookie-policy" element={<CookiePolicy />} />
          <Route path="/acceptable-use" element={<AUP />} />
          <Route path="/downloads" element={<Downloads />} />
          <Route path="/send-large-files" element={<SendLargeFiles />} />
          <Route path="/secure-file-sharing" element={<SecureFileSharing />} />
          <Route path="/send-large-video-files" element={<SendLargeVideoFiles />} />
          <Route path="/audio-file-sharing" element={<AudioFileSharing />} />
          <Route path="/file-sharing-for-video-editors" element={<VideoEditors />} />
          <Route path="/file-sharing-for-photographers" element={<Photographers />} />
          <Route path="/file-sharing-for-agencies" element={<Agencies />} />
          <Route path="/video-file-sharing" element={<VideoFileSharing />} />
          <Route path="/password-protected-file-sharing" element={<PasswordProtectedFileSharing />} />
          <Route path="/expire-and-one-time-download" element={<ExpireAndOneTimeDownload />} />
          <Route path="/pricing" element={<Pricing />} />
          <Route path="/plans" element={<Pricing />} />
          <Route path="/blog" element={<BlogIndex />} />
          <Route path="/blog/:slug" element={<BlogArticleRouter />} />
          <Route path="/authors/sendbycloud-team" element={<AuthorSendByCloudTeam />} />
          <Route path="/:id" element={<Home isNavOpen={isNavOpen} />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Suspense>
      <PrivacyBanner />
    </div>
  );
};

function App() {
  return (
    <AppProviders>
      <AppContent />
    </AppProviders>
  );
}

export default App;
