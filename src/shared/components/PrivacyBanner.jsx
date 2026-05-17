import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

const PrivacyBanner = () => {
    const [isVisible, setIsVisible] = useState(false);

    useEffect(() => {
        const consent = localStorage.getItem('sbc_cookie_consent');
        if (!consent) {
            const timer = setTimeout(() => {
                setIsVisible(true);
            }, 1000);
            return () => clearTimeout(timer);
        }
    }, []);

    const handleAccept = () => {
        localStorage.setItem('sbc_cookie_consent', 'accepted');
        setIsVisible(false);
    };

    const handleReject = () => {
        localStorage.setItem('sbc_cookie_consent', 'rejected');
        setIsVisible(false);
    };

    return (
        <AnimatePresence>
            {isVisible && (
                <motion.div
                    initial={{ y: 100, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    exit={{ y: 100, opacity: 0 }}
                    transition={{ type: "spring", damping: 25, stiffness: 200 }}
                    className="fixed bottom-0 left-0 right-0 z-[1000] p-4 sm:p-6 flex justify-center pointer-events-none"
                >
                    <div className="bg-white dark:bg-zinc-900 w-full max-w-[1200px] rounded-[24px] shadow-[0_10px_40px_rgba(0,0,0,0.1)] dark:shadow-[0_10px_40px_rgba(0,0,0,0.5)] p-6 sm:p-8 grid grid-cols-1 md:grid-cols-[1.4fr_1fr_200px] gap-6 md:gap-8 pointer-events-auto border border-gray-100 dark:border-zinc-800">
                        
                        {/* Left Column */}
                        <div className="flex flex-col">
                            <h3 className="text-[15px] font-bold text-gray-900 dark:text-white mb-3">
                                We Care About Your Privacy
                            </h3>
                            <p className="text-[12px] text-gray-700 dark:text-zinc-300 leading-[1.6]">
                                We and our <span className="font-semibold">697</span> partners store and access personal data, like browsing data or unique identifiers, on your device. Selecting I Accept enables tracking technologies to support the purposes shown under we and our partners process data to provide. Selecting Reject All or withdrawing your consent will disable them. If trackers are disabled, some content and ads you see may not be as relevant to you. You can resurface this menu to change your choices or withdraw consent at any time by clicking the Manage Preferences link on the bottom of the webpage (or the floating icon on the bottom-left of the webpage, if applicable). Your choices will have effect within our Website. For more details, refer to our Privacy Policy.
                            </p>
                        </div>

                        {/* Middle Column */}
                        <div className="flex flex-col">
                            <h3 className="text-[15px] font-bold text-gray-900 dark:text-white mb-3">
                                We and our partners process data to provide:
                            </h3>
                            <p className="text-[12px] text-gray-700 dark:text-zinc-300 leading-[1.6] mb-3">
                                Use precise geolocation data. Actively scan device characteristics for identification. Store and/or access information on a device. Personalised advertising and content, advertising and content measurement, audience research and services development.
                            </p>
                            <button className="text-[12px] text-[#3b82f6] hover:text-[#2563eb] font-semibold hover:underline text-left mt-auto inline-block w-fit">
                                List of Partners (vendors)
                            </button>
                        </div>

                        {/* Right Column (Buttons) */}
                        <div className="flex flex-col gap-3 justify-center">
                            <button 
                                onClick={handleAccept}
                                className="w-full bg-[#3b82f6] hover:bg-[#2563eb] text-white rounded-[12px] py-2.5 px-4 text-[13px] font-bold transition-all active:scale-[0.98]"
                            >
                                I Accept
                            </button>
                            <button 
                                onClick={handleReject}
                                className="w-full bg-[#3b82f6] hover:bg-[#2563eb] text-white rounded-[12px] py-2.5 px-4 text-[13px] font-bold transition-all active:scale-[0.98]"
                            >
                                Reject All
                            </button>
                            <button 
                                onClick={() => {}}
                                className="w-full bg-white dark:bg-zinc-900 text-gray-900 dark:text-white border border-gray-300 dark:border-zinc-700 hover:bg-gray-50 dark:hover:bg-zinc-800 rounded-[12px] py-2.5 px-4 text-[13px] font-bold transition-all active:scale-[0.98]"
                            >
                                Show Purposes
                            </button>
                        </div>

                    </div>
                </motion.div>
            )}
        </AnimatePresence>
    );
};

export default PrivacyBanner;
