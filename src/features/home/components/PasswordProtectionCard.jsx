import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Lock, Unlock, Loader2, AlertCircle, DownloadCloud, Eye, EyeOff } from 'lucide-react';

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
            className="flex flex-col items-center justify-center h-full bg-white dark:bg-zinc-900 rounded-[inherit] p-8 text-center shadow-xl border border-gray-100 dark:border-zinc-800"
        >
            <div className="relative mb-6">
                <div className="w-24 h-24 rounded-full bg-blue-50 dark:bg-blue-900/20 flex items-center justify-center mb-4">
                    <DownloadCloud className="w-12 h-12 text-[#2e3d8e] dark:text-blue-400" />
                </div>
            </div>

            <h2 className="text-2xl font-black text-gray-900 dark:text-white mb-2 tracking-tight">Your download is ready</h2>
            {expireDate && (
                <p className="text-zinc-500 text-sm font-medium mb-8">
                    It will expire on {new Date(expireDate).toLocaleString()}
                </p>
            )}

            <div className="w-full max-w-[320px] space-y-6">
                <div className="flex flex-col items-center gap-3">
                    <div className="w-12 h-12 rounded-2xl bg-gray-50 dark:bg-zinc-800 flex items-center justify-center border border-gray-100 dark:border-zinc-700">
                        <Lock className="w-6 h-6 text-gray-400" />
                    </div>
                    <p className="text-gray-700 dark:text-zinc-300 font-bold text-base">Please fill in the password below</p>
                </div>

                <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="relative group">
                        <input
                            type={showPassword ? "text" : "password"}
                            name="transfer-unlock-password"
                            autoComplete="new-password"
                            placeholder="Password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            className="w-full h-14 px-6 bg-gray-50 dark:bg-zinc-800 border-2 border-transparent focus:border-[#2e3d8e] dark:focus:border-blue-500 rounded-2xl text-[15px] font-bold outline-none transition-all placeholder:text-gray-400 dark:placeholder:text-zinc-500 text-gray-900 dark:text-white pr-14"
                        />
                        {password && (
                            <button
                                type="button"
                                onClick={() => setShowPassword(!showPassword)}
                                className="absolute right-4 top-1/2 -translate-y-1/2 p-2 text-gray-400 hover:text-gray-600 dark:hover:text-zinc-300 transition-colors"
                            >
                                {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                            </button>
                        )}
                    </div>

                    {error && (
                        <motion.div 
                            initial={{ opacity: 0, y: -10 }}
                            animate={{ opacity: 1, y: 0 }}
                            className="flex items-center gap-2 text-red-500 text-sm font-bold justify-center"
                        >
                            <AlertCircle className="w-4 h-4" />
                            <span>{error}</span>
                        </motion.div>
                    )}

                    <button
                        type="submit"
                        disabled={isVerifying || !password.trim()}
                        className="w-full h-14 bg-[#2e3d8e] hover:bg-[#1f295e] dark:bg-[#2e3d8e] dark:hover:bg-[#1f295e] disabled:bg-gray-200 dark:disabled:bg-zinc-800 disabled:cursor-not-allowed text-white rounded-full font-black text-[15px] transition-all shadow-lg shadow-[#2e3d8e]/20 hover:shadow-xl hover:-translate-y-0.5 flex items-center justify-center gap-2 active:scale-95"
                    >
                        {isVerifying ? (
                            <Loader2 className="w-5 h-5 animate-spin" />
                        ) : (
                            <>
                                <Unlock className="w-5 h-5" />
                                Unlock download
                            </>
                        )}
                    </button>
                </form>
            </div>
        </motion.div>
    );
};

export default PasswordProtectionCard;
