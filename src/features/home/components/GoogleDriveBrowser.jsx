import React, { useEffect } from 'react';
import { BASE_URL, GOOGLE_API_KEY, GOOGLE_APP_ID } from '../../../app/constant';

const GoogleDriveBrowser = ({ onClose, onSelect }) => {
    useEffect(() => {
        let token = null;

        const handleError = (msg) => {
            alert(msg);
            onClose();
        };

        const initGooglePicker = () => {
            if (window.gapi) {
                window.gapi.load('picker', { callback: onPickerApiLoad });
            } else {
                handleError('Google API script not loaded. Please refresh the page.');
            }
        };

        const onPickerApiLoad = async () => {
            try {
                // Fetch access token from backend
                const storedToken = window.localStorage.getItem('token');
                const headers = {};
                if (storedToken) {
                    let cleanToken = storedToken.replace(/^["']|["']$/g, '');
                    headers['Authorization'] = `Bearer ${cleanToken}`;
                }

                const res = await fetch(`${BASE_URL}/api/auth/google/token`, { headers });
                if (!res.ok) {
                    throw new Error('Failed to fetch Google Drive token');
                }
                const data = await res.json();
                token = data.access_token;

                if (!token) {
                    throw new Error('No access token returned from server');
                }

                createPicker();
            } catch (err) {
                console.error(err);
                handleError(err.message || 'Error initializing Google Drive Picker');
            }
        };

        const createPicker = () => {
            if (window.google && window.google.picker) {
                const view = new window.google.picker.DocsView(window.google.picker.ViewId.DOCS);
                view.setIncludeFolders(true);
                view.setSelectFolderEnabled(true);

                const pickerBuilder = new window.google.picker.PickerBuilder()
                    .addView(view)
                    .setOAuthToken(token)
                    .enableFeature(window.google.picker.Feature.MULTISELECT_ENABLED)
                    .setCallback(pickerCallback);

                if (GOOGLE_API_KEY) {
                    pickerBuilder.setDeveloperKey(GOOGLE_API_KEY);
                }
                
                if (GOOGLE_APP_ID) {
                    pickerBuilder.setAppId(GOOGLE_APP_ID);
                }

                const picker = pickerBuilder.build();
                picker.setVisible(true);
            }
        };

        const pickerCallback = (data) => {
            if (data.action === window.google.picker.Action.PICKED) {
                const docs = data.docs;
                const files = docs.map(doc => ({
                    id: doc.id,
                    name: doc.name,
                    size: doc.sizeBytes || 0,
                    mimeType: doc.mimeType,
                    webViewLink: doc.url,
                }));
                onSelect(files);
                onClose();
            } else if (data.action === window.google.picker.Action.CANCEL) {
                onClose();
            }
        };

        initGooglePicker();

    }, [onClose, onSelect]);

    return null;
};

export default GoogleDriveBrowser;

