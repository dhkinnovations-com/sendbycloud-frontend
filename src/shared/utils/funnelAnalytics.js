import { BASE_URL, funnel_url } from '../../app/constant';

/** Keep in sync with sbc-backend/utils/funnelEvents.js */
export const FUNNEL_EVENTS = Object.freeze({
  SESSION_STARTED: 'session_started',
  FILES_SELECTED: 'files_selected',
  UPLOAD_STARTED: 'upload_started',
  UPLOAD_PROGRESS: 'upload_progress',
  UPLOAD_CANCELLED: 'upload_cancelled',
  UPLOAD_FAILED: 'upload_failed',
  TRANSFER_CREATED: 'transfer_created',
  TRANSFER_SHARED_LINK: 'transfer_shared_link',
  TRANSFER_SHARED_EMAIL: 'transfer_shared_email',
  DOWNLOAD_STARTED: 'download_started',
  BLOG_VIEWED: 'blog_viewed',
  BLOG_READ: 'blog_read',
});

const SESSION_KEY = 'sbc_funnel_session_id';
const SESSION_STARTED_KEY = 'sbc_funnel_session_started';
const ENDPOINT = `${BASE_URL}${funnel_url}/events`;

const queue = [];
let flushTimer = null;
const FLUSH_MS = 400;
const MAX_BATCH = 20;

const canUseWindow = () => typeof window !== 'undefined';

const createSessionId = () => {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID().replace(/-/g, '');
  }
  return `s${Date.now().toString(36)}${Math.random().toString(36).slice(2, 12)}`;
};

/**
 * Stable per-tab session id (sessionStorage). Survives soft navigations; resets on tab close.
 */
export const getFunnelSessionId = () => {
  if (!canUseWindow()) return '';
  try {
    let id = window.sessionStorage.getItem(SESSION_KEY);
    if (id && /^[A-Za-z0-9_-]{8,128}$/.test(id)) return id;
    id = createSessionId().slice(0, 128);
    window.sessionStorage.setItem(SESSION_KEY, id);
    return id;
  } catch {
    return createSessionId().slice(0, 128);
  }
};

const authHeader = () => {
  try {
    let token = window.localStorage.getItem('token');
    if (!token) return {};
    token = String(token).replace(/^["']|["']$/g, '');
    if (token.toLowerCase().startsWith('bearer ')) token = token.slice(7).trim();
    if (!token || token === 'undefined' || token === 'null') return {};
    return { Authorization: `Bearer ${token}` };
  } catch {
    return {};
  }
};

const postEvents = (events) => {
  if (!events.length || !canUseWindow()) return;

  const body = JSON.stringify({ events });
  const headers = {
    'Content-Type': 'application/json',
    ...authHeader(),
  };

  try {
    // Prefer sendBeacon for unload reliability when unauthenticated (no custom headers).
    if (
      !headers.Authorization &&
      typeof navigator !== 'undefined' &&
      typeof navigator.sendBeacon === 'function'
    ) {
      const blob = new Blob([body], { type: 'application/json' });
      if (navigator.sendBeacon(ENDPOINT, blob)) return;
    }
  } catch {
    /* fall through to fetch */
  }

  fetch(ENDPOINT, {
    method: 'POST',
    headers,
    body,
    credentials: 'include',
    keepalive: true,
  }).catch(() => {
    /* fire-and-forget — never block UX */
  });
};

const scheduleFlush = () => {
  if (flushTimer != null) return;
  flushTimer = setTimeout(() => {
    flushTimer = null;
    const batch = queue.splice(0, MAX_BATCH);
    if (batch.length) postEvents(batch);
    if (queue.length) scheduleFlush();
  }, FLUSH_MS);
};

/**
 * Queue a funnel event. Safe to call from anywhere; never throws to callers.
 */
export const trackFunnelEvent = (event, options = {}) => {
  try {
    if (!canUseWindow() || !event) return;
    // Skip during SSR / prerender so bots do not inflate visitor counts.
    if (typeof globalThis !== 'undefined' && globalThis.__SEND_BY_CLOUD_SSR__) return;

    const sessionId = getFunnelSessionId();
    if (!sessionId) return;

    const payload = {
      sessionId,
      event,
      path: options.path || window.location?.pathname || '',
      ts: Date.now(),
    };

    if (options.email) payload.email = String(options.email).trim().toLowerCase();
    if (options.transferId) payload.transferId = String(options.transferId);
    if (options.meta && typeof options.meta === 'object') payload.meta = options.meta;

    queue.push(payload);
    if (queue.length >= MAX_BATCH) {
      if (flushTimer != null) {
        clearTimeout(flushTimer);
        flushTimer = null;
      }
      const batch = queue.splice(0, MAX_BATCH);
      postEvents(batch);
      return;
    }
    scheduleFlush();
  } catch {
    /* ignore */
  }
};

/**
 * Fire once per browser tab session.
 */
export const trackSessionStartedOnce = (extra = {}) => {
  if (!canUseWindow()) return;
  try {
    if (window.sessionStorage.getItem(SESSION_STARTED_KEY) === '1') return;
    window.sessionStorage.setItem(SESSION_STARTED_KEY, '1');
  } catch {
    /* still try to send */
  }
  trackFunnelEvent(FUNNEL_EVENTS.SESSION_STARTED, extra);
};

/** Flush remaining events (e.g. pagehide). */
export const flushFunnelEvents = () => {
  if (flushTimer != null) {
    clearTimeout(flushTimer);
    flushTimer = null;
  }
  if (!queue.length) return;
  const batch = queue.splice(0, queue.length);
  postEvents(batch);
};
