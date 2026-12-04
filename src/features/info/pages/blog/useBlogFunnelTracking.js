import { useEffect, useRef } from 'react';
import { useSelector } from 'react-redux';
import {
  trackFunnelEvent,
  flushFunnelEvents,
  FUNNEL_EVENTS,
} from '../../../../shared/utils/funnelAnalytics';

const viewedKeys = new Set();

const slugFromPath = (pathname = '') => {
  const parts = String(pathname).split('/').filter(Boolean);
  const blogIdx = parts.indexOf('blog');
  if (blogIdx >= 0 && parts[blogIdx + 1]) return parts[blogIdx + 1];
  return parts[parts.length - 1] || '';
};

/**
 * Tracks blog_viewed once per article/session and blog_read with reading time
 * on heartbeat + leave (user, title, readingSeconds).
 */
export default function useBlogFunnelTracking({
  headline,
  slug: slugProp,
  enabled = true,
} = {}) {
  const userEmail = useSelector((s) => s?.auth?.user?.email);
  const startedAtRef = useRef(0);
  const activeMsRef = useRef(0);
  const visibleSinceRef = useRef(0);
  const lastSentSecondsRef = useRef(0);
  const metaRef = useRef({ title: '', slug: '' });

  useEffect(() => {
    metaRef.current = {
      title: String(headline || document.title || '').trim(),
      slug: String(slugProp || slugFromPath(window.location.pathname)).trim(),
    };
  }, [headline, slugProp]);

  useEffect(() => {
    if (!enabled || typeof window === 'undefined') return undefined;

    const slug = metaRef.current.slug || slugFromPath(window.location.pathname);
    const title = metaRef.current.title || String(headline || '').trim();
    if (!slug && !title) return undefined;

    startedAtRef.current = Date.now();
    activeMsRef.current = 0;
    lastSentSecondsRef.current = 0;
    visibleSinceRef.current =
      document.visibilityState === 'visible' ? Date.now() : 0;

    const viewKey = `${slug || title}`;
    if (!viewedKeys.has(viewKey)) {
      viewedKeys.add(viewKey);
      trackFunnelEvent(FUNNEL_EVENTS.BLOG_VIEWED, {
        email: userEmail || undefined,
        path: window.location.pathname,
        meta: {
          blogTitle: title,
          blogSlug: slug,
        },
      });
    }

    const accumulateVisible = () => {
      if (visibleSinceRef.current) {
        activeMsRef.current += Date.now() - visibleSinceRef.current;
        visibleSinceRef.current = 0;
      }
    };

    const readingSeconds = () => {
      let ms = activeMsRef.current;
      if (visibleSinceRef.current) {
        ms += Date.now() - visibleSinceRef.current;
      }
      return Math.max(0, Math.round(ms / 1000));
    };

    const sendRead = (force = false) => {
      const secs = readingSeconds();
      if (secs < 3) return;
      // Avoid spamming identical heartbeats; send when +15s or on leave.
      if (!force && secs - lastSentSecondsRef.current < 15) return;
      lastSentSecondsRef.current = secs;
      trackFunnelEvent(FUNNEL_EVENTS.BLOG_READ, {
        email: userEmail || undefined,
        path: window.location.pathname,
        meta: {
          blogTitle: metaRef.current.title || title,
          blogSlug: metaRef.current.slug || slug,
          readingSeconds: secs,
        },
      });
    };

    const onVisibility = () => {
      if (document.visibilityState === 'hidden') {
        accumulateVisible();
        sendRead(true);
        flushFunnelEvents();
      } else {
        visibleSinceRef.current = Date.now();
      }
    };

    const onLeave = () => {
      accumulateVisible();
      sendRead(true);
      flushFunnelEvents();
    };

    const heartbeat = window.setInterval(() => sendRead(false), 20000);

    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('pagehide', onLeave);

    return () => {
      window.clearInterval(heartbeat);
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('pagehide', onLeave);
      accumulateVisible();
      sendRead(true);
      flushFunnelEvents();
    };
    // Re-bind when article identity changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, headline, slugProp, userEmail]);
}
