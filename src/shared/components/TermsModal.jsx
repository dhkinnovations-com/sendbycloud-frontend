/* eslint-disable */
import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Link } from 'react-router-dom';

const TermsModal = () => {
    const [isOpen, setIsOpen] = useState(false);

    useEffect(() => {
        const hasAgreed = localStorage.getItem('sbc_agreed_to_terms');
        if (!hasAgreed) {
            // Add a small delay so it doesn't jarringly appear before paint
            const timer = setTimeout(() => {
                setIsOpen(true);
            }, 500);
            return () => clearTimeout(timer);
        }
    }, []);

    const handleAgree = () => {
        localStorage.setItem('sbc_agreed_to_terms', 'true');
        setIsOpen(false);
    };

    return (
        <AnimatePresence>
            {isOpen && (
                <div className="fixed inset-0 z-[999] flex items-center justify-center p-4">
                    {/* Backdrop */}
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="absolute inset-0 bg-[#f0f4f9]/80 dark:bg-zinc-950/80 backdrop-blur-sm"
                    />

                    {/* Modal Content */}
                    <motion.div
                        initial={{ opacity: 0, scale: 0.95, y: 20 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.95, y: 10 }}
                        transition={{ type: "spring", duration: 0.6, bounce: 0.3 }}
                        className="relative w-full max-w-[400px] bg-white dark:bg-zinc-900 rounded-[32px] shadow-[0_20px_50px_rgba(0,0,0,0.1)] dark:shadow-[0_20px_50px_rgba(0,0,0,0.3)] p-8 sm:p-10 border border-gray-100 dark:border-zinc-800 flex flex-col items-start"
                    >
                        {/* Logo Circle */}
                        <div className="w-14 h-14 bg-black dark:bg-white rounded-full flex items-center justify-center mb-8 shadow-lg shadow-black/10 dark:shadow-white/10 shrink-0">
                            <span className="text-white dark:text-black font-black text-xl tracking-tighter">SBC</span>
                        </div>

                        <h2 className="text-[36px] font-medium leading-[1.1] text-gray-900 dark:text-white mb-6 tracking-tight">
                            You're <span className="font-black">almost</span><br />there
                        </h2>

                        <p className="text-[16px] text-gray-500 dark:text-zinc-400 mb-10 leading-relaxed font-medium">
                            To continue, please agree to our <Link to="/terms" onClick={() => setIsOpen(false)} className="text-gray-900 dark:text-white underline underline-offset-4 decoration-2 decoration-gray-200 dark:decoration-zinc-700 hover:decoration-[#2e3d8e] dark:hover:decoration-blue-500 transition-colors">Terms of Service</Link>, and acknowledge our <Link to="/privacy" onClick={() => setIsOpen(false)} className="text-gray-900 dark:text-white underline underline-offset-4 decoration-2 decoration-gray-200 dark:decoration-zinc-700 hover:decoration-[#2e3d8e] dark:hover:decoration-blue-500 transition-colors">Privacy Policy</Link>.
                        </p>

                        <button
                            onClick={handleAgree}
                            className="w-full bg-[var(--sbc-primary-600)] hover:bg-[var(--sbc-primary-700)] text-white rounded-[16px] py-4.5 text-[16px] font-bold transition-all active:scale-[0.98] shadow-xl shadow-blue-500/20"
                        >
                            I agree
                        </button>
                    </motion.div>
                </div>
            )}
        </AnimatePresence>
    );
};

export default TermsModal;
