import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Eye, EyeOff, ArrowRight, CheckCircle2, Cloud, Shield, Zap, ArrowLeft, RefreshCw } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useDispatch } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { setCredentials } from '../../../store/authSlice';
import logoDark from '../../../assets/sbc-logo-dark1.svg';
import logoBright from '../../../assets/sbc-logo-bright.svg';
import secureDataImg from '../../../assets/secure_data_3d.png';
import cloudTransferImg from '../../../assets/cloud_transfer_3d.png';
import FloatingLoader from '../../../shared/components/floatingLoader';
import { signInWithPopup } from 'firebase/auth';
import { auth, googleProvider } from '../../../../firebase';
import { useLoginMutation, useSignInWithGoogleMutation, useVerify2faLoginMutation } from '../api/auth';

const Login = () => {
    const dispatch = useDispatch();
    const navigate = useNavigate();
    const [showPass, setShowPass] = useState(false);
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [errorMsg, setErrorMsg] = useState('');
    const [isSocialLoading, setIsSocialLoading] = useState(false);


    const [login, { isLoading: isLoginLoading }] = useLoginMutation();
    const [signInWithGoogle, { isLoading: isGoogleLoading }] = useSignInWithGoogleMutation();
    const [verify2fa, { isLoading: isVerifyLoading }] = useVerify2faLoginMutation();

    const [isTwoFactorRequired, setIsTwoFactorRequired] = useState(false);
    const [otp, setOtp] = useState('');
    const [timeLeft, setTimeLeft] = useState(0);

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
        return () => {
            if (interval) clearInterval(interval);
        };
    }, [isTwoFactorRequired]);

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
                user: {
                    ...(userData?.user || {}),
                    profileImage: profileImage || userData?.user?.profileImage || '',
                },
            }));
            navigate('/');
        } catch (err) {
            console.error("Login completion error:", err);
        }
    };

    const handleGoogleSignIn = async () => {
        setErrorMsg('');
        setIsSocialLoading(true);
        try {
            const result = await signInWithPopup(auth, googleProvider);
            if (result.user) {
                const idToken = await result.user.getIdToken();
                const userData = await signInWithGoogle({ idToken }).unwrap();
                
                if (userData.isTwoFactorRequired) {
                    setEmail(result.user.email);
                    setIsTwoFactorRequired(true);
                    return;
                }

                completeLogin(userData, result.user);
            }
        } catch (err) {
            console.error("Google Sign-In Error:", err);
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
            setErrorMsg(err?.data?.message || err?.error || 'Login failed. Please check your credentials.');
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

    return (
        <div className="min-h-screen w-full flex flex-col md:flex-row font-sans bg-white dark:bg-zinc-950 transition-colors duration-300">

            {/* Left Side: Form */}
            <div className="w-full md:w-[45%] lg:w-[40%] flex flex-col justify-center px-6 py-12 md:px-12 lg:px-20 bg-[#f8faff] dark:bg-zinc-950 relative overflow-hidden pt-24 md:pt-32">

                {/* Background Decoration for Mobile/Left */}
                <div className="absolute top-[-10%] left-[-10%] w-[400px] h-[400px] bg-blue-500/5 rounded-full blur-[100px] pointer-events-none" />

                <motion.div
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.6 }}
                    className="relative z-10 w-full max-w-[400px] mx-auto md:mx-0"
                >
                    <AnimatePresence mode="wait">
                        {!isTwoFactorRequired ? (
                            <motion.div
                                key="login-form"
                                initial={{ opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: -10 }}
                                transition={{ duration: 0.4 }}
                            >
                                {/* Header */}
                                <div className="mb-8 text-left">
                                    <h1 className="text-[32px] font-black text-[#0a0e2e] dark:text-white tracking-tight leading-tight mb-2">
                                        Sign in
                                    </h1>
                                    <p className="text-[14px] text-gray-500 dark:text-zinc-400 font-medium">
                                        Welcome back to SendByCloud
                                    </p>
                                </div>

                                {/* OAuth Buttons */}
                                <div className="grid grid-cols-2 gap-3 mb-6">
                                    <button className="h-12 bg-white dark:bg-zinc-900 border border-gray-100 dark:border-zinc-800 hover:bg-gray-50 dark:hover:bg-zinc-800 rounded-xl flex items-center justify-center gap-2 transition-all">
                                        <svg className="w-4 h-4" viewBox="0 0 24 24"><rect x="1.5" y="1.5" width="9.5" height="9.5" fill="#F25022" /><rect x="1.5" y="12" width="9.5" height="9.5" fill="#00A4EF" /><rect x="12" y="1.5" width="9.5" height="9.5" fill="#7FBA00" /><rect x="12" y="12" width="9.5" height="9.5" fill="#FFB900" /></svg>
                                        <span className="text-[13px] font-bold text-gray-600 dark:text-zinc-300">Microsoft</span>
                                    </button>
                                    <button 
                                        type="button"
                                        onClick={handleGoogleSignIn}
                                        disabled={isSocialLoading || isGoogleLoading}
                                        className="h-12 bg-white dark:bg-zinc-900 border border-gray-100 dark:border-zinc-800 hover:bg-gray-50 dark:hover:bg-zinc-800 rounded-xl flex items-center justify-center gap-2 transition-all disabled:opacity-50"
                                    >
                                        <svg className="w-4 h-4" viewBox="0 0 24 24"><path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" /><path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" /><path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" /><path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" /></svg>
                                        <span className="text-[13px] font-bold text-gray-600 dark:text-zinc-300">Google</span>
                                    </button>
                                </div>

                                {/* Divider */}
                                <div className="flex items-center gap-3 mb-6 text-gray-100 dark:text-zinc-900">
                                    <div className="flex-1 h-px bg-current" />
                                    <span className="text-[10px] text-gray-400 dark:text-zinc-500 uppercase font-black tracking-widest">or email</span>
                                    <div className="flex-1 h-px bg-current" />
                                </div>

                                {/* Form */}
                                <form className="space-y-4" onSubmit={handleLogin}>
                                    {errorMsg && (
                                        <motion.div
                                            initial={{ opacity: 0, y: -10 }}
                                            animate={{ opacity: 1, y: 0 }}
                                            className="p-3 bg-red-50 dark:bg-red-500/10 border border-red-100 dark:border-red-500/20 rounded-xl"
                                        >
                                            <p className="text-[13px] text-red-600 dark:text-red-400 font-bold flex items-center gap-2">
                                                <Shield className="w-4 h-4" />
                                                {errorMsg}
                                            </p>
                                        </motion.div>
                                    )}
                                    <div className="space-y-1.5">
                                        <label className="text-[12px] font-bold text-gray-500 dark:text-zinc-400 uppercase tracking-wider ml-1">Email</label>
                                        <input
                                            type="email"
                                            value={email}
                                            onChange={(e) => setEmail(e.target.value)}
                                            placeholder="your-email@gmail.com"
                                            required
                                            className="w-full h-13 px-5 rounded-xl bg-white dark:bg-zinc-900 border border-gray-100 dark:border-zinc-800 focus:border-[#2e3d8e] dark:focus:border-blue-500 focus:ring-4 focus:ring-blue-500/5 outline-none transition-all text-[15px] dark:text-white placeholder:text-gray-300 dark:placeholder:text-zinc-700 font-medium shadow-sm py-3.5"
                                        />
                                    </div>

                                    <div className="space-y-1.5">
                                        <div className="flex justify-between items-center ml-1">
                                            <label className="text-[12px] font-bold text-gray-500 dark:text-zinc-400 uppercase tracking-wider">Password</label>
                                            <Link to="/forgot-password" rounded="xl" className="text-[11px] font-bold text-[#2e3d8e] dark:text-blue-400 hover:underline">Forgot password?</Link>
                                        </div>
                                        <div className="relative">
                                            <input
                                                type={showPass ? 'text' : 'password'}
                                                value={password}
                                                onChange={(e) => setPassword(e.target.value)}
                                                placeholder="******************"
                                                required
                                                className="w-full h-13 px-5 pr-13 rounded-xl bg-white dark:bg-zinc-900 border border-gray-100 dark:border-zinc-800 focus:border-[#2e3d8e] dark:focus:border-blue-500 focus:ring-4 focus:ring-blue-500/5 outline-none transition-all text-[15px] dark:text-white placeholder:text-gray-300 dark:placeholder:text-zinc-700 font-medium shadow-sm py-3.5"
                                            />
                                            <button type="button" onClick={() => setShowPass(!showPass)} className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-zinc-200 transition-colors">
                                                {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                                            </button>
                                        </div>
                                    </div>

                                    <button
                                        type="submit"
                                        disabled={isLoginLoading}
                                        className={`w-full h-14 rounded-xl bg-[#2e3d8e] hover:bg-[#1f295e] dark:bg-[#2e3d8e] dark:hover:bg-[#1f295e] text-white font-black text-[15px] transition-all shadow-md flex items-center justify-center gap-2 active:scale-[0.98] mt-2 ${isLoginLoading ? 'opacity-70 cursor-not-allowed' : ''}`}
                                    >
                                        {isLoginLoading ? (
                                            <FloatingLoader />
                                        ) : 'Submit'}
                                    </button>
                                </form>
                            </motion.div>
                        ) : (
                            <motion.div
                                key="otp-form"
                                initial={{ opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: -10 }}
                                transition={{ duration: 0.4 }}
                            >
                                <button 
                                    onClick={() => setIsTwoFactorRequired(false)}
                                    className="inline-flex items-center gap-2 text-gray-400 hover:text-[#2e3d8e] dark:hover:text-blue-400 transition-colors mb-8 group"
                                >
                                    <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
                                    <span className="text-[13px] font-bold">Back to Sign in</span>
                                </button>

                                <div className="mb-8 text-left">
                                  
                                    <h1 className="text-[32px] font-black text-[#0a0e2e] dark:text-white tracking-tight leading-tight mb-2">
                                        Two-factor Auth
                                    </h1>
                                    <p className="text-[14px] text-gray-500 dark:text-zinc-400 font-medium leading-relaxed">
                                        Enter the 6-digit code we just emailed to <span className="text-[#0a0e2e] dark:text-white font-bold">{email}</span>.
                                    </p>
                                </div>

                                <form className="space-y-6" onSubmit={handleVerify2fa}>
                                    {errorMsg && (
                                        <motion.div
                                            initial={{ opacity: 0, y: -10 }}
                                            animate={{ opacity: 1, y: 0 }}
                                            className="p-3 bg-red-50 dark:bg-red-500/10 border border-red-100 dark:border-red-500/20 rounded-xl"
                                        >
                                            <p className="text-[13px] text-red-600 dark:text-red-400 font-bold flex items-center gap-2">
                                                <Shield className="w-4 h-4" />
                                                {errorMsg}
                                            </p>
                                        </motion.div>
                                    )}

                                    <div className="space-y-2">
                                        <label className="text-[12px] font-bold text-gray-500 dark:text-zinc-400 uppercase tracking-wider ml-1">OTP Code</label>
                                        <div className="relative">
                                            <Zap className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-300 dark:text-zinc-700" />
                                            <input
                                                type="text"
                                                maxLength={6}
                                                value={otp}
                                                onChange={(e) => setOtp(e.target.value.replace(/[^0-9]/g, ''))}
                                                placeholder="000000"
                                                required
                                                className="w-full h-15 pl-12 pr-5 rounded-2xl bg-white dark:bg-zinc-900 border border-gray-100 dark:border-zinc-800 focus:border-[#2e3d8e] dark:focus:border-blue-500 focus:ring-4 focus:ring-blue-500/5 outline-none transition-all text-[24px] dark:text-white font-black tracking-[0.5em] text-center"
                                            />
                                        </div>
                                    </div>

                                    <button
                                        type="submit"
                                        disabled={isVerifyLoading}
                                        className={`w-full h-15 rounded-2xl bg-[#2e3d8e] hover:bg-[#1f295e] dark:bg-[#2e3d8e] dark:hover:bg-[#1f295e] text-white font-black text-[15px] transition-all shadow-xl shadow-[#2e3d8e]/10 flex items-center justify-center gap-2 active:scale-[0.98] mt-2 ${isVerifyLoading ? 'opacity-70 cursor-not-allowed' : ''}`}
                                    >
                                        {isVerifyLoading ? <FloatingLoader /> : 'Verify Code'}
                                    </button>

                                    <div className="text-center text-[13px] text-gray-400 dark:text-zinc-500 font-medium flex items-center justify-center gap-1.5 mt-2">
                                        <span>Didn't receive the email?</span>
                                        {timeLeft > 0 ? (
                                            <span className="text-[#2e3d8e] dark:text-blue-400 font-bold">
                                                Resend in {timeLeft}s
                                            </span>
                                        ) : (
                                            <button
                                                type="button"
                                                onClick={handleResendOTP}
                                                className="text-[#2e3d8e] dark:text-blue-400 hover:text-blue-500 transition-colors font-bold hover:underline bg-transparent border-none outline-none cursor-pointer"
                                            >
                                                Resend Code
                                            </button>
                                        )}
                                    </div>
                                </form>
                            </motion.div>
                        )}
                    </AnimatePresence>


                    <div className="mt-12 flex items-center justify-between text-[13px] font-medium">
                        <p className="text-gray-400">
                            Don't have an account? <Link to="/register" className="text-[#0a0e2e] dark:text-white font-bold hover:underline">Sign up</Link>
                        </p>
                        <a href="#" className="text-gray-400 hover:text-gray-600 dark:hover:text-zinc-300">Terms & Conditions</a>
                    </div>
                </motion.div>
            </div>

            {/* Right Side: Showcase */}
            <div className="hidden md:flex flex-1 bg-[#1a2b6d] relative overflow-hidden items-center justify-center p-12">
                {/* Abstract Background patterns */}
                <div className="absolute top-0 right-0 w-full h-full opacity-30">
                    <div className="absolute top-[-20%] right-[-10%] w-[800px] h-[800px] bg-blue-400/20 rounded-full blur-[120px]" />
                    <div className="absolute bottom-[-10%] left-[-10%] w-[600px] h-[600px] bg-indigo-500/20 rounded-full blur-[100px]" />
                </div>

                <div className="relative z-10 w-full h-full max-w-[800px] flex items-center justify-center">
                    {/* Main "100% Transferring" Card */}
                    <motion.div
                        initial={{ opacity: 0, scale: 0.9, y: 20 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        transition={{ duration: 0.8, delay: 0.2 }}
                        className="bg-white dark:bg-zinc-900 rounded-[24px] p-6 shadow-2xl z-30 w-60 flex flex-col items-center"
                    >
                        <div className="relative w-32 h-32 mb-6 mt-1">
                            <svg className="w-full h-full transform -rotate-90">
                                <circle
                                    cx="64"
                                    cy="64"
                                    r="58"
                                    stroke="currentColor"
                                    strokeWidth="10"
                                    fill="transparent"
                                    className="text-gray-100 dark:text-zinc-800"
                                />
                                <motion.circle
                                    initial={{ strokeDashoffset: 364 }}
                                    animate={{ strokeDashoffset: 0 }}
                                    transition={{ duration: 2, ease: "easeOut" }}
                                    cx="64"
                                    cy="64"
                                    r="58"
                                    stroke="currentColor"
                                    strokeWidth="10"
                                    strokeDasharray="364"
                                    fill="transparent"
                                    className="text-[#2e3d8e]"
                                />
                            </svg>
                            <div className="absolute inset-0 flex items-center justify-center">
                                <span className="text-[28px] font-black text-gray-900 dark:text-white mt-1">100<span className="text-[16px] font-bold">%</span></span>
                            </div>
                        </div>
                        <h3 className="text-[18px] font-black text-gray-900 dark:text-white mb-1">Transferring</h3>
                    </motion.div>

                    {/* Floating Decorative Elements */}
                    <motion.div
                        animate={{ y: [0, -12, 0] }}
                        transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
                        className="absolute top-[12%] right-[12%] z-20"
                    >
                        <div className="bg-white/10 backdrop-blur-md rounded-2xl p-1 overflow-hidden shadow-xl border border-white/20">
                            <img
                                src={secureDataImg}
                                alt="Secure Data"
                                className="w-40 h-48 object-cover rounded-[14px]"
                            />
                        </div>
                    </motion.div>

                    <motion.div
                        animate={{ y: [0, 12, 0] }}
                        transition={{ duration: 4, repeat: Infinity, ease: "easeInOut", delay: 1 }}
                        className="absolute bottom-[12%] right-[18%] z-20"
                    >
                        <div className="bg-white/10 backdrop-blur-md rounded-2xl p-1 overflow-hidden shadow-xl border border-white/20">
                            <img
                                src={cloudTransferImg}
                                alt="Cloud Transfer"
                                className="w-48 h-40 object-cover rounded-[14px]"
                            />
                        </div>
                    </motion.div>

                    <motion.div
                        animate={{ x: [0, -8, 0] }}
                        transition={{ duration: 5, repeat: Infinity, ease: "easeInOut", delay: 0.5 }}
                        className="absolute top-[28%] left-[8%] z-10 opacity-60"
                    >
                        <div className="bg-gradient-to-br from-indigo-500 to-blue-600 rounded-2xl p-3 w-32 aspect-square flex flex-col justify-end shadow-lg">
                            <div className="bg-white/20 p-1.5 rounded-lg w-fit mb-1.5">
                                <Cloud className="text-white w-4 h-4" />
                            </div>
                            <span className="text-white font-bold text-[12px]">Cloud Ready</span>
                        </div>
                    </motion.div>

                    {/* Additional smaller cards to mimic the user's image */}
                    <motion.div
                        animate={{ y: [0, -20, 0] }}
                        transition={{ duration: 6, repeat: Infinity, ease: "easeInOut", delay: 1.5 }}
                        className="absolute bottom-[20%] left-[12%] z-20"
                    >
                        <div className="bg-white/10 backdrop-blur-md border border-white/20 p-2 rounded-2xl flex items-center gap-3 pr-6">
                            <div className="w-10 h-10 bg-green-400 rounded-xl flex items-center justify-center">
                                <Zap className="text-white w-5 h-5 fill-white" />
                            </div>
                            <div className="flex flex-col">
                                <span className="text-white font-black text-[14px]">Fast Upload</span>
                                <span className="text-white/50 text-[11px] font-bold uppercase tracking-tight">Ultra latency</span>
                            </div>
                        </div>
                    </motion.div>
                </div>
            </div>
        </div>
    );
};

export default Login;