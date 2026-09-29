import { prepareDownloadNavigateUrl } from '../utils/resolveBrowserDownloadUrl';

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
