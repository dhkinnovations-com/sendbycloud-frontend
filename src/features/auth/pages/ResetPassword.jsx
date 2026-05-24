import { useState } from 'react';
import {
    Link,
    useSearchParams
} from 'react-router-dom';
import {
    Lock,
    Eye,
    EyeOff,
    Shield,
    CheckCircle2,
    Loader2
} from 'lucide-react';
import {
    motion,
    AnimatePresence
} from 'framer-motion';
import {
    useResetPasswordMutation
} from '../api/auth';

const ResetPassword = () => {
    const [searchParams] = useSearchParams();
    const token = searchParams.get('token');
    const [
        resetPassword,
        { isLoading: isApiLoading }
    ] = useResetPasswordMutation();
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
            setErrorMsg(err?.data?.message
                || err?.data?.msg
                || 'Failed to reset password. The link may be expired or invalid.'
            );
        }
    };

    return (
        <div className="min-h-screen w-full flex flex-col md:flex-row font-sans bg-white dark:bg-zinc-950 transition-colors duration-300">

            {/* Left Side: Form */}
            <div className="w-full md:w-[45%] lg:w-[40%] flex flex-col justify-center px-6 py-12 md:px-12 lg:px-20 bg-[#f8faff] dark:bg-zinc-950 relative overflow-hidden pt-24 md:pt-32">

                <div className="absolute top-[-10%] left-[-10%] w-[400px] h-[400px] pointer-events-none" style={{ background: 'radial-gradient(circle at top left, rgba(59,130,246,0.08) 0%, transparent 65%)' }} />

                <motion.div
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.6 }}
                    className="relative z-10 w-full max-w-[400px] mx-auto md:mx-0"
                >
                    <AnimatePresence mode="wait">
                        {!isSuccess ? (
                            <motion.div
                                key="reset-form"
                                initial={{ opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: -10 }}
                                transition={{ duration: 0.4 }}
                            >
                                <div className="mb-8">
                                    <h1 className="text-[32px] font-black text-[#0a0e2e] dark:text-white tracking-tight leading-tight mb-2">
                                        New password
                                    </h1>
                                    <p className="text-[14px] text-gray-500 dark:text-zinc-400 font-medium">
                                        Please create a strong password to secure your account.
                                    </p>
                                </div>

                                <form className="space-y-5" onSubmit={handleSubmit}>
                                    {!token && (
                                        <div className="p-3 bg-amber-50 dark:bg-amber-500/10 border border-amber-100 dark:border-amber-500/20 rounded-xl mb-4">
                                            <p className="text-[13px] text-amber-700 dark:text-amber-400 font-bold flex items-center gap-2">
                                                <Shield className="w-4 h-4" />
                                                Missing reset token in URL.
                                            </p>
                                        </div>
                                    )}

                                    {errorMsg && (
                                        <div className="p-3 bg-red-50 dark:bg-red-500/10 border border-red-100 dark:border-red-500/20 rounded-xl">
                                            <p className="text-[13px] text-red-600 dark:text-red-400 font-bold flex items-center gap-2">
                                                <Shield className="w-4 h-4" />
                                                {errorMsg}
                                            </p>
                                        </div>
                                    )}

                                    <div className="space-y-1.5">
                                        <label className="text-[12px] font-bold text-gray-500 dark:text-zinc-400 uppercase tracking-wider ml-1">New Password</label>
                                        <div className="relative">
                                            <div className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400">
                                                <Lock className="w-4 h-4" />
                                            </div>
                                            <input
                                                type={showPass ? 'text' : 'password'}
                                                value={password}
                                                onChange={(e) => setPassword(e.target.value)}
                                                placeholder="Enter new password"
                                                required
                                                className="w-full h-13 pl-11 pr-13 rounded-xl bg-white dark:bg-zinc-900 border border-gray-100 dark:border-zinc-800 focus:border-[#2e3d8e] dark:focus:border-blue-500 focus:ring-4 focus:ring-blue-500/5 outline-none transition-all text-[15px] dark:text-white font-medium shadow-sm py-3.5"
                                            />
                                            <button type="button" onClick={() => setShowPass(!showPass)} className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-zinc-200 transition-colors">
                                                {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                                            </button>
                                        </div>
                                    </div>

                                    <div className="space-y-1.5">
                                        <label className="text-[12px] font-bold text-gray-500 dark:text-zinc-400 uppercase tracking-wider ml-1">Confirm Password</label>
                                        <div className="relative">
                                            <div className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400">
                                                <Lock className="w-4 h-4" />
                                            </div>
                                            <input
                                                type={showConfirmPass ? 'text' : 'password'}
                                                value={confirmPassword}
                                                onChange={(e) => setConfirmPassword(e.target.value)}
                                                placeholder="Confirm new password"
                                                required
                                                className="w-full h-13 pl-11 pr-13 rounded-xl bg-white dark:bg-zinc-900 border border-gray-100 dark:border-zinc-800 focus:border-[#2e3d8e] dark:focus:border-blue-500 focus:ring-4 focus:ring-blue-500/5 outline-none transition-all text-[15px] dark:text-white font-medium shadow-sm py-3.5"
                                            />
                                            <button type="button" onClick={() => setShowConfirmPass(!showConfirmPass)} className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-zinc-200 transition-colors">
                                                {showConfirmPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                                            </button>
                                        </div>
                                    </div>

                                    <button
                                        type="submit"
                                        disabled={isApiLoading || !token}
                                        className={`w-full h-14 rounded-xl bg-[#2e3d8e] hover:bg-[#1f295e] dark:bg-[#2e3d8e] dark:hover:bg-[#1f295e] text-white font-black text-[15px] transition-all shadow-md flex items-center justify-center gap-2 active:scale-[0.98] mt-4 ${isApiLoading || !token ? 'opacity-70 cursor-not-allowed' : ''}`}
                                    >
                                        {isApiLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Reset Password'}
                                    </button>
                                </form>
                            </motion.div>
                        ) : (
                            <motion.div
                                key="success-reset"
                                initial={{ opacity: 0, scale: 0.95 }}
                                animate={{ opacity: 1, scale: 1 }}
                                transition={{ duration: 0.4 }}
                                className="text-center"
                            >
                                <div className="w-20 h-20 bg-green-50 dark:bg-green-500/10 rounded-full flex items-center justify-center mx-auto mb-6">
                                    <CheckCircle2 className="w-10 h-10 text-green-500" />
                                </div>
                                <h2 className="text-[28px] font-black text-[#0a0e2e] dark:text-white mb-3">Password Reset!</h2>
                                <p className="text-[14px] text-gray-500 dark:text-zinc-400 font-medium mb-8">
                                    Your password has been successfully updated. You can now log in with your new credentials.
                                </p>
                                <Link
                                    to="/login"
                                    className="inline-flex items-center justify-center w-full h-14 rounded-xl bg-[#2e3d8e] text-white font-black text-[15px] shadow-lg hover:bg-[#1f295e] transition-all"
                                >
                                    Sign in now
                                </Link>
                            </motion.div>
                        )}
                    </AnimatePresence>
                </motion.div>
            </div>

            {/* Right Side: Showcase */}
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
                        <Lock className="w-16 h-16 text-blue-400 mx-auto mb-6" />
                        <h3 className="text-2xl font-black text-white mb-2">Security Updated</h3>
                        <p className="text-white/60 text-sm font-medium">
                            We take your security seriously. Your new password is encrypted using bank-grade protocols.
                        </p>
                    </motion.div>
                </div>
            </div>
        </div>
    );
};

export default ResetPassword;
