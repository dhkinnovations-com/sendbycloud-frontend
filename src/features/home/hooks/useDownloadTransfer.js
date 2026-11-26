/* eslint-disable */
import { useState, useCallback, useRef } from 'react';
import { downloadToDisk } from '../../../shared/services/downloadToDisk';
import {
    useStartDownloadSessionMutation,
    useCompleteDownloadSessionMutation,
    useCancelDownloadSessionMutation,
} from '../api/downloadApi';

/* eslint-disable */
import { downloadZipClientSide } from '../../../shared/services/downloadZipClientSide';
import { resolveBrowserDownloadUrl } from '../../../shared/utils/resolveBrowserDownloadUrl';
import { trackFunnelEvent, FUNNEL_EVENTS } from '../../../shared/utils/funnelAnalytics';
import { closeDownloadPlaceholder } from '../../../shared/utils/safariNativeDownload';
/* eslint-enable */
export function useDownloadTransfer() {
    const [downloads, setDownloads] = useState({});
    const [startSession] = useStartDownloadSessionMutation();
    const [completeSession] = useCompleteDownloadSessionMutation();
    const [cancelSession] = useCancelDownloadSessionMutation();
    // One transfer download action = one complete call, even if many files share the session.
    const completedSessionsRef = useRef(new Set());

    const startDownload = async ({ file, transferId, downloadSessionId, password, preOpenedWindow = null }) => {
        const fileId = file.objectKey || file.key || Math.random().toString(36).slice(2, 11);
        const downloadUrl = resolveBrowserDownloadUrl({
            url: file.url,
            streamUrl: file.streamUrl,
            objectKey: file.objectKey,
            key: file.key,
            fileName: file.fileName || file.name,
            transferId,
            password,
        });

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
        // Safari: `preOpenedWindow` is opened in the click handler (home.jsx) for the same reason.
        let zipPromise = null;
        let singleFilePromise = null;

        if (file.clientZipFiles) {
            zipPromise = downloadZipClientSide(file.clientZipFiles, file.fileName || file.name, file.preOpenedWriter);
        } else {
            const rawName = file.fileName || file.name || 'download';
            const downloadName = rawName.includes('/')
                ? rawName.split('/').pop()
                : rawName;

            singleFilePromise = downloadToDisk({
                url: downloadUrl || file.url,
                // CDN has Content-Disposition: attachment — best Safari navigation target.
                corsUrl: file.url || null,
                fileName: downloadName,
                fileSize: file.size,
                transferId,
                objectKey: file.objectKey || file.key,
                key: file.key || file.objectKey,
                password,
                preOpenedWindow,
            });
        }

        const sessionKey = downloadSessionId
            ? `${transferId}:${downloadSessionId}`
            : null;

        try {
            trackFunnelEvent(FUNNEL_EVENTS.DOWNLOAD_STARTED, {
                transferId,
                meta: { fileName: file.fileName || file.name || '' },
            });
            await startSession({ id: transferId, downloadSessionId }).unwrap();

            try {
                if (zipPromise) await zipPromise;
                if (singleFilePromise) await singleFilePromise;

                setDownloads(prev => ({
                    ...prev,
                    [fileId]: { ...prev[fileId], status: 'completed' }
                }));

                if (sessionKey && completedSessionsRef.current.has(sessionKey)) {
                    return;
                }
                if (sessionKey) completedSessionsRef.current.add(sessionKey);

                await completeSession({
                    id: transferId,
                    downloadSessionId,
                    senderNotify: true,
                }).unwrap();
            } catch (err) {
                console.warn(
                    `[download] Native download trigger failed (${err?.message || err}).`
                );
                closeDownloadPlaceholder(preOpenedWindow);
                setDownloads(prev => ({
                    ...prev,
                    [fileId]: { ...prev[fileId], status: 'failed', error: err.message }
                }));
                try {
                    await cancelSession({ id: transferId, downloadSessionId }).unwrap();
                } catch (cancelError) { /* noop */ }
            }

        } catch (error) {
            console.error(`Download error for ${fileId}:`, error);
            closeDownloadPlaceholder(preOpenedWindow);
            setDownloads(prev => ({
                ...prev,
                [fileId]: { ...prev[fileId], status: 'failed', error: error.message }
            }));
            try {
                await cancelSession({ id: transferId, downloadSessionId }).unwrap();
            } catch (cancelError) { /* noop */ }
        }
    };

    const cancelDownload = useCallback(() => {
    }, []);

    return {
        downloads,
        startDownload,
        cancelDownload,
        isSupported: true
    };
}