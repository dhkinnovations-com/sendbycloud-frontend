/**
 * SEC-04: transfer access vs user-auth errors and API URL classification.
 */

import {
  classifyTransferAccessMessage,
  classifyTransferAccessHttpResponse,
  shouldReopenTransferPasswordPrompt,
} from "./transferAccessSession";

export const TRANSFER_ACCESS_LOST_MESSAGE =
  "This transfer session expired. Please enter the password again.";

export function isSbcTransferApiRequestUrl(url) {
  if (url == null || typeof url !== "string") return false;
  return (
    url.includes("/api/transfer/verify-password") ||
    url.includes("/api/transfer/stream") ||
    url.includes("/api/transfer/stream-image") ||
    url.includes("/api/download/")
  );
}

export function isTransferAccessUnauthorized(error) {
  const status = error?.status ?? error?.data?.status ?? error?.originalStatus;
  if (status !== 401 && status !== 403) return false;
  const msg = error?.data?.msg || error?.data?.message || "";
  const kind = classifyTransferAccessMessage(status, msg);
  if (!shouldReopenTransferPasswordPrompt(kind)) return false;
  return (
    isSbcTransferApiRequestUrl(String(error?.endpoint || "")) ||
    INVALID_TRANSFER_ACCESS_MESSAGE.test(String(msg))
  );
}

const INVALID_TRANSFER_ACCESS_MESSAGE =
  /invalid password|password is required|transfer session/i;

export function urlHasTransferPasswordQuery(url) {
  if (!url || typeof url !== "string") return false;
  return /[?&]password=/i.test(url);
}

/** Invokes recovery only for confirmed transfer access session expiration. */
export async function handleTransferAccessHttpResponse(response, onTransferAccessLost) {
  if (!response || typeof onTransferAccessLost !== "function") return false;
  if (response.status !== 401 && response.status !== 403) return false;
  const kind = await classifyTransferAccessHttpResponse(response);
  if (shouldReopenTransferPasswordPrompt(kind)) {
    onTransferAccessLost();
    return true;
  }
  return false;
}