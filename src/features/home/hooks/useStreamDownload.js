import { useRef, useState, useCallback } from 'react';
import { streamDownloadToDisk } from '../../../shared/utils/streamDownloadToDisk';
import {
  useStartDownloadSessionMutation,
  useCompleteDownloadSessionMutation,
  useCancelDownloadSessionMutation
} from '../api/downloadApi';

export function useStreamDownload() {
  const [status, setStatus] = useState('idle'); // idle | preparing | downloading | completed | cancelled | failed
  const [downloadProgress, setDownloadProgress] = useState(0);
  const [downloadedBytes, setDownloadedBytes] = useState(0);
  const [totalBytes, setTotalBytes] = useState(0);
  const [downloadSpeed, setDownloadSpeed] = useState(0);
  const [downloadError, setDownloadError] = useState(null);

  const [startSession] = useStartDownloadSessionMutation();
  const [completeSession] = useCompleteDownloadSessionMutation();
  const [cancelSession] = useCancelDownloadSessionMutation();

  const abortRef = useRef(null);

  const startDownload = useCallback(async ({ url, fileName, transferId, downloadSessionId }) => {
    setStatus('preparing');
    setDownloadProgress(0);
    setDownloadedBytes(0);
    setTotalBytes(0);
    setDownloadSpeed(0);
    setDownloadError(null);

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      // Run backend notification in background to save latency
      startSession({ id: transferId, downloadSessionId }).unwrap().catch(err => {
         console.error('startSession failed:', err);
      });

      setStatus('downloading');

      const result = await streamDownloadToDisk({
        url,
        fileName,
        signal: controller.signal,
        onProgress: ({
          downloadedBytes,
          totalBytes,
          progress,
          speedBytesPerSecond
        }) => {
          setDownloadedBytes(downloadedBytes);
          setTotalBytes(totalBytes);

          // Use this if progress is already 0..100
          setDownloadProgress(Math.round(progress));

          setDownloadSpeed(speedBytesPerSecond || 0);
        }
      });

      setDownloadProgress(100);
      setStatus('completed');

      try {
        await completeSession({ id: transferId, downloadSessionId }).unwrap();
      } catch (sessionError) {
        console.error('Download finished, but completeSession failed:', sessionError);
      }

      return result;
    } catch (error) {
      if (error?.name === 'AbortError') {
        setStatus('cancelled');

        try {
          await cancelSession({ id: transferId, downloadSessionId }).unwrap();
        } catch (cancelError) {
          console.error('cancelSession failed:', cancelError);
        }
      } else {
        setStatus('failed');
        setDownloadError(error?.message || 'Download failed');

        try {
          await cancelSession({ id: transferId, downloadSessionId }).unwrap();
        } catch (cancelError) {
          console.error('cancelSession failed:', cancelError);
        }
      }

      throw error;
    } finally {
      abortRef.current = null;
    }
  }, [startSession, completeSession, cancelSession]);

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