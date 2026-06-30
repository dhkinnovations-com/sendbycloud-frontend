import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Eye, EyeOff, ArrowLeft, Shield } from 'lucide-react';
import { useDispatch } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { setCredentials } from '../../../store/authSlice';
import FloatingLoader from '../../../shared/components/floatingLoader';
import { signInWithPopup } from 'firebase/auth';
import { auth, googleProvider } from '../../../../firebase';
import { useLoginMutation, useSignInWithGoogleMutation, useVerify2faLoginMutation } from '../api/auth';
import AuthLayout, { GoogleIcon } from '../components/AuthLayout';

// ─────────────────────────────────────────────────────────────────────────────

const Login = () => {
    const dispatch = useDispatch();
    const navigate = useNavigate();
    const [showPass, setShowPass]           = useState(false);
    const [email, setEmail]                 = useState('');
    const [password, setPassword]           = useState('');
    const [errorMsg, setErrorMsg]           = useState('');
    const [isSocialLoading, setIsSocialLoading] = useState(false);

    const [login,          { isLoading: isLoginLoading }]  = useLoginMutation();
    const [signInWithGoogle, { isLoading: isGoogleLoading }] = useSignInWithGoogleMutation();
    const [verify2fa,      { isLoading: isVerifyLoading }] = useVerify2faLoginMutation();

    const [isTwoFactorRequired, setIsTwoFactorRequired] = useState(false);
    const [otp,       setOtp]       = useState('');
    const [timeLeft,  setTimeLeft]  = useState(0);

    // ── OTP countdown ──────────────────────────────────────────────────────
    useEffect(() => {
        let interval;
        if (isTwoFactorRequired) {
            const sentAt = localStorage.getItem('sbc_otp_sent_at');
            let initialTimeLeft = 60;
            if (sentAt) {
                const timePassed = Math.floor((Date.now() - Number(sentAt)) / 1000);
                if (timePassed < 60) {
                    initialTimeLeft = 60 - timePassed;
                } else {
                    localStorage.setItem('sbc_otp_sent_at', Date.now().toString());
                }
            } else {
                localStorage.setItem('sbc_otp_sent_at', Date.now().toString());
            }
            setTimeLeft(initialTimeLeft);

            interval = setInterval(() => {
                const currentSentAt = localStorage.getItem('sbc_otp_sent_at');
                if (currentSentAt) {
                    const timePassed = Math.floor((Date.now() - Number(currentSentAt)) / 1000);
                    if (timePassed < 60) {
                        setTimeLeft(60 - timePassed);
                    } else {
                        setTimeLeft(0);
                        clearInterval(interval);
                    }
                } else {
                    setTimeLeft(0);
                    clearInterval(interval);
                }
            }, 1000);
        }
        return () => { if (interval) clearInterval(interval); };
    }, [isTwoFactorRequired]);

    // ── Helpers ────────────────────────────────────────────────────────────
    const handleResendOTP = async (e) => {
        if (e && e.preventDefault) e.preventDefault();
        localStorage.setItem('sbc_otp_sent_at', Date.now().toString());
        setTimeLeft(60);
        try {
            setErrorMsg('');
            await login({ email, password }).unwrap();
        } catch (err) {
            setErrorMsg(err?.data?.message || err?.error || 'Failed to resend verification code.');
        }
    };

    const resolveProfileImageUrl = (result, firebaseUser = null) => (
        firebaseUser?.photoURL ||
        firebaseUser?.providerData?.[0]?.photoURL ||
        result?.user?.profileImage ||
        result?.user?.avatar ||
        result?.user?.photoURL ||
        result?.user?.picture ||
        result?.user?.image ||
        result?.user?.imageUrl ||
        result?.user?.user?.profileImage ||
        result?.user?.user?.avatar ||
        result?.user?.user?.photoURL ||
        result?.user?.user?.picture ||
        result?.user?.user?.image ||
        result?.user?.user?.imageUrl ||
        result?.profileImage ||
        result?.avatar ||
        result?.photoURL ||
        result?.picture ||
        result?.image ||
        result?.imageUrl ||
        ''
    );

    const completeLogin = (userData, firebaseUser = null) => {
        try {
            if (userData?.token) window.localStorage.setItem('token', userData.token);
            if (userData?.user?.name) window.localStorage.setItem('name', userData.user.name);
            const profileImage = resolveProfileImageUrl(userData, firebaseUser);
            if (profileImage) window.localStorage.setItem('profileImage', profileImage);
            dispatch(setCredentials({
                ...userData,
                user: { ...(userData?.user || {}), profileImage: profileImage || userData?.user?.profileImage || '' },
            }));
            navigate('/');
        } catch (err) {
            console.error('Login completion error:', err);
        }
    };

    const handleGoogleSignIn = async () => {
        setErrorMsg('');
        setIsSocialLoading(true);
        try {
            const result = await signInWithPopup(auth, googleProvider);
            if (result.user) {
                const idToken  = await result.user.getIdToken();
                const userData = await signInWithGoogle({ idToken }).unwrap();
                if (userData.isTwoFactorRequired) {
                    setEmail(result.user.email);
                    setIsTwoFactorRequired(true);
                    return;
                }
                completeLogin(userData, result.user);
            }
        } catch (err) {
            console.error('Google Sign-In Error:', err);
            if (err.code !== 'auth/popup-closed-by-user' && err.code !== 'auth/cancelled-popup-request') {
                setErrorMsg(err?.data?.msg || err?.message || 'Google Sign-In failed.');
            }
        } finally {
            setIsSocialLoading(false);
        }
    };

    const handleLogin = async (e) => {
        e.preventDefault();
        setErrorMsg('');
        try {
            const userData = await login({ email, password }).unwrap();
            if (userData.isTwoFactorRequired) {
                setIsTwoFactorRequired(true);
                return;
            }
            completeLogin(userData);
        } catch (err) {
            setErrorMsg(err?.data?.msg || err?.data?.message || err?.error || 'Login failed. Please check your credentials.');
        }
    };

    const handleVerify2fa = async (e) => {
        e.preventDefault();
        setErrorMsg('');
        try {
            const userData = await verify2fa({ email, otp }).unwrap();
            completeLogin(userData);
        } catch (err) {
            if (err?.data?.msg?.includes('not enabled')) {
                setIsTwoFactorRequired(false);
                setOtp('');
                setErrorMsg(err.data.msg);
            } else {
                setErrorMsg(err?.data?.message || err?.data?.msg || 'Invalid OTP. Please try again.');
            }
        }
    };

    // ── Shared inline style snippets ───────────────────────────────────────
    const labelStyle = { display: 'block', fontSize: 11.5, fontWeight: 700, color: '#3a4166', marginBottom: 7, textTransform: 'uppercase', letterSpacing: '.05em' };
    const errorBox   = (
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 10, padding: '10px 14px', marginBottom: 16 }}>
            <Shield size={14} color="#ef4444" style={{ flexShrink: 0 }} />
            <span style={{ fontSize: 13, color: '#dc2626', fontWeight: 600 }}>{errorMsg}</span>
        </div>
    );

    // ── Render ─────────────────────────────────────────────────────────────
    return (
        <AuthLayout navLink="/register" navLinkLabel="Sign up">

            {!isTwoFactorRequired ? (
                /* ── Standard login form ── */
                <div>
                    <h1 style={{ fontSize: 26, fontWeight: 800, color: '#181b3d', margin: '0 0 5px', letterSpacing: '-0.02em', lineHeight: 1.2 }}>
                        Welcome back
                    </h1>
                    <p style={{ fontSize: 14, color: '#6d7591', margin: '0 0 24px', fontWeight: 500 }}>
                        Sign in to your SendByCloud account.
                    </p>

                    {/* Google */}
                    <button
                        id="sbc-login-google-btn"
                        className="sbc-auth-btn-google"
                        type="button"
                        onClick={handleGoogleSignIn}
                        disabled={isSocialLoading || isGoogleLoading}
                    >
                        <GoogleIcon />
                        {(isSocialLoading || isGoogleLoading) ? 'Connecting…' : 'Continue with Google'}
                    </button>

                    {/* Divider */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12, margin: '20px 0' }}>
                        <div style={{ flex: 1, height: 1, background: '#e8ecf4' }} />
                        <span style={{ fontSize: 11, fontWeight: 700, color: '#a3abbe', textTransform: 'uppercase', letterSpacing: '.06em' }}>or</span>
                        <div style={{ flex: 1, height: 1, background: '#e8ecf4' }} />
                    </div>

                    {errorMsg && errorBox}

                    <form id="sbc-login-form" onSubmit={handleLogin} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                        {/* Email */}
                        <div>
                            <label htmlFor="sbc-login-email" style={labelStyle}>Email</label>
                            <input
                                id="sbc-login-email"
                                className="sbc-auth-input no-icon"
                                type="email"
                                value={email}
                                onChange={e => setEmail(e.target.value)}
                                placeholder="your@email.com"
                                required
                            />
                        </div>

                        {/* Password */}
                        <div>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 7 }}>
                                <label htmlFor="sbc-login-password" style={{ ...labelStyle, marginBottom: 0 }}>Password</label>
                                <Link to="/forgot-password" style={{ fontSize: 12, fontWeight: 600, color: '#4f6dff', textDecoration: 'none' }}>
                                    Forgot?
                                </Link>
                            </div>
                            <div style={{ position: 'relative' }}>
                                <input
                                    id="sbc-login-password"
                                    className="sbc-auth-input"
                                    type={showPass ? 'text' : 'password'}
                                    value={password}
                                    onChange={e => setPassword(e.target.value)}
                                    placeholder="••••••••••••"
                                    required
                                    style={{ paddingRight: 44 }}
                                />
                                <button
                                    type="button"
                                    id="sbc-login-toggle-pass"
                                    onClick={() => setShowPass(p => !p)}
                                    style={{ position: 'absolute', right: 14, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: '#a3abbe', display: 'flex', padding: 0 }}
                                    aria-label={showPass ? 'Hide password' : 'Show password'}
                                >
                                    {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                                </button>
                            </div>
                        </div>

                        {/* Submit */}
                        <button
                            id="sbc-login-submit-btn"
                            className="sbc-auth-btn-primary"
                            type="submit"
                            disabled={isLoginLoading}
                            style={{ marginTop: 4 }}
                        >
                            {isLoginLoading ? <FloatingLoader /> : 'Sign in'}
                        </button>
                    </form>

                    {/* Register link */}
                    <p style={{ textAlign: 'center', marginTop: 22, fontSize: 13, color: '#6d7591', fontWeight: 500 }}>
                        Don't have an account?{' '}
                        <Link to="/register" style={{ color: '#4f6dff', fontWeight: 700, textDecoration: 'none' }}>
                            Sign up
                        </Link>
                    </p>
                </div>

            ) : (
                /* ── Two-factor auth form ── */
                <div>
                    <button
                        id="sbc-login-2fa-back-btn"
                        type="button"
                        onClick={() => setIsTwoFactorRequired(false)}
                        style={{ display: 'flex', alignItems: 'center', gap: 6, background: 'none', border: 'none', cursor: 'pointer', color: '#6d7591', fontSize: 13, fontWeight: 600, padding: 0, marginBottom: 24 }}
                    >
                        <ArrowLeft size={16} />
                        Back to Sign in
                    </button>

                    <h1 style={{ fontSize: 26, fontWeight: 800, color: '#181b3d', margin: '0 0 5px', letterSpacing: '-0.02em' }}>
                        Two-factor Auth
                    </h1>
                    <p style={{ fontSize: 14, color: '#6d7591', margin: '0 0 24px', fontWeight: 500, lineHeight: 1.6 }}>
                        Enter the 6-digit code we sent to{' '}
                        <strong style={{ color: '#181b3d' }}>{email}</strong>.
                    </p>

                    {errorMsg && errorBox}

                    <form id="sbc-login-2fa-form" onSubmit={handleVerify2fa} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                        <div>
                            <label htmlFor="sbc-login-otp" style={labelStyle}>OTP Code</label>
                            <input
                                id="sbc-login-otp"
                                className="sbc-auth-input no-icon"
                                type="text"
                                inputMode="numeric"
                                maxLength={6}
                                value={otp}
                                onChange={e => setOtp(e.target.value.replace(/[^0-9]/g, ''))}
                                placeholder="000000"
                                required
                                style={{ textAlign: 'center', fontSize: 22, fontWeight: 800, letterSpacing: '0.4em', height: 58 }}
                            />
                        </div>

                        <button
                            id="sbc-login-verify-btn"
                            className="sbc-auth-btn-primary"
                            type="submit"
                            disabled={isVerifyLoading}
                        >
                            {isVerifyLoading ? <FloatingLoader /> : 'Verify Code'}
                        </button>
                    </form>

                    <div style={{ textAlign: 'center', marginTop: 16, fontSize: 13, color: '#6d7591', fontWeight: 500 }}>
                        Didn't receive it?{' '}
                        {timeLeft > 0 ? (
                            <span style={{ color: '#4f6dff', fontWeight: 700 }}>Resend in {timeLeft}s</span>
                        ) : (
                            <button
                                id="sbc-login-resend-btn"
                                type="button"
                                onClick={handleResendOTP}
                                style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#4f6dff', fontWeight: 700, fontSize: 13, padding: 0 }}
                            >
                                Resend Code
                            </button>
                        )}
                    </div>
                </div>
            )}

        </AuthLayout>
    );
};

export default Login;