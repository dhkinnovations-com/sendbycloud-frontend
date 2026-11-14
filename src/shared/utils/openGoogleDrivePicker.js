const PICKER_SCRIPT = 'https://apis.google.com/js/api.js';

let pickerApiPromise = null;

function loadPickerApi() {
    if (pickerApiPromise) return pickerApiPromise;
    pickerApiPromise = new Promise((resolve, reject) => {
        const startLoad = () => {
            window.gapi.load('picker', {
                callback: () => resolve(window.google?.picker),
                onerror: () => reject(new Error('Failed to load Google Picker API')),
            });
        };
        if (window.gapi?.load) {
            startLoad();
            return;
        }
        const script = document.createElement('script');
        script.src = PICKER_SCRIPT;
        script.async = true;
        script.onload = startLoad;
        script.onerror = () => reject(new Error('Failed to load Google API script'));
        document.body.appendChild(script);
    });
    return pickerApiPromise;
}

export async function openGoogleDrivePicker({ accessToken, apiKey, appId, onPicked, onCancel, onVisible }) {
    const pickerNs = await loadPickerApi();
    if (!pickerNs) throw new Error('Google Picker is unavailable');

    return new Promise((resolve) => {
        const pickerCallback = (data) => {
            if (!data) {
                resolve('dismissed');
                return;
            }
            const { Action } = pickerNs;
            if (data.action === Action.PICKED) {
                const docs = data.docs || [];
                if (docs.length) onPicked(docs);
                resolve('picked');
                return;
            }
            if (data.action === Action.CANCEL) {
                onCancel?.();
                resolve('cancelled');
                return;
            }
            resolve('dismissed');
        };

        const docsView = new pickerNs.DocsView(pickerNs.ViewId.DOCS);
        docsView.setIncludeFolders(true);
        docsView.setSelectFolderEnabled(true);

        const origin =
            typeof window !== 'undefined' ? window.location.protocol + '//' + window.location.host : '';

        const builder = new pickerNs.PickerBuilder()
            .addView(docsView)
            .setOAuthToken(accessToken)
            .setDeveloperKey(apiKey)
            .setAppId(appId)
            .enableFeature(pickerNs.Feature.MULTISELECT_ENABLED)
            .setCallback(pickerCallback);

        if (origin) builder.setOrigin(origin);
        builder.build().setVisible(true);
        if (typeof onVisible === 'function') window.setTimeout(onVisible, 0);
    });
}