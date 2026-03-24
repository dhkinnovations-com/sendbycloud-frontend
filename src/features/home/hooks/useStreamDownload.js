import { useRef, useState, useCallback } from 'react';
import { downloadToDisk, downloadToDiskMultipart } from '../../../shared/services/downloadToDisk';
import {
  useStartDownloadSessionMutation,
  useCompleteDownloadSessionMutation,
  useCancelDownloadSessionMutation,
  useDownloadPartMutation
} from '../api/downloadApi';

const MULTIPART_THRESHOLD = 5 * 1024 * 1024; // 5 MB

export function useStreamDownload() {
  const [status, setStatus] = useState('idle');
  const [downloadProgress, setDownloadProgress] = useState(0);
  const [downloadedBytes, setDownloadedBytes] = useState(0);
  const [totalBytes, setTotalBytes] = useState(0);
  const [downloadSpeed, setDownloadSpeed] = useState(0);
  const [downloadError, setDownloadError] = useState(null);

  const [startSession] = useStartDownloadSessionMutation();
  const [completeSession] = useCompleteDownloadSessionMutation();
  const [cancelSession] = useCancelDownloadSessionMutation();
  const [downloadPart] = useDownloadPartMutation();   // ← you need this now

  const abortRef = useRef(null);

  const startDownload = useCallback(async ({
    url,           // used for small files
    file,          // { size, fileName, objectKey, contentType } — used for multipart
    fileName,      // fallback if file not provided
    transferId,
    downloadSessionId,
    password
  }) => {
    setStatus('preparing');
    setDownloadProgress(0);
    setDownloadedBytes(0);
    setTotalBytes(0);
    setDownloadSpeed(0);
    setDownloadError(null);

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      console.log('🔍 Download decision:', {
        fileSize: file?.size,
        isLarge: (file?.size || 0) > 5 * 1024 * 1024,
        hasFile: !!file,
        hasDownloadPart: !!downloadPart,
        url: url?.slice(0, 60)
      });
      console.log('file object:', JSON.stringify(file, null, 2));

      // Fire backend notification without blocking
      startSession({ id: transferId, downloadSessionId }).unwrap().catch(err => {
        console.error('startSession failed:', err);
      });

      setStatus('downloading');

      const resolvedFileName = file?.fileName || file?.name || fileName;
      const fileSize = file?.size || 0;
      const isLarge = fileSize > MULTIPART_THRESHOLD;

      const onProgress = ({ downloadedBytes, totalBytes, progress, speedBytesPerSecond }) => {
        setDownloadedBytes(downloadedBytes);
        setTotalBytes(totalBytes);
        setDownloadProgress(Math.round(progress));
        setDownloadSpeed(speedBytesPerSecond || 0);
      };

      let result;

      if (isLarge && file && downloadPart) {
        result = await downloadToDiskMultipart({
          shortId: transferId,
          file,
          password,
          signal: controller.signal,
          downloadPart,
          onProgress
        });
      } else {
        result = await downloadToDisk({
          url,
          fileName: resolvedFileName,
          signal: controller.signal,
          onProgress
        });
      }

      setDownloadProgress(100);
      setStatus('completed');

      completeSession({ id: transferId, downloadSessionId }).unwrap().catch(err => {
        console.error('completeSession failed:', err);
      });

      return result;

    } catch (error) {
      if (error?.name === 'AbortError') {
        setStatus('cancelled');
        cancelSession({ id: transferId, downloadSessionId }).unwrap().catch(() => {});
      } else {
        setStatus('failed');
        setDownloadError(error?.message || 'Download failed');
        cancelSession({ id: transferId, downloadSessionId }).unwrap().catch(() => {});
      }
      throw error;
    } finally {
      abortRef.current = null;
    }
  }, [startSession, completeSession, cancelSession, downloadPart]);

  const cancelDownload = useCallback(() => {
    abortRef.current?.abort();
  }, []);

  return {
    status,
    isDownloading: status === 'preparing' || status === 'downloading',
    isCompleted: status === 'completed',
    isCancelled: status === 'cancelled',
    isFailed: status === 'failed',
    downloadProgress,
    downloadedBytes,
    totalBytes,
    downloadSpeed,
    downloadError,
    startDownload,
    cancelDownload
  };
}