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
    triggerSameTabDownload,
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
        if (a.parentNode) a.parentNode.removeChild(a);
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
 * Prefer CDN / storage URLs that already send Content-Disposition: attachment
 * so Safari can save without leaving (or opening) a tab.
 */
function pickSafariNavigateUrl({ corsUrl, absoluteHref, url }) {
    const candidates = [
        corsUrl ? absolutizeTransferApiUrl(corsUrl) : null,
        absolutizeTransferApiUrl(url),
        absoluteHref,
    ].filter(Boolean);

    const cdnOrStorage = candidates.find(
        (u) => isUnreliableDirectDownloadUrl(u) || isPresignedOrStorageUrl(u)
    );
    return cdnOrStorage || absoluteHref;
}

export async function downloadToDisk({
    url,
    fileName,
    fileSize,
    transferId,
    objectKey,
    key,
    password,
    /** CDN / direct file URL — preferred Safari same-tab target. */
    corsUrl = null,
}) {
    const href = prepareDownloadNavigateUrl(url, {
        transferId,
        objectKey,
        key,
        password,
    });
    if (!href) throw new Error('No download URL available');

    const absoluteHref = absolutizeTransferApiUrl(href);
    const isBackendUrl = isTransferBackendDownloadUrl(absoluteHref);

    // Safari: no new tab. Same-tab navigation to an attachment URL keeps the SPA
    // and still starts the browser download (unlike hidden iframes / post-await blob clicks).
    if (isSafariLike()) {
        const target = pickSafariNavigateUrl({ corsUrl, absoluteHref, url });
        if (!triggerSameTabDownload(target)) {
            throw new Error('Safari could not start the download');
        }
        return { success: true, method: 'safari-same-tab' };
    }

    let nativeUrl = absoluteHref;
    if (isBackendUrl) {
        const presigned = await resolveStreamPresignedUrl(absoluteHref);
        if (presigned) nativeUrl = presigned;
    }

    const useNative =
        isPresignedOrStorageUrl(nativeUrl) ||
        isBackendUrl ||
        !shouldUseBlobDownload(fileSize);

    if (useNative) {
        return downloadViaHiddenFrame(nativeUrl);
    }

    try {
        const blob = await fetchTransferFileBlob(absoluteHref);
        if (blob) return saveBlobAsDownload(blob, fileName);
    } catch (err) {
        console.warn('[download] blob path failed:', err?.message || err);
    }

    return downloadViaHiddenFrame(nativeUrl);
}
