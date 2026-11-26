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
import { isSafariLike } from '../utils/safariNativeDownload';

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
 * Safari: fetch bytes then save via same-origin blob: URL + <a download>.
 * Avoids new tabs and broken hidden-iframe downloads for audio/video.
 */
async function downloadViaBlobInPage(urls, fileName) {
    const tried = new Set();
    for (const candidate of urls) {
        if (!candidate || tried.has(candidate)) continue;
        tried.add(candidate);

        let fetchUrl = candidate;
        try {
            if (isTransferBackendDownloadUrl(candidate)) {
                const presigned = await resolveStreamPresignedUrl(candidate);
                if (presigned) fetchUrl = presigned;
            }
            const blob = await fetchTransferFileBlob(fetchUrl);
            if (blob) return saveBlobAsDownload(blob, fileName);
        } catch (err) {
            console.warn('[download] Safari blob candidate failed:', err?.message || err);
        }
    }
    return null;
}

export async function downloadToDisk({
    url,
    fileName,
    fileSize,
    transferId,
    objectKey,
    key,
    password,
    /** Optional CORS-friendly URL (e.g. CDN) preferred for Safari blob fetch. */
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
    const absoluteCors = corsUrl ? absolutizeTransferApiUrl(corsUrl) : null;
    const isBackendUrl = isTransferBackendDownloadUrl(absoluteHref);

    // Safari: stay on the page — blob object URLs honor the download attribute.
    if (isSafariLike()) {
        const blobResult = await downloadViaBlobInPage(
            [
                // CDN often has Access-Control-Allow-Origin: * (best for Safari fetch)
                absoluteCors && isUnreliableDirectDownloadUrl(absoluteCors)
                    ? absoluteCors
                    : null,
                absoluteCors,
                absoluteHref,
                absolutizeTransferApiUrl(url),
            ].filter(Boolean),
            fileName
        );
        if (blobResult) return blobResult;
        console.warn('[download] Safari blob path exhausted; falling back to iframe');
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
