import { useCallback } from 'react';
import { useDispatch } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import {
    GoogleAuthProvider,
    signInWithCredential,
    signInWithPopup,
    signOut,
} from 'firebase/auth';
import { auth, googleProvider } from '../../../../firebase';
import { baseApi } from '../../../app/baseApi';
import { setCredentials } from '../../../store/authSlice';
import {
    useSignInWithGoogleMutation,
    useUpdateProfilePictureMutation,
} from '../api/auth';
import { resolveProfileImageUrl } from '../utils/resolveProfileImageUrl';
import { markLoggedInClient } from '../utils/bootstrapAuthClient';
import { syncUserProfileToClient } from '../utils/syncProfileImageToClient';

async function ensureFreshGooglePopupSession() {
    try {
        await signOut(auth);
    } catch {
        // ignore
    }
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
            const token = userData?.token || userData?.user?.token;
            if (token) window.localStorage.setItem('token', token);

            const apiUser = userData?.user || userData || {};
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

            dispatch(baseApi.util.resetApiState());
            dispatch(
                setCredentials({
                    token,
                    user: {
                        ...apiUser,
                        name,
                        ...(profileImage
                            ? { profileImage, profilePicture: profileImage }
                            : {}),
                    },
                }),
            );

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
            const idToken = await firebaseUser.getIdToken();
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
        await ensureFreshGooglePopupSession();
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
