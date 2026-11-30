import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { selectIsAuthenticated } from '../../store/authSlice';
import { GOOGLE_OAUTH_CLIENT_ID } from '../../app/constant';
import { useGoogleSocialSignIn } from '../../features/auth/hooks/useGoogleSocialSignIn';
import { shouldIgnoreGoogleOneTap } from '../../features/auth/utils/googleOneTapGate';
import {
    cancelGoogleOneTap,
    disableGoogleOneTapAutoSelect,
    loadGoogleIdentityServices,
} from '../../features/auth/utils/loadGoogleIdentityServices';

const AUTH_ROUTES = new Set([
    '/login',
    '/register',
    '/verify-email',
    '/forgot-password',
    '/reset-password',
]);

const SESSION_DISMISSED_KEY = 'sbc_google_one_tap_dismissed';
const SESSION_ATTEMPTED_KEY = 'sbc_google_one_tap_attempted';

function isAuthPath(pathname) {
    return AUTH_ROUTES.has(pathname);
}

function hasCookieConsent() {
    if (typeof document === 'undefined') return false;
    return document.cookie.includes('sbc_cookie_consent=accepted');
}

function logOneTap(message, detail) {
    const line = detail ? `[Google One Tap] ${message}: ${detail}` : `[Google One Tap] ${message}`;
    if (import.meta.env.DEV) {
        console.info(line);
    } else {
        console.warn(line);
    }
}

function shouldOfferOneTap({ isAuthenticated, pathname, clientId }) {
    const isSsr =
        typeof globalThis !== 'undefined' && globalThis.__SEND_BY_CLOUD_SSR__;
    if (isSsr || !clientId?.trim() || isAuthenticated || isAuthPath(pathname)) {
        return false;
    }
    if (shouldIgnoreGoogleOneTap()) {
        return false;
    }
    if (
        sessionStorage.getItem(SESSION_DISMISSED_KEY) === '1' ||
        sessionStorage.getItem(SESSION_ATTEMPTED_KEY) === '1'
    ) {
        return false;
    }
    return true;
}

/**
 * Google One Tap — "Continue as …" prompt for signed-out visitors (top-right).
 */
export default function GoogleOneTap() {
    const location = useLocation();
    const isAuthenticated = useSelector(selectIsAuthenticated);
    const { signInWithGoogleCredential } = useGoogleSocialSignIn();
    const signInRef = useRef(signInWithGoogleCredential);
    const isAuthenticatedRef = useRef(isAuthenticated);
    const inFlightRef = useRef(false);
    const gsiInitializedRef = useRef(false);
    const wasAuthenticatedRef = useRef(isAuthenticated);

    signInRef.current = signInWithGoogleCredential;
    isAuthenticatedRef.current = isAuthenticated;

    useEffect(() => {
        if (wasAuthenticatedRef.current && !isAuthenticated) {
            // Real logout — allow One Tap again later.
            // Do NOT clear these during the brief logOut inside completeSession
            // if a manual Google login lock is active.
            if (!shouldIgnoreGoogleOneTap()) {
                sessionStorage.removeItem(SESSION_DISMISSED_KEY);
                sessionStorage.removeItem(SESSION_ATTEMPTED_KEY);
                gsiInitializedRef.current = false;
            }
            disableGoogleOneTapAutoSelect();
        }
        wasAuthenticatedRef.current = isAuthenticated;

        if (isAuthenticated) {
            cancelGoogleOneTap();
            disableGoogleOneTapAutoSelect();
        }
    }, [isAuthenticated]);

    useEffect(() => {
        const clientId = GOOGLE_OAUTH_CLIENT_ID?.trim();
        const pathname = location.pathname;

        if (!shouldOfferOneTap({ isAuthenticated, pathname, clientId })) {
            cancelGoogleOneTap();
            return undefined;
        }

        let cancelled = false;
        let timerId;
        let consentPollId;

        const initGsiOnce = () => {
            if (gsiInitializedRef.current || !window.google?.accounts?.id) return;
            gsiInitializedRef.current = true;
            window.google.accounts.id.initialize({
                client_id: clientId,
                callback: async (response) => {
                    // Critical: delayed One Tap (~2s) must not overwrite a manual login.
                    // Prefer module-level shouldIgnoreGoogleOneTap — React refs go stale
                    // when this callback outlives the component that called initialize().
                    if (
                        inFlightRef.current ||
                        !response?.credential ||
                        shouldIgnoreGoogleOneTap()
                    ) {
                        logOneTap('callback ignored', 'already signed in or manual login lock');
                        cancelGoogleOneTap();
                        return;
                    }
                    inFlightRef.current = true;
                    cancelGoogleOneTap();
                    try {
                        // signInWithGoogleCredential also re-checks auth + lock.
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
                use_fedcm_for_prompt: false,
            });
        };

        const markAttemptFinished = () => {
            sessionStorage.setItem(SESSION_ATTEMPTED_KEY, '1');
        };

        const openPrompt = () => {
            if (
                cancelled ||
                !window.google?.accounts?.id ||
                isAuthenticatedRef.current ||
                shouldIgnoreGoogleOneTap()
            ) {
                return;
            }
            initGsiOnce();
            window.google.accounts.id.prompt((notification) => {
                if (notification.isNotDisplayed?.()) {
                    markAttemptFinished();
                    const reason = notification.getNotDisplayedReason?.() || 'unknown';
                    logOneTap('not displayed', reason);
                    if (reason === 'unregistered_origin') {
                        logOneTap(
                            'fix',
                            `Add ${window.location.origin} to Google Cloud OAuth Authorized JavaScript origins`,
                        );
                    }
                    return;
                }
                if (notification.isSkippedMoment?.()) {
                    markAttemptFinished();
                    logOneTap('skipped', notification.getSkippedReason?.() || '');
                    return;
                }
                if (notification.isDismissedMoment?.()) {
                    markAttemptFinished();
                    sessionStorage.setItem(SESSION_DISMISSED_KEY, '1');
                    logOneTap('dismissed', notification.getDismissedReason?.() || '');
                }
                if (notification.isDisplayMoment?.()) {
                    markAttemptFinished();
                }
            });
        };

        const schedulePrompt = () => {
            if (cancelled) return;
            const delayMs = hasCookieConsent() ? 800 : 2200;
            timerId = window.setTimeout(openPrompt, delayMs);
        };

        const run = async () => {
            try {
                await loadGoogleIdentityServices();
            } catch (err) {
                logOneTap('script load failed', err?.message || String(err));
                return;
            }
            if (cancelled || isAuthenticatedRef.current || shouldIgnoreGoogleOneTap()) return;

            schedulePrompt();

            if (hasCookieConsent()) return;

            let polls = 0;
            consentPollId = window.setInterval(() => {
                polls += 1;
                if (hasCookieConsent() && !cancelled && !isAuthenticatedRef.current) {
                    window.clearInterval(consentPollId);
                    window.clearTimeout(timerId);
                    schedulePrompt();
                }
                if (polls > 40) {
                    window.clearInterval(consentPollId);
                }
            }, 500);
        };

        if (document.readyState === 'complete') {
            run();
        } else {
            window.addEventListener('load', run, { once: true });
        }

        return () => {
            cancelled = true;
            if (timerId) window.clearTimeout(timerId);
            if (consentPollId) window.clearInterval(consentPollId);
            window.removeEventListener('load', run);
            cancelGoogleOneTap();
        };
    }, [isAuthenticated, location.pathname]);

    return null;
}
