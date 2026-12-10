/* eslint-disable */
import { useState, useRef, useLayoutEffect, useEffect, useCallback } from 'react';
import { Link, useSearchParams, useNavigate } from 'react-router-dom';
import { Shield, Loader2, Eye, EyeOff, CheckCircle2 } from 'lucide-react';
import { useVerifyEmailMutation } from '../api/auth';
import { useDispatch, useSelector } from 'react-redux';
import { selectIsAuthenticated } from '../../../store/authSlice';
import { persistor } from '../../../store/store';
import AuthLayout from '../components/AuthLayout';
import { Helmet } from 'react-helmet-async';
import FloatingLoader from '../../../shared/components/floatingLoader';
import {
    commitAuthenticatedSession,
    runSerializedAuthTransition,
} from '../utils/authSessionTransition';
import { beginLoginSession } from '../utils/loginSession';

/** Strip the token from the visible URL after capturing it. */
export function stripVerificationTokenFromUrl() {
    if (typeof window === 'undefined') return;
    const path = window.location.pathname || '/verify-email';
    window.history.replaceState(null, '', path);
}

/** Read and validate the registration intent nonce from sessionStorage. */
function readRegIntent() {
    try {
        const raw = sessionStorage.getItem('sbc_reg_intent');
        if (!raw) return null;
        const parsed = JSON.parse(raw);
        // Treat nonces older than 25 hours as stale (token max-age is 24h).
        if (!parsed || typeof parsed.ts !== 'number') return null;
        if (Date.now() - parsed.ts > 25 * 60 * 60 * 1000) return null;
        return parsed;
    } catch {
        return null;
    }
}

function clearRegIntent() {
    try { sessionStorage.removeItem('sbc_reg_intent'); } catch { /* ignore */ }
}

