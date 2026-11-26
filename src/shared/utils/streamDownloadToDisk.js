/* eslint-disable */
import { isSafariLike } from './safariNativeDownload';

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

  // Safari: fetch into a blob so we can use same-origin object URL + download attr (no new tab).
  if (isSafariLike()) {
    const res = await fetch(url, { credentials: 'omit', mode: 'cors', signal });
    if (!res.ok) throw new Error(`Download failed (${res.status})`);
    const blob = await res.blob();
    triggerBrowserDownload(blob, fileName);
    if (onProgress) {
      onProgress({
        downloadedBytes: 100,
        totalBytes: 100,
        progress: 1,
        speedBytesPerSecond: 0
      });
    }
    return { success: true, method: 'fetch-blob' };
  }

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
    method: 'native-browser'
  };
}
