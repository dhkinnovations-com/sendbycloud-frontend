/**
 * Central Sentry outbound sanitization — fail closed on unrecoverable leakage.
 */

const JWT_PATTERN = /eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+/g;
const BEARER_PATTERN = /Bearer\s+[A-Za-z0-9._~+/=-]+/gi;
const SENSITIVE_QUERY_KEYS =
  /^(token|otp|password|access_token|refresh_token|id_token|code|state|signature|sig|X-Amz-Signature|X-Amz-Credential|Expires)$/i;
const TRANSFER_ACCESS_COOKIE_RE = /sbc_xfer_[A-Za-z0-9_-]+=[^;\s]+/gi;
const TRANSFER_UPLOAD_GRANT_RE =
  /\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.[A-Za-z0-9_-]{20,}\b/gi;

export const SENTRY_REPLAY_BLOCKED_SELECTORS = [
  '#sbc-login-form',
  '#sbc-login-2fa-form',
  '#sbc-login-email',
  '#sbc-login-password',
  '#sbc-reset-password',
  '#sbc-register-form',
  'form[id^="sbc-"]',
  '.prose',
  '[class*="preview"]',
  'video',
  'iframe',
];

export function sanitizeUrlString(raw) {
  if (raw == null || typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (!trimmed) return '';
  try {
    const base =
      typeof window !== 'undefined' && window.location?.origin
        ? window.location.origin
        : 'https://localhost';
    const url = new URL(trimmed, base);
    const keys = [...url.searchParams.keys()];
    for (const key of keys) {
      if (SENSITIVE_QUERY_KEYS.test(key)) {
        url.searchParams.set(key, '[redacted]');
      }
    }
    if (
      /docs\.google\.com$/i.test(url.hostname) &&
      url.pathname.includes('/gview') &&
      url.searchParams.has('url')
    ) {
      url.searchParams.set('url', '[redacted-nested-document-url]');
    }
    if (/amazonaws|cloudflare|r2\.|X-Amz-/i.test(url.href)) {
      url.search = '';
    }
    return url.toString();
  } catch {
    return trimmed
      .replace(JWT_PATTERN, '[redacted-jwt]')
      .replace(BEARER_PATTERN, 'Bearer [redacted]')
      .replace(/([?&])(token|otp|password|access_token|refresh_token)=[^&\s]+/gi, '$1$2=[redacted]');
  }
}

export function scrubSensitiveString(value) {
  if (value == null) return '';
  let s = String(value);
  s = s.replace(JWT_PATTERN, '[redacted-jwt]');
  s = s.replace(BEARER_PATTERN, 'Bearer [redacted]');
  s = s.replace(/([?&])(token|otp|password|access_token|refresh_token|id_token)=[^&\s"']+/gi, '$1$2=[redacted]');
  s = s.replace(/(X-Amz-Signature=)[^&\s]+/gi, '$1[redacted]');
  s = s.replace(/(X-Amz-Credential=)[^&\s]+/gi, '$1[redacted]');
  s = s.replace(TRANSFER_ACCESS_COOKIE_RE, 'sbc_xfer_[redacted]');
  s = s.replace(TRANSFER_UPLOAD_GRANT_RE, '[redacted-transfer-grant]');
  s = s.replace(/TransferAccess\s+[A-Za-z0-9._~+/=-]+/gi, 'TransferAccess [redacted]');
  s = s.replace(/transferUploadGrant["']?\s*[:=]\s*["']?[^"';\s]+/gi, 'transferUploadGrant:[redacted]');
  s = s.replace(
    /(loginChallengeCredential|toggleChallengeCredential)["']?\s*[:=]\s*["']?[^"';\s]+/gi,
    '$1:[redacted]',
  );
  return s;
}

function sanitizePrimitive(value) {
  if (typeof value === 'string') return scrubSensitiveString(value);
  if (typeof value === 'number' || typeof value === 'boolean') return value;
  return undefined;
}

const DENY_CONTEXT_KEYS = new Set(['state', 'redux']);

export function deepSanitizeForSentry(value, depth = 0) {
  if (depth > 8) return '[truncated]';
  if (value == null) return value;
  const prim = sanitizePrimitive(value);
  if (prim !== undefined) return prim;
  if (Array.isArray(value)) {
    return value.slice(0, 30).map((v) => deepSanitizeForSentry(v, depth + 1));
  }
  if (typeof value === 'object') {
    const out = {};
    for (const [k, v] of Object.entries(value)) {
      const kl = k.toLowerCase();
      if (
        /password|authorization|cookie|set-cookie|otp|secret|token|bearer|jwt|refresh|id_token|access_token|presigned|signature|googleDrive|fcm|payment|card|cvv|challengecredential|loginchallengecredential|togglechallengecredential/i.test(
          kl,
        )
      ) {
        out[k] = '[redacted]';
        continue;
      }
      if (kl === 'user' && v && typeof v === 'object') {
        const id = v.id || v._id;
        out[k] = id ? { id: String(id) } : '[redacted]';
        continue;
      }
      if (kl === 'headers' || kl === 'request' || kl === 'response') {
        out[k] = '[redacted]';
        continue;
      }
      out[k] = deepSanitizeForSentry(v, depth + 1);
    }
    return out;
  }
  return String(value);
}

function stripUnsafeAttachments(hint) {
  if (!hint?.attachments?.length) return;
  hint.attachments = hint.attachments.filter(
    (a) => a?.filename !== 'redux_state.json' && a?.filename !== 'redux-state.json',
  );
}

export function sanitizeSentryEvent(event, hint) {
  if (!event || typeof event !== 'object') return null;

  try {
    stripUnsafeAttachments(hint);

    if (event.contexts && typeof event.contexts === 'object') {
      for (const key of DENY_CONTEXT_KEYS) {
        delete event.contexts[key];
      }
      event.contexts = deepSanitizeForSentry(event.contexts);
    }

    delete event.extra;
    if (event.request) {
      event.request = {
        url: event.request.url ? sanitizeUrlString(event.request.url) : undefined,
        method: event.request.method,
        headers: undefined,
        cookies: undefined,
        data: undefined,
        query_string: undefined,
      };
    }

    if (event.user) {
      const id = event.user.id || event.user._id;
      event.user = id ? { id: String(id) } : {};
    }

    if (event.breadcrumbs?.length) {
      event.breadcrumbs = event.breadcrumbs
        .map((b) => sanitizeSentryBreadcrumb(b))
        .filter(Boolean);
    }

    if (typeof event.message === 'string') {
      event.message = scrubSensitiveString(event.message);
    }
    if (event.exception?.values?.length) {
      for (const ex of event.exception.values) {
        if (ex.value) ex.value = scrubSensitiveString(ex.value);
        if (ex.stacktrace?.frames?.length) {
          for (const frame of ex.stacktrace.frames) {
            if (frame.filename) frame.filename = scrubSensitiveString(frame.filename);
            if (frame.abs_path) frame.abs_path = sanitizeUrlString(frame.abs_path);
          }
        }
      }
    }

    const serialized = JSON.stringify(event);
    if (JWT_PATTERN.test(serialized)) {
      JWT_PATTERN.lastIndex = 0;
      return null;
    }
    JWT_PATTERN.lastIndex = 0;
    if (serialized.includes('"googleDriveTokens"')) return null;

    return event;
  } catch {
    return null;
  }
}

export function sanitizeSentryBreadcrumb(breadcrumb) {
  if (!breadcrumb || typeof breadcrumb !== 'object') return null;
  const category = breadcrumb.category || '';
  if (category === 'redux.action' && breadcrumb.data) {
    breadcrumb = {
      ...breadcrumb,
      data: deepSanitizeForSentry(breadcrumb.data),
    };
  }
  if (breadcrumb.data && typeof breadcrumb.data === 'object') {
    if (breadcrumb.data.url) breadcrumb.data.url = sanitizeUrlString(breadcrumb.data.url);
    if (breadcrumb.data.from) breadcrumb.data.from = sanitizeUrlString(breadcrumb.data.from);
    if (breadcrumb.data.to) breadcrumb.data.to = sanitizeUrlString(breadcrumb.data.to);
    breadcrumb.data = deepSanitizeForSentry(breadcrumb.data);
  }
  if (typeof breadcrumb.message === 'string') {
    breadcrumb.message = scrubSensitiveString(breadcrumb.message);
  }
  const blob = JSON.stringify(breadcrumb);
  if (JWT_PATTERN.test(blob)) {
    JWT_PATTERN.lastIndex = 0;
    return null;
  }
  JWT_PATTERN.lastIndex = 0;
  return breadcrumb;
}

export function sanitizeSentryTransaction(event) {
  if (!event || typeof event !== 'object') return null;
  try {
    if (event.request?.url) {
      event.request.url = sanitizeUrlString(event.request.url);
    }
    if (event.contexts) {
      for (const key of DENY_CONTEXT_KEYS) delete event.contexts[key];
      event.contexts = deepSanitizeForSentry(event.contexts);
    }
    if (event.spans?.length) {
      event.spans = event.spans.map((span) => {
        const s = { ...span };
        if (s.description) s.description = scrubSensitiveString(s.description);
        if (s.data) s.data = deepSanitizeForSentry(s.data);
        return s;
      });
    }
    const serialized = JSON.stringify(event);
    if (JWT_PATTERN.test(serialized)) {
      JWT_PATTERN.lastIndex = 0;
      return null;
    }
    JWT_PATTERN.lastIndex = 0;
    return event;
  } catch {
    return null;
  }
}

export function createSentryInitCallbacks() {
  return {
    sendDefaultPii: false,
    beforeSend(event, hint) {
      return sanitizeSentryEvent(event, hint);
    },
    beforeBreadcrumb(breadcrumb) {
      return sanitizeSentryBreadcrumb(breadcrumb);
    },
    beforeSendTransaction(event) {
      return sanitizeSentryTransaction(event);
    },
  };
}

export function createSafeReduxEnhancerOptions(_Sentry) {
  return {
    attachReduxState: false,
    stateTransformer: () => null,
    actionTransformer(action) {
      const type = action?.type;
      if (!type || typeof type !== 'string') return null;
      if (type === 'auth/logOut') return { type };
      if (
        type === 'auth/setCredentials' ||
        type === 'auth/setToken' ||
        type === 'auth/updateCurrentUser'
      ) {
        return { type, scope: 'auth' };
      }
      if (type.startsWith('api/')) {
        const endpoint =
          action.meta?.arg?.endpointName ||
          action.meta?.arg?.type ||
          action.meta?.endpointName;
        return {
          type,
          endpoint: endpoint ? String(endpoint) : undefined,
          requestStatus: action.meta?.requestStatus,
        };
      }
      if (type.startsWith('persist/')) return { type };
      return { type };
    },
    configureScopeWithState(scope, state) {
      const id = state?.auth?.user?._id || state?.auth?.user?.id;
      if (id) {
        scope.setUser({ id: String(id) });
      }
    },
  };
}