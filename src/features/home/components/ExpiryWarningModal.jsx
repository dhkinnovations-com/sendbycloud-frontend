/* eslint-disable */
import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Clock } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const ExpiryWarningModal = ({ isOpen, onClose }) => {
    const navigate = useNavigate();

    return (
        <AnimatePresence>
            {isOpen && (
                <div className="fixed inset-0 z-[999] flex items-center justify-center p-4">
                    {/* Backdrop Overlay */}
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={onClose}
                        className="absolute inset-0 bg-slate-950/60 backdrop-blur-sm pointer-events-auto"
                    />

                    {/* Modal Content Card */}
                    <motion.div
                        initial={{ opacity: 0, scale: 0.95, y: 20 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.95, y: 20 }}
                        transition={{ type: 'spring', duration: 0.5, bounce: 0.15 }}
                        className="relative w-full max-w-[700px] md:h-[460px] bg-white dark:bg-[#12141a] rounded-[28px] overflow-hidden shadow-2xl flex flex-col md:flex-row pointer-events-auto border border-gray-100 dark:border-white/5 z-10"
                    >
                        {/* Close button for all screens */}
                        <button
                            onClick={onClose}
                            className="absolute top-5 right-5 p-2 rounded-full hover:bg-gray-100 dark:hover:bg-zinc-800/80 text-gray-400 hover:text-gray-600 dark:hover:text-zinc-200 transition-colors z-50 cursor-pointer"
                            aria-label="Close"
                        >
                            <X className="w-[18px] h-[18px]" strokeWidth={2.5} />
                        </button>

                        {/* Left Column: Minimalist WeTransfer-Style Graphic (Hidden on mobile) */}
                        <div className="hidden md:flex flex-col items-center justify-center w-[300px] bg-[#a8f5d0] dark:bg-[#0b3323]/50 p-8 shrink-0 relative overflow-hidden">
                            {/* Ambient background glows */}
                            <div className="absolute w-44 h-44 rounded-full bg-emerald-400/20 blur-2xl top-[-20px] left-[-20px]" />
                            <div className="absolute w-36 h-36 rounded-full bg-teal-400/20 blur-xl bottom-[-10px] right-[-10px]" />

                            {/* Floating Expiry Pill Stack */}
                            <div className="flex flex-col items-center justify-center gap-2.5 select-none rotate-[-6deg] scale-[1.08] z-10 w-full">
                                <div className="bg-[#c8f9df] dark:bg-emerald-950/60 text-[#0f5b3a] dark:text-emerald-300 font-extrabold px-5 py-1.5 rounded-full shadow-[0_2px_8px_rgba(0,0,0,0.03)] border border-[#a2ecd0]/40 text-[11px] uppercase tracking-wider">
                                    3 days
                                </div>
                                <div className="bg-[#a3f2cc] dark:bg-emerald-900/60 text-[#0d5032] dark:text-emerald-200 font-extrabold px-5 py-1.5 rounded-full shadow-[0_2px_8px_rgba(0,0,0,0.03)] border border-[#8fe6bf]/40 text-[11px] uppercase tracking-wider translate-x-2">
                                    7 days
                                </div>
                                <div className="bg-[#4edaa1] dark:bg-emerald-600/80 text-white font-extrabold px-5 py-1.5 rounded-full shadow-[0_4px_12px_rgba(16,185,129,0.15)] text-[11px] uppercase tracking-wider -translate-x-1">
                                    30 days
                                </div>
                                <div className="bg-[#10b981] dark:bg-emerald-500 text-white font-extrabold px-5 py-1.5 rounded-full shadow-[0_4px_12px_rgba(16,185,129,0.2)] text-[11px] uppercase tracking-wider translate-x-3">
                                    60 days
                                </div>
                                <div className="bg-white dark:bg-zinc-900 border border-gray-100/80 dark:border-zinc-800 flex items-center gap-2 px-3.5 py-2 rounded-2xl shadow-[0_10px_25px_-5px_rgba(0,0,0,0.08)] -translate-x-2.5">
                                    <Clock className="w-3.5 h-3.5 text-gray-400" />
                                    <span className="text-[11px] font-bold text-gray-500 dark:text-zinc-400">Expiry Date</span>
                                    <span className="bg-black dark:bg-zinc-850 text-white text-[9px] font-black px-2 py-0.5 rounded-md leading-none">1 year</span>
                                </div>
                                <div className="bg-[#064e3b] text-white font-extrabold px-5 py-1.5 rounded-full shadow-[0_4px_12px_rgba(4,78,59,0.2)] text-[11px] uppercase tracking-wider translate-x-1.5">
                                    Keep forever
                                </div>
                            </div>
                        </div>

                        {/* Right Column: Content & Upsell details */}
                        <div className="flex-1 p-8 sm:p-10 md:p-12 flex flex-col justify-between">
                            {/* Empty spacing for top alignment */}
                            <div className="hidden md:block h-2" />

                            <div className="flex flex-col">
                                <h3 className="text-[24px] sm:text-[28px] font-black text-gray-900 dark:text-white tracking-tight leading-tight mb-4 font-sans">
                                    Keep your files online longer
                                </h3>

                                <p className="text-[13px] sm:text-[14px] text-gray-600 dark:text-zinc-300 font-medium leading-relaxed mb-4">
                                    Guest transfers expire quickly. Sign up for a free SendByCloud account to keep your files online for <strong>up to 7 days</strong>!
                                </p>

                                <p className="text-[12px] sm:text-[13px] text-gray-400 dark:text-zinc-500 font-semibold leading-relaxed">
                                    Want to keep using free guest transfers? You can still send your files with <strong>1-day</strong> or <strong>2-day</strong> expiry—totally free!
                                </p>
                            </div>

                            <div className="flex flex-col gap-3 w-full mt-8 md:mt-0">
                                <button
                                    onClick={() => {
                                        onClose();
                                        navigate('/login');
                                    }}
                                    className="w-full bg-[#7c3aed] hover:bg-[#6d28d9] text-white font-bold text-[13px] sm:text-[14px] rounded-full py-3.5 shadow-lg shadow-violet-500/20 dark:shadow-violet-900/25 transition-all text-center cursor-pointer"
                                >
                                    Sign In / Sign Up
                                </button>
                                <button
                                    onClick={onClose}
                                    className="w-full bg-white dark:bg-[#161822] border border-gray-200 dark:border-zinc-800 hover:bg-gray-50 dark:hover:bg-zinc-800/50 text-gray-600 dark:text-zinc-400 font-bold text-[13px] sm:text-[14px] rounded-full py-3.5 transition-all text-center cursor-pointer"
                                >
                                    Back to Free Options
                                </button>
                            </div>
                        </div>
                    </motion.div>
                </div>
            )}
        </AnimatePresence>
    );
};

export default ExpiryWarningModal;
