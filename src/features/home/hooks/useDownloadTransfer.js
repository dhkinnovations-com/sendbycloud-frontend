import { useState, useRef, useCallback } from 'react';
import { downloadToDisk } from '../../../shared/services/downloadToDisk';
import { streamDownloadToDisk } from '../../../shared/utils/streamDownloadToDisk';
import {
  useStartDownloadSessionMutation,
  useCompleteDownloadSessionMutation,
  useCancelDownloadSessionMutation,
} from '../api/downloadApi';

/**
 * useDownloadTransfer Hook
 * Download speed calculation aligned with upload hook.
 *
 * Only calls download-complete after the file bytes are fully fetched (stream path).
 * Iframe fallback cannot be verified end-to-end, so we skip completeSession there to avoid
 * false "file downloaded" emails to the sender.
 */
export function useDownloadTransfer() {
    const [downloads, setDownloads] = useState({});

    const [startSession] = useStartDownloadSessionMutation();
    const [completeSession] = useCompleteDownloadSessionMutation();
    const [cancelSession] = useCancelDownloadSessionMutation();

    const startDownload = async ({ file, transferId, downloadSessionId }) => {
        const fileId = file.objectKey || file.key || Math.random().toString(36).slice(2, 11);

        setDownloads(prev => ({
            ...prev,
            [fileId]: {
                fileName: file.fileName || file.name,
                status: 'downloading',
            }
        }));

        try {
            await startSession({ id: transferId, downloadSessionId }).unwrap();

            try {
                await streamDownloadToDisk({
                    url: file.url,
                    fileName: file.fileName || file.name,
                });
                setDownloads(prev => ({
                    ...prev,
                    [fileId]: { ...prev[fileId], status: 'completed' }
                }));
                await completeSession({
                    id: transferId,
                    downloadSessionId,
                    senderNotify: true,
                }).unwrap();
            } catch (streamErr) {
                console.warn(
                    `[download] Streaming fetch failed (${streamErr?.message || streamErr}); using iframe fallback (no download-complete).`
                );
                await downloadToDisk({
                    url: file.url,
                    fileName: file.fileName || file.name
                });
                setDownloads(prev => ({
                    ...prev,
                    [fileId]: { ...prev[fileId], status: 'started' }
                }));
                try {
                    await cancelSession({ id: transferId, downloadSessionId }).unwrap();
                } catch (_) { /* noop */ }
            }

        } catch (error) {
            console.error(`Download error for ${fileId}:`, error);
            setDownloads(prev => ({
                ...prev,
                [fileId]: { ...prev[fileId], status: 'failed', error: error.message }
            }));
            try {
                await cancelSession({ id: transferId, downloadSessionId }).unwrap();
            } catch (_) {}
        }
    };

    const cancelDownload = useCallback((fileId) => {
        // Native browser downloads cannot be cancelled via JS once started
    }, []);

    return {
        downloads,
        startDownload,
        cancelDownload,
        isSupported: true
    };
}