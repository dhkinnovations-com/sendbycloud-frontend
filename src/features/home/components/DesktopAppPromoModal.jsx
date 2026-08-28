/* eslint-disable */
import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

const DesktopAppPromoModal = ({ isOpen, onClose }) => {
    const [isMobile, setIsMobile] = useState(window.innerWidth < 640);
    
    useEffect(() => {
        const handleResize = () => setIsMobile(window.innerWidth < 640);
        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }, []);

    return (
        <AnimatePresence>
            {isOpen && (
                <>
                    <motion.div
                        initial={isMobile ? { y: '100%' } : { x: '100%', y: '-50%' }}
                        animate={isMobile ? { y: 0 } : { x: 0, y: '-50%' }}
                        exit={isMobile ? { y: '100%' } : { x: '100%', y: '-50%' }}
                        transition={{ type: 'tween', ease: 'easeInOut', duration: 0.4 }}
                        className="fixed sm:absolute bottom-0 sm:bottom-auto sm:top-1/2 left-0 right-0 sm:right-[-310px] sm:left-auto w-full sm:w-[290px] z-[60] sm:z-10 pointer-events-auto"
                    >
                        <div className="bg-white dark:bg-[#1c1d21] rounded-t-[24px] rounded-b-none sm:rounded-[24px] p-[24px] pb-[32px] sm:pb-[24px] shadow-[0_24px_64px_rgba(0,0,0,0.15),0_8px_24px_rgba(0,0,0,0.1)] dark:shadow-[0_24px_64px_rgba(0,0,0,0.55),0_8px_24px_rgba(0,0,0,0.35)] w-full border border-b-0 sm:border border-black/5 dark:border-white/5 relative">
                            <button
                                onClick={onClose}
                                className="absolute top-[18px] right-[18px] w-[36px] h-[36px] rounded-full bg-gray-100 hover:bg-gray-200 dark:bg-[#2a2b31] dark:hover:bg-[#35363d] flex items-center justify-center text-gray-500 hover:text-gray-900 dark:text-[#9a9ba8] dark:hover:text-white transition-colors"
                            >
                                <svg viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="w-[14px] h-[14px]">
                                    <line x1="1" y1="1" x2="13" y2="13" />
                                    <line x1="13" y1="1" x2="1" y2="13" />
                                </svg>
                            </button>

                            <div className="pr-[28px] mb-[8px]">
                                <h1 className="text-[20px] font-extrabold text-gray-900 dark:text-white tracking-[-0.5px] leading-[1.15] font-sans">
                                    Get the Desktop App
                                </h1>
                                <p className="mt-[6px] text-[13px] font-normal text-gray-500 dark:text-[#9a9ba8] leading-[1.5] sm:max-w-[95%] font-sans">
                                    For a better, faster, and more seamless experience, download our desktop application.
                                </p>
                            </div>

                            <div className="h-[1px] bg-black/[0.05] dark:bg-white/[0.07] my-[16px]" />

                            <div className="mb-[12px] font-sans text-center flex justify-center">
                                <div className="w-20 h-20 bg-gray-100 dark:bg-[#2a2b31] rounded-[16px] flex items-center justify-center mb-2">
                                     <svg className="w-10 h-10 text-[#2e3d8e] dark:text-[#7C9EFF]" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                                    </svg>
                                </div>
                            </div>

                            {/* CTA */}
                            <a
                                href="/download"
                                target="_blank"
                                rel="noopener noreferrer"
                                className="w-full mt-[16px] py-[12px] px-[20px] bg-[#2e3d8e] hover:bg-[#1f295e] active:translate-y-0 hover:-translate-y-[1px] text-white font-sans text-[14px] font-semibold tracking-[-0.1px] text-center rounded-[12px] transition-all shadow-[0_4px_18px_rgba(46,61,142,0.28)] hover:shadow-[0_6px_24px_rgba(46,61,142,0.38)] block"
                            >
                                Download Now
                            </a>
                        </div>
                    </motion.div>
                </>
            )}
        </AnimatePresence>
    );
};

export default DesktopAppPromoModal;
