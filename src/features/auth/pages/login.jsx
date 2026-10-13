/* eslint-disable */
import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Eye, EyeOff, ArrowLeft, Shield } from 'lucide-react';
import { useDispatch } from 'react-redux';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { setCredentials } from '../../../store/authSlice';
import { baseApi } from '../../../app/baseApi';
import FloatingLoader from '../../../shared/components/floatingLoader';
import { signInWithPopup } from 'firebase/auth';
import { auth, googleProvider } from '../../../../firebase';
import { useLoginMutation, useSignInWithGoogleMutation, useVerify2faLoginMutation } from '../api/auth';
import { useValidateReferralMutation } from '../../myAccount/referals/api/referalApi';
import AuthLayout, { GoogleIcon } from '../components/AuthLayout';
import { Helmet } from 'react-helmet-async';

// ─────────────────────────────────────────────────────────────────────────────

const Login = () => {
    const dispatch = useDispatch();
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const referralCodeFromUrl = searchParams.get('ref') || '';

    const cleanEmail = (val) => {
        if (!val) return '';
        try {
            return decodeURIComponent(val).trim().toLowerCase();
        } catch {
            return val.trim().toLowerCase();
        }
    };

    const initialEmail = cleanEmail(searchParams.get('email') || searchParams.get('e') || searchParams.get('mail'));

    const [showPass, setShowPass]           = useState(false);
    const [email, setEmail]                 = useState(initialEmail);
    const [password, setPassword]           = useState('');
    const [errorMsg, setErrorMsg]           = useState('');
    const [isSocialLoading, setIsSocialLoading] = useState(false);

    const [login,          { isLoading: isLoginLoading }]  = useLoginMutation();
    const [signInWithGoogle, { isLoading: isGoogleLoading }] = useSignInWithGoogleMutation();
    const [verify2fa,      { isLoading: isVerifyLoading }] = useVerify2faLoginMutation();
    const [validateReferral] = useValidateReferralMutation();
    const [isReferralValid, setIsReferralValid] = useState(null);

    // Sync email from search params when they update
    useEffect(() => {
        const queryEmail = cleanEmail(searchParams.get('email') || searchParams.get('e') || searchParams.get('mail'));
        if (queryEmail) {
            setEmail(queryEmail);
        }
    }, [searchParams]);

    // Validate referral code if present and auto-populate email if backend returns it
    useEffect(() => {
        if (referralCodeFromUrl) {
            validateReferral({ referralCode: referralCodeFromUrl })
                .unwrap()
                .then((res) => {
                    setIsReferralValid(res?.data?.isValid ?? true);
                    const resEmail = cleanEmail(res?.data?.email || res?.data?.inviteEmail || res?.data?.refereeEmail);
                    if (resEmail && !email) {
                        setEmail(resEmail);
                    }
                })
                .catch(() => {
                    setIsReferralValid(false);
                });
        }
    }, [referralCodeFromUrl, validateReferral]);

    const [isTwoFactorRequired, setIsTwoFactorRequired] = useState(false);
    const [otp,       setOtp]       = useState('');
    const [otpVals,   setOtpVals]   = useState(Array(6).fill(''));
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
            dispatch(baseApi.util.resetApiState());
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
        const referralCode = searchParams.get('ref') || undefined;
        try {
            const result = await signInWithPopup(auth, googleProvider);
            if (result.user) {
                const idToken  = await result.user.getIdToken();
                const userData = await signInWithGoogle({ idToken, referralCode }).unwrap();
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
        if (e && e.preventDefault) e.preventDefault();
        setErrorMsg('');
        const finalOtp = otpVals.join('');
        if (finalOtp.length < 6) {
            setErrorMsg('Please enter all 6 digits of the code.');
            return;
        }
        try {
            const userData = await verify2fa({ email, otp: finalOtp }).unwrap();
            completeLogin(userData);
        } catch (err) {
            if (err?.data?.msg?.includes('not enabled')) {
                setIsTwoFactorRequired(false);
                setOtpVals(Array(6).fill(''));
                setOtp('');
                setErrorMsg(err.data.msg);
            } else {
                setErrorMsg(err?.data?.message || err?.data?.msg || 'Invalid code. Please try again.');
            }
        }
    };

    const handleOtpChange = (val, idx) => {
        if (!/^[0-9]?$/.test(val)) return;
        const newVal = [...otpVals];
        newVal[idx] = val;
        setOtpVals(newVal);
        setOtp(newVal.join(''));

        if (val && idx < 5) {
            const nextInput = document.getElementById(`sbc-otp-${idx + 1}`);
            if (nextInput) nextInput.focus();
        }
    };

    const handleOtpKeyDown = (e, idx) => {
        if (e.key === 'Backspace') {
            if (!otpVals[idx] && idx > 0) {
                const prevInput = document.getElementById(`sbc-otp-${idx - 1}`);
                if (prevInput) {
                    prevInput.focus();
                    const newVal = [...otpVals];
                    newVal[idx - 1] = '';
                    setOtpVals(newVal);
                    setOtp(newVal.join(''));
                }
            } else if (otpVals[idx]) {
                const newVal = [...otpVals];
                newVal[idx] = '';
                setOtpVals(newVal);
                setOtp(newVal.join(''));
            }
        }
    };

    const handleOtpPaste = (e) => {
        e.preventDefault();
        const data = e.clipboardData.getData('text').replace(/[^0-9]/g, '').slice(0, 6);
        if (data.length > 0) {
            const newVal = [...otpVals];
            for (let i = 0; i < 6; i++) {
                newVal[i] = data[i] || '';
            }
            setOtpVals(newVal);
            setOtp(newVal.join(''));

            const targetIdx = Math.min(data.length, 5);
            const targetInput = document.getElementById(`sbc-otp-${targetIdx}`);
            if (targetInput) targetInput.focus();
        }
    };

    // ── Shared inline style snippets ───────────────────────────────────────
    const labelStyle = { display: 'block', fontSize: 11.5, fontWeight: 700, color: 'var(--sbc-label)', marginBottom: 7, textTransform: 'uppercase', letterSpacing: '.05em' };
    const errorBox   = (
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 10, padding: '10px 14px', marginBottom: 16 }}>
            <Shield size={14} color="#ef4444" style={{ flexShrink: 0 }} />
            <span style={{ fontSize: 13, color: '#dc2626', fontWeight: 600 }}>{errorMsg}</span>
        </div>
    );

    const registerSearchParams = new URLSearchParams(searchParams);
    if (email && !registerSearchParams.get('email')) {
        registerSearchParams.set('email', email);
    }
    const registerUrl = registerSearchParams.toString() ? `/register?${registerSearchParams.toString()}` : '/register';
    const forgotUrl = email ? `/forgot-password?email=${encodeURIComponent(email)}` : '/forgot-password';

    // ── Render ─────────────────────────────────────────────────────────────
    return (
        <AuthLayout navLink={registerUrl} navLinkLabel="Sign up">
            <Helmet>
                <title>Sign In - SendByCloud</title>
                <link rel="canonical" href="https://www.sendbycloud.com/login" />
                <meta name="robots" content="noindex, follow" />
            </Helmet>

            {!isTwoFactorRequired ? (
                /* ── Standard login form ── */
                <div>
                    <h1 style={{ fontSize: 26, fontWeight: 700, color: 'var(--sbc-strong)', margin: '0 0 6px', letterSpacing: '-0.025em', lineHeight: 1.2 }}>
                        Welcome back
                    </h1>
                    {referralCodeFromUrl && isReferralValid !== false && (
                        <div style={{
                            background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.12), rgba(43, 78, 204, 0.08))',
                            border: '1.5px solid rgba(16, 185, 129, 0.35)',
                            borderRadius: 12,
                            padding: '12px 16px',
                            marginBottom: 18,
                            display: 'flex',
                            alignItems: 'center',
                            gap: 12,
                            boxShadow: '0 2px 8px rgba(16, 185, 129, 0.08)'
                        }}>
                            <div style={{
                                width: 36,
                                height: 36,
                                borderRadius: 10,
                                background: 'rgba(16, 185, 129, 0.15)',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                fontSize: 18,
                                flexShrink: 0
                            }}>
                                🎁
                            </div>
                            <div style={{ flex: 1 }}>
                                <p style={{ margin: 0, fontSize: 13, fontWeight: 700, color: '#047857' }}>
                                    Referral link active! Sign in to continue.
                                </p>
                                <p style={{ margin: '2px 0 0', fontSize: 11.5, fontWeight: 600, color: '#059669', opacity: 0.9 }}>
                                    Referral code: <span style={{ fontFamily: 'monospace', background: 'rgba(16, 185, 129, 0.12)', padding: '1px 6px', borderRadius: 4, letterSpacing: '0.04em' }}>{referralCodeFromUrl}</span>
                                </p>
                            </div>
                        </div>
                    )}
                    <p style={{ margin: '0 0 24px', fontSize: 14, color: 'var(--sbc-muted)', fontWeight: 400 }}>
                        Sign in to your SendByCloud account.
                    </p>

                    {/* Google */}
                    <button
                        id="sbc-login-google-btn"
                        className="sbc-auth-btn-google"
                        type="button"
                        onClick={handleGoogleSignIn}
                        disabled={isSocialLoading || isGoogleLoading}
                        style={{ marginBottom: 20 }}
                    >
                        <GoogleIcon />
                        {(isSocialLoading || isGoogleLoading) ? 'Connecting…' : 'Continue with Google'}
                    </button>

                    {errorMsg && errorBox}

                    <form id="sbc-login-form" onSubmit={handleLogin} style={{ display: 'flex', flexDirection: 'column' }}>
                        {/* Email */}
                        <label htmlFor="sbc-login-email" style={{ display: 'block', fontSize: 13, fontWeight: 600, color: 'var(--sbc-label)', marginBottom: 8 }}>Email</label>
                        <input
                            id="sbc-login-email"
                            className="sbc-auth-input no-icon"
                            type="email"
                            value={email}
                            onChange={e => setEmail(e.target.value.toLowerCase())}
                            placeholder="you@company.com"
                            required
                            style={{ marginBottom: 16 }}
                        />

                        {/* Password */}
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 8 }}>
                            <label htmlFor="sbc-login-password" style={{ fontSize: 13, fontWeight: 600, color: 'var(--sbc-label)' }}>Password</label>
                            <Link to={forgotUrl} style={{ fontSize: 13, fontWeight: 600, color: '#4f6dff', textDecoration: 'none' }}>
                                Forgot?
                            </Link>
                        </div>
                        <div style={{ position: 'relative', marginBottom: 22 }}>
                            <input
                                id="sbc-login-password"
                                className="sbc-auth-input"
                                type={showPass ? 'text' : 'password'}
                                value={password}
                                onChange={e => setPassword(e.target.value)}
                                placeholder="Enter your password"
                                required
                                style={{ paddingRight: 46 }}
                            />
                            <span
                                id="sbc-login-toggle-pass"
                                onClick={() => setShowPass(p => !p)}
                                style={{ position: 'absolute', right: 14, top: '50%', transform: 'translateY(-50%)', cursor: 'pointer', display: 'flex' }}
                                aria-label={showPass ? 'Hide password' : 'Show password'}
                            >
                                {showPass ? <EyeOff size={19} color="var(--sbc-or)" strokeWidth={1.8} /> : <Eye size={19} color="var(--sbc-or)" strokeWidth={1.8} />}
                            </span>
                        </div>

                        {/* Submit */}
                        <button
                            id="sbc-login-submit-btn"
                            className="sbc-auth-btn-primary"
                            type="submit"
                            disabled={isLoginLoading}
                        >
                            {isLoginLoading ? <FloatingLoader /> : 'Sign in'}
                        </button>
                    </form>

                    {/* Register link */}
                    <p style={{ textAlign: 'center', margin: '22px 0 0', fontSize: 13, color: 'var(--sbc-muted)', fontWeight: 500 }}>
                        Don't have an account?{' '}
                        <Link to={registerUrl} style={{ color: '#4f6dff', fontWeight: 700, textDecoration: 'none' }}>
                            Create one free
                        </Link>
                    </p>
                </div>

            ) : (
                /* ── Two-factor auth form ── */
                <div>
                    {/* Back Arrow button */}
                    <button
                        id="sbc-login-2fa-back-btn"
                        type="button"
                        onClick={() => setIsTwoFactorRequired(false)}
                        style={{ display: 'flex', alignItems: 'center', gap: 6, background: 'none', border: 'none', cursor: 'pointer', color: 'var(--sbc-muted)', fontSize: 13, fontWeight: 600, padding: 0, marginBottom: 24 }}
                    >
                        <ArrowLeft size={16} />
                        Back to Sign in
                    </button>

                    {/* Shield Icon in rounded square */}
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
                        <Shield size={20} strokeWidth={1.8} />
                    </div>

                    <h1 style={{ fontSize: 26, fontWeight: 700, color: 'var(--sbc-strong)', margin: '0 0 10px', letterSpacing: '-0.02em', textAlign: 'center' }}>
                        Verify your account
                    </h1>
                    <p style={{ fontSize: 14, color: 'var(--sbc-muted)', margin: '0 0 24px', fontWeight: 500, lineHeight: 1.6, textAlign: 'center' }}>
                        We sent a 6-digit code to your email. Enter it below to continue.
                    </p>

                    {errorMsg && errorBox}

                    <form id="sbc-login-2fa-form" onSubmit={handleVerify2fa} style={{ display: 'flex', flexDirection: 'column' }}>
                        {/* 6-digit Code Inputs */}
                        <div style={{ display: 'flex', gap: 8, justifyContent: 'center', marginBottom: 24 }}>
                            {otpVals.map((val, idx) => (
                                <input
                                    key={idx}
                                    id={`sbc-otp-${idx}`}
                                    className="sbc-auth-input no-icon"
                                    type="text"
                                    inputMode="numeric"
                                    maxLength={1}
                                    value={val}
                                    onChange={e => handleOtpChange(e.target.value, idx)}
                                    onKeyDown={e => handleOtpKeyDown(e, idx)}
                                    onPaste={handleOtpPaste}
                                    required
                                    style={{
                                        width: 'calc((100% - 40px) / 6)',
                                        height: 46,
                                        textAlign: 'center',
                                        fontSize: 18,
                                        fontWeight: 700,
                                        padding: 0,
                                        boxSizing: 'border-box'
                                    }}
                                />
                            ))}
                        </div>

                        <button
                            id="sbc-login-verify-btn"
                            className="sbc-auth-btn-primary"
                            type="submit"
                            disabled={isVerifyLoading || otpVals.some(v => !v)}
                            style={{ marginBottom: 20 }}
                        >
                            {isVerifyLoading ? <FloatingLoader /> : 'Verify & continue'}
                        </button>
                    </form>

                    <div style={{ textAlign: 'center', margin: '0', fontSize: 13, color: 'var(--sbc-muted)', fontWeight: 500 }}>
                        Didn't get it?{' '}
                        {timeLeft > 0 ? (
                            <span style={{ color: '#4f6dff', fontWeight: 700 }}>Resend in {timeLeft}s</span>
                        ) : (
                            <button
                                id="sbc-login-resend-btn"
                                type="button"
                                onClick={handleResendOTP}
                                style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#4f6dff', fontWeight: 700, fontSize: 13, padding: 0 }}
                            >
                                Resend code
                            </button>
                        )}
                    </div>
                </div>
            )}

        </AuthLayout>
    );
};

export default Login;