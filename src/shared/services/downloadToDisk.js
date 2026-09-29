import {
    prepareDownloadNavigateUrl,
    absolutizeTransferApiUrl,
} from '../utils/resolveBrowserDownloadUrl';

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

async function downloadViaFetch(href, fileName) {
    const response = await fetch(href, {
        credentials: 'include',
        mode: 'cors',
    });

    if (!response.ok) {
        let detail = '';
        try {
            const text = await response.text();
            const json = JSON.parse(text);
            detail = json.msg || json.message || text.slice(0, 120);
        } catch {
            /* ignore parse errors */
        }
        throw new Error(
            detail
                ? `Download failed (${response.status}): ${detail}`
                : `Download failed (${response.status})`
        );
    }

    const blob = await response.blob();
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

function downloadViaAnchor(href, fileName) {
    const a = document.createElement('a');
    a.style.display = 'none';
    a.href = href;
    a.rel = 'noopener';
    if (fileName) {
        a.download = fileName;
    }
    document.body.appendChild(a);
    a.click();

    setTimeout(() => {
        if (a.parentNode) {
            a.parentNode.removeChild(a);
        }
    }, 100);

    return { success: true, method: 'native-browser' };
}

export async function downloadToDisk({
    url,
    fileName,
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

    // API stream/download routes are not HTML pages — never navigate the tab to them.
    if (isTransferBackendDownloadUrl(absoluteHref)) {
        return downloadViaFetch(absoluteHref, fileName);
    }

    return downloadViaAnchor(absoluteHref, fileName);
}
