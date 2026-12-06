import { useCallback } from 'react';
import { useDispatch } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import {
    GoogleAuthProvider,
    getRedirectResult,
    signInWithCredential,
    signInWithPopup,
} from 'firebase/auth';
import { auth } from '../../../../firebase';
import { GOOGLE_OAUTH_CLIENT_ID } from '../../../app/constant';
import { persistor } from '../../../store/store';
import {
    useSignInWithGoogleMutation,
    useUpdateProfilePictureMutation,
} from '../api/auth';
import { resolveProfileImageUrl } from '../utils/resolveProfileImageUrl';
import { syncUserProfileToClient } from '../utils/syncProfileImageToClient';
import { clearExternalAuthSessions, normalizeAuthToken } from '../utils/authSession';
import {
    commitAuthenticatedSession,
    runSerializedAuthTransition,
} from '../utils/authSessionTransition';
import { authDebugLog, authIdentitySnapshot } from '../utils/authDebug';
import { BASE_URL } from '../../../app/constant';
import {
    beginManualGoogleLogin,
    blockGoogleOneTapForSession,
    endManualGoogleLogin,
} from '../utils/googleOneTapGate';
import {
    beginLoginSession,
    isActiveLoginSession,
} from '../utils/loginSession';

export { beginLoginSession };
import {
    cancelGoogleOneTap,
    disableGoogleOneTapAutoSelect,
    loadGoogleIdentityServices,
} from '../utils/loadGoogleIdentityServices';

/** Legacy key from the old redirect flow — clear on mount so it cannot show a false error. */
export const GOOGLE_REDIRECT_PENDING_KEY = 'sbc_google_auth_redirect';

/** SEC-25 B3.2: module-scope Firebase user for social 2FA resend across routes (never persisted). */
let pendingSocialFirebaseUser = null;

