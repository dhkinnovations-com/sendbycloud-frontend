import { authDebugLog, snapshotFromAuthState } from './authDebug';

/**
 * SEC-14: Cross-tab authentication synchronization.
 *
 * localStorage is shared across all tabs on the same origin. When one tab
 * logs out (or logs in as a different user), other tabs must update their
 * in-memory Redux state to avoid serving stale private data or silently
 * re-authenticating with a stale token.
 *
 * Uses the native `storage` event, which fires in every tab EXCEPT the one
 * that made the change — no loop-prevention needed.
 *
 * Not a cryptographic check — it is a best-effort UX safeguard that
 * reduces the cross-tab contamination window to the next API request.
 */

export const SBC_SESSION_GEN_KEY = 'sbc_session_gen';

/**
 * Write the current session's generation ID to localStorage so other tabs
 * can detect account switches. Called by store middleware on setCredentials.
 */
export function writeSessionGenToStorage(sessionGenId) {
  if (typeof window === 'undefined') return;
  try {
    if (sessionGenId) {
      window.localStorage.setItem(SBC_SESSION_GEN_KEY, sessionGenId);
    } else {
      window.localStorage.removeItem(SBC_SESSION_GEN_KEY);
    }
  } catch {
    // ignore — storage may be full or disabled
  }
}

/**
 * Read the cross-tab session generation stamp from localStorage.
 * Returns null if unavailable.
 */
export function readSessionGenFromStorage() {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage.getItem(SBC_SESSION_GEN_KEY) || null;
  } catch {
    return null;
  }
}

/**
 * Set up a cross-tab listener.  Call once at app startup after the Redux
 * store is created.
 *
 * Behavior:
 *   - Another tab logged OUT   → `sbc_session_gen` removed → dispatch invalidateLocalSession here.
 *   - Another tab logged IN as a DIFFERENT user → `sbc_session_gen` changed to a new
 *     value that does not match ours → dispatch logOut to prevent private-data bleed.
 *   - Another tab refreshed the token for the SAME session → `sbc_session_gen` is
 *     unchanged (same value we wrote) → no action needed.
 *
 * Returns a cleanup function that removes the listener.
 */
export function setupCrossTabAuthSync(store, { invalidateLocalSession }) {
  if (typeof window === 'undefined') return () => {};

  const handler = (event) => {
    if (event.key !== SBC_SESSION_GEN_KEY) return;
    const authState = store.getState().auth;
    if (!authState.isAuthenticated) return;

    const myGenId = authState.sessionGenId;
    const incomingGenId = event.newValue; // null if another tab cleared it

    authDebugLog('crossTab.sessionGenStorageEvent', {
      myGenId,
      incomingGenId,
      storageKey: SBC_SESSION_GEN_KEY,
      identity: snapshotFromAuthState(authState, 'cross-tab-local'),
    });

    if (incomingGenId === null) {
      // Another tab logged out — log out this tab too.
      authDebugLog('crossTab.invalidateLocalSession', { reason: 'remote_logout' });
      store.dispatch(invalidateLocalSession());
      return;
    }

    if (myGenId && incomingGenId !== myGenId) {
      // Another tab logged in as a different user — log out this tab to
      // prevent private account data from bleeding across the account switch.
      authDebugLog('crossTab.invalidateLocalSession', { reason: 'remote_session_gen_change' });
      store.dispatch(invalidateLocalSession());
    }
  };

  window.addEventListener('storage', handler);
  return () => window.removeEventListener('storage', handler);
}
