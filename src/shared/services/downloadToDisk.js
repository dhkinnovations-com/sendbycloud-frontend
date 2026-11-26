import {
    prepareDownloadNavigateUrl,
    absolutizeTransferApiUrl,
    isUnreliableDirectDownloadUrl,
} from '../utils/resolveBrowserDownloadUrl';
import {
    resolveStreamPresignedUrl,
    fetchTransferFileBlob,
    shouldUseBlobDownload,
} from '../utils/fetchTransferFile';
import {
    isSafariLike,
    navigateDownloadWindow,
    closeDownloadPlaceholder,
} from '../utils/safariNativeDownload';

function isTransferBackendDownloadUrl(href) {
    try {
        const u = new URL(href);
        if (!u.hostname.toLowerCase().includes('sendbycloud.com')) return false;
        return (
            u.pathname.includes('/api/transfer/stream') ||
            u.pathname.includes('/api/download/')
        );
    } catch {
        return false;
    }
}

function isPresignedOrStorageUrl(href) {
    if (!href || isUnreliableDirectDownloadUrl(href)) return false;
    try {
        const host = new URL(href).hostname.toLowerCase();
        return (
            host.includes('r2.cloudflarestorage.com') ||
            host.includes('cloudflarestorage.com') ||
            href.includes('X-Amz-Algorithm=')
        );
    } catch {
        return false;
    }
}

function saveBlobAsDownload(blob, fileName) {
    const objectUrl = URL.createObjectURL(blob);
    try {
        const a = document.createElement('a');
        a.style.display = 'none';
        a.href = objectUrl;
        if (fileName) a.download = fileName;
        document.body.appendChild(a);
        a.click();
    } finally {
        setTimeout(() => URL.revokeObjectURL(objectUrl), 60_000);
    }
    return { success: true, method: 'fetch-blob' };
}

/** Native download — browser streams to disk; no credentialed fetch to R2. */
function downloadViaHiddenFrame(href) {
    const iframe = document.createElement('iframe');
    iframe.style.cssText =
        'position:fixed;width:0;height:0;border:0;opacity:0;pointer-events:none';
    iframe.setAttribute('aria-hidden', 'true');
    iframe.src = href;
    document.body.appendChild(iframe);
    setTimeout(() => {
        if (iframe.parentNode) iframe.parentNode.removeChild(iframe);
    }, 120_000);
    return { success: true, method: 'native-stream' };
}

/**
 * Safari ignores many cross-origin downloads started from hidden iframes
 * (especially audio/video). Use a top-level tab navigation instead.
 */
function downloadViaTopLevelNavigation(href, preOpenedWindow) {
    if (navigateDownloadWindow(preOpenedWindow, href)) {
        return { success: true, method: 'preopened-window' };
    }

    const a = document.createElement('a');
    a.style.display = 'none';
    a.href = href;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
        if (a.parentNode) a.parentNode.removeChild(a);
    }, 100);
    return { success: true, method: 'anchor-blank' };
}

function downloadNative(href, preOpenedWindow) {
    if (preOpenedWindow || isSafariLike()) {
        return downloadViaTopLevelNavigation(href, preOpenedWindow);
    }
    return downloadViaHiddenFrame(href);
}

export async function downloadToDisk({
    url,
    fileName,
    fileSize,
    transferId,
    objectKey,
    key,
    password,
    preOpenedWindow = null,
}) {
    const href = prepareDownloadNavigateUrl(url, {
        transferId,
        objectKey,
        key,
        password,
    });
    if (!href) {
        closeDownloadPlaceholder(preOpenedWindow);
        throw new Error('No download URL available');
    }

    const absoluteHref = absolutizeTransferApiUrl(href);
    const isBackendUrl = isTransferBackendDownloadUrl(absoluteHref);

    let nativeUrl = absoluteHref;
    try {
        if (isBackendUrl) {
            // Safari: navigate the gesture-backed tab to the stream URL and let
            // the browser follow the 302 — more reliable than resolving Location
            // via fetch then loading R2 in an iframe.
            if (!(preOpenedWindow || isSafariLike())) {
                const presigned = await resolveStreamPresignedUrl(absoluteHref);
                if (presigned) nativeUrl = presigned;
            }
        }

        const useNative =
            isPresignedOrStorageUrl(nativeUrl) ||
            isBackendUrl ||
            !shouldUseBlobDownload(fileSize);

        if (useNative) {
            return downloadNative(nativeUrl, preOpenedWindow);
        }

        try {
            const blob = await fetchTransferFileBlob(absoluteHref);
            if (blob) {
                closeDownloadPlaceholder(preOpenedWindow);
                return saveBlobAsDownload(blob, fileName);
            }
        } catch (err) {
            console.warn('[download] blob path failed:', err?.message || err);
        }

        return downloadNative(nativeUrl, preOpenedWindow);
    } catch (err) {
        closeDownloadPlaceholder(preOpenedWindow);
        throw err;
    }
}
