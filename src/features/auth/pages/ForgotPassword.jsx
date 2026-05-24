import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Mail, ArrowLeft, Shield, CheckCircle2, Info, Loader2 } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useGetForgotPassLinkMutation } from '../api/auth';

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

    return (
        <div className="min-h-screen w-full flex flex-col md:flex-row font-sans bg-white dark:bg-zinc-950 transition-colors duration-300">
            
            {/* Left Side: Form */}
            <div className="w-full md:w-[45%] lg:w-[40%] flex flex-col justify-center px-6 py-12 md:px-12 lg:px-20 bg-[#f8faff] dark:bg-zinc-950 relative overflow-hidden pt-24 md:pt-32">
                
                <div className="absolute top-[-10%] left-[-10%] w-[400px] h-[400px] pointer-events-none" style={{background: 'radial-gradient(circle at top left, rgba(59,130,246,0.08) 0%, transparent 65%)'}} />

                <motion.div
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.6 }}
                    className="relative z-10 w-full max-w-[400px] mx-auto md:mx-0"
                >
                    <AnimatePresence mode="wait">
                        {!isSubmitted ? (
                            <motion.div
                                key="request-form"
                                initial={{ opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: -10 }}
                                transition={{ duration: 0.4 }}
                            >
                                <Link to="/login" className="inline-flex items-center gap-2 text-gray-400 hover:text-[#2e3d8e] dark:hover:text-blue-400 transition-colors mb-8 group">
                                    <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
                                    <span className="text-[13px] font-bold">Back to Sign in</span>
                                </Link>

                                <div className="mb-8">
                                    <h1 className="text-[32px] font-black text-[#0a0e2e] dark:text-white tracking-tight leading-tight mb-2">
                                        Forgot password
                                    </h1>
                                    <p className="text-[14px] text-gray-500 dark:text-zinc-400 font-medium">
                                        Enter your email and we'll send you a password reset link.
                                    </p>
                                </div>

                                <form className="space-y-6" onSubmit={handleSubmit}>
                                    {errorMsg && (
                                        <div className="p-3 bg-red-50 dark:bg-red-500/10 border border-red-100 dark:border-red-500/20 rounded-xl">
                                            <p className="text-[13px] text-red-600 dark:text-red-400 font-bold flex items-center gap-2">
                                                <Shield className="w-4 h-4" />
                                                {errorMsg}
                                            </p>
                                        </div>
                                    )}

                                    <div className="space-y-1.5">
                                        <label className="text-[12px] font-bold text-gray-500 dark:text-zinc-400 uppercase tracking-wider ml-1">E-Mail</label>
                                        <div className="relative">
                                            <div className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400">
                                                <Mail className="w-4 h-4" />
                                            </div>
                                            <input
                                                type="email"
                                                value={email}
                                                onChange={(e) => setEmail(e.target.value)}
                                                placeholder="Enter your email"
                                                required
                                                className="w-full h-13 pl-11 pr-5 rounded-xl bg-white dark:bg-zinc-900 border border-gray-100 dark:border-zinc-800 focus:border-[#2e3d8e] dark:focus:border-blue-500 focus:ring-4 focus:ring-blue-500/5 outline-none transition-all text-[15px] dark:text-white font-medium"
                                            />
                                        </div>
                                    </div>

                                    <button
                                        type="submit"
                                        disabled={isApiLoading}
                                        className={`w-full h-14 rounded-xl bg-[#2e3d8e] hover:bg-[#1f295e] dark:bg-[#2e3d8e] dark:hover:bg-[#1f295e] text-white font-black text-[15px] transition-all shadow-md flex items-center justify-center gap-2 active:scale-[0.98] ${isApiLoading ? 'opacity-70 cursor-not-allowed' : ''}`}
                                    >
                                        {isApiLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Submit'}
                                    </button>
                                </form>
                            </motion.div>
                        ) : (
                            <motion.div
                                key="success-step"
                                initial={{ opacity: 0, scale: 0.95 }}
                                animate={{ opacity: 1, scale: 1 }}
                                transition={{ duration: 0.4 }}
                                className="flex flex-col items-center text-center"
                            >
                                <div className="w-20 h-20 bg-[#10b981] rounded-full flex items-center justify-center mb-6 shadow-lg shadow-green-500/20">
                                    <CheckCircle2 className="w-10 h-10 text-white" />
                                </div>
                                
                                <h2 className="text-[32px] font-black text-[#0a0e2e] dark:text-white mb-2">Reset Link Sent!</h2>
                                <p className="text-[14px] text-gray-500 dark:text-zinc-400 font-medium mb-6">
                                    We've sent a password reset link to:
                                </p>

                                <div className="w-full p-4 bg-gray-50 dark:bg-zinc-900/50 rounded-2xl border border-gray-100 dark:border-zinc-800 flex items-center justify-center gap-3 mb-6">
                                    <Mail className="w-5 h-5 text-[#2e3d8e] dark:text-blue-400" />
                                    <span className="text-[15px] font-bold text-[#2e3d8e] dark:text-blue-400 truncate">{email}</span>
                                </div>

                                <p className="text-[13px] text-gray-400 dark:text-zinc-500 mb-8 max-w-[300px]">
                                    Please check your inbox and click the link to reset your password.
                                </p>

                                <div className="w-full p-4 bg-amber-50 dark:bg-amber-500/5 border-l-4 border-amber-400 rounded-r-xl flex items-start gap-3 mb-10">
                                    <div className="mt-0.5">
                                        <Info className="w-4 h-4 text-amber-600" />
                                    </div>
                                    <p className="text-[13px] text-amber-800 dark:text-amber-200 font-medium text-left">
                                        <span className="font-black">Note:</span> The link will expire in 1 hours.
                                    </p>
                                </div>

                                <div className="flex items-center gap-4">
                                    <div className="w-10 h-10 rounded-full bg-[#2e3d8e] dark:bg-[#2e3d8e] flex items-center justify-center">
                                        <span className="text-white font-black text-[15px]">{countdown}</span>
                                    </div>
                                    <p className="text-[14px] text-gray-500 dark:text-zinc-400 font-bold">
                                        Redirecting to sign in...
                                    </p>
                                </div>
                            </motion.div>
                        )}
                    </AnimatePresence>

                    {!isSubmitted && (
                        <div className="mt-8 text-center">
                            <p className="text-[13px] text-gray-400">
                                Remember your password? <Link to="/login" className="text-[#2e3d8e] dark:text-white font-bold hover:underline">Login page</Link>
                            </p>
                        </div>
                    )}
                </motion.div>
            </div>

            {/* Right Side: Showcase */}
            <div className="hidden md:flex flex-1 bg-[#1a2b6d] relative overflow-hidden items-center justify-center p-12">
                <div className="absolute top-0 right-0 w-full h-full opacity-30">
                    <div className="absolute top-[-20%] right-[-10%] w-[800px] h-[800px]" style={{background: 'radial-gradient(circle at top right, rgba(96,165,250,0.28) 0%, transparent 60%)'}} />
                </div>
                <div className="relative z-10 w-full h-full max-w-[800px] flex items-center justify-center">
                    <motion.div
                        animate={{ scale: [1, 1.02, 1] }}
                        transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
                        className="bg-white/10 backdrop-blur-xl rounded-[40px] p-12 border border-white/20 shadow-2xl max-w-sm text-center"
                    >
                        <div className="w-20 h-20 bg-blue-500/20 rounded-3xl flex items-center justify-center mx-auto mb-8 rotate-3">
                            <Shield className="w-10 h-10 text-blue-400" />
                        </div>
                        <h3 className="text-3xl font-black text-white mb-4 tracking-tight">Cloud Security</h3>
                        <p className="text-white/60 text-[15px] font-medium leading-relaxed">
                            Your account protection is our top priority. We use industry-standard encryption for all recovery links.
                        </p>
                    </motion.div>
                </div>
            </div>
        </div>
    );
};

export default ForgotPassword;
