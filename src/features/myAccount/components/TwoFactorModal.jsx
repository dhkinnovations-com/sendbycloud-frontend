import { useState, useRef, useEffect } from 'react';
// eslint-disable-next-line no-unused-vars
import { motion } from 'framer-motion';
import { Mail, X, ArrowRight, RefreshCw } from 'lucide-react';

const TwoFactorModal = ({ email, onVerify, onCancel, onResend, isLoading, error }) => {
    const [otp, setOtp] = useState(['', '', '', '', '', '']);
    const [timeLeft, setTimeLeft] = useState(0);
    const inputRefs = useRef([]);

    // Initialize or read the global OTP timestamp
    const getOrInitializeTimer = () => {
        const sentAt = localStorage.getItem('sbc_otp_sent_at');
        if (sentAt) {
            const timePassed = Math.floor((Date.now() - Number(sentAt)) / 1000);
            if (timePassed < 60) {
                return 60 - timePassed;
            }
        }
        localStorage.setItem('sbc_otp_sent_at', Date.now().toString());
        return 60;
    };

    useEffect(() => {
        const initialTimeLeft = getOrInitializeTimer();
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setTimeLeft(initialTimeLeft);

        const interval = setInterval(() => {
            const sentAt = localStorage.getItem('sbc_otp_sent_at');
            if (sentAt) {
                const timePassed = Math.floor((Date.now() - Number(sentAt)) / 1000);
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

        return () => clearInterval(interval);
    }, []);

    const handleResendClick = () => {
        localStorage.setItem('sbc_otp_sent_at', Date.now().toString());
        setTimeLeft(60);
        onResend();
    };

    useEffect(() => {
        setTimeout(() => {
            if (inputRefs.current[0]) inputRefs.current[0].focus();
        }, 100);
    }, []);

    const handleChange = (element, index) => {
        const val = element.value;
        if (isNaN(val)) return false;

        const newOtp = [...otp];
        newOtp[index] = val.slice(-1);
        setOtp(newOtp);

        if (val !== '' && index < 5) {
            inputRefs.current[index + 1].focus();
        }
    };

    const handlePaste = (e) => {
        e.preventDefault();
        const data = e.clipboardData.getData('text').trim();
        const digits = data.replace(/\D/g, '').split('');
        
        if (digits.length === 0) return;

        const newOtp = [...otp];
        digits.forEach((digit, index) => {
            if (index < 6) {
                newOtp[index] = digit;
            }
        });
        setOtp(newOtp);

        const lastIndex = Math.min(digits.length - 1, 5);
        if (inputRefs.current[lastIndex]) {
            inputRefs.current[lastIndex].focus();
        }
    };

    const handleKeyDown = (e, index) => {
        if (e.key === 'Backspace' && !otp[index] && index > 0) {
            inputRefs.current[index - 1].focus();
        }
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        const otpValue = otp.join('');
        if (otpValue.length === 6) {
            onVerify(otpValue);
        }
    };

    const isComplete = otp.join('').length === 6;

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
            <motion.div
                initial={{ opacity: 0, scale: 0.95, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 20 }}
                className="bg-white dark:bg-zinc-900 rounded-3xl shadow-xl w-full max-w-md overflow-hidden relative border border-gray-100 dark:border-zinc-800"
            >
                <div className="flex flex-col items-center justify-center p-6 text-center h-full min-h-[500px]">
                    <button 
                        onClick={onCancel}
                        className="absolute top-6 right-6 p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 transition-colors z-50"
                    >
                        <X className="w-5 h-5" />
                    </button>

                    <div className="w-16 h-16 bg-blue-50 dark:bg-blue-900/20 rounded-2xl flex items-center justify-center mb-6">
                        <Mail className="w-8 h-8 text-[#2e3d8e] dark:text-blue-400" />
                    </div>

                    <h2 className="text-[24px] font-black text-gray-900 dark:text-white mb-2">2FA Verification</h2>
                    <p className="text-[14px] text-gray-500 dark:text-zinc-400 font-medium leading-relaxed mb-1 px-4">
                        A verification code has been sent to your email.
                    </p>
                    <p className="text-[15px] font-bold text-[#2e3d8e] dark:text-blue-400 mb-8 break-all px-4">
                        {email}
                    </p>

                    <form onSubmit={handleSubmit} className="w-full max-w-[300px]">
                        <div className="flex justify-between gap-2 mb-8">
                            {otp.map((data, index) => (
                                <input
                                    key={index}
                                    type="text"
                                    maxLength="1"
                                    ref={(el) => (inputRefs.current[index] = el)}
                                    value={data}
                                    onChange={(e) => handleChange(e.target, index)}
                                    onKeyDown={(e) => handleKeyDown(e, index)}
                                    onPaste={handlePaste}
                                    className="w-10 h-12 text-center text-xl font-bold bg-gray-50 dark:bg-zinc-800 border-2 border-gray-100 dark:border-zinc-800 focus:border-[#2e3d8e] dark:focus:border-blue-500 focus:bg-white dark:focus:bg-zinc-800 rounded-xl outline-none transition-all dark:text-white"
                                />
                            ))}
                        </div>

                        {error && (
                            <p className="text-red-500 text-xs font-bold mb-6">
                                {error}
                            </p>
                        )}

                        <button
                            type="submit"
                            disabled={!isComplete || isLoading}
                            className="w-full bg-[var(--sbc-primary-600)] dark:bg-[var(--sbc-primary-600)] hover:bg-[var(--sbc-primary-700)] dark:hover:bg-[var(--sbc-primary-700)] disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-full py-3.5 font-bold text-[15px] shadow-lg shadow-[#2e3d8e]/20 dark:shadow-blue-900/40 transition-all flex items-center justify-center gap-2 group mb-5"
                        >
                            Verify
                            <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                        </button>

                        <div className="text-[13px] font-bold text-gray-500 dark:text-zinc-400 flex items-center justify-center gap-1.5 mt-2">
                            <span>Didn't receive the email?</span>
                            {timeLeft > 0 ? (
                                <span className="text-[#2e3d8e] dark:text-blue-400 font-bold">
                                    Resend in {timeLeft}s
                                </span>
                            ) : (
                                <button
                                    type="button"
                                    onClick={handleResendClick}
                                    className="text-[#2e3d8e] dark:text-blue-400 hover:text-blue-500 transition-colors font-bold hover:underline"
                                >
                                    Resend Code
                                </button>
                            )}
                        </div>
                    </form>
                </div>
            </motion.div>
        </div>
    );
};

export default TwoFactorModal;
