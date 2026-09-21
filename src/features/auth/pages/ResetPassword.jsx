import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Lock, Eye, EyeOff, Shield, CheckCircle2, ArrowLeft } from 'lucide-react';
import { useResetPasswordMutation } from '../api/auth';
import AuthLayout from '../components/AuthLayout';
import { Helmet } from 'react-helmet-async';
import FloatingLoader from '../../../shared/components/floatingLoader';

const ResetPassword = () => {
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const token = searchParams.get('token');
    const [resetPassword, { isLoading: isApiLoading }] = useResetPasswordMutation();
    
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [showPass, setShowPass] = useState(false);
    const [showConfirmPass, setShowConfirmPass] = useState(false);
    const [isSuccess, setIsSuccess] = useState(false);
    const [errorMsg, setErrorMsg] = useState('');

    const handleSubmit = async (e) => {
        e.preventDefault();
        setErrorMsg('');
        if (!token) {
            setErrorMsg('Invalid or missing reset token. Please request a new link.');
            return;
        }
        if (password !== confirmPassword) {
            setErrorMsg('Passwords do not match.');
            return;
        }
        if (password.length < 8) {
            setErrorMsg('Password must be at least 8 characters long.');
            return;
        }
        try {
            await resetPassword({
                token,
                newPassword: password,
                confirmPassword
            }).unwrap();
            setIsSuccess(true);
        } catch (err) {
            setErrorMsg(err?.data?.message || err?.data?.msg || 'Failed to reset password. The link may be expired or invalid.');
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
            <Helmet>
                <meta name="robots" content="noindex, follow" />
            </Helmet>
            {!isSuccess ? (
                /* ── Reset password form ── */
                <div>
                    {/* Lock Icon */}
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
                        <Lock size={20} strokeWidth={1.8} />
                    </div>

                    <h1 style={{ fontSize: 26, fontWeight: 700, color: 'var(--sbc-strong)', margin: '0 0 7px', letterSpacing: '-.03em' }}>
                        Set a new password
                    </h1>
                    <p style={{ margin: '0 0 28px', fontSize: 14, color: 'var(--sbc-muted)', fontWeight: 400 }}>
                        Choose a strong password you haven't used before.
                    </p>

                    {!token && (
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, background: '#fffbeb', border: '1px solid #fef3c7', borderRadius: 10, padding: '10px 14px', marginBottom: 16 }}>
                            <Shield size={14} color="#d97706" style={{ flexShrink: 0 }} />
                            <span style={{ fontSize: 13, color: '#b45309', fontWeight: 600 }}>Missing reset token in URL.</span>
                        </div>
                    )}

                    {errorMsg && errorBox}

                    <form id="sbc-reset-form" onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column' }}>
                        {/* New Password */}
                        <label htmlFor="sbc-reset-password" style={{ display: 'block', fontSize: 13, fontWeight: 600, color: 'var(--sbc-label)', marginBottom: 8 }}>New password</label>
                        <div style={{ position: 'relative', marginBottom: 20 }}>
                            <input
                                id="sbc-reset-password"
                                className="sbc-auth-input"
                                type={showPass ? 'text' : 'password'}
                                value={password}
                                onChange={e => setPassword(e.target.value)}
                                placeholder="Enter new password"
                                required
                                style={{ paddingRight: 46 }}
                            />
                            <span
                                onClick={() => setShowPass(p => !p)}
                                style={{ position: 'absolute', right: 14, top: '50%', transform: 'translateY(-50%)', cursor: 'pointer', display: 'flex' }}
                                aria-label={showPass ? 'Hide password' : 'Show password'}
                            >
                                {showPass ? <EyeOff size={19} color="var(--sbc-or)" strokeWidth={1.8} /> : <Eye size={19} color="var(--sbc-or)" strokeWidth={1.8} />}
                            </span>
                        </div>

                        {/* Confirm Password */}
                        <label htmlFor="sbc-reset-confirm" style={{ display: 'block', fontSize: 13, fontWeight: 600, color: 'var(--sbc-label)', marginBottom: 8 }}>Confirm password</label>
                        <div style={{ position: 'relative', marginBottom: 28 }}>
                            <input
                                id="sbc-reset-confirm"
                                className="sbc-auth-input"
                                type={showConfirmPass ? 'text' : 'password'}
                                value={confirmPassword}
                                onChange={e => setConfirmPassword(e.target.value)}
                                placeholder="Re-enter new password"
                                required
                                style={{
                                    paddingRight: 46,
                                    ...(confirmPassword && !password.startsWith(confirmPassword) ? {
                                        borderColor: '#ef4444',
                                        boxShadow: '0 0 0 3px rgba(239, 68, 68, 0.15)'
                                    } : {})
                                }}
                            />
                            <span
                                onClick={() => setShowConfirmPass(p => !p)}
                                style={{ position: 'absolute', right: 14, top: '50%', transform: 'translateY(-50%)', cursor: 'pointer', display: 'flex' }}
                                aria-label={showConfirmPass ? 'Hide password' : 'Show password'}
                            >
                                {showConfirmPass ? <EyeOff size={19} color="var(--sbc-or)" strokeWidth={1.8} /> : <Eye size={19} color="var(--sbc-or)" strokeWidth={1.8} />}
                            </span>
                        </div>

                        {/* Submit */}
                        <button
                            id="sbc-reset-submit-btn"
                            className="sbc-auth-btn-primary"
                            type="submit"
                            disabled={isApiLoading || !token}
                        >
                            {isApiLoading ? <FloatingLoader /> : 'Update password'}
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
                    <div style={{ width: 64, height: 64, borderRadius: '50%', border: '2px solid #10b981', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 20px', color: '#10b981' }}>
                        <CheckCircle2 size={32} />
                    </div>
                    <h2 style={{ fontSize: 22, fontWeight: 800, color: 'var(--sbc-strong)', margin: '0 0 10px', letterSpacing: '-0.02em' }}>Password changed</h2>
                    <p style={{ fontSize: 14, color: 'var(--sbc-body)', fontWeight: 500, lineHeight: 1.6, margin: '0 0 24px' }}>
                        Your password has been updated. You can now sign in to your account with your new password.
                    </p>
                    
                    <button
                        id="sbc-reset-signin-btn"
                        className="sbc-auth-btn-primary"
                        type="button"
                        onClick={() => navigate('/login')}
                    >
                        Sign in to your account
                    </button>
                </div>
            )}
        </AuthLayout>
    );
};

export default ResetPassword;
