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
