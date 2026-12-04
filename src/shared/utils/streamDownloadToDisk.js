/* eslint-disable */
import { isSafariLike, triggerSameTabDownload } from './safariNativeDownload';
import { SafeUrlError, logBlockedUrl, resolveDownloadNavigateUrl } from './safeUrlPolicy';

export const triggerBrowserDownload = (blob, fileName) => {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  if (fileName) a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};

export async function streamDownloadToDisk({
  url,
  fileName,
  onProgress,
  signal
}) {
  console.log("streamDownloadToDisk: Triggering native browser download for", fileName);

  const safeUrl = resolveDownloadNavigateUrl(url);
  if (!safeUrl) {
    logBlockedUrl('stream-download', url);
    throw new SafeUrlError('This download link is not allowed');
  }

  if (isSafariLike()) {
    if (!triggerSameTabDownload(safeUrl)) {
      throw new Error('Safari could not start the download');
    }
  } else {
    const a = document.createElement('a');
    a.style.display = 'none';
    a.href = safeUrl;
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
  }

  if (onProgress) {
    onProgress({
      downloadedBytes: 100,
      totalBytes: 100,
      progress: 1,
      speedBytesPerSecond: 0
    });
  }

  return {
    success: true,
    method: isSafariLike() ? 'safari-same-tab' : 'native-browser'
  };
}
