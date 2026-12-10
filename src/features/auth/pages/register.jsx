import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Eye, EyeOff, Shield, Mail } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import FloatingLoader from '../../../shared/components/floatingLoader';
import {
    useRegisterMutation,
    useResendVerificationMutation,
} from '../api/auth';
import {
    isGoogleRedirectPending,
    useGoogleSocialSignIn,
} from '../hooks/useGoogleSocialSignIn';
import AuthLayout, { GoogleIcon } from '../components/AuthLayout';
import { Helmet } from 'react-helmet-async';


const Register = () => {
    const navigate = useNavigate();
    const { consumeGoogleRedirectResult, signInWithGooglePopup } = useGoogleSocialSignIn();
    const [showPass,  setShowPass]  = useState(false);
    const [name,      setName]      = useState('');
    const [email,     setEmail]     = useState('');
    const [password,  setPassword]  = useState('');
    const [errorMsg,  setErrorMsg]  = useState('');
    const [isSocialLoading, setIsSocialLoading] = useState(() => isGoogleRedirectPending());

    const [register,       { isLoading: isRegisterLoading }]  = useRegisterMutation();
    const [resendVerification, { isLoading: isResendLoading }] = useResendVerificationMutation();

    const [isRegistrationSuccessful, setIsRegistrationSuccessful] = useState(false);
    const [resendMsg, setResendMsg] = useState('');
    const [resendCooldownUntil, setResendCooldownUntil] = useState(0);

    const getCookie = (cookieName) => {
        const value = `; ${document.cookie}`;
        const parts = value.split(`; ${cookieName}=`);
        if (parts.length === 2) return parts.pop().split(';').shift();
        return null;
    };

    const handleGoogleSignIn = async () => {
        setErrorMsg('');
        setIsSocialLoading(true);
        let redirecting = false;
        try {
            const result = await signInWithGooglePopup();
            redirecting = Boolean(result?.redirecting);
            if (result?.twoFactor && result.email) {
                navigate('/login', {
                    replace: true,
                    state: {
                        email: result.email,
                        twoFactorRequired: true,
                        socialTwoFactor: true,
                        loginChallengeCredential: result.loginChallengeCredential || '',
                    },
                });
            }
        } catch (err) {
            console.error('Google Sign-In Error:', err);
            if (err.code !== 'auth/popup-closed-by-user' && err.code !== 'auth/cancelled-popup-request') {
                setErrorMsg(err?.data?.msg || err?.message || 'Google Sign-In failed.');
            }
        } finally {
            if (!redirecting) setIsSocialLoading(false);
        }
    };

    // Finish mobile redirect Google sign-in when returning from Google / auth domain.
    useEffect(() => {
        let cancelled = false;
        (async () => {
            const pending = isGoogleRedirectPending();
            if (pending) setIsSocialLoading(true);
            try {
                const result = await consumeGoogleRedirectResult();
                if (result?.twoFactor && result.email) {
                    navigate('/login', {
                        replace: true,
                        state: {
                            email: result.email,
                            twoFactorRequired: true,
                            socialTwoFactor: true,
                            loginChallengeCredential: result.loginChallengeCredential || '',
                        },
                    });
                }
            } catch (err) {
                if (cancelled) return;
                console.error('Google Sign-In Error:', err);
                if (err.code !== 'auth/popup-closed-by-user' && err.code !== 'auth/cancelled-popup-request') {
                    setErrorMsg(err?.data?.msg || err?.message || 'Google Sign-In failed.');
                }
            } finally {
                if (!cancelled) setIsSocialLoading(false);
            }
        })();
        return () => { cancelled = true; };
    }, [consumeGoogleRedirectResult]);

    const handleRegister = async () => {
        setErrorMsg('');
        const cookieConsent = getCookie('sbc_cookie_consent') || '';
        try {
            await register({ name, email, password, cookieConsent }).unwrap();
            // Store a nonce so VerifyEmail can detect the same browser that registered
            // and auto-trigger verification without showing the manual button.
            try {
                sessionStorage.setItem(
                    'sbc_reg_intent',
                    JSON.stringify({ email, ts: Date.now() }),
                );
            } catch {
                // sessionStorage may be unavailable in some private-browsing modes
            }
            setIsRegistrationSuccessful(true);
        } catch (err) {
            setErrorMsg(err?.data?.msg || err?.error || 'Registration failed. Please try again.');
        }
    };

    const handleInitialSubmit = async (e) => {
        e.preventDefault();
        setErrorMsg('');
        // SEC-11: pre-flight checkUser removed — it returned an `exists` boolean
        // that was a direct account-existence oracle. /register itself returns a
        // uniform response for all outcomes (new, duplicate, race), so calling it
        // directly is both correct and enumeration-safe.
        await handleRegister();
    };

    const resendOnCooldown =
        resendCooldownUntil > 0 && Date.now() < resendCooldownUntil;

    const handleResendLink = async (e) => {
        if (e && e.preventDefault) e.preventDefault();
        if (isResendLoading || resendOnCooldown) return;
        setErrorMsg('');
        setResendMsg('');
        try {
            await resendVerification({ email }).unwrap();
            setResendCooldownUntil(Date.now() + 60_000);
            setResendMsg(
                'If an account is pending verification for this email, we sent a new verification link.',
            );
        } catch (err) {
            setErrorMsg(err?.data?.msg || err?.error || 'Failed to resend verification link.');
        }
    };

    const labelStyle = { display: 'block', fontSize: 11.5, fontWeight: 700, color: 'var(--sbc-label)', marginBottom: 7, textTransform: 'uppercase', letterSpacing: '.05em' };
    const errorBox = (
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 10, padding: '10px 14px', marginBottom: 16 }}>
            <Shield size={14} color="#ef4444" style={{ flexShrink: 0 }} />
            <span style={{ fontSize: 13, color: '#dc2626', fontWeight: 600 }}>{errorMsg}</span>
        </div>
    );

    // ── Render ─────────────────────────────────────────────────────────────
    return (
        <AuthLayout navLink="/login" navLinkLabel="Sign in">
            <Helmet>
                <title>Sign Up - SendByCloud</title>
                <link rel="canonical" href="https://www.sendbycloud.com/register" />
                <meta name="robots" content="noindex, follow" />
            </Helmet>

            {isRegistrationSuccessful ? (
                /* ── Success state ── */
                <div>
                    {/* Mail Icon */}
                    <div style={{
                        width: 48,
                        height: 48,
                        borderRadius: 12,
                        border: '1.5px solid var(--sbc-fborder)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        marginBottom: 24,
                        color: 'var(--sbc-strong)',
                        margin: '0 auto 24px'
                    }}>
                        <Mail size={20} strokeWidth={1.8} />
                    </div>

                    <h2 style={{ fontSize: 26, fontWeight: 700, color: 'var(--sbc-strong)', margin: '0 0 10px', letterSpacing: '-0.02em', textAlign: 'center' }}>
                        Check your email
                    </h2>
                    
                    <p style={{ fontSize: 14, color: 'var(--sbc-muted)', fontWeight: 500, lineHeight: 1.6, margin: '0 0 24px', textAlign: 'center' }}>
                        We sent a verification link to<br />
                        <strong style={{ color: 'var(--sbc-strong)' }}>{email}</strong>
                    </p>

                    {errorMsg && errorBox}
                    {resendMsg ? (
                        <p style={{ fontSize: 13, color: 'var(--sbc-strong)', fontWeight: 600, marginBottom: 16, textAlign: 'center' }}>
                            {resendMsg}
                        </p>
                    ) : null}

                    <button
                        id="sbc-register-back-to-login-btn"
                        className="sbc-auth-btn-primary"
                        type="button"
                        onClick={() => navigate('/login')}
                        style={{ marginBottom: 20 }}
                    >
                        Back to sign in
                    </button>

                    <p style={{ textAlign: 'center', margin: '0', fontSize: 13, color: 'var(--sbc-muted)', fontWeight: 500 }}>
                        Didn't receive it?{' '}
                        <button
                            type="button"
                            disabled={isResendLoading || resendOnCooldown}
                            onClick={handleResendLink}
                            style={{
                                background: 'none',
                                border: 'none',
                                cursor: isResendLoading || resendOnCooldown ? 'not-allowed' : 'pointer',
                                color: '#4f6dff',
                                fontWeight: 700,
                                fontSize: 13,
                                padding: 0,
                                opacity: isResendLoading || resendOnCooldown ? 0.5 : 1,
                            }}
                        >
                            {isResendLoading ? 'Sending…' : resendOnCooldown ? 'Resend available soon' : 'Resend link'}
                        </button>
                    </p>
                </div>

            ) : (
                /* ── Registration form ── */
                <div>
                    <h1 style={{ fontSize: 26, fontWeight: 700, color: 'var(--sbc-strong)', margin: '0 0 6px', letterSpacing: '-0.025em', lineHeight: 1.2 }}>
                        Create account
                    </h1>
                    <p style={{ fontSize: 14, color: 'var(--sbc-muted)', margin: '0 0 24px', fontWeight: 400 }}>
                        Start sending files securely today
                    </p>

                    {/* Google */}
                    <button
                        id="sbc-register-google-btn"
                        className="sbc-auth-btn-google"
                        type="button"
                        onClick={handleGoogleSignIn}
                        disabled={isSocialLoading}
                        style={{ marginBottom: 20 }}
                    >
                        <GoogleIcon />
                        {isSocialLoading ? 'Connecting…' : 'Continue with Google'}
                    </button>

                    {errorMsg && errorBox}

                    <form id="sbc-register-form" onSubmit={handleInitialSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                        {/* Name + Email side-by-side */}
                        <div className="sbc-register-grid">
                            <div>
                                <label htmlFor="sbc-register-name" style={labelStyle}>Full Name</label>
                                <input
                                    id="sbc-register-name"
                                    className="sbc-auth-input no-icon"
                                    type="text"
                                    value={name}
                                    onChange={e => setName(e.target.value)}
                                    placeholder="John Doe"
                                    required
                                />
                            </div>
                            <div>
                                <label htmlFor="sbc-register-email" style={labelStyle}>Email</label>
                                <input
                                    id="sbc-register-email"
                                    className="sbc-auth-input no-icon"
                                    type="email"
                                    value={email}
                                    onChange={e => setEmail(e.target.value.toLowerCase())}
                                    placeholder="john@co.com"
                                    required
                                />
                            </div>
                        </div>

                        {/* Password */}
                        <div>
                            <label htmlFor="sbc-register-password" style={labelStyle}>Password</label>
                            <div style={{ position: 'relative' }}>
                                <input
                                    id="sbc-register-password"
                                    className="sbc-auth-input"
                                    type={showPass ? 'text' : 'password'}
                                    value={password}
                                    onChange={e => setPassword(e.target.value)}
                                    placeholder="Create a strong password"
                                    required
                                    style={{ paddingRight: 44 }}
                                />
                                <button
                                    type="button"
                                    id="sbc-register-toggle-pass"
                                    onClick={() => setShowPass(p => !p)}
                                    style={{ position: 'absolute', right: 14, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--sbc-or)', display: 'flex', padding: 0 }}
                                    aria-label={showPass ? 'Hide password' : 'Show password'}
                                >
                                    {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                                </button>
                            </div>
                        </div>

                        {/* Submit */}
                        <button
                            id="sbc-register-submit-btn"
                            className="sbc-auth-btn-primary"
                            type="submit"
                            disabled={isRegisterLoading}
                            style={{ marginTop: 4 }}
                        >
                            {isRegisterLoading ? <FloatingLoader /> : 'Create Account'}
                        </button>
                    </form>

                    {/* Login link */}
                    <p style={{ textAlign: 'center', marginTop: 22, fontSize: 13, color: 'var(--sbc-body)', fontWeight: 500 }}>
                        Already have an account?{' '}
                        <Link to="/login" style={{ color: '#4f6dff', fontWeight: 700, textDecoration: 'none' }}>
                            Sign in
                        </Link>
                    </p>
                </div>
            )}

        </AuthLayout>
    );
};

export default Register;