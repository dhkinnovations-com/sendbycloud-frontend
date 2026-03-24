async function saveBlobFallback(blob, fileName) {
  const blobUrl = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = blobUrl;
  link.download = fileName;
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  setTimeout(() => URL.revokeObjectURL(blobUrl), 5000);
}

function createSpeedTracker() {
  let lastTime = performance.now();
  let lastBytes = 0;
  let smoothedSpeed = 0;

  return function getSpeed(downloadedBytes) {
    const now = performance.now();
    const elapsedSec = (now - lastTime) / 1000;

    if (elapsedSec <= 0) return smoothedSpeed;

    const deltaBytes = downloadedBytes - lastBytes;
    const currentSpeed = deltaBytes / elapsedSec;

    lastTime = now;
    lastBytes = downloadedBytes;

    const alpha = 0.12;
    if (smoothedSpeed === 0) {
      smoothedSpeed = currentSpeed;
    } else {
      smoothedSpeed = smoothedSpeed * (1 - alpha) + currentSpeed * alpha;
    }

    return smoothedSpeed;
  };
}

export async function downloadToDisk({
  url,
  fileName,
  onProgress,
  signal
}) {
  let writable = null;
  let chunks = [];
  const canStreamToDisk =
    typeof window !== 'undefined' && typeof window.showSaveFilePicker === 'function';

  try {
    console.log(`downloadToDisk: Starting download for ${fileName}`);

    // Start fetch concurrently to hide network latency
    const fetchPromise = fetch(url, { signal });

    if (canStreamToDisk) {
      const fileHandle = await window.showSaveFilePicker({
        suggestedName: fileName
      });
      writable = await fileHandle.createWritable();
    }

    const response = await fetchPromise;
    if (!response.ok) throw new Error(`Fetch failed with status ${response.status}`);
    if (!response.body) throw new Error('Response body is null');

    const reader = response.body.getReader();
    const contentLength = Number(response.headers.get('Content-Length')) || 0;

    let downloadedBytes = 0;
    let lastProgressEmit = 0;
    const getSpeed = createSpeedTracker();

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      downloadedBytes += value.byteLength;

      if (writable) {
        await writable.write(value);
      } else {
        chunks.push(value);
      }

      if (onProgress) {
        const now = performance.now();

        if (
          now - lastProgressEmit > 150 ||
          (contentLength && downloadedBytes >= contentLength)
        ) {
          lastProgressEmit = now;

          onProgress({
            downloadedBytes,
            totalBytes: contentLength,
            progress: contentLength
              ? Math.min(100, (downloadedBytes / contentLength) * 100)
              : 0,
            speedBytesPerSecond: getSpeed(downloadedBytes)
          });
        }
      }
    }

    if (writable) {
      await writable.close();
    } else {
      const blob = new Blob(chunks, {
        type: response.headers.get('Content-Type') || 'application/octet-stream'
      });
      await saveBlobFallback(blob, fileName);
      chunks = [];
    }

    if (onProgress) {
      onProgress({
        downloadedBytes,
        totalBytes: contentLength || downloadedBytes,
        progress: 100,
        speedBytesPerSecond: 0
      });
    }

    return {
      success: true,
      method: writable ? 'stream-to-disk' : 'buffered'
    };
  } catch (error) {
    if (writable) {
      try {
        await writable.abort();
      } catch (_) {}
    }

    if (error.name === 'AbortError') {
      console.log('downloadToDisk: Download cancelled.');
      throw error;
    }

    console.error('downloadToDisk: Error during download:', error);
    throw error;
  }
}

