/**
 * Fetch file bytes from transfer API stream/download URLs.
 * Stream routes often 302 to R2 presigned URLs — credentialed fetch cannot follow those (CORS * + credentials).
 */

const BLOB_DOWNLOAD_MAX_BYTES = 8 * 1024 * 1024;

export function shouldUseBlobDownload(fileSize) {
    if (fileSize == null || Number.isNaN(Number(fileSize))) return false;
    return Number(fileSize) <= BLOB_DOWNLOAD_MAX_BYTES;
}

/** Resolve stream/download API URL to a presigned storage URL (no response body). */
export async function resolveStreamPresignedUrl(url) {
    if (!url) return null;

    const isTransferApi =
        url.includes('/api/transfer/stream') || url.includes('/api/download/');
    if (!isTransferApi) {
        return url;
    }

    for (const credentials of ['include', 'omit']) {
        try {
            const res = await fetch(url, {
                credentials,
                mode: 'cors',
                redirect: 'manual',
            });
            if (res.status === 302 || res.status === 301) {
                const location = res.headers.get('Location');
                if (location) return location;
            }
        } catch {
            /* try next */
        }
    }

    return null;
}

async function fetchPresignedBlob(presignedUrl) {
    const second = await fetch(presignedUrl, {
        credentials: 'omit',
        mode: 'cors',
    });
    if (!second.ok) {
        throw new Error(`Download failed (${second.status})`);
    }
    return second.blob();
}

async function fetchViaManualRedirect(url, credentials) {
    const first = await fetch(url, {
        credentials,
        mode: 'cors',
        redirect: 'manual',
    });

    if (first.status === 302 || first.status === 301) {
        const presigned = first.headers.get('Location');
        if (presigned) {
            return fetchPresignedBlob(presigned);
        }
    }

    if (first.type === 'opaqueredirect' || first.status === 0) {
        return null;
    }

    if (first.ok) {
        return first.blob();
    }

    let detail = '';
    try {
        detail = await first.text();
    } catch {
        /* ignore */
    }
    throw new Error(
        detail
            ? `Download failed (${first.status}): ${detail.slice(0, 120)}`
            : `Download failed (${first.status})`
    );
}

/** In-memory fetch — only for small files / previews. */
export async function fetchTransferFileBlob(url) {
    if (!url || url.startsWith('blob:')) {
        return null;
    }

    const isTransferApi =
        url.includes('/api/transfer/stream') || url.includes('/api/download/');

    if (!isTransferApi) {
        const direct = await fetch(url, { credentials: 'omit', mode: 'cors' });
        if (!direct.ok) {
            throw new Error(`Download failed (${direct.status})`);
        }
        return direct.blob();
    }

    try {
        const blob = await fetchViaManualRedirect(url, 'include');
        if (blob) return blob;
    } catch (err) {
        if (!String(err?.message || '').includes('Download failed')) {
            throw err;
        }
    }

    try {
        const blob = await fetchViaManualRedirect(url, 'omit');
        if (blob) return blob;
    } catch (err) {
        if (!String(err?.message || '').includes('Download failed')) {
            throw err;
        }
    }

    try {
        const followed = await fetch(url, {
            credentials: 'omit',
            mode: 'cors',
            redirect: 'follow',
        });
        if (followed.ok) {
            return followed.blob();
        }
    } catch {
        /* fall through */
    }

    return null;
}
