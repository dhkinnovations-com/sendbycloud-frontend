/* eslint-disable */
import { useState, useEffect, useRef, useLayoutEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircle2, Shield, Loader2, MailCheck, Eye, EyeOff } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useVerifyEmailMutation } from '../api/auth';
import { Helmet } from 'react-helmet-async';

function stripVerificationTokenFromUrl() {
    if (typeof window === 'undefined') return;
    const path = window.location.pathname || '/verify-email';
    window.history.replaceState(null, '', path);
}

const VerifyEmail = () => {
    const [searchParams] = useSearchParams();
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
    }, [searchParams]);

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

    return (
        <div className="min-h-screen w-full flex flex-col md:flex-row font-sans bg-white dark:bg-zinc-950 transition-colors duration-300">
            <Helmet>
                <meta name="robots" content="noindex, follow" />
            </Helmet>

            <div className="w-full md:w-[45%] lg:w-[40%] flex flex-col justify-center px-6 py-12 md:px-12 lg:px-20 bg-[#f8faff] dark:bg-zinc-950 relative overflow-hidden pt-24 md:pt-32">

                <div className="absolute top-[-10%] left-[-10%] w-[400px] h-[400px] pointer-events-none" style={{ background: 'radial-gradient(circle at top left, rgba(59,130,246,0.08) 0%, transparent 65%)' }} />

                <motion.div
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.6 }}
                    className="relative z-10 w-full max-w-[400px] mx-auto md:mx-0"
                >
                    <AnimatePresence mode="wait">
                        {tokenMissing && !isSuccess ? (
                            <motion.div key="missing-token">
                                <div className="mb-8 text-center">
                                    <Shield className="w-10 h-10 text-red-500 mx-auto mb-4" />
                                    <h1 className="text-[24px] font-black text-[#0a0e2e] dark:text-white mb-2">
                                        Verification Failed
                                    </h1>
                                    <p className="text-[14px] text-red-600 dark:text-red-400 font-semibold">
                                        Invalid or missing verification token. Please register again.
                                    </p>
                                </div>
                                <Link
                                    to="/register"
                                    className="inline-flex items-center justify-center w-full h-14 rounded-xl bg-[var(--sbc-primary-600)] text-white font-black text-[15px] mb-3"
                                >
                                    Request a new verification link
                                </Link>
                            </motion.div>
                        ) : null}

                        {!isSuccess && !tokenMissing ? (
                            <motion.form
                                key="verify-form"
                                onSubmit={handleCompleteVerification}
                                initial={{ opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: -10 }}
                                transition={{ duration: 0.4 }}
                                className="text-center"
                            >
                                <div className="mb-8">
                                    <h1 className="text-[32px] font-black text-[#0a0e2e] dark:text-white tracking-tight leading-tight mb-2">
                                        Complete verification
                                    </h1>
                                    <p className="text-[14px] text-gray-500 dark:text-zinc-400 font-medium">
                                        Set your password to confirm you own this email address.
                                    </p>
                                </div>
                                {errorMsg ? (
                                    <p className="text-[13px] text-red-600 dark:text-red-400 font-semibold mb-4 text-center">
                                        {errorMsg}
                                    </p>
                                ) : null}
                                <div className="text-left mb-4">
                                    <label htmlFor="sbc-verify-password" className="text-[11px] font-bold text-zinc-500 uppercase tracking-wide mb-2 block">
                                        Password
                                    </label>
                                    <div className="relative">
                                        <input
                                            id="sbc-verify-password"
                                            type={showPass ? 'text' : 'password'}
                                            value={password}
                                            onChange={(e) => setPassword(e.target.value)}
                                            className="w-full h-12 px-4 pr-10 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-sm"
                                            autoComplete="new-password"
                                            minLength={8}
                                            required
                                        />
                                        <button
                                            type="button"
                                            className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400"
                                            onClick={() => setShowPass((v) => !v)}
                                            aria-label="Toggle password visibility"
                                        >
                                            {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                                        </button>
                                    </div>
                                </div>
                                <div className="text-left mb-6">
                                    <label htmlFor="sbc-verify-confirm-password" className="text-[11px] font-bold text-zinc-500 uppercase tracking-wide mb-2 block">
                                        Confirm password
                                    </label>
                                    <input
                                        id="sbc-verify-confirm-password"
                                        type={showPass ? 'text' : 'password'}
                                        value={confirmPassword}
                                        onChange={(e) => setConfirmPassword(e.target.value)}
                                        className="w-full h-12 px-4 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-sm"
                                        autoComplete="new-password"
                                        minLength={8}
                                        required
                                    />
                                </div>
                                <button
                                    type="submit"
                                    disabled={isSubmitting || isApiLoading}
                                    className="inline-flex items-center justify-center w-full h-14 rounded-xl bg-[var(--sbc-primary-600)] text-white font-black text-[15px] shadow-lg hover:bg-[var(--sbc-primary-700)] transition-all disabled:opacity-60"
                                >
                                    {isSubmitting || isApiLoading ? (
                                        <>
                                            <Loader2 className="w-5 h-5 animate-spin mr-2" />
                                            Verifying…
                                        </>
                                    ) : (
                                        'Verify email'
                                    )}
                                </button>
                            </motion.form>
                        ) : null}

                        {isSuccess ? (
                            <motion.div
                                key="success"
                                initial={{ opacity: 0, scale: 0.95 }}
                                animate={{ opacity: 1, scale: 1 }}
                                transition={{ duration: 0.4 }}
                                className="text-center"
                            >
                                <motion.div
                                    className="w-20 h-20 bg-green-50 dark:bg-green-500/10 rounded-full flex items-center justify-center mx-auto mb-6"
                                >
                                    <CheckCircle2 className="w-10 h-10 text-green-500" />
                                </motion.div>
                                <h2 className="text-[28px] font-black text-[#0a0e2e] dark:text-white mb-3">
                                    Email verified successfully
                                </h2>
                                <p className="text-[14px] text-gray-500 dark:text-zinc-400 font-medium mb-8">
                                    Your email address has been verified. Please sign in to continue.
                                </p>
                                <Link
                                    to="/login"
                                    className="inline-flex items-center justify-center w-full h-14 rounded-xl bg-[var(--sbc-primary-600)] text-white font-black text-[15px] shadow-lg hover:bg-[var(--sbc-primary-700)] transition-all"
                                >
                                    Sign in
                                </Link>
                            </motion.div>
                        ) : null}
                    </AnimatePresence>
                </motion.div>
            </div>

            <div className="hidden md:flex flex-1 bg-[#1a2b6d] relative overflow-hidden items-center justify-center p-12">
                <div className="absolute top-0 right-0 w-full h-full opacity-30">
                    <div className="absolute top-[-20%] right-[-10%] w-[800px] h-[800px]" style={{ background: 'radial-gradient(circle at top right, rgba(96,165,250,0.28) 0%, transparent 60%)' }} />
                </div>
                <div className="relative z-10 w-full h-full max-w-[800px] flex items-center justify-center text-center">
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="bg-white/10 backdrop-blur-md rounded-3xl p-10 border border-white/20 shadow-2xl max-w-sm"
                    >
                        <MailCheck className="w-16 h-16 text-blue-400 mx-auto mb-6" />
                        <h3 className="text-2xl font-black text-white mb-2">Secure Verification</h3>
                        <p className="text-white/60 text-sm font-medium">
                            Your password is set only when you complete verification from your inbox.
                        </p>
                    </motion.div>
                </div>
            </div>
        </div>
    );
};

export default VerifyEmail;
export { stripVerificationTokenFromUrl };
