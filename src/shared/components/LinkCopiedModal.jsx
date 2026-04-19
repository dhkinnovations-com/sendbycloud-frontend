import React, { useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Check, Copy, X, Terminal } from 'lucide-react';

const LinkCopiedModal = ({ isOpen, onClose, link }) => {
    useEffect(() => {
        if (isOpen) {
            const timer = setTimeout(onClose, 3000);
            return () => clearTimeout(timer);
        }
    }, [isOpen, onClose]);

    return (
        <AnimatePresence>
            {isOpen && (
                <div className="fixed inset-0 z-[500] flex items-center justify-center p-4">
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={onClose}
                        className="absolute inset-0 bg-black/20 backdrop-blur-[2px]"
                    />
                    
                    <motion.div
                        initial={{ opacity: 0, scale: 0.9, y: 10 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.9, y: 10 }}
                        className="relative bg-white dark:bg-zinc-900 rounded-[32px] shadow-2xl shadow-blue-500/10 border border-gray-100 dark:border-zinc-800 p-8 w-full max-w-sm overflow-hidden"
                    >
                        {/* Decorative background element */}
                        <div className="absolute top-0 right-0 -mr-16 -mt-16 w-32 h-32 bg-[#2b3a8c]/5 dark:bg-blue-500/5 rounded-full blur-3xl pointer-events-none" />
                        
                        <div className="flex flex-col items-center text-center gap-6 relative z-10">
                            <div className="w-20 h-20 rounded-full bg-emerald-50 dark:bg-emerald-500/10 flex items-center justify-center relative">
                                <motion.div
                                    initial={{ scale: 0 }}
                                    animate={{ scale: 1 }}
                                    transition={{ 
                                        type: "spring",
                                        stiffness: 260,
                                        damping: 20,
                                        delay: 0.1 
                                    }}
                                    className="w-12 h-12 rounded-full bg-emerald-500 flex items-center justify-center text-white shadow-lg shadow-emerald-500/30"
                                >
                                    <Check className="w-7 h-7" strokeWidth={3} />
                                </motion.div>
                                
                                {/* Pulse circles */}
                                <motion.div
                                    animate={{ scale: [1, 1.2, 1], opacity: [0.3, 0, 0.3] }}
                                    transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
                                    className="absolute inset-0 rounded-full border-2 border-emerald-500/30"
                                />
                            </div>

                            <div className="space-y-2">
                                <h3 className="text-2xl font-black text-gray-900 dark:text-white tracking-tight">Link Copied!</h3>
                                <p className="text-gray-500 dark:text-zinc-400 font-medium text-[15px]">
                                    The transfer link is now on your clipboard and ready to share.
                                </p>
                            </div>

                            <div className="w-full bg-gray-50 dark:bg-zinc-800/50 rounded-2xl p-4 border border-gray-100 dark:border-zinc-800 flex items-center gap-3">
                                <div className="p-2 bg-white dark:bg-zinc-900 rounded-lg shadow-sm border border-gray-100 dark:border-zinc-800">
                                    <Terminal className="w-4 h-4 text-[#2b3a8c] dark:text-blue-400" />
                                </div>
                                <span className="text-[13px] font-bold text-gray-600 dark:text-zinc-300 truncate text-left flex-1">
                                    {link}
                                </span>
                            </div>

                            <button
                                onClick={onClose}
                                className="w-full py-4 bg-gray-900 dark:bg-white text-white dark:text-gray-900 rounded-2xl font-black text-[15px] hover:scale-[1.02] active:scale-[0.98] transition-all shadow-xl shadow-black/10 dark:shadow-white/10"
                            >
                                Nice!
                            </button>
                        </div>
                    </motion.div>
                </div>
            )}
        </AnimatePresence>
    );
};

export default LinkCopiedModal;
