import { useCallback } from 'react';
import { useDispatch } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import {
    GoogleAuthProvider,
    browserSessionPersistence,
    getRedirectResult,
    setPersistence,
    signInWithCredential,
    signInWithPopup,
    signInWithRedirect,
} from 'firebase/auth';
import { auth } from '../../../../firebase';
import { baseApi } from '../../../app/baseApi';
import { setCredentials } from '../../../store/authSlice';
import { persistor } from '../../../store/store';
import {
    useSignInWithGoogleMutation,
    useUpdateProfilePictureMutation,
} from '../api/auth';
import { resolveProfileImageUrl } from '../utils/resolveProfileImageUrl';
import { markLoggedInClient } from '../utils/bootstrapAuthClient';
import { syncUserProfileToClient } from '../utils/syncProfileImageToClient';
import { clearExternalAuthSessions, normalizeAuthToken } from '../utils/authSession';
import {
    beginManualGoogleLogin,
    blockGoogleOneTapForSession,
    endManualGoogleLogin,
    shouldIgnoreGoogleOneTap,
} from '../utils/googleOneTapGate';
import {
    cancelGoogleOneTap,
    disableGoogleOneTapAutoSelect,
} from '../utils/loadGoogleIdentityServices';
import { store } from '../../../store/store';

/** Set before signInWithRedirect so login/register can show a spinner on return. */
export const GOOGLE_REDIRECT_PENDING_KEY = 'sbc_google_auth_redirect';

const POPUP_REDIRECT_FALLBACK_CODES = new Set([
    'auth/popup-blocked',
    'auth/operation-not-supported-in-this-environment',
]);

function pickSessionUser(userData) {
    if (userData?.user && typeof userData.user === 'object') return userData.user;
    if (userData && typeof userData === 'object' && (userData._id || userData.id || userData.email)) {
        return userData;
    }
    return null;
}

function pickSessionToken(userData) {
    return normalizeAuthToken(userData?.token || userData?.user?.token || '');
}

function createGoogleProvider() {
    const provider = new GoogleAuthProvider();
    provider.addScope('email');
    provider.addScope('profile');
    // Always show the account picker — otherwise Google/Firebase silently
    // reuses the previous Google account (looks like a "cache" bug).
    provider.setCustomParameters({ prompt: 'select_account' });
    return provider;
}

/**
 * Drop any previous Firebase + One Tap session before starting Google login.
 * Without this, Continue with Google often re-auths as the last account
 * even when the user meant to pick a different email.
 */
async function prepareFreshGoogleSignIn() {
    beginManualGoogleLogin();
    disableGoogleOneTapAutoSelect();
    // Session-only persistence so a prior Google account is less sticky across tabs.
    try {
        await setPersistence(auth, browserSessionPersistence);
    } catch {
        // ignore — fall through to signOut
    }
    await clearExternalAuthSessions();
}

/** Phones / tablets where Firebase popups are unreliable. */
export function prefersGoogleRedirectAuth() {
    if (typeof navigator === 'undefined') return false;
    const ua = navigator.userAgent || '';
    if (/Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(ua)) {
        return true;
    }
    // iPadOS desktop-UA mode
    return navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1;
}

export function isGoogleRedirectPending() {
    if (typeof window === 'undefined') return false;
    try {
        return window.sessionStorage.getItem(GOOGLE_REDIRECT_PENDING_KEY) === '1';
    } catch {
        return false;
    }
}

function markGoogleRedirectPending() {
    try {
        window.sessionStorage.setItem(GOOGLE_REDIRECT_PENDING_KEY, '1');
    } catch {
        // ignore
    }
}

function clearGoogleRedirectPending() {
    try {
        window.sessionStorage.removeItem(GOOGLE_REDIRECT_PENDING_KEY);
    } catch {
        // ignore
    }
}

/** One shared consume so React Strict Mode does not double-finalize. */
let redirectConsumePromise = null;

/**
 * Shared Google sign-in: Firebase (popup, redirect, or One Tap credential) → backend signupwithgoogle.
 */