const VerifyEmail = () => {
    const [searchParams] = useSearchParams();
    const navigate = useNavigate();
    const dispatch = useDispatch();
    const isAlreadyAuthenticated = useSelector(selectIsAuthenticated);

    // Capture token once — strips from URL immediately via useLayoutEffect.
    const capturedTokenRef = useRef(null);
    if (capturedTokenRef.current == null) {
        const fromQuery = searchParams.get('token');
        if (fromQuery) capturedTokenRef.current = fromQuery;
    }

    const [verifyEmail, { isLoading: isApiLoading }] = useVerifyEmailMutation();

    // ── State ──────────────────────────────────────────────────────────────
    const [phase, setPhase] = useState('idle');
    // phases: idle | auto-verifying | legacy-form | submitting | success | error

    const [errorMsg, setErrorMsg] = useState('');

    // Legacy password-setup form state
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [showPass, setShowPass] = useState(false);

    // Track if auto-trigger has fired to prevent duplicate requests
    const hasTriggeredRef = useRef(false);

    useLayoutEffect(() => {
        if (capturedTokenRef.current && searchParams.get('token')) {
            stripVerificationTokenFromUrl();
        }
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const tokenMissing = !capturedTokenRef.current;

    // ── Core verify function ───────────────────────────────────────────────
    const doVerify = useCallback(async (opts = {}) => {
        const token = capturedTokenRef.current;
        if (!token) {
            setErrorMsg('Invalid or missing verification token. Please register again.');
            setPhase('error');
            return;
        }

        const body = { token };
        if (opts.password) {
            body.password = opts.password;
            body.confirmPassword = opts.confirmPassword;
        }

        setPhase(opts.password ? 'submitting' : 'auto-verifying');

        try {
            const data = await verifyEmail(body).unwrap();

            if (data.requiresPasswordSetup) {
                setPhase('legacy-form');
                return;
            }

            if (data.token && data.user) {
                // New account path: commit session and navigate home.
                const loginNonce = beginLoginSession();
                const sessionUser = data.user;
                const result = await runSerializedAuthTransition(() =>
                    commitAuthenticatedSession({
                        dispatch,
                        persistor,
                        loginSessionNonce: loginNonce,
                        token: data.token,
                        sessionUser,
                    }),
                );
                if (!result?.ok) {
                    // Session could not be committed securely — send to login.
                    setPhase('success-redirect');
                    setTimeout(() => navigate('/login'), 1800);
                    return;
                }
                clearRegIntent();
                setPhase('success');
                // Brief moment to show the success state, then navigate.
                setTimeout(() => navigate('/'), 1200);
            } else {
                // Legacy path: verified but no session issued.
                clearRegIntent();
                setPhase('success-legacy');
            }
        } catch (err) {
            const msg =
                err?.data?.message ||
                err?.data?.msg ||
                'Failed to verify email. The link may be expired or invalid.';
            setErrorMsg(msg);
            setPhase('error');
        }
    }, [dispatch, navigate, verifyEmail]);

    // ── Auto-trigger for same-browser registrations ────────────────────────
    useEffect(() => {
        if (tokenMissing) return;
        if (hasTriggeredRef.current) return;

        const intent = readRegIntent();
        const isSameBrowser = Boolean(intent);

        if (isSameBrowser) {
            hasTriggeredRef.current = true;
            doVerify();
        }
        // If not the same browser, stay in idle — user sees a manual button.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    // ── Legacy form submit ─────────────────────────────────────────────────
    const handleLegacySubmit = async (e) => {
        e.preventDefault();
        setErrorMsg('');
        if (!password || password.length < 8) {
            setErrorMsg('Password must be at least 8 characters.');
            return;
        }
        if (password !== confirmPassword) {
            setErrorMsg('Passwords do not match.');
            return;
        }
        await doVerify({ password, confirmPassword });
    };

    // ── Manual trigger (different browser) ────────────────────────────────
    const handleManualVerify = () => {
        if (hasTriggeredRef.current) return;
        hasTriggeredRef.current = true;
        doVerify();
    };

    // ── Render helpers ─────────────────────────────────────────────────────
    const errorBox = errorMsg ? (
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 10, padding: '10px 14px', marginBottom: 16 }}>
            <Shield size={14} color="#ef4444" style={{ flexShrink: 0 }} />
            <span style={{ fontSize: 13, color: '#dc2626', fontWeight: 600 }}>{errorMsg}</span>
        </div>
    ) : null;

    const isVerifying = phase === 'auto-verifying' || phase === 'submitting';
    const isSuccess = phase === 'success' || phase === 'success-legacy' || phase === 'success-redirect';

    return (
        <AuthLayout navLink="/login" navLinkLabel="Sign in">
            <Helmet>
                <meta name="robots" content="noindex, follow" />
            </Helmet>

            {/* ── Token missing ── */}
            {tokenMissing && !isSuccess ? (
                <div>
                    <div style={{ width: 48, height: 48, borderRadius: 12, border: '1.5px solid var(--sbc-fborder)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 24, color: '#ef4444' }}>
                        <Shield size={20} strokeWidth={1.8} />
                    </div>
                    <h1 style={{ fontSize: 26, fontWeight: 700, color: 'var(--sbc-strong)', margin: '0 0 7px', letterSpacing: '-.03em' }}>
                        Verification failed
                    </h1>
                    <p style={{ margin: '0 0 28px', fontSize: 14, color: 'var(--sbc-muted)', fontWeight: 400 }}>
                        This link is invalid or has already been used. Request a new verification email to try again.
                    </p>
                    <Link to="/register" className="sbc-auth-btn-primary" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', textDecoration: 'none' }}>
                        Back to register
                    </Link>
                </div>
            ) : null}

            {/* ── Auto-verifying / loading ── */}
            {!tokenMissing && isVerifying ? (
                <div style={{ textAlign: 'center' }}>
                    <div style={{ width: 64, height: 64, borderRadius: '50%', border: '2px solid var(--sbc-fborder)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 28px', color: '#4f6dff' }}>
                        <Loader2 size={28} strokeWidth={1.8} style={{ animation: 'spin 1s linear infinite' }} />
                    </div>
                    <h1 style={{ fontSize: 24, fontWeight: 700, color: 'var(--sbc-strong)', margin: '0 0 10px', letterSpacing: '-.02em' }}>
                        Verifying your account…
                    </h1>
                    <p style={{ fontSize: 14, color: 'var(--sbc-muted)', fontWeight: 400 }}>
                        Please wait while we confirm your email address.
                    </p>
                    <style>{`@keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }`}</style>
                </div>
            ) : null}

            {/* ── Success (new account — session committed) ── */}
            {phase === 'success' ? (
                <div style={{ textAlign: 'center' }}>
                    <div style={{ width: 64, height: 64, borderRadius: '50%', border: '2px solid #4f6dff', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 24px', color: '#4f6dff' }}>
                        <CheckCircle2 size={28} strokeWidth={1.8} />
                    </div>
                    <h2 style={{ fontSize: 26, fontWeight: 700, color: 'var(--sbc-strong)', margin: '0 0 10px', letterSpacing: '-0.02em' }}>
                        Email verified!
                    </h2>
                    <p style={{ fontSize: 14, color: 'var(--sbc-muted)', fontWeight: 400, lineHeight: 1.6, margin: '0 0 8px' }}>
                        Email verified successfully! Signing you in…
                    </p>
                    <Loader2 size={18} style={{ color: '#4f6dff', animation: 'spin 1s linear infinite', margin: '8px auto 0', display: 'block' }} />
                    <style>{`@keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }`}</style>
                </div>
            ) : null}

            {/* ── Success-redirect (session commit failed — sending to login) ── */}
            {phase === 'success-redirect' ? (
                <div style={{ textAlign: 'center' }}>
                    <div style={{ width: 64, height: 64, borderRadius: '50%', border: '2px solid #4f6dff', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 24px', color: '#4f6dff' }}>
                        <CheckCircle2 size={28} strokeWidth={1.8} />
                    </div>
                    <h2 style={{ fontSize: 26, fontWeight: 700, color: 'var(--sbc-strong)', margin: '0 0 10px' }}>
                        Email verified!
                    </h2>
                    <p style={{ fontSize: 14, color: 'var(--sbc-muted)', fontWeight: 400, margin: '0 0 28px' }}>
                        Email verified successfully. Redirecting you to sign in…
                    </p>
                    <button className="sbc-auth-btn-primary" type="button" onClick={() => navigate('/login')}>
                        Sign in
                    </button>
                </div>
            ) : null}

            {/* ── Success (legacy account — no session, please sign in) ── */}
            {phase === 'success-legacy' ? (
                <div style={{ textAlign: 'center' }}>
                    <div style={{ width: 64, height: 64, borderRadius: '50%', border: '2px solid #4f6dff', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 24px', color: '#4f6dff' }}>
                        <CheckCircle2 size={28} strokeWidth={1.8} />
                    </div>
                    <h2 style={{ fontSize: 26, fontWeight: 700, color: 'var(--sbc-strong)', margin: '0 0 10px' }}>
                        Account verified
                    </h2>
                    <p style={{ fontSize: 14, color: 'var(--sbc-muted)', fontWeight: 400, lineHeight: 1.6, margin: '0 0 28px' }}>
                        Email verified successfully. You can now sign in to SendByCloud.
                    </p>
                    <button className="sbc-auth-btn-primary" type="button" onClick={() => navigate('/login')}>
                        Sign in
                    </button>
                </div>
            ) : null}

            {/* ── Error state ── */}
            {phase === 'error' && !tokenMissing ? (
                <div>
                    <div style={{ width: 48, height: 48, borderRadius: 12, border: '1.5px solid var(--sbc-fborder)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 24, color: '#ef4444' }}>
                        <Shield size={20} strokeWidth={1.8} />
                    </div>
                    <h1 style={{ fontSize: 26, fontWeight: 700, color: 'var(--sbc-strong)', margin: '0 0 7px', letterSpacing: '-.03em' }}>
                        Verification failed
                    </h1>
                    <p style={{ margin: '0 0 20px', fontSize: 14, color: 'var(--sbc-muted)', fontWeight: 400 }}>
                        {errorMsg || 'The link may be expired or already used. Request a new verification email to try again.'}
                    </p>
                    <Link to="/register" className="sbc-auth-btn-primary" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', textDecoration: 'none' }}>
                        Back to register
                    </Link>
                </div>
            ) : null}

            {/* ── Manual verify button (different browser — no reg intent nonce) ── */}
            {!tokenMissing && phase === 'idle' ? (
                <div>
                    <div style={{ width: 48, height: 48, borderRadius: 12, border: '1.5px solid var(--sbc-fborder)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 24, color: 'var(--sbc-strong)' }}>
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z" />
                            <path d="m9 12 2 2 4-4" />
                        </svg>
                    </div>
                    <h1 style={{ fontSize: 26, fontWeight: 700, color: 'var(--sbc-strong)', margin: '0 0 7px', letterSpacing: '-.03em' }}>
                        Verify your email
                    </h1>
                    <p style={{ margin: '0 0 28px', fontSize: 14, color: 'var(--sbc-muted)', fontWeight: 400 }}>
                        Click the button below to confirm your email address and activate your account.
                    </p>
                    {errorBox}
                    <button
                        id="sbc-verify-manual-btn"
                        className="sbc-auth-btn-primary"
                        type="button"
                        onClick={handleManualVerify}
                        disabled={isApiLoading}
                    >
                        {isApiLoading ? <FloatingLoader /> : 'Verify my account'}
                    </button>
                </div>
            ) : null}

            {/* ── Legacy password-setup form ── */}
            {phase === 'legacy-form' ? (
                <div>
                    <div style={{ width: 48, height: 48, borderRadius: 12, border: '1.5px solid var(--sbc-fborder)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 24, color: 'var(--sbc-strong)' }}>
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z" />
                            <path d="m9 12 2 2 4-4" />
                        </svg>
                    </div>
                    <h1 style={{ fontSize: 26, fontWeight: 700, color: 'var(--sbc-strong)', margin: '0 0 7px', letterSpacing: '-.03em' }}>
                        Set your password
                    </h1>
                    <p style={{ margin: '0 0 28px', fontSize: 14, color: 'var(--sbc-muted)', fontWeight: 400 }}>
                        Create a password to complete your account setup.
                    </p>
                    {errorBox}
                    <form id="sbc-verify-form" onSubmit={handleLegacySubmit} style={{ display: 'flex', flexDirection: 'column' }}>
                        <label htmlFor="sbc-verify-password" style={{ display: 'block', fontSize: 13, fontWeight: 600, color: 'var(--sbc-label)', marginBottom: 8 }}>Password</label>
                        <div style={{ position: 'relative', marginBottom: 20 }}>
                            <input
                                id="sbc-verify-password"
                                className="sbc-auth-input no-icon"
                                type={showPass ? 'text' : 'password'}
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                placeholder="Min. 8 characters"
                                autoComplete="new-password"
                                minLength={8}
                                required
                                aria-label="Password"
                            />
                            <button type="button" onClick={() => setShowPass((v) => !v)} aria-label="Toggle password visibility" style={{ position: 'absolute', right: 14, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--sbc-muted)', display: 'flex', padding: 0 }}>
                                {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                            </button>
                        </div>
                        <label htmlFor="sbc-verify-confirm-password" style={{ display: 'block', fontSize: 13, fontWeight: 600, color: 'var(--sbc-label)', marginBottom: 8 }}>Confirm password</label>
                        <input
                            id="sbc-verify-confirm-password"
                            className="sbc-auth-input no-icon"
                            type={showPass ? 'text' : 'password'}
                            value={confirmPassword}
                            onChange={(e) => setConfirmPassword(e.target.value)}
                            placeholder="Repeat password"
                            autoComplete="new-password"
                            minLength={8}
                            required
                            style={{ marginBottom: 24 }}
                            aria-label="Confirm password"
                        />
                        <button
                            id="sbc-verify-submit-btn"
                            className="sbc-auth-btn-primary"
                            type="submit"
                            disabled={phase === 'submitting' || isApiLoading}
                        >
                            {phase === 'submitting' || isApiLoading ? <FloatingLoader /> : 'Set password'}
                        </button>
                    </form>
                </div>
            ) : null}
        </AuthLayout>
    );
};

export default VerifyEmail;
export { stripVerificationTokenFromUrl };
