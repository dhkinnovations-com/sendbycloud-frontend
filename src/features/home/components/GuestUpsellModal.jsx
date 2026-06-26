import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';

const GuestUpsellModal = ({ isOpen, days, onClose }) => {
    const navigate = useNavigate();
    const displayDays = days || '7';

    return (
        <AnimatePresence>
            {isOpen && (
                <>
                    {/* Mobile Backdrop */}
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={onClose}
                        className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[25] sm:hidden"
                    />

                    {/* Modal Container */}
                    <motion.div
                        initial={{ opacity: 0, x: -20, scale: 0.95 }}
                        animate={{ opacity: 1, x: 0, scale: 1 }}
                        exit={{ opacity: 0, x: -20, scale: 0.95 }}
                        transition={{ type: 'spring', bounce: 0.15, duration: 0.5 }}
                        className="fixed sm:absolute bottom-0 sm:bottom-auto sm:top-0 left-0 w-full sm:w-[320px] sm:left-full sm:ml-4 z-[30] pointer-events-auto"
                    >
                        <div className="bg-[#1c1d21] rounded-t-[24px] sm:rounded-[24px] p-[20px] sm:p-[24px] shadow-[0_24px_64px_rgba(0,0,0,0.55),0_8px_24px_rgba(0,0,0,0.35)] w-full border border-white/5 relative">
                            {/* Close button */}
                            <button
                                onClick={onClose}
                                className="absolute top-[18px] right-[18px] w-[36px] h-[36px] rounded-full bg-[#2a2b31] hover:bg-[#35363d] flex items-center justify-center text-[#9a9ba8] hover:text-white transition-colors"
                            >
                                <svg viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="w-[14px] h-[14px]">
                                    <line x1="1" y1="1" x2="13" y2="13" />
                                    <line x1="13" y1="1" x2="1" y2="13" />
                                </svg>
                            </button>

                            {/* Header */}
                            <div className="pr-[28px] mb-[8px]">
                                <h1 className="text-[20px] font-extrabold text-white tracking-[-0.5px] leading-[1.15] font-sans">
                                    Unlock {displayDays}-day delivery
                                </h1>
                                <p className="mt-[6px] text-[13px] font-normal text-[#9a9ba8] leading-[1.5] sm:max-w-[95%] font-sans">
                                    Keep your delivery links active for {displayDays} days with a free account.
                                </p>
                            </div>

                            {/* Divider */}
                            <div className="h-[1px] bg-white/[0.07] my-[16px]" />

                            {/* Storage section */}
                            <div className="mb-[12px] font-sans">
                                <span className="text-[12px] font-normal text-[#9a9ba8] block mb-[2px]">Get</span>
                                <div className="flex items-baseline gap-[6px]">
                                    <span className="text-[36px] sm:text-[40px] font-extrabold text-white tracking-[-1px] sm:tracking-[-1.5px] leading-none">30 GB</span>
                                    <span className="text-[12px] font-normal text-[#9a9ba8] pb-[4px]">storage</span>
                                </div>
                                <p className="text-[13px] sm:text-[14px] font-normal text-[#9a9ba8] leading-[1.5] mt-[8px]">
                                    One place to upload, store, and share your files <span className="text-[#2f7bff]">securely</span>.
                                </p>
                            </div>

                            {/* CTA */}
                            <button
                                onClick={() => { onClose(); navigate('/signup'); }}
                                className="w-full mt-[16px] py-[12px] px-[20px] bg-[#2f7bff] hover:bg-[#1a6bf0] active:translate-y-0 hover:-translate-y-[1px] text-white font-sans text-[14px] font-semibold tracking-[-0.1px] text-center rounded-[12px] transition-all shadow-[0_4px_18px_rgba(47,123,255,0.28)] hover:shadow-[0_6px_24px_rgba(47,123,255,0.38)]"
                            >
                                Create Free Account
                            </button>

                            {/* Footer */}
                            <div className="mt-[16px] flex flex-col items-center gap-[10px] font-sans">
                                <span className="flex items-center gap-[6px] text-[12px] font-normal text-[#6b6c78]">
                                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className="w-[16px] h-[16px] opacity-70">
                                        <rect x="1" y="4" width="22" height="16" rx="3" ry="3" />
                                        <line x1="1" y1="10" x2="23" y2="10" />
                                    </svg>
                                    No card required
                                </span>
                                <p className="text-[13.5px] font-normal text-[#9a9ba8]">
                                    Already have an account?{' '}
                                    <button onClick={() => { onClose(); navigate('/login'); }} className="text-[#2f7bff] hover:underline font-medium">Log in</button>
                                </p>
                            </div>
                        </div>
                    </motion.div>
                </>
            )}
        </AnimatePresence>
    );
};

export default GuestUpsellModal;