export function useGoogleSocialSignIn() {
    const dispatch = useDispatch();
    const navigate = useNavigate();
    const [signInWithGoogle] = useSignInWithGoogleMutation();
    const [updateProfilePicture] = useUpdateProfilePictureMutation();

    const completeSession = useCallback(
        async (userData, firebaseUser = null) => {
            const token = pickSessionToken(userData);
            const apiUser = pickSessionUser(userData);

            if (!token || !apiUser) {
                throw new Error('Login succeeded but no session token was returned');
            }

            const firebaseEmail = String(firebaseUser?.email || '').trim().toLowerCase();
            const apiEmail = String(apiUser?.email || '').trim().toLowerCase();
            if (firebaseEmail && apiEmail && firebaseEmail !== apiEmail) {
                throw new Error(
                    `Account mismatch: Google (${firebaseEmail}) vs SendByCloud (${apiEmail})`,
                );
            }

            beginManualGoogleLogin();
            disableGoogleOneTapAutoSelect();

            // Drop any previous JWT/profile before writing the new session.
            try {
                window.localStorage.removeItem('token');
                window.localStorage.removeItem('name');
                window.localStorage.removeItem('profileImage');
                window.localStorage.removeItem('profilePicture');
                window.localStorage.removeItem('senderEmail');
            } catch {
                // ignore
            }

            // Clear API cache first. Avoid dispatch(logOut()) here — it briefly
            // sets isAuthenticated=false and re-arms Google One Tap, which then
            // overwrites this session ~2s later with the previous Google account.
            dispatch(baseApi.util.resetApiState());
            try {
                await persistor.purge();
            } catch {
                // ignore
            }

            const name =
                apiUser?.name ||
                userData?.name ||
                firebaseUser?.displayName ||
                '';
            const profileImage =
                resolveProfileImageUrl(userData, firebaseUser) ||
                apiUser?.profilePicture ||
                apiUser?.profileImage ||
                '';

            const sessionUser = {
                ...apiUser,
                name,
                email: apiUser.email || firebaseUser?.email || '',
                ...(profileImage
                    ? { profileImage, profilePicture: profileImage }
                    : {}),
            };

            window.localStorage.setItem('token', token);
            if (sessionUser.email) {
                window.localStorage.setItem('senderEmail', sessionUser.email);
            }
            if (name) {
                window.localStorage.setItem('name', name);
            }

            dispatch(
                setCredentials({
                    token,
                    user: sessionUser,
                }),
            );

            try {
                await persistor.flush();
            } catch {
                // ignore
            }

            markLoggedInClient();
            syncUserProfileToClient(sessionUser, { dispatch, updateCurrentUser: null });
            // Freeze One Tap for this tab — delayed GSI callbacks (~2s) were
            // overwriting the just-created session with a different Google account.
            blockGoogleOneTapForSession();
            cancelGoogleOneTap();
            disableGoogleOneTapAutoSelect();

            // Only sync OAuth avatars to the backend — custom uploads are saved via upload-profile-image.
            const isOAuthAvatar =
                profileImage &&
                !profileImage.includes('/view-profile-image/') &&
                Boolean(firebaseUser);
            if (isOAuthAvatar) {
                try {
                    await updateProfilePicture({
                        profilePicture: profileImage,
                        publicUrl: profileImage,
                    }).unwrap();
                } catch {
                    // Non-blocking; endpoint may be unavailable
                }
            }

            navigate('/');
        },
        [dispatch, navigate, updateProfilePicture],
    );

    const finalizeFirebaseUser = useCallback(
        async (firebaseUser, extraBody = {}) => {
            if (!firebaseUser?.email) {
                throw new Error('Google did not return an email for this account');
            }

            // Force a fresh ID token for the account just selected in the picker.
            const idToken = await firebaseUser.getIdToken(true);
            const photoURL =
                firebaseUser.photoURL ||
                firebaseUser.providerData?.[0]?.photoURL ||
                '';

            const userData = await signInWithGoogle({
                idToken,
                photoURL,
                profilePicture: photoURL,
                profileImage: photoURL,
                ...extraBody,
            }).unwrap();

            // Backend must mint a session for the same Google email we just picked.
            const apiEmail = String(userData?.user?.email || '').trim().toLowerCase();
            const googleEmail = String(firebaseUser.email || '').trim().toLowerCase();
            if (apiEmail && googleEmail && apiEmail !== googleEmail) {
                throw new Error(
                    `Signed into Google as ${googleEmail}, but server returned ${apiEmail}. Try again.`,
                );
            }

            if (userData.isTwoFactorRequired) {
                const email = firebaseUser.email || '';
                if (typeof window !== 'undefined' && window.location.pathname !== '/login') {
                    navigate('/login', {
                        replace: true,
                        state: {
                            email,
                            twoFactorRequired: true,
                        },
                    });
                }
                return { twoFactor: true, email };
            }

            await completeSession(userData, firebaseUser);
            return { success: true, email: googleEmail };
        },
        [completeSession, navigate, signInWithGoogle],
    );

    const signInWithGoogleCredential = useCallback(
        async (googleJwt, extraBody = {}) => {
            // Hard stop: never let a delayed One Tap overwrite an active / fresh login.
            if (shouldIgnoreGoogleOneTap() || store.getState()?.auth?.isAuthenticated) {
                cancelGoogleOneTap();
                disableGoogleOneTapAutoSelect();
                console.warn(
                    '[Google One Tap] ignored — session already active or login lock set',
                );
                return null;
            }

            // One Tap has no popup — safe to clear Firebase first.
            await clearExternalAuthSessions();

            // Re-check after async gap (manual login may have finished meanwhile).
            if (shouldIgnoreGoogleOneTap() || store.getState()?.auth?.isAuthenticated) {
                cancelGoogleOneTap();
                console.warn(
                    '[Google One Tap] ignored after await — session won the race',
                );
                return null;
            }

            const credential = GoogleAuthProvider.credential(googleJwt);
            const result = await signInWithCredential(auth, credential);
            if (!result.user) {
                throw new Error('Google sign-in returned no user');
            }
            return finalizeFirebaseUser(result.user, extraBody);
        },
        [finalizeFirebaseUser],
    );

    const startGoogleRedirect = useCallback(async ({ alreadyPrepared = false } = {}) => {
        if (!alreadyPrepared) {
            await prepareFreshGoogleSignIn();
        }
        redirectConsumePromise = null;
        markGoogleRedirectPending();
        await signInWithRedirect(auth, createGoogleProvider());
        // Page navigates away; callers treat { redirecting: true } as in-progress.
        return { redirecting: true };
    }, []);

    /**
     * Complete a signInWithRedirect round-trip. Safe to call on every login/register mount.
     */
    const consumeGoogleRedirectResult = useCallback(async () => {
        if (redirectConsumePromise) return redirectConsumePromise;

        redirectConsumePromise = (async () => {
            const wasPending = isGoogleRedirectPending();
            clearGoogleRedirectPending();

            try {
                const result = await getRedirectResult(auth);
                if (!result?.user) {
                    if (wasPending) endManualGoogleLogin();
                    return null;
                }
                beginManualGoogleLogin();
                disableGoogleOneTapAutoSelect();
                return await finalizeFirebaseUser(result.user);
            } catch (err) {
                endManualGoogleLogin();
                throw err;
            }
        })();

        return redirectConsumePromise;
    }, [finalizeFirebaseUser]);

    const signInWithGooglePopup = useCallback(async () => {
        // Always clear the previous Firebase/Google session first so the picker
        // cannot silently continue as the last signed-in Google account.
        await prepareFreshGoogleSignIn();

        // Mobile browsers routinely break Firebase popups — use full-page redirect.
        if (prefersGoogleRedirectAuth()) {
            return startGoogleRedirect({ alreadyPrepared: true });
        }

        try {
            const result = await signInWithPopup(auth, createGoogleProvider());
            if (!result.user) {
                endManualGoogleLogin();
                return null;
            }
            return await finalizeFirebaseUser(result.user);
        } catch (err) {
            if (POPUP_REDIRECT_FALLBACK_CODES.has(err?.code)) {
                // Gesture may be spent after popup failure — redirect still works
                // because Firebase session was already cleared above.
                return startGoogleRedirect({ alreadyPrepared: true });
            }
            endManualGoogleLogin();
            throw err;
        }
    }, [finalizeFirebaseUser, startGoogleRedirect]);

    return {
        completeSession,
        consumeGoogleRedirectResult,
        signInWithGoogleCredential,
        signInWithGooglePopup,
    };
}
