import { useState, useRef, useCallback } from 'react';
import { downloadToDisk } from '../../../shared/services/downloadToDisk';
import { streamDownloadToDisk } from '../../../shared/utils/streamDownloadToDisk';
import {
  useStartDownloadSessionMutation,
  useCompleteDownloadSessionMutation,
  useCancelDownloadSessionMutation,
} from '../api/downloadApi';


import { downloadZipClientSide } from '../../../shared/services/downloadZipClientSide';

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

        // CRITICAL: We MUST trigger the native download popup synchronously BEFORE any 'await' calls.
        // If we await the startSession API or dynamic imports first, the browser loses the "User Gesture"
        // context and throws a SecurityError, silently blocking the popup and falling back to a 3-minute memory buffer!
        let zipPromise = null;
        let singleFilePromise = null;
        
        if (file.clientZipFiles) {
            zipPromise = downloadZipClientSide(file.clientZipFiles, file.fileName || file.name, file.preOpenedWriter);
        } else {
            singleFilePromise = downloadToDisk({
                url: file.url,
                fileName: file.fileName || file.name,
            });
        }

        try {
            await startSession({ id: transferId, downloadSessionId }).unwrap();

            try {
                if (zipPromise) await zipPromise;
                if (singleFilePromise) await singleFilePromise;
                
                setDownloads(prev => ({
                    ...prev,
                    [fileId]: { ...prev[fileId], status: 'completed' }
                }));

                await completeSession({
                    id: transferId,
                    downloadSessionId,
                    senderNotify: true,
                }).unwrap();
            } catch (err) {
                console.warn(
                    `[download] Native download trigger failed (${err?.message || err}).`
                );
                setDownloads(prev => ({
                    ...prev,
                    [fileId]: { ...prev[fileId], status: 'failed', error: err.message }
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
    }, []);

    return {
        downloads,
        startDownload,
        cancelDownload,
        isSupported: true
    };
}