export async function downloadToDiskMultipart({
  shortId,
  file,
  password,
  onProgress,
  signal,
  downloadPart
}) {
  const totalSize = file.size || 0;
  const fileName = file.fileName || file.name || 'download';

  if (totalSize === 0) {
    throw new Error('File size is 0 or unknown.');
  }

  const isMobile =
    typeof window !== 'undefined' ? window.innerWidth < 640 : false;

  const canStreamToDisk =
    typeof window !== 'undefined' && typeof window.showSaveFilePicker === 'function';

  const measureDownloadSpeed = async () => {
    try {
      const connection =
        navigator?.connection ||
        navigator?.mozConnection ||
        navigator?.webkitConnection;

      const downlinkMbps = connection?.downlink || null;

      let chunkSize;
      let concurrencyLimit;

      if (isMobile) {
        if (!downlinkMbps || downlinkMbps <= 10) {
          chunkSize = 4 * 1024 * 1024;
          concurrencyLimit = 2;
        } else if (downlinkMbps <= 50) {
          chunkSize = 8 * 1024 * 1024;
          concurrencyLimit = 4;
        } else {
          chunkSize = 12 * 1024 * 1024;
          concurrencyLimit = 5;
        }
      } else {
        if (!downlinkMbps || downlinkMbps <= 20) {
          chunkSize = 8 * 1024 * 1024;
          concurrencyLimit = 3;
        } else if (downlinkMbps <= 100) {
          chunkSize = 16 * 1024 * 1024;
          concurrencyLimit = 6;
        } else if (downlinkMbps <= 300) {
          chunkSize = 24 * 1024 * 1024;
          concurrencyLimit = 8;
        } else {
          chunkSize = 32 * 1024 * 1024;
          concurrencyLimit = 10;
        }
      }

      return { chunkSize, concurrencyLimit };
    } catch {
      return {
        chunkSize: isMobile ? 8 * 1024 * 1024 : 16 * 1024 * 1024,
        concurrencyLimit: isMobile ? 4 : 6
      };
    }
  };

  const adaptive = await measureDownloadSpeed();
  const PART_SIZE = adaptive.chunkSize;
  const CONCURRENCY_LIMIT = adaptive.concurrencyLimit;

  const numParts = Math.ceil(totalSize / PART_SIZE);
  const chunks = canStreamToDisk ? null : new Array(numParts);

  let downloadedBytes = 0;
  let lastProgressEmit = 0;
  const getSpeed = createSpeedTracker();

  const emitProgress = (force = false) => {
    if (!onProgress) return;

    const now = performance.now();
    if (!force && now - lastProgressEmit < 150 && downloadedBytes < totalSize) {
      return;
    }

    lastProgressEmit = now;

    onProgress({
      downloadedBytes,
      totalBytes: totalSize,
      progress: Math.min(100, (downloadedBytes / totalSize) * 100),
      speedBytesPerSecond: getSpeed(downloadedBytes)
    });
  };

  let writablePromise = Promise.resolve(null);

  try {
    if (canStreamToDisk) {
      writablePromise = window.showSaveFilePicker({ suggestedName: fileName })
        .then(handle => handle.createWritable());
    }

    const fetchPart = async (partIdx, retryCount = 0) => {
      if (signal?.aborted) {
        const abortErr = new Error('Download aborted');
        abortErr.name = 'AbortError';
        throw abortErr;
      }

      const start = partIdx * PART_SIZE;
      const end = Math.min(start + PART_SIZE, totalSize);
      const actualPartSize = end - start;

      try {
        const response = await downloadPart({
          id: shortId,
          key: file.objectKey || file.key || file.fileKey,
          partNumber: partIdx + 1,
          partSize: actualPartSize,
          password
        }).unwrap();

        if (!response?.status || !response?.url) {
          throw new Error(`Failed to get URL for part ${partIdx + 1}`);
        }

        return new Promise((resolve, reject) => {
          const xhr = new XMLHttpRequest();
          let lastLoaded = 0;

          xhr.responseType = 'arraybuffer';

          xhr.addEventListener('progress', (event) => {
            if (signal?.aborted) {
              xhr.abort();
              return;
            }
            const delta = event.loaded - lastLoaded;
            lastLoaded = event.loaded;
            
            downloadedBytes += delta;
            emitProgress();
          });

          xhr.onreadystatechange = () => {
            if (xhr.readyState !== 4) return;

            if (xhr.status >= 200 && xhr.status < 300) {
              const buffer = xhr.response;
              
              if (buffer.byteLength !== actualPartSize && end !== totalSize) {
                downloadedBytes -= lastLoaded;
                reject(new Error(`Part ${partIdx + 1} size mismatch. Expected ${actualPartSize}, got ${buffer.byteLength}`));
                return;
              }

              resolve({
                partIdx,
                buffer
              });
            } else if (xhr.status !== 0) { // 0 is abort
              downloadedBytes -= lastLoaded;
              reject(new Error(`Failed to fetch part ${partIdx + 1}, status ${xhr.status}`));
            }
          };

          xhr.onerror = () => {
            downloadedBytes -= lastLoaded;
            reject(new Error('Network error'));
          };

          xhr.open('GET', response.url, true);
          xhr.setRequestHeader('Range', `bytes=${start}-${end - 1}`);
          xhr.send();

          if (signal) {
             signal.addEventListener('abort', () => {
                 xhr.abort();
                 reject(new Error('Download aborted'));
             });
          }
        });
      } catch (err) {
        if (err?.name === 'AbortError') throw err;

        if (retryCount < 3) {
          await new Promise(resolve =>
            setTimeout(resolve, 400 * Math.pow(2, retryCount))
          );
          return fetchPart(partIdx, retryCount + 1);
        }

        throw err;
      }
    };

    const queue = Array.from({ length: numParts }, (_, i) => i);

    const worker = async () => {
      while (queue.length > 0 && !signal?.aborted) {
        const partIdx = queue.shift();
        if (typeof partIdx !== 'number') return;

        const result = await fetchPart(partIdx);
        const actualWritable = await writablePromise;

        if (actualWritable) {
          await actualWritable.write({
            type: 'write',
            position: result.partIdx * PART_SIZE,
            data: result.buffer
          });
          emitProgress(true);
        } else {
          if (chunks) {
            chunks[result.partIdx] = new Blob([result.buffer], {
              type: file.contentType || 'application/octet-stream'
            });
          }
          emitProgress(true);
        }
      }
    };

    const workers = Array.from(
      { length: Math.min(CONCURRENCY_LIMIT, numParts) },
      () => worker()
    );

    await Promise.all(workers);

    if (signal?.aborted) {
      const abortErr = new Error('Download aborted');
      abortErr.name = 'AbortError';
      throw abortErr;
    }

    const finalWritable = await writablePromise;
    if (finalWritable) {
      await finalWritable.close();
    } else if (!canStreamToDisk && chunks) {
      const finalBlob = new Blob(chunks, {
        type: file.contentType || 'application/octet-stream'
      });
      await saveBlobFallback(finalBlob, fileName);
    }

    emitProgress(true);

    return {
      success: true,
      method: (await writablePromise) ? 'multipart-stream-to-disk' : 'multipart'
    };
  } catch (error) {
    let finalWritable;
    try {
        finalWritable = await writablePromise;
    } catch (_) {}

    if (finalWritable) {
      try {
        await finalWritable.abort();
      } catch (_) {}
    }

    if (error?.name === 'AbortError') {
      throw error;
    }

    console.error('downloadToDiskMultipart: Error during download:', error);
    throw error;
  }
}