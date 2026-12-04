import { useState } from 'react';
import {
    Eye,
    EyeOff,
    ShieldCheck,
    KeyRound,
    Mail,
    Smartphone,
    Info,
    AlertCircle,
    CheckCircle2
} from 'lucide-react';
// eslint-disable-next-line no-unused-vars
import { motion, AnimatePresence } from 'framer-motion';
import {
    useChangePasswordMutation,
    useToggle2faMutation,
    useCheckToggle2faQuery,
    useVerifyToggle2faMutation
} from '../../auth/api/auth';
import OTPVerificationModal from '../../home/components/OTPVerificationModal';
import Toast from '../../../shared/components/Toast';
import { useSelector } from 'react-redux';
import { selectCurrentUser } from '../../../store/authSlice';
import { isStrictApiSuccess, apiFailureMessage } from '../../../shared/utils/strictApiStatus';

const PasswordTab = () => {
    const [showCurrentPassword, setShowCurrentPassword] = useState(false);
    const [showNewPassword, setShowNewPassword] = useState(false);
    const [showReEnterPassword, setShowReEnterPassword] = useState(false);

    // Form State
    const [currentPassword, setCurrentPassword] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [toast, setToast] = useState(null);

    const [changePassword, { isLoading }] = useChangePasswordMutation();
    const { data: checkData, refetch: refetch2fa } = useCheckToggle2faQuery();
    const [toggle2fa, { isLoading: isToggling }] = useToggle2faMutation();
    const [verifyToggle2fa, { isLoading: isVerifyingToggle }] = useVerifyToggle2faMutation();

    // User from store as primary for email
    const currentUser = useSelector(selectCurrentUser);
    const email = currentUser?.email || '';
    const is2FAEnabled = checkData?.is2FAEnabled || false;

    // 2FA Flow State
    const [isOTPModalOpen, setIsOTPModalOpen] = useState(false);
    const [otpError, setOtpError] = useState(null);
    /** SEC-25 B3.1: in-memory only — not stored in Redux or URLs. */
    const [toggleChallengeCredential, setToggleChallengeCredential] = useState('');

    const showToast = (message, type = 'error') => {
        setToast({ message, type });
    };

    const handleToggleClick = async () => {
        setIsOTPModalOpen(true);
        setOtpError(null);
        try {
            const response = await toggle2fa().unwrap();
            if (!isStrictApiSuccess(response)) {
                setIsOTPModalOpen(false);
                setToggleChallengeCredential('');
                showToast(apiFailureMessage(response, 'Failed to initiate 2FA toggle'));
                return;
            }
            if (response.toggleChallengeCredential) {
                setToggleChallengeCredential(response.toggleChallengeCredential);
            } else {
                setToggleChallengeCredential('');
            }
            showToast(response.msg || "Verification code sent to your email", 'success');
        } catch (err) {
            setIsOTPModalOpen(false);
            setToggleChallengeCredential('');
            showToast(err?.data?.msg || "Failed to initiate 2FA toggle");
        }
    };

    const handleVerifyOTP = async (otp) => {
        try {
            setOtpError(null);

            const response = await verifyToggle2fa({
                otp,
                toggleChallengeCredential: toggleChallengeCredential || undefined,
            }).unwrap();

            if (!isStrictApiSuccess(response)) {
                setOtpError(apiFailureMessage(response, 'Verification failed. Please try again.'));
                return;
            }
            showToast(response.msg || `2FA ${response.isTwoFactorEnabled ? 'enabled' : 'disabled'} successfully`, 'success');
            setToggleChallengeCredential('');
            setIsOTPModalOpen(false);
            refetch2fa();
        } catch (err) {
            setOtpError(err?.data?.msg || "Verification failed. Please try again.");
        }
    };

    const handleResendOTP = async () => {
        try {
            const response = await toggle2fa().unwrap();
            if (!isStrictApiSuccess(response)) {
                showToast(apiFailureMessage(response, 'Failed to resend code'));
                return;
            }
            if (response.toggleChallengeCredential) {
                setToggleChallengeCredential(response.toggleChallengeCredential);
            }
            showToast("Verification code resent", 'success');
        } catch (err) {
            showToast(err?.data?.msg || "Failed to resend code");
        }
    };

    const handleUpdatePassword = async () => {
        if (!currentPassword || !newPassword || !confirmPassword) {
            showToast("Please fill all fields");
            return;
        }

        if (newPassword !== confirmPassword) {
            showToast("Passwords do not match");
            return;
        }

        if (newPassword.length < 6) {
            showToast("New password must be at least 6 characters");
            return;
        }

        try {
            const response = await changePassword({
                currentPassword,
                newPassword,
                confirmPassword
            }).unwrap();

            if (response.status) {
                showToast("Password updated successfully", 'success');
                setCurrentPassword('');
                setNewPassword('');
                setConfirmPassword('');
            }
        } catch (err) {
            showToast(err?.data?.msg || "Failed to update password");
        }
    };

    return (
        <div className="w-full flex flex-col gap-8 animate-in fade-in slide-in-from-bottom-4 duration-700 ease-out">

            {/* Ultra-Premium Minimal Header */}
            <div className="relative w-full overflow-hidden rounded-[24px] bg-gradient-to-br from-[#0c0f1d] via-[#121833] to-[#1a2347] border border-white/5 p-6 sm:p-8 md:p-10 shadow-2xl shadow-black/40">
                {/* Subtle ambient light source */}
                <div className="absolute top-0 right-0 w-[450px] h-[450px] bg-blue-500/10 rounded-full blur-[120px] -translate-y-1/2 translate-x-1/3 pointer-events-none" />
                <div className="absolute bottom-0 left-0 w-[300px] h-[300px] bg-indigo-500/10 rounded-full blur-[80px] translate-y-1/3 -translate-x-1/4 pointer-events-none" />

                <div className="relative z-10 flex flex-col gap-4">
                    <div className="flex items-center gap-2">
                        <span className="px-2.5 py-1 bg-emerald-500/10 text-emerald-400 text-[10px] font-black uppercase tracking-widest rounded-md border border-emerald-500/20 flex items-center gap-1.5 shadow-[0_2px_10px_rgba(16,185,129,0.05)]">
                            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" /> Account Protected
                        </span>
                    </div>
                    <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight leading-tight">Security Settings</h1>
                    <p className="text-white/60 text-[13px] sm:text-[14px] font-medium leading-relaxed max-w-2xl mt-2">
                        Manage your password and advanced security preferences. We recommend keeping Two-Factor Authentication enabled for maximum protection.
                    </p>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-5 gap-6 lg:gap-8">

                {/* Left Column: Password Update Module */}
                <div className="lg:col-span-3 flex flex-col gap-6">
                    <div className="bg-white dark:bg-[#121217] border border-gray-100 dark:border-white/5 rounded-[24px] p-6 sm:p-8 shadow-[0_12px_40px_rgba(0,0,0,0.03)] dark:shadow-none relative overflow-hidden flex flex-col">
                        
                        <div className="flex items-center gap-4 mb-8">
                            <div className="w-12 h-12 rounded-2xl flex items-center justify-center relative shadow-lg bg-gray-50/50 dark:bg-white/[0.01] border border-gray-100 dark:border-white/5">
                                <KeyRound className="w-6 h-6 text-[#2e3d8e] dark:text-blue-400" />
                            </div>
                            <div>
                                <h2 className="text-[20px] font-black text-gray-900 dark:text-white tracking-tight">Change Password</h2>
                                <p className="text-[13px] text-gray-500 dark:text-zinc-400 font-bold mt-0.5">Ensure your account is using a long, random password to stay secure.</p>
                            </div>
                        </div>

                        <div className="flex flex-col gap-5">
                            <div className="flex flex-col gap-2">
                                <label className="text-[13px] font-bold text-gray-700 dark:text-zinc-300 uppercase tracking-widest pl-1">Current Password</label>
                                <div className="relative group/input">
                                    <input
                                        type={showCurrentPassword ? "text" : "password"}
                                        placeholder="••••••••••••"
                                        value={currentPassword}
                                        onChange={(e) => setCurrentPassword(e.target.value)}
                                        className="w-full px-5 py-3.5 bg-gray-50 dark:bg-zinc-800/50 border border-gray-200 dark:border-zinc-700 rounded-xl text-[14px] font-medium text-gray-800 dark:text-zinc-200 outline-none focus:bg-white dark:focus:bg-zinc-800 focus:border-[#2e3d8e] dark:focus:border-blue-500 focus:ring-4 focus:ring-[#2e3d8e]/10 dark:focus:ring-blue-500/10 transition-all placeholder:text-gray-400 dark:placeholder:text-zinc-500"
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                                        className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 dark:text-zinc-500 hover:text-blue-500 transition-colors"
                                    >
                                        {showCurrentPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                                    </button>
                                </div>
                            </div>

                            <div className="w-full h-px bg-gray-100 dark:bg-zinc-800 my-2"></div>

                            <div className="flex flex-col gap-2">
                                <label className="text-[13px] font-bold text-gray-700 dark:text-zinc-300 uppercase tracking-widest pl-1">New Password</label>
                                <div className="relative group/input">
                                    <input
                                        type={showNewPassword ? "text" : "password"}
                                        placeholder="Create a strong password"
                                        value={newPassword}
                                        onChange={(e) => setNewPassword(e.target.value)}
                                        className="w-full px-5 py-3.5 bg-gray-50 dark:bg-zinc-800/50 border border-gray-200 dark:border-zinc-700 rounded-xl text-[14px] font-medium text-gray-800 dark:text-zinc-200 outline-none focus:bg-white dark:focus:bg-zinc-800 focus:border-[#2e3d8e] dark:focus:border-blue-500 focus:ring-4 focus:ring-[#2e3d8e]/10 dark:focus:ring-blue-500/10 transition-all placeholder:text-gray-400 dark:placeholder:text-zinc-500"
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowNewPassword(!showNewPassword)}
                                        className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 dark:text-zinc-500 hover:text-blue-500 transition-colors"
                                    >
                                        {showNewPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                                    </button>
                                </div>
                            </div>

                            <div className="flex flex-col gap-2">
                                <label className="text-[13px] font-bold text-gray-700 dark:text-zinc-300 uppercase tracking-widest pl-1">Confirm New Password</label>
                                <div className="relative group/input">
                                    <input
                                        type={showReEnterPassword ? "text" : "password"}
                                        placeholder="Type it again to verify"
                                        value={confirmPassword}
                                        onChange={(e) => setConfirmPassword(e.target.value)}
                                        className={`w-full px-5 py-3.5 bg-gray-50 dark:bg-zinc-800/50 border rounded-xl text-[14px] font-medium text-gray-800 dark:text-zinc-200 outline-none focus:bg-white dark:focus:bg-zinc-800 focus:ring-4 transition-all placeholder:text-gray-400 dark:placeholder:text-zinc-500 ${
                                            confirmPassword && !newPassword.startsWith(confirmPassword)
                                                ? 'border-red-500 dark:border-red-500/80 focus:border-red-500 dark:focus:border-red-500/80 focus:ring-red-500/10 dark:focus:ring-red-500/10'
                                                : 'border-gray-200 dark:border-zinc-700 focus:border-[#2e3d8e] dark:focus:border-blue-500 focus:ring-[#2e3d8e]/10 dark:focus:ring-blue-500/10'
                                        }`}
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowReEnterPassword(!showReEnterPassword)}
                                        className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 dark:text-zinc-500 hover:text-blue-500 transition-colors"
                                    >
                                        {showReEnterPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                                    </button>
                                </div>
                            </div>

                            <div className="mt-4 flex justify-end">
                                <button
                                    onClick={handleUpdatePassword}
                                    disabled={isLoading}
                                    className="px-6 h-11 bg-[var(--sbc-primary-600)] hover:bg-[var(--sbc-primary-700)] text-white text-[13px] font-bold rounded-xl transition-all shadow-md shadow-blue-500/10 hover:scale-[1.02] active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                                >
                                    {isLoading && <motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 1 }} className="w-4 h-4 border-2 border-white border-t-transparent rounded-full" />}
                                    Update Password
                                </button>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Right Column: 2FA Module */}
                <div className="lg:col-span-2 flex flex-col gap-6">
                    <div className={`bg-white dark:bg-[#121217] border rounded-[24px] p-6 sm:p-8 shadow-[0_12px_40px_rgba(0,0,0,0.03)] dark:shadow-none transition-all duration-300 relative overflow-hidden flex flex-col h-full ${is2FAEnabled ? 'border-emerald-500/20' : 'border-gray-100 dark:border-white/5'}`}>
                        
                        <div className="flex items-center gap-4 mb-6 text-left group/2fa">
                            <div className={`w-12 h-12 rounded-2xl flex items-center justify-center border transition-all duration-350 ${is2FAEnabled ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20' : 'bg-gray-50/50 dark:bg-white/[0.01] text-gray-400 dark:text-zinc-500 border-gray-100 dark:border-white/5'}`}>
                                <Smartphone className="w-6 h-6" />
                            </div>
                            <div className="flex flex-col">
                                <h2 className="text-[20px] font-black text-gray-900 dark:text-white tracking-tight">Two-Factor Auth</h2>
                                <div className="flex justify-start">
                                    <span className={`inline-flex items-center gap-1.5 mt-1 text-[11px] font-black uppercase tracking-wider px-2 py-0.5 rounded border transition-colors duration-300 ${is2FAEnabled ? 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20' : 'bg-gray-50/50 dark:bg-zinc-800 text-gray-400 dark:text-zinc-500 border-gray-250 dark:border-white/5'}`}>
                                        <div className={`w-1.5 h-1.5 rounded-full ${is2FAEnabled ? 'bg-emerald-500' : 'bg-gray-400'}`} />
                                        {is2FAEnabled ? 'Enabled' : 'Disabled'}
                                    </span>
                                </div>
                            </div>
                        </div>

                        <p className="text-[14px] text-gray-500 dark:text-zinc-400 font-bold leading-relaxed mb-6 flex-1 text-left">
                            Add an extra layer of security to your account. When logging in, you'll need to provide a unique code sent to your email.
                        </p>

                        <div className="bg-gray-50/30 dark:bg-white/[0.01] border border-gray-100 dark:border-white/5 rounded-[20px] p-4 sm:p-5 flex flex-col gap-4">
                            <div className="flex items-center justify-between gap-4">
                                <div className="flex items-center gap-3 w-full sm:w-auto min-w-0 group/email">
                                    <div className="w-10 h-10 rounded-xl flex items-center justify-center text-[#2e3d8e] dark:text-blue-400 border border-gray-100 dark:border-white/5 bg-white dark:bg-[#1a1a24] shadow-sm">
                                        <Mail className="w-5 h-5" />
                                    </div>
                                    <div className="flex flex-col min-w-0">
                                        <span className="text-[14px] font-black text-gray-900 dark:text-white tracking-tight leading-tight">Email Verification</span>
                                        <span className="text-[12px] text-gray-500 dark:text-zinc-500 font-bold truncate mt-0.5">{email}</span>
                                    </div>
                                </div>

                                <button
                                    type="button"
                                    onClick={handleToggleClick}
                                    disabled={isToggling}
                                    className={`relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border border-transparent transition-colors duration-250 ease-in-out outline-none ${is2FAEnabled ? 'bg-emerald-500' : 'bg-gray-200 dark:bg-zinc-800'} ${isToggling ? 'opacity-50 cursor-not-allowed' : ''}`}
                                >
                                    <span
                                        className={`pointer-events-none inline-block h-4.5 w-4.5 transform rounded-full bg-white shadow-md ring-0 transition-transform duration-250 ease-in-out mt-0.5 ${is2FAEnabled ? 'translate-x-5' : 'translate-x-0.5'}`}
                                    />
                                </button>
                            </div>

                            {is2FAEnabled ? (
                                <div className="text-[12px] font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-500/5 border border-emerald-500/10 rounded-xl p-3 flex items-start gap-2">
                                    <ShieldCheck className="w-4 h-4 flex-shrink-0 mt-0.5" />
                                    <p className="leading-tight">Account protected. Codes will be sent to your inbox upon every login attempt.</p>
                                </div>
                            ) : (
                                <div className="text-[12px] font-bold text-amber-600 dark:text-amber-400 bg-amber-500/5 border border-amber-500/10 rounded-xl p-3 flex items-start gap-2">
                                    <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                                    <p className="leading-tight">Highly recommended: Enable 2FA to prevent unauthorized access.</p>
                                </div>
                            )}
                        </div>

                        {/* Integrated OTP Overlay */}
                        <AnimatePresence>
                            {isOTPModalOpen && (
                                <motion.div
                                    initial={{ opacity: 0 }}
                                    animate={{ opacity: 1 }}
                                    exit={{ opacity: 0 }}
                                    className="absolute inset-0 z-[50] flex items-center justify-center bg-white/95 dark:bg-[#121217]/95 backdrop-blur-md p-1 sm:p-6"
                                >
                                    <motion.div
                                        initial={{ scale: 0.95, opacity: 0, y: 10 }}
                                        animate={{ scale: 1, opacity: 1, y: 0 }}
                                        exit={{ scale: 0.95, opacity: 0, y: 10 }}
                                        className="w-full h-full flex flex-col justify-center"
                                    >
                                        <OTPVerificationModal
                                            email={email}
                                            onVerify={handleVerifyOTP}
                                            onCancel={() => {
                                                setToggleChallengeCredential('');
                                                setIsOTPModalOpen(false);
                                            }}
                                            onResend={handleResendOTP}
                                            isLoading={isVerifyingToggle || isToggling}
                                            error={otpError}
                                        />
                                    </motion.div>
                                </motion.div>
                            )}
                        </AnimatePresence>
                    </div>
                </div>

            </div>
            {toast && (
                <Toast
                    message={toast.message}
                    type={toast.type}
                    onClose={() => setToast(null)}
                />
            )}
        </div>
    );
};

export default PasswordTab;
