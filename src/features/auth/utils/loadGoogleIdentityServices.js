let loadPromise = null;

/** Load Google Identity Services (One Tap) script once. */
export function loadGoogleIdentityServices() {
    if (typeof window === 'undefined') {
        return Promise.reject(new Error('Google Identity Services requires a browser'));
    }
    if (window.google?.accounts?.id) {
        return Promise.resolve();
    }
    if (loadPromise) {
        return loadPromise;
    }

    loadPromise = new Promise((resolve, reject) => {
        const existing = document.querySelector('script[src="https://accounts.google.com/gsi/client"]');
        if (existing) {
            existing.addEventListener('load', () => resolve());
            existing.addEventListener('error', () => reject(new Error('Failed to load Google Identity Services')));
            return;
        }

        const script = document.createElement('script');
        script.src = 'https://accounts.google.com/gsi/client';
        script.async = true;
        script.defer = true;
        script.onload = () => resolve();
        script.onerror = () => reject(new Error('Failed to load Google Identity Services'));
        document.head.appendChild(script);
    });

    return loadPromise;
}

export function cancelGoogleOneTap() {
    try {
        window.google?.accounts?.id?.cancel();
    } catch {
        // ignore
    }
}

/** Stop One Tap from auto-picking the last Google account after logout. */
export function disableGoogleOneTapAutoSelect() {
    try {
        window.google?.accounts?.id?.disableAutoSelect?.();
        cancelGoogleOneTap();
    } catch {
        // ignore
    }
}
