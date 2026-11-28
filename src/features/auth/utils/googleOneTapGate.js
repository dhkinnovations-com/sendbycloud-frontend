/**
 * Prevents a delayed Google One Tap callback from overwriting a fresh manual login.
 * One Tap is scheduled with ~2s delay — exactly the "email changes after 2 sec" bug.
 */

const MANUAL_LOGIN_LOCK_MS = 60_000;

let ignoreOneTapUntil = 0;
let manualLoginInProgress = false;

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

export function shouldIgnoreGoogleOneTap() {
    if (manualLoginInProgress) return true;
    return Date.now() < ignoreOneTapUntil;
}
