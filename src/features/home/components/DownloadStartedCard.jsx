import React from 'react';
import { motion } from 'framer-motion';
import { X, CheckCircle, ChevronRight, Download } from 'lucide-react';

const DownloadStartedCard = ({ onBack, onOkay }) => {
    return (
        <div className="flex flex-col h-full bg-white dark:bg-zinc-900 rounded-[inherit] relative overflow-hidden flex-1 text-center shadow-sm">
            
            <button 
                onClick={onBack}
                className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 transition-colors z-20"
            >
                <X className="w-5 h-5" />
            </button>

            <div className="flex flex-col items-center flex-1 px-5 pt-10 pb-5">
                <div className="w-[74px] h-[74px] bg-[#EEF3FF] dark:bg-blue-500/10 rounded-full flex items-center justify-center mb-6 shrink-0">
                    <motion.div
                        animate={{ y: [0, 6, 0] }}
                        transition={{ duration: 1, repeat: Infinity, ease: "easeInOut" }}
                        className="flex items-center justify-center"
                    >
                        <Download className="w-8 h-8 text-[#2B4ECC] dark:text-blue-400" strokeWidth={2.5} />
                    </motion.div>
                </div>

                <h2 className="text-[22px] font-extrabold text-[#0F172A] dark:text-white tracking-tight mb-3">
                    Download started!
                </h2>
                
                <p className="text-[14px] text-[#475569] dark:text-zinc-400 font-medium leading-[1.5] mb-8">
                    Your download has started in the<br/> background. You'll receive an email<br/> once it's ready.
                </p>

                <button 
                    onClick={onOkay}
                    className="w-full h-[52px] bg-[#3b4ecc] hover:bg-[#2b3a99] text-white rounded-full font-bold text-[15px] transition-colors flex items-center justify-center gap-2 active:scale-[0.98] mb-6"
                >
                    <CheckCircle className="w-[18px] h-[18px]" strokeWidth={2.5} />
                    Okay
                </button>

                <div className="w-full border-t border-gray-100 dark:border-zinc-800/50 pt-5 mt-auto">
                    <button 
                        onClick={onBack}
                        className="flex items-center justify-center w-full gap-1 text-[14px] font-bold text-[#2B4ECC] dark:text-blue-400 hover:text-[#1e3b9e] transition-colors"
                    >
                        Send more files
                        <ChevronRight className="w-4 h-4" strokeWidth={3} />
                    </button>
                </div>
            </div>
        </div>
    );
};

export default DownloadStartedCard;
