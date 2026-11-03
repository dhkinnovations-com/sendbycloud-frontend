import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
    Eye,
    EyeOff,
    Shield,
    Mail
} from 'lucide-react';
import { useDispatch } from 'react-redux';
import {
    useNavigate,
    useSearchParams
} from 'react-router-dom';
import { setCredentials } from '../../../store/authSlice';
import { baseApi } from '../../../app/baseApi';
import FloatingLoader from '../../../shared/components/floatingLoader';
import { signInWithPopup } from 'firebase/auth';
import { 
    auth,
    googleProvider 
} from '../../../../firebase';
import { 
    useRegisterMutation, 
    useSignInWithGoogleMutation,
    useCheckUserMutation 
} from '../api/auth';
import { useValidateReferralMutation } from '../../myAccount/referals/api/referalApi';
import AuthLayout, { GoogleIcon } from '../components/AuthLayout';
import { Helmet } from 'react-helmet-async';
import { useEffect } from 'react';
import {
    extractInviteTokenFromNext,
    isTeamInviteNext,
    resolvePostAuthNavigation,
    sanitizeAuthNext,
} from '../../../shared/utils/teamInviteFlow';


const Register = () => {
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

    const cleanName = (val) => {
        if (!val) return '';
        try {
            return decodeURIComponent(val).trim();
        } catch {
            return val.trim();
        }
    };

    const initialEmail = cleanEmail(searchParams.get('email') || searchParams.get('e') || searchParams.get('mail'));
    const initialName = cleanName(searchParams.get('name') || searchParams.get('n'));
    const nextAfterAuth = sanitizeAuthNext(searchParams.get('next') || '');
    const teamInviteFromNext = extractInviteTokenFromNext(nextAfterAuth);
    const isTeamInviteFlow = Boolean(teamInviteFromNext) || isTeamInviteNext(nextAfterAuth);
    const hasInviteContext = isTeamInviteFlow || Boolean(referralCodeFromUrl);
    const lockInviteEmail = Boolean(hasInviteContext && initialEmail);

    const [showPass,  setShowPass]  = useState(false);
    const [name,      setName]      = useState(initialName);
    const [email,     setEmail]     = useState(initialEmail);
    const [password,  setPassword]  = useState('');
    const [errorMsg,  setErrorMsg]  = useState('');
    const [isSocialLoading, setIsSocialLoading] = useState(false);
    const [register,       { isLoading: isRegisterLoading }]  = useRegisterMutation();
    const [checkUser,      { isLoading: isCheckUserLoading }] = useCheckUserMutation();
    const [signInWithGoogle, { isLoading: isGoogleLoading }]  = useSignInWithGoogleMutation();
    const [validateReferral] = useValidateReferralMutation();
    const [isReferralValid, setIsReferralValid] = useState(null);

    // Sync email and name when searchParams change or on initial load
    useEffect(() => {
        const queryEmail = cleanEmail(searchParams.get('email') || searchParams.get('e') || searchParams.get('mail'));
        if (queryEmail) {
            setEmail(queryEmail);
        }
        const queryName = cleanName(searchParams.get('name') || searchParams.get('n'));
        if (queryName) {
            setName(queryName);
        }
    }, [searchParams]);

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
                    const resName = cleanName(res?.data?.name || res?.data?.refereeName);
                    if (resName && !name) {
                        setName(resName);
                    }
                })
                .catch(() => {
                    setIsReferralValid(false);
                });
        }
    }, [referralCodeFromUrl, validateReferral]);

    const [isRegistrationSuccessful, setIsRegistrationSuccessful] = useState(false);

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

    const getCookie = (cookieName) => {
        const value = `; ${document.cookie}`;
        const parts = value.split(`; ${cookieName}=`);
        if (parts.length === 2) return parts.pop().split(';').shift();
        return null;
    };

    //handle google signin
    const handleGoogleSignIn = async () => {
        setErrorMsg('');
        setIsSocialLoading(true);
        const cookieConsent = getCookie('sbc_cookie_consent') || '';
        const referralCode = searchParams.get('ref') || undefined;
        try {
            const result = await signInWithPopup(auth, googleProvider);
            if (result.user) {
                const googleEmail = (result.user.email || '').trim().toLowerCase();
                const lockedEmail = lockInviteEmail ? (email || initialEmail).trim().toLowerCase() : '';
                if (lockedEmail && googleEmail !== lockedEmail) {
                    setErrorMsg(
                        `Use the invited email (${lockedEmail}) or sign up with email and password instead.`
                    );
                    setIsSocialLoading(false);
                    return;
                }
                const idToken  = await result.user.getIdToken();
                const userData = await signInWithGoogle({ idToken, cookieConsent, referralCode }).unwrap();
                const profileImage = resolveProfileImageUrl(userData, result.user);
                try {
                    if (userData?.token)     window.localStorage.setItem('token', userData.token);
                    if (userData?.user?.name) window.localStorage.setItem('name', userData.user.name);
                    if (profileImage)         window.localStorage.setItem('profileImage', profileImage);
                } catch {  }
                dispatch(baseApi.util.resetApiState());
                dispatch(setCredentials({
                    ...userData,
                    user: { ...(userData?.user || {}), profileImage: profileImage || userData?.user?.profileImage || '' },
                }));
                const { path, teamMessage, teamError } = await resolvePostAuthNavigation(
                    searchParams,
                    dispatch
                );
                navigate(path, {
                    replace: true,
                    state: teamMessage
                        ? { teamMessage }
                        : teamError
                          ? { teamError }
                          : undefined,
                });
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

    // Handle Register
    const handleRegister = async () => {
        setErrorMsg('');
        const cookieConsent = getCookie('sbc_cookie_consent') || '';
        const referralCode = searchParams.get('ref') || undefined;
        const authNext = nextAfterAuth || undefined;
        try {
            await register({ name, email, password, cookieConsent, referralCode, authNext }).unwrap();
            setIsRegistrationSuccessful(true);
        } catch (err) {
            setErrorMsg(err?.data?.msg || err?.error || 'Registration failed. Please try again.');
        }
    };

    const handleInitialSubmit = async (e) => {
        e.preventDefault();
        setErrorMsg('');
        try {
            await checkUser({ email }).unwrap();
            setErrorMsg('Account already exists. Please sign in.');
            return;
        } catch (err) {
            if (err?.status !== 404) {
                setErrorMsg(err?.data?.msg || err?.error || 'Failed to verify account availability. Please try again.');
                return;
            }
        }
        try {
            await handleRegister();
        } catch (err) {
            setErrorMsg(err?.data?.msg || err?.error || 'Failed to register. Please try again.');
        }
    };

    // Handle Resend Link.
    const handleResendLink = async (e) => {
        if (e && e.preventDefault) e.preventDefault();
        setErrorMsg('');
        const cookieConsent = getCookie('sbc_cookie_consent') || '';
        const referralCode = searchParams.get('ref') || undefined;
        const authNext = nextAfterAuth || undefined;
        try {
            await register({ name, email, password, cookieConsent, referralCode, authNext }).unwrap();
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

    const loginSearchParams = new URLSearchParams(searchParams);
    if (email && !loginSearchParams.get('email')) {
        loginSearchParams.set('email', email);
    }
    const loginUrl = loginSearchParams.toString() ? `/login?${loginSearchParams.toString()}` : '/login';

    // ── Render 
    return (
        <AuthLayout navLink={loginUrl} navLinkLabel="Sign in">
            <Helmet>
                <title>Sign Up - SendByCloud</title>
                <link rel="canonical" href="https://www.sendbycloud.com/register" />
                <meta name="robots" content="noindex, follow" />
            </Helmet>

            {isRegistrationSuccessful ? (
                <div>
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
                        onClick={() => {
                            const next = searchParams.get('next');
                            navigate(
                                next
                                    ? `/login?next=${encodeURIComponent(next)}${email ? `&email=${encodeURIComponent(email)}` : ''}`
                                    : '/login'
                            );
                        }}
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
                    {isTeamInviteFlow && !referralCodeFromUrl && (
                        <div style={{
                            background: 'linear-gradient(135deg, rgba(59, 130, 246, 0.12), rgba(43, 78, 204, 0.08))',
                            border: '1.5px solid rgba(59, 130, 246, 0.35)',
                            borderRadius: 12,
                            padding: '12px 16px',
                            marginBottom: 18,
                        }}>
                            <p style={{ margin: 0, fontSize: 13, fontWeight: 700, color: '#1d4ed8' }}>
                                You&apos;ve been invited to a SendByCloud team. Create an account with the same email that received the invite, then accept the invitation.
                            </p>
                        </div>
                    )}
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
                                    You've been invited! Sign up to claim 30 GB storage for 90 days.
                                </p>
                                <p style={{ margin: '2px 0 0', fontSize: 11.5, fontWeight: 600, color: '#059669', opacity: 0.9 }}>
                                    Referral code applied: <span style={{ fontFamily: 'monospace', background: 'rgba(16, 185, 129, 0.12)', padding: '1px 6px', borderRadius: 4, letterSpacing: '0.04em' }}>{referralCodeFromUrl}</span>
                                </p>
                            </div>
                        </div>
                    )}
                    {referralCodeFromUrl && isReferralValid === false && (
                        <div style={{
                            background: 'rgba(239, 68, 68, 0.08)',
                            border: '1px solid rgba(239, 68, 68, 0.3)',
                            borderRadius: 12,
                            padding: '10px 14px',
                            marginBottom: 18,
                            display: 'flex',
                            alignItems: 'center',
                            gap: 10
                        }}>
                            <Shield size={16} color="#ef4444" style={{ flexShrink: 0 }} />
                            <p style={{ margin: 0, fontSize: 12.5, fontWeight: 600, color: '#dc2626' }}>
                                Referral code <span style={{ fontFamily: 'monospace' }}>{referralCodeFromUrl}</span> is invalid or expired.
                            </p>
                        </div>
                    )}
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
                                    onChange={(e) => {
                                        if (lockInviteEmail) return;
                                        setEmail(e.target.value.toLowerCase());
                                    }}
                                    readOnly={lockInviteEmail}
                                    aria-readonly={lockInviteEmail}
                                    autoComplete={lockInviteEmail ? 'email' : 'username'}
                                    placeholder="john@co.com"
                                    required
                                    style={lockInviteEmail ? {
                                        cursor: 'not-allowed',
                                        opacity: 0.85,
                                        background: 'var(--sbc-fbg)',
                                    } : undefined}
                                />
                                {lockInviteEmail && (
                                    <p style={{ margin: '6px 0 0', fontSize: 11.5, fontWeight: 600, color: 'var(--sbc-muted)' }}>
                                        This email is fixed to the address that received your invitation.
                                    </p>
                                )}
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
                        <Link to={loginUrl} style={{ color: '#4f6dff', fontWeight: 700, textDecoration: 'none' }}>
                            Sign in
                        </Link>
                    </p>
                </div>
            )}

        </AuthLayout>
    );
};

export default Register;