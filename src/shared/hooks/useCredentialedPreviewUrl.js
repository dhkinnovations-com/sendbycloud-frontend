import { useEffect, useState } from "react";
import { isTrustedTransferBackendRequestUrl } from "../utils/isTrustedStreamRequestUrl";
import {
  isAppGeneratedBlobUrl,
  resolvePreviewFetchUrl,
  resolveRasterDataImageUrl,
} from "../utils/safeUrlPolicy";
import {
  TransferAccessError,
  fetchCredentialedTransferBlob,
} from "../utils/fetchCredentialedTransferMedia";
import { shouldReopenTransferPasswordPrompt } from "../utils/transferAccessSession";

/** Thumbnails / stream-image previews — avoid full-file blob for large progressive streams. */
export const CREDENTIALED_PREVIEW_MAX_BYTES = 6 * 1024 * 1024;

/**
 * Resolve a trusted API preview URL to a displayable src (blob URL when cookies required).
 */
export function useCredentialedPreviewUrl(
  rawUrl,
  {
    enabled = true,
    isTransferOwner = false,
    needsTransferAccess = false,
    onTransferAccessLost,
  } = {},
) {
  const [displayUrl, setDisplayUrl] = useState(null);

  useEffect(() => {
    let objectUrl = null;
    let cancelled = false;
    const ac = new AbortController();

    const cleanupObjectUrl = () => {
      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
        objectUrl = null;
      }
    };

    if (!enabled || !rawUrl) {
      setDisplayUrl(null);
      return cleanupObjectUrl;
    }

    const dataImg = resolveRasterDataImageUrl(rawUrl);
  if (dataImg) {
      setDisplayUrl(dataImg);
      return cleanupObjectUrl;
    }

    const safeRaw = resolvePreviewFetchUrl(rawUrl);
    if (!safeRaw) {
      setDisplayUrl(null);
      return cleanupObjectUrl;
    }

    if (
      isAppGeneratedBlobUrl(safeRaw) ||
      isTransferOwner ||
      !needsTransferAccess ||
      !isTrustedTransferBackendRequestUrl(safeRaw)
    ) {
      setDisplayUrl(safeRaw);
      return cleanupObjectUrl;
    }

    setDisplayUrl(null);

    (async () => {
      try {
        const blob = await fetchCredentialedTransferBlob(safeRaw, {
          signal: ac.signal,
        });
        if (cancelled) return;
        if (blob.size > CREDENTIALED_PREVIEW_MAX_BYTES) {
          // Do not materialize large media — caller should use streaming player paths.
          setDisplayUrl(safeRaw);
          return;
        }
        objectUrl = URL.createObjectURL(blob);
        setDisplayUrl(objectUrl);
      } catch (err) {
        if (cancelled || ac.signal.aborted) return;
        if (
          err instanceof TransferAccessError &&
          shouldReopenTransferPasswordPrompt(err.kind)
        ) {
          onTransferAccessLost?.();
        }
        setDisplayUrl(null);
      }
    })();

    return () => {
      cancelled = true;
      ac.abort();
      cleanupObjectUrl();
    };
  }, [rawUrl, enabled, isTransferOwner, needsTransferAccess, onTransferAccessLost]);

  return displayUrl;
}

export function mapTransferAccessError(err, onTransferAccessLost) {
  if (!(err instanceof TransferAccessError)) return false;
  if (shouldReopenTransferPasswordPrompt(err.kind)) {
    onTransferAccessLost?.();
    return true;
  }
  return false;
}