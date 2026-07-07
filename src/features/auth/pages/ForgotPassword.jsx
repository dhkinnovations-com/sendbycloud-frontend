import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Key, ArrowLeft, Shield, CheckCircle2 } from 'lucide-react';
import { useGetForgotPassLinkMutation } from '../api/auth';
import AuthLayout from '../components/AuthLayout';
import FloatingLoader from '../../../shared/components/floatingLoader';

const ForgotPassword = () => {
    const navigate = useNavigate();
    const [sendForgotLink, { isLoading: isApiLoading }] = useGetForgotPassLinkMutation();
    const [email, setEmail] = useState('');
    const [isSubmitted, setIsSubmitted] = useState(false);
    const [errorMsg, setErrorMsg] = useState('');
    const [countdown, setCountdown] = useState(5);

    useEffect(() => {
        let timer;
        if (isSubmitted && countdown > 0) {
            timer = setInterval(() => {
                setCountdown(prev => prev - 1);
            }, 1000);
        } else if (countdown === 0) {
            navigate('/login');
        }
        return () => clearInterval(timer);
    }, [isSubmitted, countdown, navigate]);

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

    const errorBox = (
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 10, padding: '10px 14px', marginBottom: 16 }}>
            <Shield size={14} color="#ef4444" style={{ flexShrink: 0 }} />
            <span style={{ fontSize: 13, color: '#dc2626', fontWeight: 600 }}>{errorMsg}</span>
        </div>
    );

    return (
        <AuthLayout navLink="/login" navLinkLabel="Sign in">
            {!isSubmitted ? (
                /* ── Request reset form ── */
                <div>
                    {/* Key Icon */}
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
                        <Link to="/login" style={{ color: '#4f6dff', fontWeight: 700, textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                            <ArrowLeft size={16} /> Back to sign in
                        </Link>
                    </p>
                </div>
            ) : (
                /* ── Success state ── */
                <div style={{ textAlign: 'center' }}>
                    <div style={{ width: 64, height: 64, borderRadius: '50%', background: '#eff6ff', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 20px' }}>
                        <CheckCircle2 size={32} color="#4f6dff" />
                    </div>
                    <h2 style={{ fontSize: 22, fontWeight: 800, color: 'var(--sbc-strong)', margin: '0 0 10px', letterSpacing: '-0.02em' }}>Reset Link Sent</h2>
                    <p style={{ fontSize: 14, color: 'var(--sbc-body)', fontWeight: 500, lineHeight: 1.6, margin: '0 0 24px' }}>
                        We sent a password reset link to <strong style={{ color: 'var(--sbc-strong)' }}>{email}</strong>.
                        Please check your inbox.
                    </p>
                    
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 12, marginTop: 16, fontSize: 14, color: 'var(--sbc-body)', fontWeight: 500 }}>
                        <div style={{ width: 24, height: 24, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontSize: 12, fontWeight: 700, backgroundColor: '#4f6dff' }}>
                            {countdown}
                        </div>
                        <span>Redirecting to sign in...</span>
                    </div>
                </div>
            )}
        </AuthLayout>
    );
};

export default ForgotPassword;
