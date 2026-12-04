import { isTrustedTransferBackendRequestUrl } from "./isTrustedStreamRequestUrl";
import {
  logBlockedUrl,
  resolvePreviewFetchUrl,
  isAppGeneratedBlobUrl,
} from "./safeUrlPolicy";
import {
  classifyTransferAccessHttpResponse,
  TransferAccessFailureKind,
  shouldReopenTransferPasswordPrompt,
} from "./transferAccessSession";

export class TransferAccessError extends Error {
  constructor(message = "Transfer access required", kind = TransferAccessFailureKind.SESSION_EXPIRED) {
    super(message);
    this.name = "TransferAccessError";
    this.kind = kind;
    this.status = kind === TransferAccessFailureKind.SESSION_EXPIRED ? 401 : 403;
  }
}

/**
 * Fetch protected transfer media with HttpOnly access cookie (no password query).
 */
export async function fetchCredentialedTransferBlob(url, options = {}) {
  const { signal, headers } = options;
  const safeUrl = resolvePreviewFetchUrl(url);
  if (!safeUrl) {
    logBlockedUrl("credentialed-blob", url);
    throw new Error("Preview URL is not allowed");
  }
  if (safeUrl && !isTrustedTransferBackendRequestUrl(safeUrl)) {
    const res = await fetch(safeUrl, {
      credentials: "omit",
      mode: "cors",
      redirect: "follow",
      signal,
      headers,
    });
    if (!res.ok) throw new Error(`Transfer fetch failed (${res.status})`);
    return res.blob();
  }

  const res = await fetch(safeUrl, {
    credentials: "include",
    mode: "cors",
    redirect: "follow",
    signal,
    headers,
  });
  if (res.status === 401 || res.status === 403) {
    const kind = await classifyTransferAccessHttpResponse(res);
    throw new TransferAccessError("Transfer access required", kind);
  }
  if (!res.ok) {
    throw new Error(`Transfer fetch failed (${res.status})`);
  }
  return res.blob();
}

export async function fetchCredentialedTransferResponse(url, options = {}) {
  const { signal, headers, method = "GET" } = options;
  const safeUrl = resolvePreviewFetchUrl(url);
  if (!safeUrl) {
    logBlockedUrl("credentialed-response", url);
    throw new Error("Preview URL is not allowed");
  }
  const trusted = isTrustedTransferBackendRequestUrl(safeUrl);
  const res = await fetch(safeUrl, {
    method,
    credentials: trusted ? "include" : "omit",
    mode: "cors",
    redirect: "follow",
    signal,
    headers,
  });
  if (trusted && (res.status === 401 || res.status === 403)) {
    const kind = await classifyTransferAccessHttpResponse(res);
    throw new TransferAccessError("Transfer access required", kind);
  }
  return res;
}

export function handleTransferAccessSideEffect(kind, onTransferAccessLost) {
  if (shouldReopenTransferPasswordPrompt(kind)) {
    onTransferAccessLost?.();
    return true;
  }
  return false;
}

/**
 * Use credentialed fetch + blob URL when the preview URL is on the trusted transfer API.
 */
export async function resolveCredentialedPreviewUrl(url) {
  const safe = resolvePreviewFetchUrl(url);
  if (!safe) {
    logBlockedUrl("credentialed-preview-url", url);
    return null;
  }
  if (isAppGeneratedBlobUrl(safe) || safe.startsWith("data:")) return safe;
  if (!isTrustedTransferBackendRequestUrl(safe)) return safe;
  const blob = await fetchCredentialedTransferBlob(safe);
  return URL.createObjectURL(blob);
}