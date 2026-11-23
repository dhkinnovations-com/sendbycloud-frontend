import { useCallback, useState } from 'react';
import { GOOGLE_API_KEY, GOOGLE_APP_ID } from '../../../app/constant';
import { resolveGoogleAppId, validateGooglePickerEnv } from '../../../shared/utils/googlePickerEnv';
import { openGoogleDrivePicker } from '../../../shared/utils/openGoogleDrivePicker';
import { useLazyGetGoogleDriveTokenQuery } from '../../auth/api/auth';
import { drivePickerDocsToTransferFiles } from '../utils/googleDriveRemoteFiles';

export function useGoogleDrivePicker({ onFilesReady }) {
    const [isOpening, setIsOpening] = useState(false);
    const [isProcessingSelection, setIsProcessingSelection] = useState(false);
    const [fetchToken] = useLazyGetGoogleDriveTokenQuery();

    const openPicker = useCallback(async () => {
        const configError = validateGooglePickerEnv(GOOGLE_API_KEY, GOOGLE_APP_ID);
        if (configError) {
            window.alert(configError);
            return false;
        }

        setIsOpening(true);
        try {
            if (import.meta.env.DEV) {
                const k = GOOGLE_API_KEY.trim();
                console.info(
                    '[Google Picker] env loaded:',
                    k ? `${k.slice(0, 8)}…${k.slice(-4)}` : '(empty — restart npm run dev after .env changes)',
                    'appId=',
                    resolveGoogleAppId(GOOGLE_APP_ID)
                );
            }
            const tokenResult = await fetchToken().unwrap();
            const accessToken = tokenResult?.access_token;
            if (!accessToken) {
                window.alert(tokenResult?.msg || 'Connect Google Drive in Settings first.');
                return false;
            }

            await openGoogleDrivePicker({
                accessToken,
                apiKey: GOOGLE_API_KEY.trim(),
                appId: resolveGoogleAppId(GOOGLE_APP_ID),
                onVisible: () => setIsOpening(false),
                onPicked: async (docs) => {
                    setIsProcessingSelection(true);
                    try {
                        const files = await drivePickerDocsToTransferFiles(docs);
                        if (files.length) onFilesReady?.(files);
                    } finally {
                        setIsProcessingSelection(false);
                    }
                },
            });
            return true;
        } catch (err) {
            window.alert(err?.data?.msg || err?.message || 'Could not open Google Drive.');
            return false;
        } finally {
            setIsOpening(false);
        }
    }, [fetchToken, onFilesReady]);

    return {
        openPicker,
        isBusy: isOpening || isProcessingSelection,
        isOpening,
        isProcessingSelection,
    };
}