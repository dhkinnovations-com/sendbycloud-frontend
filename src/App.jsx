/* eslint-disable */
import React, { useEffect, Suspense, lazy } from 'react';
import { Helmet, HelmetProvider } from 'react-helmet-async';
import { Routes, Route, Navigate, useLocation, useNavigate } from 'react-router-dom';
import * as Sentry from '@sentry/react';

const SentryRoutes = Sentry.withSentryReactRouterV6Routing(Routes);
import { useDispatch, useSelector } from 'react-redux';
import { UploadProvider } from './shared/context/UploadContext';
import { ThemeProvider } from './shared/context/ThemeContext';
import Navbar from './shared/components/Navbar';
import AuthProfileBootstrap from './shared/components/AuthProfileBootstrap';
import ProtectedRoute from './shared/components/ProtectedRoute';
import PublicRoute from './shared/components/PublicRoute';
import { logOut, selectLoginTimestamp } from './store/authSlice';
import { allowGoogleOneTapAfterLogout } from './features/auth/utils/googleOneTapGate';
import { clearExternalAuthSessions } from './features/auth/utils/authSession';
import BlogRouteSeo from './features/info/pages/blog/BlogRouteSeo';
import FeedbackFloatingButton from './shared/components/FeedbackFloatingButton';
import FunnelTracker from './shared/components/FunnelTracker';
import RouteReferrerPolicy from './shared/components/RouteReferrerPolicy';

// Home stays eager: `/` is prerendered and must paint immediately. Lazy Home +
// Suspense fallback={null} produced a blank dark viewport on first mobile visit.
import Home from './features/home/pages/home';
const PrivacyBanner = lazy(() => import('./shared/components/PrivacyBanner'));
const Login = lazy(() => import('./features/auth/pages/login'));
const Register = lazy(() => import('./features/auth/pages/register'));
const ForgotPassword = lazy(() => import('./features/auth/pages/ForgotPassword'));
const ResetPassword = lazy(() => import('./features/auth/pages/ResetPassword'));
const VerifyEmail = lazy(() => import('./features/auth/pages/VerifyEmail'));
// Account — eager so tab switches never wait on chunks or fallbacks
import Account from './features/myAccount/pages/account';
import UploadsTab from './features/myAccount/components/UploadsTab';
import ReceivedFilesTab from './features/myAccount/components/ReceivedFilesTab';
import VideosTab from './features/myAccount/components/VideosTab';
import BackgroundsTab from './features/myAccount/components/BackgroundsTab';
import SubUsersTab from './features/myAccount/components/SubUsersTab';
import PasswordTab from './features/myAccount/components/PasswordTab';
import SettingsTab from './features/myAccount/components/SettingsTab';
import EarningsTab from './features/myAccount/components/EarningsTab';
import StatsPage from './features/myAccount/components/StatsPage';
import NotificationSettings from './features/myAccount/components/NotificationSettings';
// Info / marketing pages — code-split so auth and shell routes stay light
import Terms from './features/info/pages/Terms';
import Privacy from './features/info/pages/Privacy';
const About = lazy(() => import('./features/info/pages/About'));
const Contact = lazy(() => import('./features/info/pages/Contact'));
const CookiePolicy = lazy(() => import('./features/info/pages/SiteCookiesInfo'));
import AUP from './features/info/pages/AUP';
const Downloads = lazy(() => import('./features/info/pages/Downloads'));
import SendLargeFiles from './features/info/pages/SendLargeFiles';
import SecureFileSharing from './features/info/pages/SecureFileSharing';
import SendLargeVideoFiles from './features/info/pages/SendLargeVideoFiles';
import FilePreview from './features/info/pages/FilePreview';
const AudioFileSharing = lazy(() => import('./features/info/pages/AudioFileSharing'));
const VideoEditors = lazy(() => import('./features/info/pages/VideoEditors'));
const Photographers = lazy(() => import('./features/info/pages/Photographers'));
const Agencies = lazy(() => import('./features/info/pages/Agencies'));
const VideoFileSharing = lazy(() => import('./features/info/pages/VideoFileSharing'));
const PasswordProtectedFileSharing = lazy(() => import('./features/info/pages/PasswordProtectedFileSharing'));
const ExpireAndOneTimeDownload = lazy(() => import('./features/info/pages/ExpireAndOneTimeDownload'));
const BlogIndex = lazy(() => import('./features/info/pages/blog/BlogIndex'));
const BlogArticleRouter = lazy(() => import('./features/info/pages/blog/BlogArticleRouter'));
const AuthorSendByCloudTeam = lazy(() => import('./features/info/pages/blog/AuthorSendByCloudTeam'));
const NotFound = lazy(() => import('./shared/pages/NotFound'));

