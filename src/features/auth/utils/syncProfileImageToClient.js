import { markLoggedInClient } from './bootstrapAuthClient';

/** Keep Redux + localStorage profile image in sync with API user record. */
export function pickProfileImageFromUser(user) {
    if (!user || typeof user !== 'object') return '';
    const raw =
        user.profilePicture ||
        user.profileImage ||
        user.avatar ||
        user.photoURL ||
        user.picture ||
        user.image ||
        user.imageUrl ||
        '';
    return typeof raw === 'string' ? raw.trim() : '';
}

export function syncProfileImageToClient(user, { dispatch, updateCurrentUser }) {
    const profileUrl = pickProfileImageFromUser(user);
    if (!profileUrl || typeof window === 'undefined') return profileUrl;

    window.localStorage.setItem('profileImage', profileUrl);
    window.localStorage.setItem('profilePicture', profileUrl);
    if (dispatch && updateCurrentUser) {
        dispatch(
            updateCurrentUser({
                profilePicture: profileUrl,
                profileImage: profileUrl,
            }),
        );
    }
    return profileUrl;
}

/** Persist whoami user fields for instant navbar (no wait on Redux rehydrate). */
export function syncUserProfileToClient(user, { dispatch, updateCurrentUser }) {
    if (!user || typeof window === 'undefined') return;

    const name = typeof user.name === 'string' ? user.name.trim() : '';
    const email = typeof user.email === 'string' ? user.email.trim() : '';

    if (name) window.localStorage.setItem('name', name);
    if (email) window.localStorage.setItem('senderEmail', email);

    markLoggedInClient();
    syncProfileImageToClient(user, { dispatch, updateCurrentUser });
}
