import { useEffect } from 'react';
import { useSelector } from 'react-redux';
import {
  trackSessionStartedOnce,
  flushFunnelEvents,
} from '../utils/funnelAnalytics';

/**
 * Boots the funnel session once per tab and flushes the queue on leave.
 * Mount once inside the app shell (under Router).
 */
const FunnelTracker = () => {
  const userEmail = useSelector((s) => s?.auth?.user?.email);

  useEffect(() => {
    trackSessionStartedOnce({
      email: userEmail || undefined,
      path: typeof window !== 'undefined' ? window.location.pathname : '/',
      meta: { referrer: typeof document !== 'undefined' ? document.referrer || '' : '' },
    });
    // Intentionally once per tab; sessionStorage gate ignores subsequent runs.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const onLeave = () => flushFunnelEvents();
    window.addEventListener('pagehide', onLeave);
    window.addEventListener('beforeunload', onLeave);
    return () => {
      window.removeEventListener('pagehide', onLeave);
      window.removeEventListener('beforeunload', onLeave);
      flushFunnelEvents();
    };
  }, []);

  return null;
};

export default FunnelTracker;
