/**
 * Allowlisted client failure report fields — no secrets in messages or meta.
 */

const ALLOWED_META_KEYS = new Set([
  'endpoint',
  'fileCount',
  'phase',
  'step',
  'transferId',
  'shortId',
  'status',
  'httpStatus',
]);

const JWT_PATTERN = /eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+/g;
const BEARER_PATTERN = /Bearer\s+\S+/gi;
const TRANSFER_UPLOAD_GRANT_RE =
  /\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.[A-Za-z0-9_-]{20,}\b/gi;

export function sanitizeFailureClientMessage(message) {
  if (message == null) return '';
  let s = String(message).slice(0, 1000);
  s = s.replace(JWT_PATTERN, '[redacted]');
  s = s.replace(BEARER_PATTERN, 'Bearer [redacted]');
  s = s.replace(/([?&])(token|otp|password|access_token|refresh_token)=[^&\s"']+/gi, '$1$2=[redacted]');
  s = s.replace(/(X-Amz-Signature=)[^&\s]+/gi, '$1[redacted]');
  s = s.replace(TRANSFER_UPLOAD_GRANT_RE, '[redacted-transfer-grant]');
  s = s.replace(
    /(loginChallengeCredential|toggleChallengeCredential)["']?\s*[:=]\s*["']?[^"';\s]+/gi,
    '$1:[redacted]',
  );
  return s;
}

export function sanitizeFailureClientMeta(meta) {
  if (!meta || typeof meta !== 'object') return {};
  const out = {};
  for (const [k, v] of Object.entries(meta)) {
    if (!ALLOWED_META_KEYS.has(k)) continue;
    if (v == null) continue;
    if (typeof v === 'object') continue;
    let val = v;
    if (typeof val === 'string') {
      val = sanitizeFailureClientMessage(val);
      if (val.length > 200) val = `${val.slice(0, 200)}…`;
    }
    out[k] = val;
  }
  return out;
}