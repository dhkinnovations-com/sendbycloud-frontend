/* eslint-disable */
import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
     Check,
      Copy, 
      CheckCircle2, 
      MessageSquare, 
      FileText,
       X,
        Link2,
         ChevronRight 
        } from 'lucide-react';

const SuccessCard = ({ shareLink, onReset, isDownloadAble, isEmail, isBackgroundImport, message }) => {
    const [copied, setCopied] = useState(false);

    const handleCopy = () => {
        navigator.clipboard.writeText(shareLink);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    const isLayout1 = isEmail || isBackgroundImport;

    return (
        <div className="flex flex-col relative overflow-hidden text-center w-full flex-1 font-['Inter',sans-serif]">
            {/* Close Button */}
            {!isLayout1 && (
                <button 
                    onClick={onReset}
                    className="absolute top-[12px] right-[12px] bg-transparent border-none outline-none shadow-none p-0 cursor-pointer text-[#9CA3AF] hover:text-[#374151] dark:hover:text-zinc-300 text-[15px] leading-none z-[99] flex items-center justify-center transition-colors"
                >
                    <X className="w-[15px] h-[15px]" strokeWidth={2.5} />
                </button>
            )}

            <div className={`flex flex-col items-center flex-1 ${isLayout1 ? 'px-[20px] pt-[30px] pb-[26px] gap-[13px]' : 'px-[18px] pt-[28px] pb-[22px] gap-[12px]'}`}>
                {/* Celebration Icon */}
                {isLayout1 ? (
                    <div className="w-[66px] h-[66px] rounded-full border-[2.5px] border-[#2B4ECC] dark:border-blue-500 flex items-center justify-center shrink-0">
                        <Check className="w-[30px] h-[30px] text-[#2B4ECC] dark:text-blue-500" strokeWidth={2.5} />
                    </div>
                ) : (
                    <div className="relative w-[64px] h-[64px] bg-[#EEF3FF] dark:bg-blue-900/20 rounded-full flex items-center justify-center shrink-0">
                        <FileText className="w-[28px] h-[28px] text-[#2B4ECC] dark:text-blue-400" strokeWidth={2} />
                        <div className="absolute -bottom-[2px] -right-[2px] w-[20px] h-[20px] bg-[#F97316] rounded-full border-[2px] border-white dark:border-[#12141a] flex items-center justify-center">
                            <Check className="w-[10px] h-[10px] text-white" strokeWidth={3} />
                        </div>
                    </div>
                )}

                <p className="text-[20px] font-[700] text-[#0F172A] dark:text-white tracking-[-0.02em] m-0 text-center">
                    Success!
                </p>
                
                {!isLayout1 && isDownloadAble && (
                    <div className="flex justify-center -mt-2">
                        <span className="bg-blue-50 dark:bg-blue-900/20 text-[#294ee6] dark:text-blue-400 text-[10px] font-bold px-2 py-0.5 rounded-full border border-blue-100 dark:border-blue-900/40">
                           🚫 Download Restricted
                        </span>
                    </div>
                )}

                <p className={`text-[#64748B] dark:text-zinc-400 text-center m-0 ${isLayout1 ? 'text-[13px] leading-[1.6]' : 'text-[12px] leading-[1.6]'}`}>
                    {isBackgroundImport ? (
                        <>Your cloud import has started in the background. You will receive an email once it is ready!</>
                    ) : isEmail ? (
                        <>Your file(s) have been uploaded.<br/>You can expect an email shortly.</>
                    ) : (
                        <>Your file(s) have been uploaded. Use the link below to share them.</>
                    )}
                </p>

                {/* User Message */}
                {message && (
                    <div className="w-full bg-[#fcfdfe] dark:bg-zinc-800/50 border border-[#f1f4f9] dark:border-zinc-700/80 rounded-[12px] p-3 mt-1 relative">
                        <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-white dark:bg-[#12141a] px-2 text-gray-400">
                            <MessageSquare className="w-4 h-4" />
                        </div>
                        <p className="text-[12px] text-[#6b7280] dark:text-zinc-400 font-medium italic line-clamp-4 break-words">
                            "{message}"
                        </p>
                    </div>
                )}

                {isLayout1 ? (
                    <button 
                        onClick={onReset}
                        className="w-full h-[42px] bg-[#2B4ECC] hover:bg-[#1E3BA8] text-white rounded-[999px] font-[700] text-[13px] transition-colors flex items-center justify-center gap-[7px] border-none outline-none appearance-none cursor-pointer mt-1"
                    >
                        Okay
                    </button>
                ) : (
                    <>
                        <div className="relative flex items-center w-full border-[1.5px] border-[#E2E8F0] dark:border-zinc-700/80 rounded-[11px] px-[12px] py-[9px] gap-[8px]">
                            <Link2 className="w-[15px] h-[15px] text-[#2B4ECC] dark:text-blue-400 shrink-0" strokeWidth={2.5} />
                            <span className="flex-1 text-[11px] text-[#374151] dark:text-zinc-300 overflow-hidden text-ellipsis whitespace-nowrap text-left bg-transparent border-none outline-none">
                                {shareLink}
                            </span>
                            <CheckCircle2 className="w-[16px] h-[16px] text-[#2B4ECC] dark:text-blue-400 shrink-0" strokeWidth={2.5} />
                        </div>

                        <button 
                            onClick={handleCopy}
                            className="w-full h-[42px] bg-[#2B4ECC] hover:bg-[#1E3BA8] text-white rounded-[999px] font-[700] text-[13px] transition-colors flex items-center justify-center gap-[7px] border-none outline-none appearance-none cursor-pointer"
                        >
                            {copied ? (
                                <>
                                    <Check className="w-[15px] h-[15px]" strokeWidth={2.5} />
                                    Copied!
                                </>
                            ) : (
                                <>
                                    <Copy className="w-[15px] h-[15px]" strokeWidth={2.5} />
                                    Copy URL
                                </>
                            )}
                        </button>

                        <div className="w-full h-[1px] bg-[#F0F2F7] dark:bg-zinc-800/50 mt-[1px]"></div>
                        
                        <button 
                            onClick={onReset}
                            className="flex items-center justify-center gap-[4px] text-[12px] font-[500] text-[#2B4ECC] dark:text-blue-400 bg-transparent border-none outline-none cursor-pointer pb-[2px]"
                        >
                            Send more files <ChevronRight className="w-[12px] h-[12px]" strokeWidth={2.5} />
                        </button>
                    </>
                )}
            </div>
        </div>
    );
};

export default SuccessCard;
