import {
    prepareDownloadNavigateUrl,
    absolutizeTransferApiUrl,
    isUnreliableDirectDownloadUrl,
} from '../utils/resolveBrowserDownloadUrl';
import {
    fetchTransferFileBlob,
    resolveStreamPresignedUrl,
    shouldUseBlobDownload,
} from '../utils/fetchTransferFile';

function isTransferBackendDownloadUrl(href) {
    try {
        const u = new URL(href);
        const host = u.hostname.toLowerCase();
        if (!host.includes('sendbycloud.com')) return false;
        return (
            u.pathname.includes('/api/transfer/stream') ||
            u.pathname.includes('/api/download/')
        );
    } catch {
        return false;
    }
}

function isPresignedOrStorageUrl(href) {
    if (!href) return false;
    try {
        const host = new URL(href).hostname.toLowerCase();
        if (isUnreliableDirectDownloadUrl(href)) return false;
        return (
            host.includes('r2.cloudflarestorage.com') ||
            host.includes('cloudflarestorage.com') ||
            href.includes('X-Amz-Algorithm=') ||
            href.includes('X-Amz-Signature=')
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
        if (fileName) {
            a.download = fileName;
        }
        document.body.appendChild(a);
        a.click();
    } finally {
        setTimeout(() => URL.revokeObjectURL(objectUrl), 60_000);
    }

    return { success: true, method: 'fetch-blob' };
}

/** Browser-native download; does not load the whole file into JS memory. */
function downloadViaHiddenFrame(href) {
    const iframe = document.createElement('iframe');
    iframe.style.cssText =
        'position:fixed;width:0;height:0;border:0;opacity:0;pointer-events:none';
    iframe.setAttribute('aria-hidden', 'true');
    iframe.src = href;
    document.body.appendChild(iframe);

    setTimeout(() => {
        if (iframe.parentNode) {
            iframe.parentNode.removeChild(iframe);
        }
    }, 120_000);

    return { success: true, method: 'native-stream' };
}

export async function downloadToDisk({
    url,
    fileName,
    fileSize,
    transferId,
    objectKey,
    key,
    password,
}) {
    const href = prepareDownloadNavigateUrl(url, {
        transferId,
        objectKey,
        key,
        password,
    });

    if (!href) {
        throw new Error('No download URL available');
    }

    const absoluteHref = absolutizeTransferApiUrl(href);
    const isBackendUrl = isTransferBackendDownloadUrl(absoluteHref);

    let nativeUrl = absoluteHref;

    if (isBackendUrl) {
        const presigned = await resolveStreamPresignedUrl(absoluteHref);
        if (presigned) {
            nativeUrl = presigned;
        }
    }

    const preferNativeStream =
        isPresignedOrStorageUrl(nativeUrl) ||
        isBackendUrl ||
        !shouldUseBlobDownload(fileSize);

    if (preferNativeStream) {
        return downloadViaHiddenFrame(nativeUrl);
    }

    try {
        const blob = await fetchTransferFileBlob(absoluteHref);
        if (blob) {
            return saveBlobAsDownload(blob, fileName);
        }
    } catch (err) {
        console.warn('[download] blob fetch failed:', err?.message || err);
    }

    return downloadViaHiddenFrame(nativeUrl);
}
