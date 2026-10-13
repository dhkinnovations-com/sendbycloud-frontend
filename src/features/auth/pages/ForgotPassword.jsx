import { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Key, ArrowLeft, Shield, Mail } from 'lucide-react';
import { useGetForgotPassLinkMutation } from '../api/auth';
import AuthLayout from '../components/AuthLayout';
import { Helmet } from 'react-helmet-async';
import FloatingLoader from '../../../shared/components/floatingLoader';

const ForgotPassword = () => {
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();

    const cleanEmail = (val) => {
        if (!val) return '';
        try {
            return decodeURIComponent(val).trim().toLowerCase();
        } catch {
            return val.trim().toLowerCase();
        }
    };

    const initialEmail = cleanEmail(searchParams.get('email') || searchParams.get('e') || searchParams.get('mail'));

    const [sendForgotLink, { isLoading: isApiLoading }] = useGetForgotPassLinkMutation();
    const [email, setEmail] = useState(initialEmail);
    const [isSubmitted, setIsSubmitted] = useState(false);
    const [errorMsg, setErrorMsg] = useState('');

    useEffect(() => {
        const queryEmail = cleanEmail(searchParams.get('email') || searchParams.get('e') || searchParams.get('mail'));
        if (queryEmail) {
            setEmail(queryEmail);
        }
    }, [searchParams]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setErrorMsg('');

        try {
            await sendForgotLink({ email }).unwrap();
            setIsSubmitted(true);
        } catch (err) {
            setErrorMsg(err?.data?.message || err?.data?.msg || 'Failed to send reset link. Please try again.');
        }
    };

    const handleResendForgotLink = async (e) => {
        if (e && e.preventDefault) e.preventDefault();
        setErrorMsg('');
        try {
            await sendForgotLink({ email }).unwrap();
        } catch (err) {
            setErrorMsg(err?.data?.message || err?.data?.msg || 'Failed to resend reset link. Please try again.');
        }
    };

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

    return (
        <AuthLayout navLink={loginUrl} navLinkLabel="Sign in">
            <Helmet>
                <title>Forgot Password - SendByCloud</title>
                <link rel="canonical" href="https://www.sendbycloud.com/forgot-password" />
                <meta name="robots" content="noindex, follow" />
            </Helmet>
            {!isSubmitted ? (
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
                        color: 'var(--sbc-strong)'
                    }}>
                        <Key size={20} strokeWidth={1.8} />
                    </div>

                    <h1 style={{ fontSize: 26, fontWeight: 700, color: 'var(--sbc-strong)', margin: '0 0 7px', letterSpacing: '-.03em' }}>
                        Forgot password?
                    </h1>
                    <p style={{ margin: '0 0 28px', fontSize: 14, color: 'var(--sbc-muted)', fontWeight: 400 }}>
                        Enter the email tied to your account and we'll send a reset link.
                    </p>

                    {errorMsg && errorBox}

                    <form id="sbc-forgot-form" onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column' }}>
                        {/* Email */}
                        <label htmlFor="sbc-forgot-email" style={{ display: 'block', fontSize: 13, fontWeight: 600, color: 'var(--sbc-label)', marginBottom: 8 }}>Email</label>
                        <input
                            id="sbc-forgot-email"
                            className="sbc-auth-input no-icon"
                            type="email"
                            value={email}
                            onChange={e => setEmail(e.target.value)}
                            placeholder="you@company.com"
                            required
                            style={{ marginBottom: 24 }}
                        />

                        {/* Submit */}
                        <button
                            id="sbc-forgot-submit-btn"
                            className="sbc-auth-btn-primary"
                            type="submit"
                            disabled={isApiLoading}
                        >
                            {isApiLoading ? <FloatingLoader /> : 'Send reset link'}
                        </button>
                    </form>

                    {/* Back to sign in */}
                    <p style={{ textAlign: 'center', margin: '22px 0 0', fontSize: 13, color: 'var(--sbc-muted)', fontWeight: 500 }}>
                        <Link to={loginUrl} style={{ color: '#4f6dff', fontWeight: 700, textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                            <ArrowLeft size={16} /> Back to sign in
                        </Link>
                    </p>
                </div>
            ) : (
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
                        We sent a password reset link to<br />
                        <strong style={{ color: 'var(--sbc-strong)' }}>{email}</strong>
                    </p>

                    {errorMsg && errorBox}

                    <button
                        id="sbc-forgot-back-btn"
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
                            onClick={handleResendForgotLink}
                            style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#4f6dff', fontWeight: 700, fontSize: 13, padding: 0 }}
                        >
                            Resend link
                        </button>
                    </p>
                </div>
            )}
        </AuthLayout>
    );
};

export default ForgotPassword;
