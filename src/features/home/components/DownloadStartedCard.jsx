import React from 'react';
import { motion } from 'framer-motion';
import { ChevronLeft } from 'lucide-react';

const DownloadStartedCard = ({ onBack, onOkay }) => {
    return (
        <div className="flex flex-col items-center justify-between p-8 text-center h-full bg-white dark:bg-[#12141c] rounded-[inherit] relative overflow-hidden">
            {/* Background Glow */}
            <div className="absolute inset-0 bg-blue-500/5 blur-[100px] pointer-events-none" />

            <div className="flex flex-col items-center justify-center flex-1 w-full space-y-8 relative z-10">
                {/* Custom Styled Download Icon */}
                <motion.div 
                    initial={{ y: 20, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    transition={{ type: "spring", damping: 15 }}
                    className="relative"
                >
                    <svg width="140" height="140" viewBox="0 0 160 160" fill="none" xmlns="http://www.w3.org/2000/svg">
                        {/* Tray / Inbox style container */}
                        <motion.path 
                            d="M35 100V120C35 128.837 42.1634 136 51 136H109C117.837 136 125 128.837 125 120V100" 
                            stroke="#3b4fa0" 
                            strokeWidth="7" 
                            strokeLinecap="round" 
                            strokeLinejoin="round" 
                            initial={{ pathLength: 0 }}
                            animate={{ pathLength: 1 }}
                            transition={{ duration: 0.8, ease: "easeOut" }}
                        />
                        <motion.path 
                            d="M35 100H65C65 100 70 112 80 112C90 112 95 100 95 100H125" 
                            stroke="#3b4fa0" 
                            strokeWidth="7" 
                            strokeLinecap="round" 
                            strokeLinejoin="round" 
                            initial={{ pathLength: 0 }}
                            animate={{ pathLength: 1 }}
                            transition={{ duration: 0.8, ease: "easeOut", delay: 0.2 }}
                        />
                        {/* Downward Arrow */}
                        <motion.path 
                            d="M80 25V95M80 95L60 75M80 95L100 75" 
                            stroke="#f97316" 
                            strokeWidth="8" 
                            strokeLinecap="round" 
                            strokeLinejoin="round" 
                            initial={{ y: -40, opacity: 0 }}
                            animate={{ y: 0, opacity: 1 }}
                            transition={{ 
                                type: "spring", 
                                damping: 12, 
                                stiffness: 100,
                                delay: 0.5 
                            }}
                        />
                    </svg>
                </motion.div>

                <div className="space-y-3">
                    <h2 className="text-[26px] sm:text-[28px] font-black text-gray-900 dark:text-gray-100 leading-tight">
                        Your download has started
                    </h2>
                </div>
            </div>

            {/* Action Bar */}
            <div className="w-full flex items-center justify-between gap-4 mt-8 relative z-10">
                <button 
                    onClick={onBack}
                    className="w-14 h-14 rounded-full border border-gray-200 dark:border-white/10 flex items-center justify-center text-gray-500 dark:text-zinc-400 hover:bg-gray-50 dark:hover:bg-white/5 transition-all active:scale-95 group"
                    title="Go back"
                >
                    <ChevronLeft className="w-6 h-6 group-hover:-translate-x-0.5 transition-transform" />
                </button>

                <button 
                    onClick={onOkay}
                    className="flex-1 h-14 bg-[#2b3a8c] hover:bg-[#1e2a6a] text-white rounded-[24px] font-bold text-[16px] shadow-lg shadow-blue-900/20 transition-all flex items-center justify-center active:scale-[0.98]"
                >
                    Okay
                </button>
            </div>
        </div>
    );
};

export default DownloadStartedCard;
