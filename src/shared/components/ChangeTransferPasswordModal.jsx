import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Lock, X, KeyRound, Loader2 } from 'lucide-react';
import { useChangeTransferPasswordMutation } from '../../features/home/api/homeApi';

const ChangeTransferPasswordModal = ({ isOpen, onClose, transferId }) => {
    const [password, setPassword] = useState('');
    const [changeTransferPassword, { isLoading }] = useChangeTransferPasswordMutation();
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');

    useEffect(() => {
        if (!isOpen) {
            setPassword('');
            setError('');
            setSuccess('');
        }
    }, [isOpen]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setSuccess('');

        if (password.length > 0 && password.length < 6) {
            setError('Password must be at least 6 characters long if provided.');
            return;
        }

        try {
            await changeTransferPassword({ id: transferId, password }).unwrap();
            setSuccess('Password updated successfully!');
            onClose();
        } catch (err) {
            setError(err?.data?.msg || err?.data?.message || 'Failed to update password');
        }
    };

    return (
        <AnimatePresence>
            {isOpen && (
                <div className="fixed inset-0 z-[500] flex items-center justify-center p-4">
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={!isLoading ? onClose : undefined}
                        className="absolute inset-0 bg-black/20 backdrop-blur-[2px]"
                    />
                    
                    <motion.div
                        initial={{ opacity: 0, scale: 0.9, y: 10 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.9, y: 10 }}
                        className="relative bg-white dark:bg-zinc-900 rounded-[32px] shadow-2xl shadow-blue-500/10 border border-gray-100 dark:border-zinc-800 p-8 w-full max-w-sm overflow-hidden"
                    >
                        <div className="absolute top-0 right-0 -mr-16 -mt-16 w-32 h-32 bg-[var(--sbc-primary-600)]/5 dark:bg-blue-500/5 rounded-full blur-3xl pointer-events-none" />
                        
                        <button
                            onClick={onClose}
                            disabled={isLoading}
                            className="absolute top-4 right-4 p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors z-20"
                        >
                            <X className="w-5 h-5" />
                        </button>

                        <div className="flex flex-col items-center text-center gap-6 relative z-10">
                            <div className="w-20 h-20 rounded-full bg-blue-50 dark:bg-blue-500/10 flex items-center justify-center relative">
                                <motion.div
                                    initial={{ scale: 0 }}
                                    animate={{ scale: 1 }}
                                    transition={{ type: "spring", stiffness: 260, damping: 20, delay: 0.1 }}
                                    className="w-12 h-12 rounded-full bg-blue-500 flex items-center justify-center text-white shadow-lg shadow-blue-500/30"
                                >
                                    <KeyRound className="w-6 h-6" />
                                </motion.div>
                            </div>

                            <div className="space-y-2">
                                <h3 className="text-2xl font-black text-gray-900 dark:text-white tracking-tight">Change Password</h3>
                                <p className="text-gray-500 dark:text-zinc-400 font-medium text-[15px]">
                                    Enter a new password for this transfer, or leave it blank to remove password protection (if supported).
                                </p>
                            </div>

                            <form onSubmit={handleSubmit} className="w-full space-y-4">
                                <div className="w-full relative">
                                    <div className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400">
                                        <Lock className="w-4 h-4" />
                                    </div>
                                    <input
                                        type="password"
                                        value={password}
                                        onChange={(e) => setPassword(e.target.value)}
                                        placeholder="New Password"
                                        className="w-full pl-11 pr-4 py-3 bg-gray-50 dark:bg-zinc-800/50 rounded-2xl border border-gray-100 dark:border-zinc-800 text-[14px] font-medium text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all placeholder:font-normal placeholder:text-gray-400"
                                    />
                                </div>

                                {error && (
                                    <p className="text-red-500 text-sm font-medium">{error}</p>
                                )}
                                {success && (
                                    <p className="text-emerald-500 text-sm font-medium">{success}</p>
                                )}

                                <button
                                    type="submit"
                                    disabled={isLoading}
                                    className="w-full py-4 bg-[var(--sbc-primary-600)] dark:bg-blue-500 text-white rounded-2xl font-black text-[15px] hover:bg-[#253275] dark:hover:bg-blue-600 hover:scale-[1.02] active:scale-[0.98] transition-all shadow-xl shadow-blue-500/20 disabled:opacity-50 disabled:pointer-events-none flex items-center justify-center gap-2"
                                >
                                    {isLoading && <Loader2 className="w-4 h-4 animate-spin" />}
                                    {isLoading ? 'Saving...' : 'Save Password'}
                                </button>
                            </form>
                        </div>
                    </motion.div>
                </div>
            )}
        </AnimatePresence>
    );
};

export default ChangeTransferPasswordModal;
