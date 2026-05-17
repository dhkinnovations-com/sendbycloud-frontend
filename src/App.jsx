import React,{useEffect} from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { UploadProvider } from './shared/context/UploadContext';
import { ThemeProvider } from './shared/context/ThemeContext';
import Navbar from './shared/components/Navbar';
import Home from './features/home/pages/home';
import Login from './features/auth/pages/login';
import Register from './features/auth/pages/register';
import ForgotPassword from './features/auth/pages/ForgotPassword';
import ResetPassword from './features/auth/pages/ResetPassword';
import ProtectedRoute from './shared/components/ProtectedRoute';
// Account Pages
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
// Info Pages
import Terms from './features/info/pages/Terms';
import About from './features/info/pages/About';
import Contact from './features/info/pages/Contact';
import PrivacyBanner from './shared/components/PrivacyBanner';

const AppContent = () => {
  const location = useLocation();
  const [isNavOpen, setIsNavOpen] = React.useState(false);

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
  return (
    <div className="w-full min-h-screen relative font-sans transition-colors duration-300 dark:bg-zinc-950 bg-white">
      <Navbar onMenuToggle={setIsNavOpen} />
      <Routes>
        <Route path="/" element={<Home isNavOpen={isNavOpen} />} />
        <Route path="/transfer/:id" element={<Home isNavOpen={isNavOpen} />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />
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
        <Route path="/contact" element={<Contact />} />
        <Route path="/:id" element={<Home isNavOpen={isNavOpen} />} />
      </Routes>
      <PrivacyBanner />
    </div>
  );
};

function App() {
  return (
    <ThemeProvider>
      <UploadProvider>
        <AppContent />
      </UploadProvider>
    </ThemeProvider>
  );
}

export default App;
