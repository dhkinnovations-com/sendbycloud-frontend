const BLOB_DOWNLOAD_MAX_BYTES = 8 * 1024 * 1024;

export function shouldUseBlobDownload(fileSize) {
    if (fileSize == null || Number.isNaN(Number(fileSize))) return false;
    return Number(fileSize) <= BLOB_DOWNLOAD_MAX_BYTES;
}

export async function resolveStreamPresignedUrl(url) {
    if (!url) return null;

    const isTransferApi =
        url.includes('/api/transfer/stream') || url.includes('/api/download/');
    if (!isTransferApi) return url;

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
            continue;
        }
    }

    return null;
}

async function fetchPresignedBlob(presignedUrl) {
    const res = await fetch(presignedUrl, { credentials: 'omit', mode: 'cors' });
    if (!res.ok) throw new Error(`Download failed (${res.status})`);
    return res.blob();
}

async function fetchViaManualRedirect(url, credentials) {
    const first = await fetch(url, {
        credentials,
        mode: 'cors',
        redirect: 'manual',
    });

    if (first.status === 302 || first.status === 301) {
        const presigned = first.headers.get('Location');
        if (presigned) return fetchPresignedBlob(presigned);
    }

    if (first.type === 'opaqueredirect' || first.status === 0) return null;
    if (first.ok) return first.blob();

    throw new Error(`Download failed (${first.status})`);
}


export async function fetchTransferFileBlob(url) {
    if (!url || url.startsWith('blob:')) return null;

    const isTransferApi =
        url.includes('/api/transfer/stream') || url.includes('/api/download/');

    if (!isTransferApi) {
        const direct = await fetch(url, { credentials: 'omit', mode: 'cors' });
        if (!direct.ok) throw new Error(`Download failed (${direct.status})`);
        return direct.blob();
    }

    for (const credentials of ['include', 'omit']) {
        try {
            const blob = await fetchViaManualRedirect(url, credentials);
            if (blob) return blob;
        } catch {
            /* continue */
        }
    }

    for (const credentials of ['include', 'omit']) {
        try {
            const res = await fetch(url, {
                credentials,
                mode: 'cors',
                redirect: 'follow',
            });
            if (res.ok) return res.blob();
        } catch {
            /* continue */
        }
    }

    return null;
}
