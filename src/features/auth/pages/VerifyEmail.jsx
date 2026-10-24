/* eslint-disable */
import { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { CheckCircle2, Shield, Loader2, MailCheck } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useVerifyEmailMutation } from '../api/auth';
import { useDispatch } from 'react-redux';
import { setCredentials } from '../../../store/authSlice';
import { Helmet } from 'react-helmet-async';
import { baseApi } from '../../../app/baseApi';
import { resolvePostAuthNavigation, sanitizeAuthNext } from '../../../shared/utils/teamInviteFlow';

const VerifyEmail = () => {
    const [searchParams] = useSearchParams();
    const navigate = useNavigate();
    const token = searchParams.get('token');
    const nextAfterAuth = sanitizeAuthNext(searchParams.get('next') || '');
    const [verifyEmail, { isLoading: isApiLoading }] = useVerifyEmailMutation();
    const dispatch = useDispatch();
    const [redirectPath, setRedirectPath] = useState('/my-account/uploads');
    const [teamBanner, setTeamBanner] = useState('');

    const [isSuccess, setIsSuccess] = useState(false);
    const [errorMsg, setErrorMsg] = useState('');
    const [isStarted, setIsStarted] = useState(false);

    useEffect(() => {
        if (!token) {
            setErrorMsg('Invalid or missing verification token. Please register again.');
            return;
        }

        const handleVerify = async () => {
            setIsStarted(true);
            try {
                const response = await verifyEmail({ token }).unwrap();
                setIsSuccess(true);
                
                // Log them in if a token was provided
                if (response.token) {
                    dispatch(baseApi.util.resetApiState());
                    dispatch(setCredentials({
                        token: response.token,
                        ...response.user
                    }));
                    window.localStorage.setItem("token", response.token);
                    window.localStorage.setItem("name", response.user.name);
                    window.localStorage.setItem("profileImage", response.user.profilePicture || "");
                    window.localStorage.setItem("isEmailVerified", response.user.isEmailVerified);

                    const navParams = new URLSearchParams();
                    if (nextAfterAuth) navParams.set('next', nextAfterAuth);
                    const { path, teamMessage, teamError } = await resolvePostAuthNavigation(
                        navParams,
                        dispatch
                    );
                    setRedirectPath(path);
                    if (teamMessage) setTeamBanner(teamMessage);
                    if (teamError) setTeamBanner(teamError);
                }
            } catch (err) {
                setErrorMsg(err?.data?.message || err?.data?.msg || 'Failed to verify email. The link may be expired or invalid.');
            }
        };

        if (!isStarted) {
            handleVerify();
        }
    }, [token, verifyEmail, dispatch, isStarted]);

    return (
        <div className="min-h-screen w-full flex flex-col md:flex-row font-sans bg-white dark:bg-zinc-950 transition-colors duration-300">
            <Helmet>
                <meta name="robots" content="noindex, follow" />
            </Helmet>

            {/* Left Side: Content */}
            <div className="w-full md:w-[45%] lg:w-[40%] flex flex-col justify-center px-6 py-12 md:px-12 lg:px-20 bg-[#f8faff] dark:bg-zinc-950 relative overflow-hidden pt-24 md:pt-32">

                <div className="absolute top-[-10%] left-[-10%] w-[400px] h-[400px] pointer-events-none" style={{ background: 'radial-gradient(circle at top left, rgba(59,130,246,0.08) 0%, transparent 65%)' }} />

                <motion.div
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.6 }}
                    className="relative z-10 w-full max-w-[400px] mx-auto md:mx-0"
                >
                    <AnimatePresence mode="wait">
                        {!isSuccess && !errorMsg ? (
                            <motion.div
                                key="verifying"
                                initial={{ opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: -10 }}
                                transition={{ duration: 0.4 }}
                                className="text-center"
                            >
                                <div className="mb-8">
                                    <h1 className="text-[32px] font-black text-[#0a0e2e] dark:text-white tracking-tight leading-tight mb-2">
                                        Verifying Email
                                    </h1>
                                    <p className="text-[14px] text-gray-500 dark:text-zinc-400 font-medium">
                                        Please wait while we verify your email address...
                                    </p>
                                </div>
                                <Loader2 className="w-10 h-10 animate-spin text-[#2e3d8e] mx-auto" />
                            </motion.div>
                        ) : null}

                        {errorMsg ? (
                            <motion.div
                                key="error"
                                initial={{ opacity: 0, scale: 0.95 }}
                                animate={{ opacity: 1, scale: 1 }}
                                transition={{ duration: 0.4 }}
                            >
                                <div className="mb-8 text-center">
                                    <div className="w-20 h-20 bg-red-50 dark:bg-red-500/10 rounded-full flex items-center justify-center mx-auto mb-6">
                                        <Shield className="w-10 h-10 text-red-500" />
                                    </div>
                                    <h1 className="text-[32px] font-black text-[#0a0e2e] dark:text-white tracking-tight leading-tight mb-2">
                                        Verification Failed
                                    </h1>
                                </div>
                                <div className="p-4 bg-red-50 dark:bg-red-500/10 border border-red-100 dark:border-red-500/20 rounded-xl mb-6">
                                    <p className="text-[14px] text-red-600 dark:text-red-400 font-bold text-center">
                                        {errorMsg}
                                    </p>
                                </div>
                                <Link
                                    to="/register"
                                    className="inline-flex items-center justify-center w-full h-14 rounded-xl bg-[var(--sbc-primary-600)] text-white font-black text-[15px] shadow-lg hover:bg-[var(--sbc-primary-700)] transition-all"
                                >
                                    Go back to Registration
                                </Link>
                            </motion.div>
                        ) : null}

                        {isSuccess ? (
                            <motion.div
                                key="success"
                                initial={{ opacity: 0, scale: 0.95 }}
                                animate={{ opacity: 1, scale: 1 }}
                                transition={{ duration: 0.4 }}
                                className="text-center"
                            >
                                <div className="w-20 h-20 bg-green-50 dark:bg-green-500/10 rounded-full flex items-center justify-center mx-auto mb-6">
                                    <CheckCircle2 className="w-10 h-10 text-green-500" />
                                </div>
                                <h2 className="text-[28px] font-black text-[#0a0e2e] dark:text-white mb-3">Email Verified!</h2>
                                <p className="text-[14px] text-gray-500 dark:text-zinc-400 font-medium mb-4">
                                    Your email address has been successfully verified. You are now logged in!
                                </p>
                                {teamBanner && (
                                    <p className="text-[13px] text-blue-600 dark:text-blue-400 font-semibold mb-6">
                                        {teamBanner}
                                    </p>
                                )}
                                <button
                                    type="button"
                                    onClick={() => navigate(redirectPath, { replace: true })}
                                    className="inline-flex items-center justify-center w-full h-14 rounded-xl bg-[var(--sbc-primary-600)] text-white font-black text-[15px] shadow-lg hover:bg-[var(--sbc-primary-700)] transition-all"
                                >
                                    Continue
                                </button>
                            </motion.div>
                        ) : null}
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
                        <MailCheck className="w-16 h-16 text-blue-400 mx-auto mb-6" />
                        <h3 className="text-2xl font-black text-white mb-2">Secure Verification</h3>
                        <p className="text-white/60 text-sm font-medium">
                            Verifying your email ensures that your account remains secure and that we can reach you when it matters.
                        </p>
                    </motion.div>
                </div>
            </div>
        </div>
    );
};

export default VerifyEmail;
