const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

/**
 * Same tier table as upload (`useFileTransfer`) for consistent throughput tuning.
 * @param {number} speedBps
 * @param {boolean} isMobile
 */
export function chunkAndConcurrencyFromSpeedBps(speedBps, isMobile) {
  const speedMbps = (speedBps * 8) / (1024 * 1024);

  const MIN_CHUNK = 8 * 1024 * 1024;
  const MAX_CHUNK = isMobile ? 32 * 1024 * 1024 : 128 * 1024 * 1024;
  const chunkSize = Math.round(clamp(speedBps * 0.5, MIN_CHUNK, MAX_CHUNK));

  let concurrencyLimit;
  if (speedMbps < 20) {
    concurrencyLimit = isMobile ? 2 : 4;
  } else if (speedMbps < 50) {
    concurrencyLimit = isMobile ? 3 : 8;
  } else if (speedMbps < 100) {
    concurrencyLimit = isMobile ? 4 : 12;
  } else if (speedMbps < 200) {
    concurrencyLimit = isMobile ? 5 : 18;
  } else if (speedMbps < 400) {
    concurrencyLimit = isMobile ? 6 : 24;
  } else if (speedMbps < 600) {
    concurrencyLimit = isMobile ? 7 : 32;
  } else {
    concurrencyLimit = isMobile ? 8 : 40;
  }

  return { chunkSize, concurrencyLimit };
}

/** Backend `get-all-download-part-urls` allows at most 1000 parts. */
export function enforceMaxPartCount(totalSize, partSize, maxParts = 1000) {
  if (totalSize <= 0 || partSize <= 0) return partSize;
  const n = Math.ceil(totalSize / partSize);
  if (n <= maxParts) return partSize;
  return Math.ceil(totalSize / maxParts);
}
