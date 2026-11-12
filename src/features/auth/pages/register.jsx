import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Eye, EyeOff, Shield, Mail } from 'lucide-react';
import { useDispatch } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { setCredentials } from '../../../store/authSlice';
import { markLoggedInClient } from '../utils/bootstrapAuthClient';
import { baseApi } from '../../../app/baseApi';
import FloatingLoader from '../../../shared/components/floatingLoader';
import { signInWithPopup } from 'firebase/auth';
import { auth, googleProvider } from '../../../../firebase';
import {
    useRegisterMutation,
    useSignInWithGoogleMutation,
    useCheckUserMutation,
    useUpdateProfilePictureMutation
} from '../api/auth';
import AuthLayout, { GoogleIcon } from '../components/AuthLayout';
import { Helmet } from 'react-helmet-async';


const Register = () => {
    const dispatch = useDispatch();
    const navigate = useNavigate();
    const [showPass,  setShowPass]  = useState(false);
    const [name,      setName]      = useState('');
    const [email,     setEmail]     = useState('');
    const [password,  setPassword]  = useState('');
    const [errorMsg,  setErrorMsg]  = useState('');
    const [isSocialLoading, setIsSocialLoading] = useState(false);

    const [register,       { isLoading: isRegisterLoading }]  = useRegisterMutation();
    const [checkUser,      { isLoading: isCheckUserLoading }] = useCheckUserMutation();
    const [signInWithGoogle, { isLoading: isGoogleLoading }]  = useSignInWithGoogleMutation();
    const [updateProfilePicture] = useUpdateProfilePictureMutation();

    const [isRegistrationSuccessful, setIsRegistrationSuccessful] = useState(false);

    const resolveProfileImageUrl = (result, firebaseUser = null) => (
        firebaseUser?.photoURL ||
        firebaseUser?.providerData?.[0]?.photoURL ||
        result?.user?.profilePicture ||
        result?.user?.profileImage ||
        result?.user?.avatar ||
        result?.user?.photoURL ||
        result?.user?.picture ||
        result?.user?.image ||
        result?.user?.imageUrl ||
        result?.user?.user?.profilePicture ||
        result?.user?.user?.profileImage ||
        result?.user?.user?.avatar ||
        result?.user?.user?.photoURL ||
        result?.user?.user?.picture ||
        result?.user?.user?.image ||
        result?.user?.user?.imageUrl ||
        result?.profilePicture ||
        result?.profileImage ||
        result?.avatar ||
        result?.photoURL ||
        result?.picture ||
        result?.image ||
        result?.imageUrl ||
        ''
    );

    const getCookie = (cookieName) => {
        const value = `; ${document.cookie}`;
        const parts = value.split(`; ${cookieName}=`);
        if (parts.length === 2) return parts.pop().split(';').shift();
        return null;
    };

    const handleGoogleSignIn = async () => {
        setErrorMsg('');
        setIsSocialLoading(true);
        const cookieConsent = getCookie('sbc_cookie_consent') || '';
        try {
            const result = await signInWithPopup(auth, googleProvider);
            if (result.user) {
                const idToken  = await result.user.getIdToken();
                const photoURL = result.user.photoURL || result.user.providerData?.[0]?.photoURL || '';
                const userData = await signInWithGoogle({
                    idToken,
                    cookieConsent,
                    photoURL,
                    profilePicture: photoURL,
                    profileImage: photoURL,
                }).unwrap();
                const profileImage = resolveProfileImageUrl(userData, result.user);
                const token = userData?.token || userData?.user?.token;
                const userName = userData?.user?.name || userData?.name || result.user.displayName || '';
                try {
                    if (token)        window.localStorage.setItem('token', token);
                    if (userName)     window.localStorage.setItem('name', userName);
                    if (profileImage) {
                        window.localStorage.setItem('profileImage', profileImage);
                        window.localStorage.setItem('profilePicture', profileImage);
                    }
                } catch { /* ignore storage errors */ }
                dispatch(baseApi.util.resetApiState());
                dispatch(setCredentials({
                    token,
                    user: {
                        ...(userData?.user || userData || {}),
                        name: userName,
                        profileImage,
                        profilePicture: profileImage,
                    },
                }));
                markLoggedInClient();

                if (profileImage) {
                    try {
                        await updateProfilePicture({
                            profilePicture: profileImage,
                            publicUrl: profileImage,
                        }).unwrap();
                    } catch {
                        // Non-blocking
                    }
                }

                navigate('/');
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

    const handleRegister = async () => {
        setErrorMsg('');
        const cookieConsent = getCookie('sbc_cookie_consent') || '';
        try {
            await register({ name, email, password, cookieConsent }).unwrap();
            setIsRegistrationSuccessful(true);
        } catch (err) {
            setErrorMsg(err?.data?.msg || err?.error || 'Registration failed. Please try again.');
        }
    };

    const handleInitialSubmit = async (e) => {
        e.preventDefault();
        setErrorMsg('');
        try {
            // Returns 200 if user already exists
            await checkUser({ email }).unwrap();
            setErrorMsg('Account already exists. Please sign in.');
            return;
        } catch (err) {
            // 404 = user doesn't exist → proceed with registration
            if (err?.status !== 404) {
                setErrorMsg('Failed to verify account availability. Please try again.');
                return;
            }
        }
        try {
            await handleRegister();
        } catch (err) {
            setErrorMsg(err?.data?.msg || err?.error || 'Failed to register. Please try again.');
        }
    };

    const handleResendLink = async (e) => {
        if (e && e.preventDefault) e.preventDefault();
        setErrorMsg('');
        const cookieConsent = getCookie('sbc_cookie_consent') || '';
        try {
            await register({ name, email, password, cookieConsent }).unwrap();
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
                            onClick={handleResendLink}
                            style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#4f6dff', fontWeight: 700, fontSize: 13, padding: 0 }}
                        >
                            Resend link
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
                        disabled={isSocialLoading || isGoogleLoading}
                        style={{ marginBottom: 20 }}
                    >
                        <GoogleIcon />
                        {(isSocialLoading || isGoogleLoading) ? 'Connecting…' : 'Continue with Google'}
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
                            disabled={isRegisterLoading || isCheckUserLoading}
                            style={{ marginTop: 4 }}
                        >
                            {(isRegisterLoading || isCheckUserLoading) ? <FloatingLoader /> : 'Create Account'}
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