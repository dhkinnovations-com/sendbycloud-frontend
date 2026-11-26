/* eslint-disable */
import React from 'react';
import { motion } from 'framer-motion';
import { X, CheckCircle, ChevronRight, Download } from 'lucide-react';

const DownloadStartedCard = ({ onBack, onOkay }) => {
    return (
        <div className="flex flex-col h-full w-full bg-white dark:bg-zinc-900 rounded-[inherit] relative overflow-hidden flex-1 font-['Inter',sans-serif]">

            <button
                onClick={onBack}
                className="absolute top-[14px] right-[16px] text-[#9CA3AF] hover:text-[#6b7280] transition-colors z-20"
                aria-label="Close"
            >
                <X className="w-[17px] h-[17px]" />
            </button>

            <div className="flex flex-col items-center flex-1 px-[20px] pt-[32px] pb-[24px] gap-[13px]">
                <div className="w-[74px] h-[74px] bg-[#EEF3FF] dark:bg-blue-500/10 rounded-full flex items-center justify-center shrink-0">
                    <motion.div
                        animate={{ y: [0, 6, 0] }}
                        transition={{ duration: 1, repeat: Infinity, ease: "easeInOut" }}
                        className="flex items-center justify-center"
                    >
                        <Download className="w-[34px] h-[34px] text-[#2B4ECC] dark:text-blue-400" strokeWidth={2} />
                    </motion.div>
                </div>

                <h2 className="text-[22px] font-[800] text-[#0F172A] dark:text-white tracking-[-0.02em] m-0 text-center">
                    Download started!
                </h2>

                <p className="text-[12px] text-[#64748B] dark:text-zinc-400 text-center leading-[1.65] m-0 mb-auto">
                    Your download should appear in your browser&apos;s download list. Check your Downloads folder when it finishes. If Safari opened an extra tab, you can close it.
                </p>

                <button
                    onClick={onOkay}
                    className="w-full h-[42px] bg-[var(--sbc-primary-600)] hover:bg-[var(--sbc-primary-700)] text-white rounded-full font-[700] text-[13px] transition-colors flex items-center justify-center gap-[8px]"
                >
                    <CheckCircle className="w-[16px] h-[16px]" strokeWidth={2} />
                    Okay
                </button>
            </div>

            <div className="w-full border-t border-[#F1F5F9] dark:border-zinc-800/50 py-[16px] px-[20px]">
                <button
                    onClick={onBack}
                    className="flex items-center justify-center w-full gap-[6px] text-[13px] font-[700] text-[#3B55D9] dark:text-blue-400 hover:text-[#1e3b9e] transition-colors"
                >
                    Send more files
                    <ChevronRight className="w-[14px] h-[14px]" strokeWidth={3} />
                </button>
            </div>
        </div>
    );
};

export default DownloadStartedCard;
