import { useCallback } from 'react';

/**
 * useDownloadTransfer Hook
 * Simplified for Native Browser Downloads.
 */
export function useDownloadTransfer() {
    const triggerNativeDownload = useCallback((url, fileName) => {
        const link = document.createElement('a');
        link.href = url;
        if (fileName) link.download = fileName;
        link.style.display = 'none';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    }, []);

    const startDownload = async ({ file }) => {
        const url = file.url;
        const fileName = file.fileName || file.name || 'download';

        try {
            // Trigger native browser download directly
            triggerNativeDownload(url, fileName);
            
            return { success: true };
        } catch (error) {
            console.error(`Download error for ${fileName}:`, error);
            throw error;
        }
    };

    return {
        startDownload,
        cancelDownload: () => {}, // No-op for native
        downloads: {}, // No-op for native
        isSupported: true // Native is always supported
    };
}