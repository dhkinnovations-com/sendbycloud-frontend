import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Eye, EyeOff, Shield } from 'lucide-react';
import { useDispatch } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { setCredentials } from '../../../store/authSlice';
import FloatingLoader from '../../../shared/components/floatingLoader';
import { signInWithPopup } from 'firebase/auth';
import { auth, googleProvider } from '../../../../firebase';
import { useRegisterMutation, useSignInWithGoogleMutation, useCheckUserMutation } from '../api/auth';
import secureDataImg from '../../../assets/secure_data_3d.png';
import cloudTransferImg from '../../../assets/cloud_transfer_3d.png';
import { useSendOTPMutation, useVerifyOTPMutation } from '../../home/api/OTP';
import OTPVerificationModal from '../../home/components/OTPVerificationModal';

const Register = () => {
    const dispatch = useDispatch();
    const navigate = useNavigate();
    const [showPass, setShowPass] = useState(false);
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [errorMsg, setErrorMsg] = useState('');
    const [isSocialLoading, setIsSocialLoading] = useState(false);
    const [isOTPModalOpen, setIsOTPModalOpen] = useState(false);
    const [otpSending, setOtpSending] = useState(false);
    const [otpVerifying, setOtpVerifying] = useState(false);
    const [otpError, setOtpError] = useState(null);


    const [register, { isLoading: isRegisterLoading }] = useRegisterMutation();
    const [checkUser, { isLoading: isCheckUserLoading }] = useCheckUserMutation();
    const [signInWithGoogle, { isLoading: isGoogleLoading }] = useSignInWithGoogleMutation();
    const [sendOTP] = useSendOTPMutation();
    const [verifyOTP] = useVerifyOTPMutation();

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

    const handleGoogleSignIn = async () => {
        setErrorMsg('');
        setIsSocialLoading(true);
        try {
            const result = await signInWithPopup(auth, googleProvider);
            if (result.user) {
                // Get the Firebase ID Token
                const idToken = await result.user.getIdToken();

                // Send idToken to backend
                const userData = await signInWithGoogle({ idToken }).unwrap();
                const profileImage = resolveProfileImageUrl(userData, result.user);

                // Store token + display name for navbar rendering.
                try {
                    if (userData?.token) window.localStorage.setItem('token', userData.token);
                    if (userData?.user?.name) window.localStorage.setItem('name', userData.user.name);
                    if (profileImage) window.localStorage.setItem('profileImage', profileImage);
                } catch {
                    // Ignore storage errors
                }

                dispatch(setCredentials({
                    ...userData,
                    user: {
                        ...(userData?.user || {}),
                        profileImage: profileImage || userData?.user?.profileImage || '',
                    },
                }));
                navigate('/');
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

    const handleInitialSubmit = async (e) => {
        e.preventDefault();
        setErrorMsg('');

        try {
            // Check if user exists first
            await checkUser({ email }).unwrap();
            // If unwrap succeeds, it means the user exists
            setErrorMsg('Account already exists. Please sign in.');
            return;
        } catch (err) {
            // 404 means user does not exist, which is the expected case for registration
            if (err?.status !== 404) {
                setErrorMsg('Failed to verify account availability. Please try again.');
                return;
            }
        }

        try {
            setOtpSending(true);
            const res = await sendOTP({ email }).unwrap();
            console.log("res", res);
            setIsOTPModalOpen(true);
        } catch (err) {
            setErrorMsg(err?.data?.msg || err?.error || 'Failed to send OTP. Please try again.');
        } finally {
            setOtpSending(false);
        }
    };

    const handleVerifyOTP = async (otp) => {
        try {
            setOtpVerifying(true);
            setOtpError(null);
            await verifyOTP({ email, otp }).unwrap();

            // OTP is verified, now register
            await handleRegister();
        } catch (err) {
            setOtpError(err?.data?.msg || "Invalid verification code");
        } finally {
            setOtpVerifying(false);
        }
    };

    const handleResendOTP = async () => {
        try {
            setOtpSending(true);
            await sendOTP({ email }).unwrap();
        } catch (err) {
            setOtpError(err?.data?.msg || "Failed to resend code");
        } finally {
            setOtpSending(false);
        }
    };

    const handleRegister = async () => {
        setErrorMsg('');

        try {
            const userData = await register({ name, email, password }).unwrap();

            // Store token + display name for navbar rendering.
            try {
                if (userData?.token) window.localStorage.setItem('token', userData.token);
                if (userData?.user?.name) window.localStorage.setItem('name', userData.user.name);
                const profileImage = resolveProfileImageUrl(userData);
                if (profileImage) window.localStorage.setItem('profileImage', profileImage);
            } catch {
                // Ignore storage errors
            }

            const profileImage = resolveProfileImageUrl(userData);
            dispatch(setCredentials({
                ...userData,
                user: {
                    ...(userData?.user || {}),
                    profileImage: profileImage || userData?.user?.profileImage || '',
                },
            }));
            navigate('/');
        } catch (err) {
            setIsOTPModalOpen(false);
            setErrorMsg(err?.data?.msg || err?.error || 'Registration failed. Please try again.');
        }
    };

    return (
        <div className="min-h-screen w-full flex flex-col md:flex-row font-sans bg-white dark:bg-zinc-950 transition-colors duration-300">

            {/* Left Side: Form — centered on mobile and desktop */}
            <div className="relative flex w-full min-h-[100dvh] flex-col items-center justify-center overflow-hidden bg-[#f8faff] px-6 pb-10 pt-12 dark:bg-zinc-950 md:min-h-screen md:w-[45%] md:px-12 md:pb-12 md:pt-12 lg:w-[40%] lg:px-16">

                <div className="relative z-10 w-full max-w-[450px]">
                    {/* Header */}
                    <div className="mt-4 md:mt-0 mb-5 md:mb-10 text-left">
                        <h1 className="text-3xl md:text-[40px] font-black text-[#0a0e2e] dark:text-white tracking-tighter leading-tight mb-2">
                            Sign up
                        </h1>
                        <p className="text-[14px] md:text-[15px] text-gray-500 dark:text-zinc-400 font-medium">
                            Start sending files securely today
                        </p>
                    </div>

                    {/* Form or OTP Modal */}
                    {isOTPModalOpen ? (
                        <div className="relative mt-8 bg-white dark:bg-zinc-900 rounded-[24px] shadow-sm border border-gray-100 dark:border-zinc-800">
                            <OTPVerificationModal
                                email={email}
                                onVerify={handleVerifyOTP}
                                onCancel={() => setIsOTPModalOpen(false)}
                                onResend={handleResendOTP}
                                isLoading={otpVerifying || otpSending || isRegisterLoading}
                                error={otpError}
                            />
                        </div>
                    ) : (
                        <>
                            {/* OAuth Buttons */}
                            <div className="grid grid-cols-2 gap-3 md:gap-4 mb-5 md:mb-8">
                                <button className="h-12 md:h-14 bg-white dark:bg-white/5 border border-gray-200 dark:border-white/10 hover:bg-gray-50 dark:hover:bg-white/10 hover:shadow-sm rounded-2xl flex items-center justify-center gap-3 transition-all">
                                    <svg className="w-4.5 h-4.5" viewBox="0 0 24 24"><rect x="1.5" y="1.5" width="9.5" height="9.5" fill="#F25022" /><rect x="1.5" y="12" width="9.5" height="9.5" fill="#00A4EF" /><rect x="12" y="1.5" width="9.5" height="9.5" fill="#7FBA00" /><rect x="12" y="12" width="9.5" height="9.5" fill="#FFB900" /></svg>
                                    <span className="text-[13px] md:text-[14px] font-bold text-gray-700 dark:text-zinc-200">Microsoft</span>
                                </button>
                                <button
                                    type="button"
                                    onClick={handleGoogleSignIn}
                                    disabled={isSocialLoading || isGoogleLoading}
                                    className="h-12 md:h-14 bg-white dark:bg-white/5 border border-gray-200 dark:border-white/10 hover:bg-gray-50 dark:hover:bg-white/10 hover:shadow-sm rounded-2xl flex items-center justify-center gap-3 transition-all disabled:opacity-50"
                                >
                                    <svg className="w-4.5 h-4.5" viewBox="0 0 24 24"><path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" /><path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" /><path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" /><path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" /></svg>
                                    <span className="text-[13px] md:text-[14px] font-bold text-gray-700 dark:text-zinc-200">Google</span>
                                </button>
                            </div>

                            {/* Divider */}
                            <div className="flex items-center gap-3 mb-4 md:mb-6 text-gray-100 dark:text-zinc-900">
                                <div className="flex-1 h-px bg-current" />
                                <span className="text-[10px] text-gray-400 dark:text-zinc-500 uppercase font-black tracking-widest">or register</span>
                                <div className="flex-1 h-px bg-current" />
                            </div>
                            <form className="space-y-3 md:space-y-4" onSubmit={handleInitialSubmit}>
                                {errorMsg && (
                                    <div className="p-3 bg-red-50 dark:bg-red-500/10 border border-red-100 dark:border-red-500/20 rounded-xl">
                                        <p className="text-[13px] text-red-600 dark:text-red-400 font-bold flex items-center gap-2">
                                            <Shield className="w-4 h-4" />
                                            {errorMsg}
                                        </p>
                                    </div>
                                )}
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                    <div className="space-y-1.5">
                                        <label className="text-[12px] font-bold text-gray-500 dark:text-zinc-400 uppercase tracking-wider ml-1">Full Name</label>
                                        <input
                                            type="text"
                                            value={name}
                                            onChange={(e) => setName(e.target.value)}
                                            placeholder="John Doe"
                                            required
                                            className="w-full h-12 md:h-14 px-5 rounded-2xl bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-white/10 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/20 outline-none transition-all text-[14px] md:text-[15px] text-gray-900 dark:text-white placeholder:text-gray-400 dark:placeholder:text-zinc-500 font-medium shadow-sm py-2 md:py-3.5"
                                        />
                                    </div>
                                    <div className="space-y-1.5">
                                        <label className="text-[12px] font-bold text-gray-500 dark:text-zinc-400 uppercase tracking-wider ml-1">Email</label>
                                        <input
                                            type="email"
                                            value={email}
                                            onChange={(e) => setEmail(e.target.value)}
                                            placeholder="john@company.com"
                                            required
                                            className="w-full h-12 md:h-14 px-5 rounded-2xl bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-white/10 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/20 outline-none transition-all text-[14px] md:text-[15px] text-gray-900 dark:text-white placeholder:text-gray-400 dark:placeholder:text-zinc-500 font-medium shadow-sm py-2 md:py-3.5"
                                        />
                                    </div>
                                </div>

                                <div className="space-y-1.5">
                                    <label className="text-[12px] font-bold text-gray-500 dark:text-zinc-400 uppercase tracking-wider ml-1">Password</label>
                                    <div className="relative">
                                        <input
                                            type={showPass ? 'text' : 'password'}
                                            value={password}
                                            onChange={(e) => setPassword(e.target.value)}
                                            placeholder="Create a strong password"
                                            required
                                            className="w-full h-12 md:h-14 px-5 pr-13 rounded-2xl bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-white/10 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/20 outline-none transition-all text-[14px] md:text-[15px] text-gray-900 dark:text-white placeholder:text-gray-400 dark:placeholder:text-zinc-500 font-medium shadow-sm py-2 md:py-3.5"
                                        />
                                        <button type="button" onClick={() => setShowPass(!showPass)} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-zinc-200 transition-colors">
                                            {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                                        </button>
                                    </div>
                                </div>

                                <button
                                    type="submit"
                                    disabled={otpSending || isCheckUserLoading}
                                    className={`w-full h-12 md:h-14 rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-black text-[15px] md:text-[16px] transition-all shadow-[0_8px_20px_rgba(37,99,235,0.25)] hover:-translate-y-0.5 hover:shadow-[0_12px_25px_rgba(37,99,235,0.35)] flex items-center justify-center gap-2 active:scale-[0.98] mt-4 ${(otpSending || isCheckUserLoading) ? 'opacity-70 cursor-not-allowed' : ''}`}
                                >
                                    {(otpSending || isCheckUserLoading) ? (
                                        <FloatingLoader />
                                    ) : 'Create Account'}
                                </button>
                            </form>

                            <div className="mt-6 md:mt-10 flex items-center text-[13px] font-medium">
                                <p className="text-gray-400">
                                    Already have an account? <Link to="/login" className="text-[#0a0e2e] dark:text-white font-bold hover:underline">Sign in</Link>
                                </p>
                            </div>
                        </>
                    )}
                </div>
            </div>

            {/* Right Side: Showcase (Same as Login for consistency) */}
            <div className="hidden md:flex flex-1 bg-[#1a2b6d] relative overflow-hidden items-center justify-center p-12">
                <div className="absolute inset-0 opacity-40">
                    <div className="absolute top-[-20%] right-[-10%] w-[900px] h-[900px]" style={{background: 'radial-gradient(circle at top right, rgba(59,130,246,0.45) 0%, transparent 60%)'}} />
                    <div className="absolute bottom-[-10%] left-[-10%] w-[700px] h-[700px]" style={{background: 'radial-gradient(circle at bottom left, rgba(99,102,241,0.45) 0%, transparent 60%)'}} />
                    <div className="absolute top-[40%] left-[30%] w-[500px] h-[500px]" style={{background: 'radial-gradient(circle at center, rgba(168,85,247,0.30) 0%, transparent 60%)'}} />
                </div>

                <div className="relative z-10 w-full h-full max-w-[800px] flex items-center justify-center">
                    <div className="bg-white/10 backdrop-blur-xl border border-white/20 rounded-[32px] p-8 shadow-2xl z-30 w-64 flex flex-col items-center animate-float">
                        <div className="relative w-32 h-32 mb-6 mt-1">
                            <svg className="w-full h-full transform -rotate-90">
                                <circle cx="64" cy="64" r="58" stroke="currentColor" strokeWidth="10" fill="transparent" className="text-white/10" />
                                <circle
                                    cx="64"
                                    cy="64"
                                    r="58"
                                    stroke="url(#gradient-reg)"
                                    strokeWidth="10"
                                    strokeDasharray="364"
                                    strokeDashoffset="0"
                                    fill="transparent"
                                    className="drop-shadow-[0_0_8px_rgba(59,130,246,0.8)]"
                                />
                                <defs>
                                    <linearGradient id="gradient-reg" x1="0%" y1="0%" x2="100%" y2="100%">
                                        <stop offset="0%" stopColor="#60A5FA" />
                                        <stop offset="100%" stopColor="#3B82F6" />
                                    </linearGradient>
                                </defs>
                            </svg>
                            <div className="absolute inset-0 flex items-center justify-center">
                                <span className="text-[32px] font-black text-white mt-1 drop-shadow-md">100<span className="text-[18px] font-bold text-blue-300">%</span></span>
                            </div>
                        </div>
                        <h3 className="text-[20px] font-black text-white mb-1 drop-shadow-sm">Secure Transfer</h3>
                    </div>

                    <div className="absolute top-[10%] right-[10%] z-20 animate-float-delayed">
                        <div className="bg-white/10 backdrop-blur-xl rounded-3xl p-1.5 overflow-hidden shadow-[0_20px_40px_rgba(0,0,0,0.2)] border border-white/20">
                            <img src={secureDataImg} alt="Data" className="w-40 h-48 object-cover rounded-[14px]" />
                        </div>
                    </div>

                    <div className="absolute bottom-[10%] right-[15%] z-20 animate-float-delayed-more">
                        <div className="bg-white/10 backdrop-blur-xl rounded-3xl p-1.5 overflow-hidden shadow-[0_20px_40px_rgba(0,0,0,0.2)] border border-white/20">
                            <img src={cloudTransferImg} alt="Cloud" className="w-48 h-40 object-cover rounded-[14px]" />
                        </div>
                    </div>

                    <div className="absolute bottom-[20%] left-[10%] z-20 animate-float">
                        <div className="bg-white/10 backdrop-blur-xl border border-white/20 p-2.5 rounded-3xl flex items-center gap-4 pr-8 shadow-[0_20px_40px_rgba(0,0,0,0.2)]">
                            <div className="w-12 h-12 bg-gradient-to-br from-[#6366f1] to-[#4f46e5] rounded-2xl flex items-center justify-center shadow-lg border border-white/20">
                                <Shield className="text-white w-6 h-6 fill-white drop-shadow-md" />
                            </div>
                            <div className="flex flex-col">
                                <span className="text-white font-black text-[15px] drop-shadow-sm">E2EE Support</span>
                                <span className="text-white/60 text-[11px] font-bold uppercase tracking-widest mt-0.5">End-to-end</span>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Register;