import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { selectIsAuthenticated } from '../../store/authSlice';
import { GOOGLE_OAUTH_CLIENT_ID } from '../../app/constant';
import { useGoogleSocialSignIn } from '../../features/auth/hooks/useGoogleSocialSignIn';
import {
    cancelGoogleOneTap,
    loadGoogleIdentityServices,
} from '../../features/auth/utils/loadGoogleIdentityServices';

const AUTH_ROUTES = new Set([
    '/login',
    '/register',
    '/verify-email',
    '/forgot-password',
    '/reset-password',
]);

const SESSION_PROMPT_KEY = 'sbc_google_one_tap_prompted';
const MAX_ATTEMPTS = 2;

function isAuthPath(pathname) {
    return AUTH_ROUTES.has(pathname);
}

function hasCookieConsent() {
    if (typeof document === 'undefined') return false;
    return document.cookie.includes('sbc_cookie_consent=accepted');
}

function logOneTapStatus(message, detail) {
    if (import.meta.env.DEV) {
        console.info(`[Google One Tap] ${message}`, detail ?? '');
    }
}

/**
 * Google One Tap — "Continue as …" prompt for signed-out visitors (top-right).
 */
export default function GoogleOneTap({ privacyReady = false }) {
    const location = useLocation();
    const isAuthenticated = useSelector(selectIsAuthenticated);
    const { signInWithGoogleCredential } = useGoogleSocialSignIn();
    const signInRef = useRef(signInWithGoogleCredential);
    const inFlightRef = useRef(false);
    const initializedRef = useRef(false);
    const wasAuthenticatedRef = useRef(isAuthenticated);
    const attemptRef = useRef(0);

    signInRef.current = signInWithGoogleCredential;

    useEffect(() => {
        if (wasAuthenticatedRef.current && !isAuthenticated) {
            sessionStorage.removeItem(SESSION_PROMPT_KEY);
            initializedRef.current = false;
            attemptRef.current = 0;
        }
        wasAuthenticatedRef.current = isAuthenticated;
    }, [isAuthenticated]);

    useEffect(() => {
        const isSsr =
            typeof globalThis !== 'undefined' &&
            globalThis.__SEND_BY_CLOUD_SSR__;
        const clientId = GOOGLE_OAUTH_CLIENT_ID?.trim();

        if (
            isSsr ||
            !clientId ||
            isAuthenticated ||
            isAuthPath(location.pathname)
        ) {
            cancelGoogleOneTap();
            return undefined;
        }

        if (sessionStorage.getItem(SESSION_PROMPT_KEY) === '1') {
            return undefined;
        }

        let cancelled = false;
        let retryTimerId;

        const showPrompt = () => {
            if (cancelled || !window.google?.accounts?.id) return;

            if (!initializedRef.current) {
                initializedRef.current = true;
                window.google.accounts.id.initialize({
                    client_id: clientId,
                    callback: async (response) => {
                        if (inFlightRef.current || !response?.credential) return;
                        inFlightRef.current = true;
                        cancelGoogleOneTap();
                        sessionStorage.setItem(SESSION_PROMPT_KEY, '1');
                        try {
                            await signInRef.current(response.credential);
                        } catch (err) {
                            console.error('Google One Tap sign-in failed:', err);
                        } finally {
                            inFlightRef.current = false;
                        }
                    },
                    auto_select: false,
                    cancel_on_tap_outside: true,
                    context: 'signin',
                    itp_support: true,
                });
            }

            window.google.accounts.id.prompt((notification) => {
                if (notification.isNotDisplayed?.()) {
                    const reason = notification.getNotDisplayedReason?.() || 'unknown';
                    logOneTapStatus('not displayed', reason);

                    if (
                        attemptRef.current < MAX_ATTEMPTS &&
                        (reason === 'browser_not_supported' ||
                            reason === 'suppressed_by_user' ||
                            reason === 'unknown_reason')
                    ) {
                        attemptRef.current += 1;
                        retryTimerId = window.setTimeout(showPrompt, 4000);
                        return;
                    }
                    return;
                }

                if (notification.isSkippedMoment?.()) {
                    logOneTapStatus('skipped', notification.getSkippedReason?.());
                    return;
                }

                if (notification.isDismissedMoment?.()) {
                    sessionStorage.setItem(SESSION_PROMPT_KEY, '1');
                    logOneTapStatus('dismissed', notification.getDismissedReason?.());
                    return;
                }

                if (notification.isDisplayMoment?.()) {
                    sessionStorage.setItem(SESSION_PROMPT_KEY, '1');
                    logOneTapStatus('displayed');
                }
            });
        };

        const run = async () => {
            try {
                await loadGoogleIdentityServices();
            } catch (err) {
                logOneTapStatus('script load failed', err?.message);
                return;
            }
            if (cancelled) return;
            showPrompt();
        };

        const consentOk = hasCookieConsent();
        const waitForBanner = privacyReady && !consentOk;
        const delayMs = waitForBanner ? 4500 : 1800;
        const timerId = window.setTimeout(run, delayMs);

        return () => {
            cancelled = true;
            window.clearTimeout(timerId);
            if (retryTimerId) window.clearTimeout(retryTimerId);
            cancelGoogleOneTap();
        };
    }, [isAuthenticated, location.pathname, privacyReady]);

    return null;
}
