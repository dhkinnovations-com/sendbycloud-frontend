export function frontendReferrerPolicy(pathname, search) {
    const sensitivePath = /^\/(?:verify-email|reset-password)(?:\/|\.html$|$)/i;
    const hasToken = new URLSearchParams(search).has('token');
    return sensitivePath.test(pathname) || hasToken
        ? 'no-referrer'
        : 'strict-origin-when-cross-origin';
}
