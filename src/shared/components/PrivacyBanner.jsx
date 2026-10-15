/* eslint-disable */
import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ShieldCheck, X } from 'lucide-react';
import { cookieData } from '../../features/info/pages/siteCookiesData';

const PrivacyBanner = () => {
    const [isVisible, setIsVisible] = useState(false);
    const [showPolicy, setShowPolicy] = useState(false);

    // Helper to get cookie
    const getCookie = (name) => {
        const value = `; ${document.cookie}`;
        const parts = value.split(`; ${name}=`);
        if (parts.length === 2) return parts.pop().split(';').shift();
        return null;
    };

    // Helper to set cookie
    const setCookie = (name, value, days) => {
        const date = new Date();
        date.setTime(date.getTime() + (days * 24 * 60 * 60 * 1000));
        document.cookie = `${name}=${value}; expires=${date.toUTCString()}; path=/; SameSite=Lax`;
    };

    useEffect(() => {
        const consent = getCookie('sbc_cookie_consent');
        if (!consent) {
            const timer = setTimeout(() => {
                setIsVisible(true);
            }, 1000);
            return () => clearTimeout(timer);
        }
    }, []);

    const handleAccept = () => {
        setCookie('sbc_cookie_consent', 'accepted', 365);
        setIsVisible(false);
    };

    const handleReject = () => {
        setCookie('sbc_cookie_consent', 'rejected', 14);
        setIsVisible(false);
    };

    return (
        <AnimatePresence>
            {isVisible && (
                <>
                    {/* Full-Screen Backdrop Blur Overlay */}
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.4 }}
                        className="fixed inset-0 z-[999] bg-black/20 dark:bg-black/50 backdrop-blur-[6px] pointer-events-auto"
                    />

                    {/* Floating Banner */}
                    <motion.div
                        initial={{ y: 80, opacity: 0 }}
                        animate={{ y: 0, opacity: 1 }}
                        exit={{ y: 80, opacity: 0 }}
                        transition={{ type: "spring", damping: 28, stiffness: 220 }}
                        className="fixed bottom-0 left-0 right-0 z-[1000] p-4 sm:p-6 md:p-8 flex justify-center pointer-events-none"
                    >
                        <motion.div layout className={`bg-white/95 dark:bg-[#121217]/95 backdrop-blur-xl w-full max-w-[1240px] rounded-[24px] sm:rounded-[32px] shadow-[0_12px_45px_rgba(0,0,0,0.08)] dark:shadow-[0_20px_60px_rgba(0,0,0,0.4)] p-4 sm:p-5 md:p-6 flex flex-col items-center justify-between gap-6 pointer-events-auto border border-gray-150/40 dark:border-white/5`}>

                            {/* Top Section */}
                            <div className={`flex flex-col ${showPolicy ? 'lg:flex-row' : 'lg:flex-row'} items-center justify-between w-full gap-6`}>
                                {/* Left Side: Icon + Text Content */}
                                <div className="flex items-center gap-4 flex-1 w-full lg:w-auto">
                                    {/* Shield Icon Capsule */}
                                    <div className="w-12 h-12 rounded-full bg-white dark:bg-zinc-900 border border-gray-100 dark:border-white/10 shadow-[0_4px_12px_rgba(0,0,0,0.04)] flex items-center justify-center shrink-0">
                                        <ShieldCheck className="w-6 h-6 text-blue-600 dark:text-blue-500" />
                                    </div>

                                    {/* Text Content */}
                                    <div className="flex flex-col gap-0.5 text-left min-w-0">
                                        <h3 className="text-[15px] sm:text-[16px] font-black text-gray-900 dark:text-white tracking-tight leading-tight">
                                            We value your privacy
                                        </h3>
                                        <p className="text-[12px] sm:text-[13px] text-gray-500 dark:text-zinc-400 font-bold leading-relaxed">
                                            We use cookies and similar technologies to enhance your experience, analyse site traffic, and support our services. Learn more in our{' '}
                                            <span onClick={() => setShowPolicy(!showPolicy)} className="text-blue-600 dark:text-blue-400 hover:underline font-extrabold cursor-pointer">
                                                Cookie Policy.
                                            </span>
                                        </p>
                                    </div>
                                </div>

                                {/* Right Side: Action Buttons */}
                                <div className="flex flex-wrap items-center justify-start lg:justify-end gap-3 sm:gap-4 shrink-0 w-full lg:w-auto border-t lg:border-t-0 pt-4 lg:pt-0 border-gray-100 dark:border-white/5">
                                    <button
                                        onClick={handleAccept}
                                        className="px-6 h-11 bg-blue-600 hover:bg-[var(--sbc-primary-700)] dark:bg-[var(--sbc-primary-600)] dark:hover:bg-[var(--sbc-primary-700)] text-white text-[13px] font-bold rounded-xl transition-all shadow-md shadow-blue-500/10 hover:scale-[1.02] active:scale-95"
                                    >
                                        Accept All
                                    </button>
                                    <button
                                        onClick={handleReject}
                                        className="px-6 h-11 border border-blue-500/25 hover:border-blue-500 text-blue-600 dark:text-blue-450 text-[13px] font-bold rounded-xl hover:bg-blue-50/50 dark:hover:bg-blue-950/15 transition-all active:scale-95"
                                    >
                                        Reject All
                                    </button>
                                </div>
                            </div>

                            {/* Expanded Policy Area */}
                            <AnimatePresence>
                                {showPolicy && (
                                    <motion.div
                                        initial={{ opacity: 0, height: 0 }}
                                        animate={{ opacity: 1, height: 'auto' }}
                                        exit={{ opacity: 0, height: 0 }}
                                        className="w-full text-left overflow-hidden"
                                    >
                                        <div className="w-full max-h-[50vh] overflow-y-auto scrollbar-thin scrollbar-thumb-gray-200 dark:scrollbar-thumb-zinc-800 pr-4 mt-2 pb-2 space-y-6 text-[13px] sm:text-[14px]">
                                            <div className="h-px w-full bg-gray-100 dark:bg-white/5 mb-6" />
                                            {cookieData.map((section, index) => (
                                                <section key={index} className="space-y-2 text-gray-600 dark:text-zinc-400">
                                                    <h4 className="text-gray-900 dark:text-white font-bold">{section.title}</h4>
                                                    <div className="space-y-2">
                                                        {section.content.map((p, i) => (
                                                            <p key={i}>{p}</p>
                                                        ))}
                                                    </div>
                                                </section>
                                            ))}
                                        </div>
                                    </motion.div>
                                )}
                            </AnimatePresence>
                        </motion.div>
                    </motion.div>
                </>
            )}
        </AnimatePresence>
    );
};

export default PrivacyBanner;
