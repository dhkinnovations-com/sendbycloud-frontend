import { BASE_URL } from '../../app/constant';
import {
  sanitizeFailureClientMessage,
  sanitizeFailureClientMeta,
} from './failureReportSanitize';

const reportedFingerprints = new Map();
const CLIENT_DEDUP_MS = 60 * 1000;

function fingerprint(payload) {
  return [
    payload.service,
    payload.operation,
    payload.errorCode,
    payload.httpStatus ?? '',
  ].join('|');
}

function shouldSkipReport(payload) {
  const fp = fingerprint(payload);
  const now = Date.now();
  const last = reportedFingerprints.get(fp);
  if (last && now - last < CLIENT_DEDUP_MS) return true;
  reportedFingerprints.set(fp, now);
  return false;
}

/**
 * Reports a handled failure to the backend (identity + IP resolved server-side).
 * Fire-and-forget; never throws.
 */
export function reportClientFailure(payload = {}) {
  try {
    const body = {
      service: 'sbc-frontend',
      operation: payload.operation || 'unknown',
      errorCode: payload.errorCode || 'CLIENT_ERROR',
      httpStatus: payload.httpStatus,
      severity: payload.severity,
      message: sanitizeFailureClientMessage(payload.message),
      meta: sanitizeFailureClientMeta(payload.meta),
    };

    if (payload.skipExpected && (body.httpStatus === 401 || body.httpStatus === 403)) {
      return;
    }
    if (shouldSkipReport(body)) return;

    const token =
      typeof window !== 'undefined' ? window.localStorage.getItem('token') : null;
    const headers = { 'Content-Type': 'application/json' };
    if (token) {
      const clean = String(token).replace(/^["']|["']$/g, '').replace(/^bearer\s+/i, '');
      if (clean && clean !== 'undefined' && clean !== 'null') {
        headers.authorization = `Bearer ${clean}`;
      }
    }

    void fetch(`${BASE_URL}/api/monitoring/failures`, {
      method: 'POST',
      headers,
      credentials: 'include',
      body: JSON.stringify(body),
      keepalive: true,
    });
  } catch {
    // swallow — must not affect UX
  }
}

export function reportApiFailureFromRtk(result, endpoint, extra = {}) {
  if (!result?.error) return;
  const status = result.error.status;
  if (status === 401 || status === 403) return;
  const isServerOrNetwork =
    status === 'FETCH_ERROR' ||
    status === 'TIMEOUT_ERROR' ||
    (typeof status === 'number' && status >= 500);
  if (!isServerOrNetwork) return;

  const dataMsg =
    result.error?.data?.message ||
    result.error?.data?.msg ||
    result.error?.data?.error;
  const message =
    dataMsg ||
    result.error?.error ||
    (typeof status === 'string' ? status : `HTTP ${status}`);

  reportClientFailure({
    operation: extra.operation || `api.${endpoint}`,
    errorCode: extra.errorCode || String(status ?? 'API_ERROR'),
    httpStatus: typeof status === 'number' ? status : status,
    severity: 'critical',
    message,
    meta: {
      endpoint,
      ...(extra.meta || {}),
    },
  });
}