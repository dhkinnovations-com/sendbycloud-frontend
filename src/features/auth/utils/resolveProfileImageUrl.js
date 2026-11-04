const isNonEmptyString = (value) => typeof value === 'string' && value.trim().length > 0;

const isUploadedProfileUrl = (value) =>
    isNonEmptyString(value) && value.includes('/view-profile-image/');

const pickFirstUrl = (...candidates) => candidates.find(isNonEmptyString)?.trim() || '';

/** Resolve profile image from API payload and/or Firebase user. */
export function resolveProfileImageUrl(result, firebaseUser = null) {
    const fromApi = pickFirstUrl(
        result?.user?.profilePicture,
        result?.user?.profileImage,
        result?.user?.avatar,
        result?.user?.photoURL,
        result?.user?.picture,
        result?.user?.image,
        result?.user?.imageUrl,
        result?.user?.user?.profilePicture,
        result?.user?.user?.profileImage,
        result?.user?.user?.avatar,
        result?.user?.user?.photoURL,
        result?.user?.user?.picture,
        result?.user?.user?.image,
        result?.user?.user?.imageUrl,
        result?.profilePicture,
        result?.profileImage,
        result?.avatar,
        result?.photoURL,
        result?.picture,
        result?.image,
        result?.imageUrl,
    );

    const fromProvider = pickFirstUrl(
        firebaseUser?.photoURL,
        firebaseUser?.providerData?.[0]?.photoURL,
    );

    // Prefer a user-uploaded image stored on our backend over the OAuth provider avatar.
    if (isUploadedProfileUrl(fromApi)) return fromApi;
    return pickFirstUrl(fromProvider, fromApi);
}
