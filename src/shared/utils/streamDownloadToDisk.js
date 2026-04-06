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
  console.log("streamDownloadToDisk: Starting in-browser download for", fileName);

  const chunks = [];
  let response;

  try {
    response = await fetch(url, { signal });

    if (!response.ok) {
      throw new Error(`Download failed with status ${response.status}`);
    }

    if (!response.body) {
      throw new Error('Readable stream is not available on this response');
    }

    const contentLengthHeader = response.headers.get('Content-Length');
    const totalBytes = contentLengthHeader ? Number(contentLengthHeader) : 0;

    const reader = response.body.getReader();

    let downloadedBytes = 0;
    const startTime = performance.now();

    while (true) {
      const { done, value } = await reader.read();

      if (done) break;

      chunks.push(value);
      downloadedBytes += value.byteLength;

      const elapsedSeconds = (performance.now() - startTime) / 1000;
      const speedBytesPerSecond =
        elapsedSeconds > 0 ? downloadedBytes / elapsedSeconds : 0;

      onProgress?.({
        downloadedBytes,
        totalBytes,
        progress: totalBytes > 0 ? downloadedBytes / totalBytes : 0,
        speedBytesPerSecond
      });
    }

    const blob = new Blob(chunks, { type: 'application/octet-stream' });
    triggerBrowserDownload(blob, fileName);

    return {
      success: true,
      downloadedBytes,
      totalBytes,
      method: 'blob-stream'
    };
  } catch (error) {
    if (error.name === 'AbortError') {
      console.log('streamDownloadToDisk: Download cancelled.');
    } else {
      console.error('streamDownloadToDisk: Error during download:', error);
    }
    throw error;
  }
}

