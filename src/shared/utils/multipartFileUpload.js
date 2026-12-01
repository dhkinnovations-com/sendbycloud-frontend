/* eslint-disable */
/**
 * Client-side multipart upload into an existing transfer shortId (R2 path prefix).
 * Shared by home send flow and paid showcase editor.
 */

const DEFAULT_CHUNK = 10 * 1024 * 1024;
const CONCURRENCY = 3;
const MAX_PART_RETRIES = 7;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function uploadFilePart(file, uploadId, key, partNumber, chunkSize, partUrl, onProgressDelta, retryCount = 0) {
  return new Promise((resolve, reject) => {
    if (!partUrl || typeof partUrl !== "string") {
      reject(new Error(`Missing upload URL for part ${partNumber}`));
      return;
    }

    const start = (partNumber - 1) * chunkSize;
    const end = Math.min(start + chunkSize, file.size);
    const chunk = file.slice(start, end);

    const xhr = new XMLHttpRequest();
    let lastLoaded = 0;
    let committedBytes = 0;
    let handled = false;

    const handleFailure = async (errorMsg) => {
      if (handled) return;
      handled = true;

      if (committedBytes > 0 && onProgressDelta) {
        onProgressDelta(-committedBytes);
      }

      if (retryCount < MAX_PART_RETRIES) {
        const delay = Math.min(10000, 1000 * 2 ** retryCount);
        await sleep(delay);
        try {
          const retried = await uploadFilePart(
            file,
            uploadId,
            key,
            partNumber,
            chunkSize,
            partUrl,
            onProgressDelta,
            retryCount + 1
          );
          resolve(retried);
        } catch (err) {
          reject(err);
        }
        return;
      }

      reject(new Error(`${errorMsg} (part ${partNumber})`));
    };

    xhr.upload.addEventListener("progress", (event) => {
      if (!event.lengthComputable || !onProgressDelta) return;
      let loaded = Math.min(event.loaded, chunk.size);
      const delta = loaded - lastLoaded;
      lastLoaded = loaded;
      committedBytes += delta;
      onProgressDelta(delta);
    });

    xhr.onreadystatechange = () => {
      if (xhr.readyState !== 4) return;

      if (xhr.status === 0) {
        handleFailure("Network error — check connection or try again");
        return;
      }

      if (xhr.status >= 200 && xhr.status < 300) {
        if (handled) return;
        handled = true;
        const etag = xhr.getResponseHeader("ETag");
        if (!etag) {
          reject(new Error(`No ETag for part ${partNumber}`));
          return;
        }
        resolve({ PartNumber: partNumber, ETag: etag.replace(/"/g, "") });
        return;
      }

      handleFailure(`Upload part ${partNumber} failed (${xhr.status})`);
    };

    xhr.onerror = () => {
      handleFailure("Network error during upload");
    };

    xhr.open("PUT", partUrl);
    chunk
      .arrayBuffer()
      .then((buf) => xhr.send(buf))
      .catch(reject);
  });
}

export async function uploadFileToTransfer(file, transferShortId, api, { onProgressDelta, onPhase } = {}) {
  const { initiateMultipart, getAllPartUrls, completeMultipart } = api;

  let chunkSize = DEFAULT_CHUNK;
  const required = Math.ceil(file.size / 9500);
  if (chunkSize < required) chunkSize = required;

  onPhase?.("initiating");
  const res = await initiateMultipart({
    fileName: file.webkitRelativePath || file.name,
    fileType: file.type || "application/octet-stream",
    transferId: transferShortId,
  }).unwrap();

  const { uploadId, key } = res;
  const totalParts = Math.ceil(file.size / chunkSize) || 1;

  onPhase?.("parts");
  const partsRes = await getAllPartUrls({ uploadId, key, totalParts }).unwrap();
  const urls = partsRes?.urls;

  if (!Array.isArray(urls) || urls.length < totalParts) {
    throw new Error(
      `Could not get upload URLs from server (got ${Array.isArray(urls) ? urls.length : 0}, need ${totalParts})`
    );
  }

  onPhase?.("uploading");

  const parts = [];
  const queue = Array.from({ length: totalParts }, (_, i) => i + 1);

  await new Promise((resolve, reject) => {
    let active = 0;
    let failed = false;

    const pump = () => {
      if (failed) return;
      while (active < CONCURRENCY && queue.length > 0) {
        const partNumber = queue.shift();
        active += 1;
        uploadFilePart(file, uploadId, key, partNumber, chunkSize, urls[partNumber - 1], onProgressDelta)
          .then((part) => {
            parts.push(part);
            active -= 1;
            if (queue.length === 0 && active === 0) {
              resolve();
            } else {
              pump();
            }
          })
          .catch((err) => {
            failed = true;
            reject(err);
          });
      }
    };
    pump();
  });

  const sortedParts = [...parts].sort((a, b) => a.PartNumber - b.PartNumber);
  await completeMultipart({ uploadId, key, parts: sortedParts }).unwrap();

  return {
    name: file.name,
    key,
    size: file.size,
  };
}

export const filterVideoFiles = (fileList) => {
  const all = Array.from(fileList || []);
  const videos = all.filter((f) => {
    if (!f || !f.size) return false;
    if (f.type?.startsWith("video/")) return true;
    if (f.type === "application/octet-stream" && /\.(mp4|mov|webm|mkv|m4v|avi)$/i.test(f.name || "")) return true;
    return /\.(mp4|mov|webm|mkv|m4v|avi)$/i.test(f.name || "");
  });
  if (videos.length) return videos;
  return all.filter((f) => f && f.size > 0);
};
