/* eslint-disable */
import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Lock, Loader2, AlertCircle, Eye, EyeOff, Calendar, ShieldCheck, CloudDownload, X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const PasswordProtectionCard = ({ onVerify, isVerifying, error, expireDate }) => {
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const navigate = useNavigate();

    const handleSubmit = (e) => {
        e.preventDefault();
        if (password.trim()) {
            onVerify(password);
        }
    };

    return (
        <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="flex flex-col h-full w-full bg-white dark:bg-zinc-900 rounded-[inherit] relative overflow-hidden flex-1 font-['Inter',sans-serif]"
        >
            {/* Close Button */}
            <button 
                onClick={() => navigate('/')}
                className="absolute top-[12px] right-[12px] bg-transparent border-none outline-none shadow-none p-0 cursor-pointer text-[#9CA3AF] hover:text-[#374151] dark:hover:text-zinc-300 text-[15px] leading-none z-[99] flex items-center justify-center transition-colors"
                aria-label="Close"
            >
                <X className="w-[15px] h-[15px]" strokeWidth={2.5} />
            </button>

            <div className="flex flex-col items-center px-[18px] pt-[28px] pb-[24px] gap-[12px] flex-1">
                {/* Cloud Icon with Sparkles */}
                <div className="relative flex items-center justify-center mb-[4px]">
                    <CloudDownload className="w-[46px] h-[46px] text-[#2B4ECC] dark:text-blue-400" strokeWidth={1.5} />
                    <span className="absolute -top-[8px] -left-[16px] text-[12px] text-[#BFDBFE] dark:text-blue-300/50">✦</span>
                    <span className="absolute -top-[4px] -right-[12px] text-[12px] text-[#BFDBFE] dark:text-blue-300/50">○</span>
                    <span className="absolute -bottom-[4px] -left-[8px] text-[8px] text-[#BFDBFE] dark:text-blue-300/50">○</span>
                    <span className="absolute -bottom-[8px] -right-[16px] text-[8px] text-[#BFDBFE] dark:text-blue-300/50">✦</span>
                </div>

                <p className="text-[17px] font-[700] text-[#0F172A] dark:text-white tracking-[-0.02em] text-center m-0">
                    Your download is ready
                </p>

                {expireDate && (
                    <p className="text-[11px] text-[#64748B] dark:text-zinc-400 flex items-center justify-center gap-[5px] m-0">
                        <Calendar className="w-[13px] h-[13px]" />
                        Expires <span className="text-[#2B4ECC] dark:text-blue-400 font-[500]">{new Date(expireDate).toLocaleString()}</span>
                    </p>
                )}

                <div className="w-full h-[1px] bg-[#F0F2F7] dark:bg-zinc-800/50 my-[4px]"></div>

                <form onSubmit={handleSubmit} className="w-full space-y-[12px]">
                    <div className="relative flex items-center w-full border-[1.5px] border-[#E2E8F0] dark:border-zinc-700/80 rounded-[11px] px-[12px] py-[10px] gap-[8px] bg-transparent">
                        <Lock className="w-[15px] h-[15px] text-[#9CA3AF] shrink-0" strokeWidth={2.5} />
                        <input
                            type={showPassword ? "text" : "password"}
                            name="transfer-unlock-password"
                            autoComplete="new-password"
                            placeholder="Password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            className="flex-1 bg-transparent text-[12px] text-[#374151] dark:text-white placeholder-[#9CA3AF] dark:placeholder-zinc-500 outline-none"
                        />
                        <button
                            type="button"
                            onClick={() => setShowPassword(!showPassword)}
                            className="text-[#9CA3AF] hover:text-gray-600 dark:hover:text-zinc-300 transition-colors shrink-0 p-0 bg-transparent border-none outline-none cursor-pointer"
                        >
                            {showPassword ? <EyeOff className="w-[15px] h-[15px]" /> : <Eye className="w-[15px] h-[15px]" />}
                        </button>
                    </div>

                    {error && (
                        <motion.div 
                            initial={{ opacity: 0, y: -5 }}
                            animate={{ opacity: 1, y: 0 }}
                            className="flex items-center gap-[6px] text-red-500 text-[11px] font-[500] justify-center mt-[-4px]"
                        >
                            <AlertCircle className="w-[14px] h-[14px]" />
                            <span>{error}</span>
                        </motion.div>
                    )}

                    <button
                        type="submit"
                        disabled={isVerifying || !password.trim()}
                        className="w-full h-[42px] bg-[var(--sbc-primary-600)] hover:bg-[var(--sbc-primary-700)] disabled:opacity-50 text-white border-none outline-none rounded-[999px] font-[700] text-[13px] transition-colors flex items-center justify-center gap-[7px] cursor-pointer"
                    >
                        {isVerifying ? (
                            <Loader2 className="w-[15px] h-[15px] animate-spin" />
                        ) : (
                            <>
                                <Lock className="w-[15px] h-[15px]" strokeWidth={2.5} />
                                Unlock download
                            </>
                        )}
                    </button>
                </form>

                <p className="flex items-center justify-center gap-[5px] text-[11px] text-[#9CA3AF] dark:text-zinc-500 m-0 mt-auto">
                    <ShieldCheck className="w-[14px] h-[14px]" strokeWidth={2} />
                    Secure & encrypted
                </p>
            </div>
        </motion.div>
    );
};

export default PasswordProtectionCard;
