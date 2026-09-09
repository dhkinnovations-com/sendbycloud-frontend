/* eslint-disable */
import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

const getOSInfo = () => {
    if (typeof window === 'undefined') return { os: 'Unknown', ext: '', link: '/downloads', buttonLabel: 'Download App', details: '' };
    const userAgent = window.navigator.userAgent.toLowerCase();
    if (userAgent.includes('mac')) return { os: 'macOS', ext: '.dmg', label: 'Download .dmg', buttonLabel: 'Download', link: 'https://cdn.sendbycloud.com/Desktop-App/SendByCloud-1.3.3.dmg', details: 'Universal • 42 MB' };
    if (userAgent.includes('win')) return { os: 'Windows', ext: '.exe', label: 'Download .exe', buttonLabel: 'Download', link: '/downloads?os=win', details: '64-bit • 38 MB' };
    if (userAgent.includes('linux')) return { os: 'Linux', ext: '.deb', label: 'Download .deb', buttonLabel: 'Download for Linux', link: '/downloads?os=linux', details: '64-bit • 45 MB' };
    return { os: 'Unknown', ext: '', label: 'Download App', buttonLabel: 'Download App', link: '/downloads', details: '' };
};

const DesktopAppPromoModal = ({ isOpen, onClose }) => {
    const [isMobile, setIsMobile] = useState(window.innerWidth < 640);
    const [osInfo, setOsInfo] = useState({ os: 'Unknown', ext: '', label: 'Download App', buttonLabel: 'Download App', link: '/downloads', details: '' });

    useEffect(() => {
        setOsInfo(getOSInfo());
        const handleResize = () => setIsMobile(window.innerWidth < 640);
        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }, []);

    return (
        <AnimatePresence>
            {isOpen && (
                <>
                    <motion.div
                        initial={isMobile ? { y: '100%' } : { x: '-100%', opacity: 0, y: '-50%' }}
                        animate={isMobile ? { y: 0 } : { x: 0, opacity: 1, y: '-50%' }}
                        exit={isMobile ? { y: '100%' } : { x: '-100%', opacity: 0, y: '-50%' }}
                        transition={{ type: 'tween', ease: 'easeOut', duration: 0.4 }}
                        className="fixed sm:absolute bottom-0 sm:bottom-auto sm:top-1/2 left-0 right-0 sm:left-full sm:right-auto w-full sm:w-[310px] z-[60] sm:z-[-1] pointer-events-auto"
                    >
                        <div className="bg-white dark:bg-[#15171e] rounded-t-[24px] rounded-b-none sm:rounded-r-[28px] sm:rounded-l-none py-[23px] px-[24px] shadow-[0_24px_64px_rgba(0,0,0,0.15)] dark:shadow-[0_24px_64px_rgba(0,0,0,0.55),0_8px_24px_rgba(0,0,0,0.35)] w-full border border-black/5 sm:border-l-0 dark:border-white/5 relative flex flex-col items-center text-center">
                            <button
                                onClick={onClose}
                                className="absolute top-[12px] right-[12px] w-[30px] h-[30px] rounded-full bg-gray-100 hover:bg-gray-200 dark:bg-white/5 dark:hover:bg-white/10 flex items-center justify-center text-gray-500 hover:text-gray-900 dark:text-white/50 dark:hover:text-white transition-colors"
                            >
                                <svg viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="w-[12px] h-[12px]">
                                    <line x1="1" y1="1" x2="13" y2="13" />
                                    <line x1="13" y1="1" x2="1" y2="13" />
                                </svg>
                            </button>

                            {/* OS Icon */}
                            <div className="flex items-center justify-center mb-3 mt-1">
                                {osInfo.os === 'macOS' ? (
                                    <svg className="w-[56px] h-[56px] text-black dark:text-white fill-current" viewBox="0 0 384 512">
                                        <path d="M318.7 268.7c-.2-36.7 16.4-64.4 50-84.8-18.8-26.9-47.2-41.7-84.7-44.6-35.5-2.8-74.3 20.7-88.5 20.7-15 0-49.4-19.7-76.4-19.7C63.3 141.2 4 184.8 4 273.5q0 39.3 14.4 81.2c12.8 36.7 59 126.7 107.2 125.2 25.2-.6 43-17.9 75.8-17.9 31.8 0 48.3 17.9 76.4 17.9 48.6-.7 90.4-82.5 102.6-119.3-65.2-30.7-61.7-90-61.7-91.9zm-56.6-164.2c27.3-32.4 24.8-61.9 24-72.5-24.1 1.4-52 16.4-67.9 34.9-17.5 19.8-27.8 44.3-25.6 71.9 26.1 2 49.9-11.4 69.5-34.3z" />
                                    </svg>
                                ) : osInfo.os === 'Windows' ? (
                                    <svg className="w-[56px] h-[56px] text-black dark:text-white fill-current" viewBox="0 0 448 512">
                                        <path d="M0 93.7l183.6-25.3v177.4H0V93.7zm0 324.6l183.6 25.3V268.4H0v149.9zm203.8 28L448 480V268.4H203.8v177.9zm0-380.6v180.1H448V32L203.8 65.7z" />
                                    </svg>
                                ) : (
                                    <svg className="w-[56px] h-[56px] text-black dark:text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 14.899A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 2.5 8.242M12 12v9m0 0l-4-4m4 4l4-4" />
                                    </svg>
                                )}
                            </div>

                            {/* Text */}
                            <h1 className="text-[19px] font-bold text-gray-900 dark:text-white tracking-[-0.5px] leading-[1.2] mb-[6px] font-sans w-full max-w-[280px]">
                                Get Faster Downloads<br />with the Desktop App
                            </h1>
                            <p className="text-[13px] font-medium text-gray-500 dark:text-white/60 leading-[1.4] mb-4 font-sans w-full max-w-[240px]">
                                A quicker, more reliable<br />download experience.
                            </p>

                            {/* Button */}
                            <a
                                href={osInfo.link}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="w-full bg-gradient-to-r from-[#1a73e8] to-[#0b48a3] hover:from-[#1557b0] hover:to-[#08357a] dark:from-[#3b82f6] dark:to-[#1d4ed8] dark:hover:from-[#2563eb] dark:hover:to-[#1e40af] active:scale-[0.98] transition-all rounded-[16px] flex items-center justify-center p-[12px] shadow-[0_8px_20px_rgba(29,78,216,0.25)]"
                            >
                                <span className="text-white font-bold text-[15px]">{osInfo.buttonLabel}</span>
                            </a>
                        </div>
                    </motion.div>
                </>
            )}
        </AnimatePresence>
    );
};

export default DesktopAppPromoModal;
