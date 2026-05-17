import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { AlertCircle, Trash2, X } from 'lucide-react';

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
                        initial={{ opacity: 0, scale: 0.95, y: 20 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.95, y: 20 }}
                        transition={{ type: "spring", damping: 25, stiffness: 450 }}
                        className="relative w-full max-w-md bg-white dark:bg-zinc-900 rounded-[28px] shadow-[0_32px_80px_rgba(0,0,0,0.3)] overflow-hidden border border-gray-100 dark:border-zinc-800 z-10"
                    >
                        {/* Close Button */}
                        <button
                            onClick={onClose}
                            className="absolute top-4 right-4 p-2 text-gray-400 hover:text-gray-900 dark:hover:text-white transition-colors rounded-full hover:bg-gray-100 dark:hover:bg-zinc-800"
                        >
                            <X className="w-5 h-5" />
                        </button>

                        <div className="p-6 sm:p-8">
                            <div className="flex flex-col items-center text-center gap-4">
                                {/* Icon Container */}
                                <div className={`w-16 h-16 rounded-2xl flex items-center justify-center mb-2 ${
                                    isDanger ? 'bg-red-50 dark:bg-red-500/10' : 'bg-blue-50 dark:bg-blue-500/10'
                                }`}>
                                    <AlertCircle className={`w-8 h-8 ${
                                        isDanger ? 'text-red-500' : 'text-blue-500'
                                    }`} strokeWidth={2.5} />
                                </div>

                                <div className="space-y-2">
                                    <h3 className="text-xl font-black text-gray-900 dark:text-white tracking-tight">
                                        {title}
                                    </h3>
                                    <p className="text-[15px] font-medium text-gray-500 dark:text-zinc-400 leading-relaxed">
                                        {message}
                                    </p>
                                </div>

                                <div className="flex flex-col sm:flex-row items-center gap-3 w-full mt-6">
                                    <button
                                        onClick={onClose}
                                        className="w-full h-12 px-6 rounded-xl bg-gray-50 dark:bg-zinc-800 text-gray-700 dark:text-zinc-300 text-[14px] font-bold hover:bg-gray-100 dark:hover:bg-zinc-700 transition-all active:scale-95"
                                    >
                                        {cancelText}
                                    </button>
                                    <button
                                        onClick={onConfirm}
                                        disabled={isLoading}
                                        className={`w-full h-12 px-6 rounded-xl text-white text-[14px] font-bold shadow-lg transition-all active:scale-95 flex items-center justify-center gap-2 ${
                                            isDanger 
                                                ? 'bg-red-600 hover:bg-red-700 shadow-red-500/20' 
                                                : 'bg-[#2e3d8e] hover:bg-[#1f295e] shadow-blue-500/20'
                                        } disabled:opacity-50 disabled:cursor-not-allowed`}
                                    >
                                        {isLoading ? (
                                            <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                        ) : (
                                            <>
                                                {isDanger && <Trash2 className="w-4 h-4" />}
                                                {confirmText}
                                            </>
                                        )}
                                    </button>
                                </div>
                            </div>
                        </div>

                        {/* Subtle bottom edge */}
                        <div className={`h-1.5 w-full ${isDanger ? 'bg-red-600' : 'bg-[#2e3d8e]'} opacity-20`} />
                    </motion.div>
                </div>
            )}
        </AnimatePresence>
    );
};

export default ConfirmationModal;
