import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { blogIndexArticles } from '../../features/info/pages/blog/blogShared';
import {
  trackSessionStartedOnce,
  trackFunnelEvent,
  flushFunnelEvents,
  FUNNEL_EVENTS,
} from '../utils/funnelAnalytics';

const blogViewKeys = new Set();
const BLOG_TITLES = Object.fromEntries(
  blogIndexArticles.map((article) => [article.slug, article.title])
);

const blogSlugFromPath = (pathname) => {
  const parts = String(pathname || '').split('/').filter(Boolean);
  if (parts[0] !== 'blog') return '';
  return (parts[1] || 'index').toLowerCase();
};

/**
 * Boots the funnel session once per tab and flushes the queue on leave.
 * Mount once inside the app shell (under Router).
 */
const FunnelTracker = () => {
  const userEmail = useSelector((s) => s?.auth?.user?.email);
  const { pathname } = useLocation();

  useEffect(() => {
    const slug = blogSlugFromPath(pathname);
    if (!slug) return undefined;
    const key = `${slug}|${userEmail || ''}`;
    if (blogViewKeys.has(key)) return undefined;
    blogViewKeys.add(key);
    trackFunnelEvent(FUNNEL_EVENTS.BLOG_VIEWED, {
      email: userEmail || undefined,
      path: pathname,
      meta: {
        blogSlug: slug,
        blogTitle:
          slug === 'index' ? 'Blog' : BLOG_TITLES[slug] || document.title || slug,
      },
    });
    return undefined;
  }, [pathname, userEmail]);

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
