/**
 * SEC-04: classify transfer access failures vs other 401/403 responses.
 */

export const TransferAccessFailureKind = {
  SESSION_EXPIRED: "session_expired",
  VIEW_ONLY: "view_only",
  TRANSFER_GONE: "transfer_gone",
  PERMISSION_DENIED: "permission_denied",
  NOT_TRANSFER_ACCESS: "not_transfer_access",
};

const INVALID_PASSWORD_RE =
  /invalid password|password is required|password required|transfer session|access grant/i;
const INSUFFICIENT_ACCESS_RE = /insufficient transfer access/i;
const EXPIRED_TRANSFER_RE = /expired|no longer available|destroyed|revoked/i;

export function classifyTransferAccessMessage(status, message = "") {
  const msg = String(message || "").toLowerCase();
  if (status === 410 || EXPIRED_TRANSFER_RE.test(msg)) {
    return TransferAccessFailureKind.TRANSFER_GONE;
  }
  if (status === 403 && INSUFFICIENT_ACCESS_RE.test(msg)) {
    return TransferAccessFailureKind.VIEW_ONLY;
  }
  if (status === 401 && INVALID_PASSWORD_RE.test(msg)) {
    return TransferAccessFailureKind.SESSION_EXPIRED;
  }
  if (status === 401 || status === 403) {
    return TransferAccessFailureKind.PERMISSION_DENIED;
  }
  return TransferAccessFailureKind.NOT_TRANSFER_ACCESS;
}

export async function classifyTransferAccessHttpResponse(response) {
  const status = response?.status ?? 0;
  let message = "";
  try {
    const data = await response.clone().json();
    message = data?.msg || data?.message || "";
  } catch {
    try {
      message = await response.clone().text();
    } catch {
      message = "";
    }
  }
  return classifyTransferAccessMessage(status, message);
}

export function shouldReopenTransferPasswordPrompt(kind) {
  return kind === TransferAccessFailureKind.SESSION_EXPIRED;
}

export function isConfirmedTransferAccessExpiration(kind) {
  return kind === TransferAccessFailureKind.SESSION_EXPIRED;
}