/** Never use null here — on dark-mode phones the shell is near-black and an empty fallback looks broken. */
const RouteFallback = () => (
  <div
    className="flex w-full min-h-[60vh] items-center justify-center bg-[#f0f4f9] dark:bg-zinc-950"
    aria-busy="true"
    aria-label="Loading"
  >
    <div className="h-8 w-8 animate-spin rounded-full border-2 border-[var(--sbc-primary-600)] border-t-transparent" />
  </div>
);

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
  // Mount cookie banner only after first paint so it does not inflate Speed Index.
  const [privacyReady, setPrivacyReady] = React.useState(false);
  const dispatch = useDispatch();
  const loginTimestamp = useSelector(selectLoginTimestamp);

  useEffect(() => {
    let cancelled = false;
    let idleId;
    let timeoutId;
    const enable = () => {
      if (!cancelled) setPrivacyReady(true);
    };
    // Keep PrivacyBanner chunk off the critical path until after metrics settle.
    const schedule = () => {
      if (typeof window.requestIdleCallback === 'function') {
        idleId = window.requestIdleCallback(enable, { timeout: 8000 });
      } else {
        timeoutId = window.setTimeout(enable, 5000);
      }
    };
    if (document.readyState === 'complete') {
      timeoutId = window.setTimeout(schedule, 2500);
    } else {
      window.addEventListener('load', () => {
        timeoutId = window.setTimeout(schedule, 2500);
      }, { once: true });
    }
    return () => {
      cancelled = true;
      if (idleId != null && typeof window.cancelIdleCallback === 'function') {
        window.cancelIdleCallback(idleId);
      }
      if (timeoutId != null) window.clearTimeout(timeoutId);
      window.removeEventListener('load', schedule);
    };
  }, []);

  useEffect(() => {
    if (!loginTimestamp) return;

    const checkLogout = () => {
      const TWENTY_FOUR_HOURS = 24 * 60 * 60 * 1000;
      if (Date.now() - loginTimestamp > TWENTY_FOUR_HOURS) {
        allowGoogleOneTapAfterLogout();
        void clearExternalAuthSessions();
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
  const isSsrPrerender = typeof globalThis !== 'undefined' && globalThis.__SEND_BY_CLOUD_SSR__;

  return (
    <div className="w-full min-h-screen relative font-sans transition-colors duration-300 dark:bg-zinc-950 bg-white">
      <RouteReferrerPolicy />
      {isDevSubdomain && (
        <Helmet>
          <meta name="robots" content="noindex, nofollow" />
        </Helmet>
      )}
      <Navbar onMenuToggle={setIsNavOpen} />
      <AuthProfileBootstrap />
      {/* Google One Tap disabled — was overwriting fresh logins ~2s later with another Google account. */}
      <FunnelTracker />
      <Suspense fallback={isSsrPrerender ? null : <RouteFallback />}>
        <BlogRouteSeo />
        <SentryRoutes>
          <Route path="/" element={<Home isNavOpen={isNavOpen} />} />
          <Route path="/transfer/:id" element={<Home isNavOpen={isNavOpen} />} />
          <Route path="/login" element={<PublicRoute><Login /></PublicRoute>} />
          <Route path="/register" element={<PublicRoute><Register /></PublicRoute>} />
          <Route path="/verify-email" element={<VerifyEmail />} />
          <Route path="/forgot-password" element={<PublicRoute><ForgotPassword /></PublicRoute>} />
          <Route path="/reset-password" element={<PublicRoute><ResetPassword /></PublicRoute>} />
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
            <Route path="received" element={<ReceivedFilesTab />} />
            <Route path="videos" element={<VideosTab />} />
            <Route path="backgrounds" element={<BackgroundsTab />} />
            <Route path="sub-users" element={<SubUsersTab />} />
            <Route path="password" element={<PasswordTab />} />
            <Route path="notifications" element={<NotificationSettings />} />
            <Route path="settings" element={<SettingsTab />} />
            <Route path="earnings" element={<EarningsTab />} />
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
          <Route path="/file-preview" element={<FilePreview />} />
          <Route path="/audio-file-sharing" element={<AudioFileSharing />} />
          <Route path="/file-sharing-for-video-editors" element={<VideoEditors />} />
          <Route path="/file-sharing-for-photographers" element={<Photographers />} />
          <Route path="/file-sharing-for-agencies" element={<Agencies />} />
          <Route path="/video-file-sharing" element={<VideoFileSharing />} />
          <Route path="/password-protected-file-sharing" element={<PasswordProtectedFileSharing />} />
          <Route path="/expire-and-one-time-download" element={<ExpireAndOneTimeDownload />} />
          <Route path="/blog" element={<BlogIndex />} />
          <Route path="/blog/:slug" element={<BlogArticleRouter />} />
          <Route path="/authors/sendbycloud-team" element={<AuthorSendByCloudTeam />} />
          <Route path="/404-not-found" element={<NotFound />} />
          <Route path="/:id" element={<Home isNavOpen={isNavOpen} />} />
          <Route path="*" element={<NotFound />} />
        </SentryRoutes>
      </Suspense>
      {privacyReady && (
        <Suspense fallback={null}>
          <PrivacyBanner />
        </Suspense>
      )}
      <FeedbackFloatingButton />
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
