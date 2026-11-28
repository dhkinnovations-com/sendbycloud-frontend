import { useCallback } from 'react';
import { useDispatch } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import {
    GoogleAuthProvider,
    signInWithCredential,
    signInWithPopup,
} from 'firebase/auth';
import { auth, googleProvider } from '../../../../firebase';
import { baseApi } from '../../../app/baseApi';
import { logOut, setCredentials } from '../../../store/authSlice';
import { persistor } from '../../../store/store';
import {
    useSignInWithGoogleMutation,
    useUpdateProfilePictureMutation,
} from '../api/auth';
import { resolveProfileImageUrl } from '../utils/resolveProfileImageUrl';
import { markLoggedInClient } from '../utils/bootstrapAuthClient';
import { syncUserProfileToClient } from '../utils/syncProfileImageToClient';
import { clearExternalAuthSessions, normalizeAuthToken } from '../utils/authSession';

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

/**
 * Shared Google sign-in: Firebase (popup or One Tap credential) → backend signupwithgoogle.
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

            // Drop any previous JWT/profile before writing the new session.
            // Stale tokens were causing "new email in UI, old uploads from API".
            try {
                window.localStorage.removeItem('token');
                window.localStorage.removeItem('name');
                window.localStorage.removeItem('profileImage');
                window.localStorage.removeItem('profilePicture');
                window.localStorage.removeItem('senderEmail');
            } catch {
                // ignore
            }

            dispatch(logOut());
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

            window.localStorage.setItem('token', token);
            dispatch(
                setCredentials({
                    token,
                    user: {
                        ...apiUser,
                        name,
                        email: apiUser.email || firebaseUser?.email || '',
                        ...(profileImage
                            ? { profileImage, profilePicture: profileImage }
                            : {}),
                    },
                }),
            );

            try {
                await persistor.flush();
            } catch {
                // ignore
            }

            markLoggedInClient();
            syncUserProfileToClient(
                { ...apiUser, name, profilePicture: profileImage, profileImage: profileImage },
                { dispatch, updateCurrentUser: null },
            );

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
            return { success: true };
        },
        [completeSession, navigate, signInWithGoogle],
    );

    const signInWithGoogleCredential = useCallback(
        async (googleJwt, extraBody = {}) => {
            // One Tap has no popup — safe to clear Firebase first.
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

    const signInWithGooglePopup = useCallback(async () => {
        // IMPORTANT: do not await anything before signInWithPopup.
        // Awaiting signOut/clear first breaks the user-gesture chain and
        // browsers throw auth/popup-blocked.
        // Account switching is forced via googleProvider prompt: 'select_account'.
        // Old app JWT/session is wiped inside completeSession after success.
        const result = await signInWithPopup(auth, googleProvider);
        if (!result.user) {
            return null;
        }
        return finalizeFirebaseUser(result.user);
    }, [finalizeFirebaseUser]);

    return {
        completeSession,
        signInWithGoogleCredential,
        signInWithGooglePopup,
    };
}
