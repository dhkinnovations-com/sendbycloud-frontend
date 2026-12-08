/* eslint-disable */
import { useState, useRef, useLayoutEffect } from 'react';
import { Link, useSearchParams, useNavigate } from 'react-router-dom';
import { Shield, Loader2, Eye, EyeOff } from 'lucide-react';
import { useVerifyEmailMutation } from '../api/auth';
import AuthLayout from '../components/AuthLayout';
import { Helmet } from 'react-helmet-async';
import FloatingLoader from '../../../shared/components/floatingLoader';

function stripVerificationTokenFromUrl() {
    if (typeof window === 'undefined') return;
    const path = window.location.pathname || '/verify-email';
    window.history.replaceState(null, '', path);
}

const VerifyEmail = () => {
    const [searchParams] = useSearchParams();
    const navigate = useNavigate();
    const capturedTokenRef = useRef(null);
    if (capturedTokenRef.current == null) {
        const fromQuery = searchParams.get('token');
        if (fromQuery) {
            capturedTokenRef.current = fromQuery;
        }
    }
    const [verifyEmail, { isLoading: isApiLoading }] = useVerifyEmailMutation();

    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [showPass, setShowPass] = useState(false);
    const [isSuccess, setIsSuccess] = useState(false);
    const [errorMsg, setErrorMsg] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);

    useLayoutEffect(() => {
        if (capturedTokenRef.current && searchParams.get('token')) {
            stripVerificationTokenFromUrl();
        }
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const tokenMissing = !capturedTokenRef.current;

    const handleCompleteVerification = async (e) => {
        e.preventDefault();
        setErrorMsg('');
        const token = capturedTokenRef.current;
        if (!token) {
            setErrorMsg('Invalid or missing verification token. Please register again.');
            return;
        }
        if (!password || password.length < 8) {
            setErrorMsg('Password must be at least 8 characters.');
            return;
        }
        if (password !== confirmPassword) {
            setErrorMsg('Passwords do not match.');
            return;
        }
        setIsSubmitting(true);
        try {
            await verifyEmail({ token, password, confirmPassword }).unwrap();
            setIsSuccess(true);
        } catch (err) {
            setErrorMsg(
                err?.data?.message ||
                    err?.data?.msg ||
                    'Failed to verify email. The link may be expired or invalid.',
            );
        } finally {
            setIsSubmitting(false);
        }
    };

    const errorBox = errorMsg ? (
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 10, padding: '10px 14px', marginBottom: 16 }}>
            <Shield size={14} color="#ef4444" style={{ flexShrink: 0 }} />
            <span style={{ fontSize: 13, color: '#dc2626', fontWeight: 600 }}>{errorMsg}</span>
        </div>
    ) : null;

    return (
        <AuthLayout navLink="/login" navLinkLabel="Sign in">
            <Helmet>
                <meta name="robots" content="noindex, follow" />
            </Helmet>

            {/* ── Token missing / link invalid ── */}
            {tokenMissing && !isSuccess ? (
                <div>
                    <div style={{
                        width: 48, height: 48, borderRadius: 12,
                        border: '1.5px solid var(--sbc-fborder)',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        marginBottom: 24, color: '#ef4444'
                    }}>
                        <Shield size={20} strokeWidth={1.8} />
                    </div>
                    <h1 style={{ fontSize: 26, fontWeight: 700, color: 'var(--sbc-strong)', margin: '0 0 7px', letterSpacing: '-.03em' }}>
                        Verification failed
                    </h1>
                    <p style={{ margin: '0 0 28px', fontSize: 14, color: 'var(--sbc-muted)', fontWeight: 400 }}>
                        This link is invalid or has already been used. Request a new verification email to try again.
                    </p>
                    <Link
                        to="/register"
                        className="sbc-auth-btn-primary"
                        style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', textDecoration: 'none' }}
                    >
                        Back to register
                    </Link>
                </div>
            ) : null}

            {/* ── Verify form ── */}
            {!isSuccess && !tokenMissing ? (
                <div>
                    <div style={{
                        width: 48, height: 48, borderRadius: 12,
                        border: '1.5px solid var(--sbc-fborder)',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        marginBottom: 24, color: 'var(--sbc-strong)'
                    }}>
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z" />
                            <path d="m9 12 2 2 4-4" />
                        </svg>
                    </div>

                    <h1 style={{ fontSize: 26, fontWeight: 700, color: 'var(--sbc-strong)', margin: '0 0 7px', letterSpacing: '-.03em' }}>
                        Verify your email
                    </h1>
                    <p style={{ margin: '0 0 28px', fontSize: 14, color: 'var(--sbc-muted)', fontWeight: 400 }}>
                        Set a password to complete your account setup.
                    </p>

                    {errorBox}

                    <form id="sbc-verify-form" onSubmit={handleCompleteVerification} style={{ display: 'flex', flexDirection: 'column' }}>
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
                            />
                            <button
                                type="button"
                                onClick={() => setShowPass((v) => !v)}
                                aria-label="Toggle password visibility"
                                style={{ position: 'absolute', right: 14, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--sbc-muted)', display: 'flex', padding: 0 }}
                            >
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
                        />

                        <button
                            id="sbc-verify-submit-btn"
                            className="sbc-auth-btn-primary"
                            type="submit"
                            disabled={isSubmitting || isApiLoading}
                        >
                            {isSubmitting || isApiLoading ? <FloatingLoader /> : 'Verify email'}
                        </button>
                    </form>
                </div>
            ) : null}

            {/* ── Success ── */}
            {isSuccess ? (
                <div style={{ textAlign: 'center' }}>
                    <div style={{
                        width: 64, height: 64, borderRadius: '50%',
                        border: '2px solid #4f6dff',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        margin: '0 auto 24px',
                        color: '#4f6dff'
                    }}>
                        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                            <polyline points="20 6 9 17 4 12" />
                        </svg>
                    </div>

                    <h2 style={{ fontSize: 26, fontWeight: 700, color: 'var(--sbc-strong)', margin: '0 0 10px', letterSpacing: '-0.02em' }}>
                        Account verified
                    </h2>
                    <p style={{ fontSize: 14, color: 'var(--sbc-muted)', fontWeight: 400, lineHeight: 1.6, margin: '0 0 28px' }}>
                        Thank you for verifying your email. You're signed in to SendByCloud.
                    </p>

                    <button
                        className="sbc-auth-btn-primary"
                        type="button"
                        onClick={() => navigate('/')}
                    >
                        Continue to my account
                    </button>
                </div>
            ) : null}
        </AuthLayout>
    );
};

export default VerifyEmail;
export { stripVerificationTokenFromUrl };
