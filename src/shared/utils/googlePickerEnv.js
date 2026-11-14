export const trimEnv = (value) => (typeof value === 'string' ? value.trim() : '');

export function resolveGoogleAppId(appId) {
    const id = trimEnv(appId);
    if (!id) return '';
    if (/^\d+$/.test(id)) return id;
    if (/apps\.googleusercontent\.com$/i.test(id)) {
        const match = id.match(/^(\d+)-/);
        if (match?.[1]) return match[1];
    }
    return id;
}

export function validateGooglePickerEnv(apiKey, appId) {
    const key = trimEnv(apiKey);
    const resolvedId = resolveGoogleAppId(appId);
    if (!key || !resolvedId) {
        return 'Google Drive Picker is not configured (GOOGLE_API_KEY / GOOGLE_APP_ID).';
    }
    if (!/^AIza[\w-]{10,}$/.test(key)) {
        return 'GOOGLE_API_KEY looks invalid.';
    }
    if (!/^\d+$/.test(resolvedId)) {
        return 'GOOGLE_APP_ID must be your Google Cloud project number (digits only).';
    }
    return null;
}