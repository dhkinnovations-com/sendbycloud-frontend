/**
 * Prevents a delayed Google One Tap callback from overwriting a fresh login.
 * One Tap is often scheduled with ~2s delay — exactly the
 * "signed in as A, then 2 seconds later switched to B" bug.
 */

const MANUAL_LOGIN_LOCK_MS = 5 * 60_000; // 5 minutes after a login attempt

let ignoreOneTapUntil = 0;
let manualLoginInProgress = false;
/** After a successful app login, One Tap must not run again until logout. */
let sessionBlocksOneTap = false;

export function beginManualGoogleLogin() {
    manualLoginInProgress = true;
    ignoreOneTapUntil = Date.now() + MANUAL_LOGIN_LOCK_MS;
    try {
        sessionStorage.setItem('sbc_google_one_tap_attempted', '1');
        sessionStorage.setItem('sbc_google_one_tap_dismissed', '1');
    } catch {
        // ignore
    }
}

export function endManualGoogleLogin() {
    manualLoginInProgress = false;
    ignoreOneTapUntil = Date.now() + MANUAL_LOGIN_LOCK_MS;
}

/** Call after any successful login so delayed One Tap cannot steal the session. */
export function blockGoogleOneTapForSession() {
    manualLoginInProgress = false;
    sessionBlocksOneTap = true;
    ignoreOneTapUntil = Date.now() + MANUAL_LOGIN_LOCK_MS;
    try {
        sessionStorage.setItem('sbc_google_one_tap_attempted', '1');
        sessionStorage.setItem('sbc_google_one_tap_dismissed', '1');
    } catch {
        // ignore
    }
}

/** Call on logout so One Tap can be offered again on the next visit. */
export function allowGoogleOneTapAfterLogout() {
    manualLoginInProgress = false;
    sessionBlocksOneTap = false;
    ignoreOneTapUntil = 0;
}

export function shouldIgnoreGoogleOneTap() {
    if (sessionBlocksOneTap) return true;
    if (manualLoginInProgress) return true;
    if (Date.now() < ignoreOneTapUntil) return true;
    try {
        if (sessionStorage.getItem('sbc_google_one_tap_dismissed') === '1') return true;
    } catch {
        // ignore
    }
    return false;
}
