import { isTrustedTransferBackendRequestUrl } from './isTrustedStreamRequestUrl';
import { classifyTransferAccessHttpResponse } from './transferAccessSession';
import { TransferAccessError } from './fetchCredentialedTransferMedia';
import {
    logBlockedUrl,
    resolveDownloadNavigateUrl,
    resolvePreviewFetchUrl,
    isAppGeneratedBlobUrl,
} from './safeUrlPolicy';

const BLOB_DOWNLOAD_MAX_BYTES = 8 * 1024 * 1024;

export function shouldUseBlobDownload(fileSize) {
    if (fileSize == null || Number.isNaN(Number(fileSize))) return false;
    return Number(fileSize) <= BLOB_DOWNLOAD_MAX_BYTES;
}

function isDirectDownloadAssemblyUrl(url) {
    if (!url || typeof url !== 'string') return false;
    return (
        url.includes('/api/download/download-zip/') ||
        url.includes('/api/download/download-single-zip/')
    );
}

export async function resolveStreamPresignedUrl(url) {
    if (!url) return null;

    if (!isTrustedTransferBackendRequestUrl(url)) return resolveDownloadNavigateUrl(url);

    if (isDirectDownloadAssemblyUrl(url)) return null;

    for (const credentials of ['include', 'omit']) {
        try {
            const res = await fetch(url, {
                credentials,
                mode: 'cors',
                redirect: 'manual',
            });
            if (res.status === 302 || res.status === 301) {
                const location = res.headers.get('Location');
                if (location) {
                    const safe = resolveDownloadNavigateUrl(location);
                    if (!safe) {
                        logBlockedUrl('presign-redirect', location);
                        return null;
                    }
                    return safe;
                }
            }
        } catch {
            continue;
        }
    }
    return null;
}

async function fetchPresignedBlob(presignedUrl) {
    const safe = resolveDownloadNavigateUrl(presignedUrl);
    if (!safe) {
        logBlockedUrl('presigned-blob', presignedUrl);
        throw new Error('Download link is not allowed');
    }
    const res = await fetch(safe, { credentials: 'omit', mode: 'cors' });
    if (!res.ok) throw new Error(`Download failed (${res.status})`);
    return res.blob();
}

async function fetchViaManualRedirect(url, credentials) {
    const first = await fetch(url, {
        credentials,
        mode: 'cors',
        redirect: 'manual',
    });

    if (first.status === 401 || first.status === 403) {
        const kind = await classifyTransferAccessHttpResponse(first);
        throw new TransferAccessError('Transfer access required', kind);
    }

    if (first.status === 302 || first.status === 301) {
        const presigned = first.headers.get('Location');
        if (presigned) return fetchPresignedBlob(presigned);
    }

    if (first.type === 'opaqueredirect' || first.status === 0) return null;
    if (first.ok) return first.blob();

    throw new Error(`Download failed (${first.status})`);
}


export async function fetchTransferFileBlob(url) {
    if (!url || isAppGeneratedBlobUrl(url)) return null;

    const safeUrl = resolvePreviewFetchUrl(url);
    if (!safeUrl) {
        logBlockedUrl('fetch-transfer-blob', url);
        throw new Error('Preview URL is not allowed');
    }

    if (!isTrustedTransferBackendRequestUrl(safeUrl)) {
        const direct = await fetch(safeUrl, { credentials: 'omit', mode: 'cors' });
        if (!direct.ok) throw new Error(`Download failed (${direct.status})`);
        return direct.blob();
    }

    for (const credentials of ['include', 'omit']) {
        try {
            const blob = await fetchViaManualRedirect(safeUrl, credentials);
            if (blob) return blob;
        } catch {
            /* continue */
        }
    }

    for (const credentials of ['include', 'omit']) {
        try {
            const res = await fetch(safeUrl, {
                credentials,
                mode: 'cors',
                redirect: 'follow',
            });
            if (res.status === 401 || res.status === 403) {
                const kind = await classifyTransferAccessHttpResponse(res);
                throw new TransferAccessError('Transfer access required', kind);
            }
            if (res.ok) return res.blob();
        } catch (err) {
            if (err instanceof TransferAccessError) throw err;
        }
    }
    return null;
}