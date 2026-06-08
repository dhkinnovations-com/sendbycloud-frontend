import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Lock, Loader2, AlertCircle, Eye, EyeOff, Calendar, Sparkles, ShieldCheck, CloudDownload } from 'lucide-react';

const PasswordProtectionCard = ({ onVerify, isVerifying, error, expireDate }) => {
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);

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
            className="flex flex-col items-center justify-center h-full bg-white dark:bg-[#18181b] rounded-[inherit] p-6 sm:p-8 text-center max-w-[420px] w-full mx-auto"
        >
            {/* Cloud Icon with Sparkles */}
            <div className="relative mb-6 mt-4">
                <CloudDownload className="w-[72px] h-[72px] text-blue-500" strokeWidth={2} />
                <Sparkles className="w-5 h-5 text-blue-300 absolute -top-1 -left-6" />
                <div className="w-2 h-2 rounded-full border-2 border-blue-300 absolute top-4 -right-5"></div>
                <Sparkles className="w-4 h-4 text-blue-300 absolute bottom-1 -right-6" />
                <div className="w-1.5 h-1.5 rounded-full border border-blue-300 absolute bottom-3 -left-4"></div>
            </div>

            {/* Title */}
            <h2 className="text-[24px] font-bold text-gray-900 dark:text-white mb-3 tracking-tight">Your download is ready</h2>
            
            {/* Expire Date */}
            {expireDate && (
                <div className="flex items-center justify-center gap-2 text-[15px] mb-7">
                    <Calendar className="w-5 h-5 text-gray-500 dark:text-zinc-400" />
                    <span className="text-gray-500 dark:text-zinc-400">Expires <span className="text-blue-500 font-medium">{new Date(expireDate).toLocaleDateString()}</span></span>
                </div>
            )}

            {/* Divider */}
            <div className="w-full h-px bg-gray-100 dark:bg-zinc-800/80 mb-7"></div>

            <div className="w-full space-y-4">
                <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="relative flex items-center">
                        <Lock className="w-5 h-5 text-gray-400 dark:text-zinc-400 absolute left-4" />
                        <input
                            type={showPassword ? "text" : "password"}
                            name="transfer-unlock-password"
                            autoComplete="new-password"
                            placeholder="Password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            className="w-full h-[54px] pl-12 pr-12 bg-transparent border border-gray-200 dark:border-zinc-700/80 focus:border-blue-500 dark:focus:border-blue-500 rounded-xl text-[16px] outline-none transition-all placeholder:text-gray-400 dark:placeholder:text-zinc-500 text-gray-900 dark:text-white"
                        />
                        <button
                            type="button"
                            onClick={() => setShowPassword(!showPassword)}
                            className="absolute right-4 p-1 text-gray-400 hover:text-gray-600 dark:hover:text-zinc-300 transition-colors"
                        >
                            {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                        </button>
                    </div>

                    {error && (
                        <motion.div 
                            initial={{ opacity: 0, y: -10 }}
                            animate={{ opacity: 1, y: 0 }}
                            className="flex items-center gap-2 text-red-500 text-sm font-medium justify-center"
                        >
                            <AlertCircle className="w-4 h-4" />
                            <span>{error}</span>
                        </motion.div>
                    )}

                    <button
                        type="submit"
                        disabled={isVerifying || !password.trim()}
                        className="w-full h-[54px] bg-blue-600 hover:bg-blue-700 disabled:bg-blue-600/50 disabled:cursor-not-allowed text-white rounded-xl font-medium text-[16px] transition-all flex items-center justify-center gap-2 active:scale-[0.98]"
                    >
                        {isVerifying ? (
                            <Loader2 className="w-5 h-5 animate-spin" />
                        ) : (
                            <>
                                <Lock className="w-5 h-5" />
                                Unlock download
                            </>
                        )}
                    </button>
                </form>

                <div className="flex items-center justify-center gap-2 pt-5 pb-2">
                    <ShieldCheck className="w-[18px] h-[18px] text-gray-400 dark:text-zinc-500" strokeWidth={2} />
                    <span className="text-[15px] font-medium text-gray-500 dark:text-zinc-400">Secure & encrypted</span>
                </div>
            </div>
        </motion.div>
    );
};

export default PasswordProtectionCard;