const POPUP_FALLBACK_CODES = new Set([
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
    provider.setCustomParameters({ prompt: 'select_account' });
    return provider;
}

/** Phones / tablets where Firebase popups are unreliable. */
export function prefersGoogleRedirectAuth() {
    if (typeof navigator === 'undefined') return false;
    const ua = navigator.userAgent || '';
    if (/Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(ua)) {
        return true;
    }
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

function clearGoogleRedirectPending() {
    try {
        window.sessionStorage.removeItem(GOOGLE_REDIRECT_PENDING_KEY);
    } catch {
        // ignore
    }
}

/**
 * Google Identity Services access-token login → Firebase credential.
 * More reliable than Firebase signInWithRedirect on Safari / custom authDomain.
 */
function requestGoogleAccessToken() {
    const clientId = GOOGLE_OAUTH_CLIENT_ID?.trim();
    if (!clientId) {
        return Promise.reject(
            new Error('Google Sign-In is not configured (missing VITE_GOOGLE_OAUTH_CLIENT_ID).'),
        );
    }

    return loadGoogleIdentityServices().then(
        () =>
            new Promise((resolve, reject) => {
                if (!window.google?.accounts?.oauth2?.initTokenClient) {
                    reject(new Error('Google Identity Services failed to load.'));
                    return;
                }

                const client = window.google.accounts.oauth2.initTokenClient({
                    client_id: clientId,
                    scope: 'openid email profile',
                    prompt: 'select_account',
                    callback: (tokenResponse) => {
                        if (tokenResponse?.error) {
                            reject(
                                new Error(
                                    tokenResponse.error_description ||
                                        tokenResponse.error ||
                                        'Google Sign-In failed.',
                                ),
                            );
                            return;
                        }
                        if (!tokenResponse?.access_token) {
                            reject(new Error('Google did not return an access token.'));
                            return;
                        }
                        resolve(tokenResponse.access_token);
                    },
                    error_callback: (err) => {
                        const type = err?.type || '';
                        if (type === 'popup_closed' || type === 'popup_failed_to_open') {
                            const error = new Error(
                                type === 'popup_closed'
                                    ? 'Google Sign-In was cancelled.'
                                    : 'Google Sign-In popup was blocked. Allow popups and try again.',
                            );
                            error.code =
                                type === 'popup_closed'
                                    ? 'auth/popup-closed-by-user'
                                    : 'auth/popup-blocked';
                            reject(error);
                            return;
                        }
                        reject(new Error(err?.message || 'Google Sign-In failed.'));
                    },
                });

                client.requestAccessToken({ prompt: 'select_account' });
            }),
    );
}

/**
 * Shared Google sign-in: Firebase popup (desktop) or GIS token (mobile) → backend.
 */
export function useGoogleSocialSignIn() {
    const dispatch = useDispatch();
    const navigate = useNavigate();
    const [signInWithGoogle] = useSignInWithGoogleMutation();
    const [updateProfilePicture] = useUpdateProfilePictureMutation();

    const completeSession = useCallback(
        async (userData, firebaseUser = null, loginSessionNonce = null) => {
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

            if (!isActiveLoginSession(loginSessionNonce)) {
                console.warn('[Auth] Skipping stale login response — a newer login attempt superseded this one.');
                return;
            }

            beginManualGoogleLogin();
            disableGoogleOneTapAutoSelect();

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

            authDebugLog('session.beforePersistenceCommit', {
                identity: authIdentitySnapshot({
                    user: sessionUser,
                    token,
                    source: 'completeSession-pre-commit',
                }),
            });

            const commitResult = await runSerializedAuthTransition(() =>
                commitAuthenticatedSession({
                    dispatch,
                    persistor,
                    loginSessionNonce,
                    token,
                    sessionUser,
                }),
            );

            authDebugLog('session.afterPersistenceCommit', {
                ok: Boolean(commitResult?.ok),
                reason: commitResult?.reason || null,
            });

            if (!commitResult?.ok) {
                if (commitResult?.reason !== 'stale_login_nonce') {
                    throw new Error(
                        commitResult?.reason === 'persist_verification_failed'
                            ? 'Session could not be saved securely. Please sign in again.'
                            : 'Sign-in could not be completed. Please try again.',
                    );
                }
                console.warn('[Auth] Skipping stale login response during persistence transition.');
                return;
            }

            syncUserProfileToClient(sessionUser, { dispatch, updateCurrentUser: null });
            blockGoogleOneTapForSession();
            cancelGoogleOneTap();
            disableGoogleOneTapAutoSelect();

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
                    // Non-blocking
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

            authDebugLog('google.firebaseResult', {
                apiBaseUrl: BASE_URL,
                identity: authIdentitySnapshot({
                    user: {
                        _id: firebaseUser.uid,
                        id: firebaseUser.uid,
                        email: firebaseUser.email,
                        name: firebaseUser.displayName,
                    },
                    source: 'firebase-user',
                }),
            });

            // SEC-14: mark this as the active login attempt before the backend call.
            const loginNonce = beginLoginSession();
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

            authDebugLog('google.backendLoginResponse', {
                apiBaseUrl: BASE_URL,
                identity: authIdentitySnapshot({
                    user: userData?.user,
                    token: pickSessionToken(userData),
                    source: 'api-signInWithGoogle',
                }),
                twoFactorRequired: Boolean(userData?.isTwoFactorRequired),
            });

            const apiEmail = String(userData?.user?.email || '').trim().toLowerCase();
            const googleEmail = String(firebaseUser.email || '').trim().toLowerCase();
            if (apiEmail && googleEmail && apiEmail !== googleEmail) {
                throw new Error(
                    `Signed into Google as ${googleEmail}, but server returned ${apiEmail}. Try again.`,
                );
            }

            if (userData.isTwoFactorRequired) {
                const email =
                    firebaseUser.email ||
                    userData?.user?.email ||
                    '';
                pendingSocialFirebaseUser = firebaseUser;
                return {
                    twoFactor: true,
                    email,
                    loginChallengeCredential: userData.loginChallengeCredential || '',
                };
            }

            pendingSocialFirebaseUser = null;
            await completeSession(userData, firebaseUser, loginNonce);
            return { success: true, email: googleEmail };
        },
        [completeSession, signInWithGoogle],
    );

    const resendSocialTwoFactorOtp = useCallback(async () => {
        const firebaseUser = pendingSocialFirebaseUser;
        if (!firebaseUser?.email) {
            throw new Error('Sign in with Google again to resend your verification code.');
        }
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
        }).unwrap();
        if (!userData?.isTwoFactorRequired) {
            throw new Error('Two-factor sign-in is no longer required. Please try again.');
        }
        return {
            email: firebaseUser.email,
            loginChallengeCredential: userData.loginChallengeCredential || '',
        };
    }, [signInWithGoogle]);

    const signInWithGoogleCredential = useCallback(
        async (googleJwt, extraBody = {}) => {
            await clearExternalAuthSessions();
            const credential = GoogleAuthProvider.credential(googleJwt);
            const result = await signInWithCredential(auth, credential);
            if (!result.user) {
                throw new Error('Google sign-in returned no user');
            }
            return finalizeFirebaseUser(result.user, extraBody);
        },
        [finalizeFirebaseUser],
    );

    /** Mobile / popup-blocked path: GIS token → Firebase. */
    const signInWithGoogleGis = useCallback(async () => {
        beginManualGoogleLogin();
        disableGoogleOneTapAutoSelect();
        try {
            const accessToken = await requestGoogleAccessToken();
            const credential = GoogleAuthProvider.credential(null, accessToken);
            const result = await signInWithCredential(auth, credential);
            if (!result.user) {
                endManualGoogleLogin();
                throw new Error('Google sign-in returned no user');
            }
            return await finalizeFirebaseUser(result.user);
        } catch (err) {
            endManualGoogleLogin();
            throw err;
        }
    }, [finalizeFirebaseUser]);

    /**
     * Clear leftover redirect flags from older builds.
     * Do not error — redirect auth was unreliable on Safari.
     */
    const consumeGoogleRedirectResult = useCallback(async () => {
        const wasPending = isGoogleRedirectPending();
        clearGoogleRedirectPending();
        if (!wasPending || !auth) return null;

        try {
            const result = await getRedirectResult(auth);
            if (!result?.user) {
                endManualGoogleLogin();
                return null;
            }
            beginManualGoogleLogin();
            disableGoogleOneTapAutoSelect();
            return await finalizeFirebaseUser(result.user);
        } catch (err) {
            endManualGoogleLogin();
            // Ignore stale redirect failures from previous attempts.
            console.warn('[Google] Ignoring stale redirect result:', err?.message || err);
            return null;
        }
    }, [finalizeFirebaseUser]);

    const signInWithGooglePopup = useCallback(async () => {
        beginManualGoogleLogin();
        disableGoogleOneTapAutoSelect();

        // Mobile: skip Firebase redirect (broken with auth.sendbycloud.com on Safari).
        // Also fall back when Firebase credentials are absent (auth === null).
        if (prefersGoogleRedirectAuth() || !auth) {
            return signInWithGoogleGis();
        }

        try {
            // Do not await signOut before popup — that causes auth/popup-blocked.
            const result = await signInWithPopup(auth, createGoogleProvider());
            if (!result.user) {
                endManualGoogleLogin();
                return null;
            }
            return await finalizeFirebaseUser(result.user);
        } catch (err) {
            if (POPUP_FALLBACK_CODES.has(err?.code)) {
                return signInWithGoogleGis();
            }
            endManualGoogleLogin();
            throw err;
        }
    }, [finalizeFirebaseUser, signInWithGoogleGis]);

    const clearPendingSocialTwoFactor = useCallback(() => {
        pendingSocialFirebaseUser = null;
    }, []);

    return {
        completeSession,
        consumeGoogleRedirectResult,
        signInWithGoogleCredential,
        signInWithGooglePopup,
        resendSocialTwoFactorOtp,
        clearPendingSocialTwoFactor,
    };
}
