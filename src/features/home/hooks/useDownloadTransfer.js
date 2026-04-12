import { useState, useRef, useCallback } from 'react';
import { downloadToDisk } from '../../../shared/services/downloadToDisk';
import {
  useStartDownloadSessionMutation,
  useCompleteDownloadSessionMutation,
  useCancelDownloadSessionMutation,
} from '../api/downloadApi';

/**
 * useDownloadTransfer Hook
 * Download speed calculation aligned with upload hook.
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

            // Trigger native browser download (Simplified helper)
            await downloadToDisk({
                url: file.url,
                fileName: file.fileName || file.name
            });

            // For native downloads, we can't track real-time progress, 
            // so we mark it as "started" or "completed" from the app's perspective immediately.
            setDownloads(prev => ({
                ...prev,
                [fileId]: { ...prev[fileId], status: 'completed' }
            }));

            await completeSession({ id: transferId, downloadSessionId }).unwrap();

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