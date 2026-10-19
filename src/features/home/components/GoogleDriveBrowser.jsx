import React, { useEffect } from 'react';
import { BASE_URL, GOOGLE_API_KEY, GOOGLE_APP_ID } from '../../../app/constant';

const GoogleDriveBrowser = ({ onClose, onSelect }) => {
    useEffect(() => {
        let token = null;
        let pickerInstance = null;

        const handleError = (msg) => {
            alert(msg);
            onClose();
        };

        const loadGoogleApiScript = () =>
            new Promise((resolve, reject) => {
                if (window.gapi) {
                    resolve();
                    return;
                }
                const existing = document.querySelector('script[data-sbc-gapi]');
                if (existing) {
                    existing.addEventListener('load', () => resolve());
                    existing.addEventListener('error', () => reject(new Error('Failed to load Google API')));
                    return;
                }
                const script = document.createElement('script');
                script.src = 'https://apis.google.com/js/api.js';
                script.async = true;
                script.dataset.sbcGapi = 'true';
                script.onload = () => resolve();
                script.onerror = () => reject(new Error('Failed to load Google API'));
                document.head.appendChild(script);
            });

        const initGooglePicker = async () => {
            try {
                await loadGoogleApiScript();
                if (!window.gapi) {
                    throw new Error('Google API unavailable');
                }
                window.gapi.load('picker', { callback: onPickerApiLoad });
            } catch (err) {
                handleError(err.message || 'Google API script not loaded. Please refresh the page.');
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

                // Validate token before opening Picker to prevent the "Sign in" iframe
                try {
                    const tokenCheck = await fetch(`https://www.googleapis.com/oauth2/v1/tokeninfo?access_token=${token}`);
                    if (!tokenCheck.ok) {
                        alert("Your Google Drive session has expired. You will be redirected to Settings to reconnect.");
                        window.location.href = '/my-account/settings';
                        onClose();
                        return;
                    }
                } catch (e) {
                    console.error("Token validation failed", e);
                }

                createPicker();
            } catch (err) {
                console.error(err);
                handleError(err.message || 'Error initializing Google Drive Picker');
            }
        };

        const createPicker = () => {
            if (window.google && window.google.picker) {
                // View 1: My Drive (Only files owned by the user)
                const myDriveView = new window.google.picker.DocsView(window.google.picker.ViewId.DOCS);
                myDriveView.setIncludeFolders(true);
                myDriveView.setSelectFolderEnabled(false);
                myDriveView.setOwnedByMe(true);
                
                // View 2: Shared with me (Files NOT owned by the user)

                const pickerBuilder = new window.google.picker.PickerBuilder()
                    .addView(myDriveView)
                    .setOAuthToken(token)
                    .enableFeature(window.google.picker.Feature.MULTISELECT_ENABLED)
                    .setCallback(pickerCallback);

                // if (GOOGLE_API_KEY) {
                //     pickerBuilder.setDeveloperKey(GOOGLE_API_KEY);
                // }
                
                if (GOOGLE_APP_ID) {
                    pickerBuilder.setAppId(GOOGLE_APP_ID);
                }

                pickerInstance = pickerBuilder.build();
                pickerInstance.setVisible(true);
            }
        };

        const forcefullyRemovePicker = () => {
            try {
                // Sometimes the picker iframe is stubborn. Find it and destroy it!
                const pickerElements = document.querySelectorAll('.picker-dialog, .picker-dialog-bg');
                pickerElements.forEach(el => el.remove());
            } catch (e) {
                console.error("Failed to forcefully remove picker elements", e);
            }
        };

        const pickerCallback = (data) => {
            console.log("pickerCallback triggered with action:", data.action);
            if (data.action === window.google.picker.Action.PICKED) {
                if (pickerInstance) {
                    console.log("Disposing picker instance");
                    pickerInstance.setVisible(false);
                    pickerInstance.dispose();
                }
                forcefullyRemovePicker();
                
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
                if (pickerInstance) {
                    pickerInstance.setVisible(false);
                    pickerInstance.dispose();
                }
                forcefullyRemovePicker();
                onClose();
            }
        };

        initGooglePicker();

        return () => {
            if (pickerInstance) {
                pickerInstance.setVisible(false);
                pickerInstance.dispose();
            }
            forcefullyRemovePicker();
        };

    }, [onClose, onSelect]);

    return null;
};

export default GoogleDriveBrowser;
