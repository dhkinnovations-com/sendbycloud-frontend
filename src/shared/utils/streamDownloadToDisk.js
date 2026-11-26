/* eslint-disable */
import {
  isSafariLike,
  openDownloadPlaceholder,
  navigateDownloadWindow,
  closeDownloadPlaceholder,
} from './safariNativeDownload';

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

  if (isSafariLike()) {
    const win = openDownloadPlaceholder();
    if (!navigateDownloadWindow(win, url)) {
      closeDownloadPlaceholder(win);
      window.location.assign(url);
    }
  } else {
    const a = document.createElement('a');
    a.style.display = 'none';
    a.href = url;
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

  // Immediately simulate 100% progress so the UI knows it's "done" (handed off to browser)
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
    method: isSafariLike() ? 'safari-window' : 'native-browser'
  };
}
