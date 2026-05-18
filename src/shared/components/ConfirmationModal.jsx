import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';

const ConfirmationModal = ({ 
    isOpen, 
    onClose, 
    onConfirm, 
    title = "Confirm Action", 
    message = "Are you sure you want to proceed? This action cannot be undone.",
    confirmText = "Delete",
    cancelText = "Cancel",
    isDanger = true,
    isLoading = false
}) => {
    return (
        <AnimatePresence>
            {isOpen && (
                <div className="fixed inset-0 z-[150] flex items-center justify-center p-4 sm:p-6">
                    {/* Backdrop */}
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={onClose}
                        className="absolute inset-0 bg-black/60 dark:bg-black/80 backdrop-blur-sm"
                    />

                    {/* Modal Content */}
                    <motion.div
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.95 }}
                        transition={{ type: "spring", damping: 25, stiffness: 400 }}
                        className="relative w-full max-w-[320px] sm:max-w-[360px] bg-white dark:bg-[#1c1c1e] rounded-[24px] shadow-2xl border border-gray-100 dark:border-white/5 z-10 p-6 sm:p-8"
                    >
                        <div className="flex flex-col items-center text-center gap-6">
                            <div className="space-y-2">
                                <h3 className="text-[18px] sm:text-[20px] font-black text-gray-900 dark:text-white tracking-tight">
                                    {title}
                                </h3>
                                <p className="text-[13px] sm:text-[14px] font-medium text-gray-500 dark:text-gray-400 leading-relaxed">
                                    {message}
                                </p>
                            </div>

                            <div className="flex items-center gap-3 w-full">
                                <button
                                    onClick={onClose}
                                    className="flex-1 h-12 rounded-xl bg-gray-100 dark:bg-[#2c2c2e] text-gray-700 dark:text-white text-[14px] font-bold hover:bg-gray-200 dark:hover:bg-[#3a3a3c] transition-colors active:scale-95"
                                >
                                    {cancelText}
                                </button>
                                <button
                                    onClick={onConfirm}
                                    disabled={isLoading}
                                    className={`flex-1 h-12 rounded-xl text-white text-[14px] font-bold transition-all active:scale-95 flex items-center justify-center gap-2 ${
                                        isDanger 
                                            ? 'bg-[#ff3b30] hover:bg-[#ff453a]' 
                                            : 'bg-[#2e3d8e] hover:bg-[#1f295e]'
                                    } disabled:opacity-50 disabled:cursor-not-allowed`}
                                >
                                    {isLoading ? (
                                        <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                    ) : (
                                        confirmText
                                    )}
                                </button>
                            </div>
                        </div>
                    </motion.div>
                </div>
            )}
        </AnimatePresence>
    );
};

export default ConfirmationModal;
