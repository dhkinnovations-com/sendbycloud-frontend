import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Check, Copy, CheckCircle2, MessageSquare, FileText, Sparkles, X, Link2, ChevronRight } from 'lucide-react';

const SuccessCard = ({ shareLink, onReset, isDownloadAble, isEmail, isBackgroundImport, message }) => {
    const [copied, setCopied] = useState(false);

    const handleCopy = () => {
        navigator.clipboard.writeText(shareLink);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    return (
        <div className="flex flex-col relative overflow-hidden text-center w-full flex-1">
            {/* Close Button */}
            {!isEmail && !isBackgroundImport && (
                <button 
                    onClick={onReset}
                    className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 dark:hover:text-zinc-300 transition-colors z-20"
                >
                    <X className="w-5 h-5" />
                </button>
            )}

            <div className="flex flex-col items-center px-5 pt-6 pb-4">
                {/* Celebration Icon */}
                {isBackgroundImport || isEmail ? (
                    <div className="relative mb-5 flex justify-center shrink-0">
                        <div className="w-[74px] h-[74px] rounded-full flex items-center justify-center border-[2px] border-[#294ee6] dark:border-blue-500">
                            <Check className="w-[30px] h-[30px] text-[#294ee6] dark:text-blue-500" strokeWidth={2.5} />
                        </div>
                    </div>
                ) : (
                    <div className="relative mb-5 flex justify-center shrink-0">
                        <div className="w-[74px] h-[74px] rounded-full bg-[#edf3fc] dark:bg-blue-900/20 flex items-center justify-center relative">
                            <FileText className="w-8 h-8 text-[#294ee6] dark:text-blue-400" strokeWidth={2.5} />
                            
                            <div className="absolute -bottom-0.5 -right-0.5 w-[26px] h-[26px] bg-[#f97316] rounded-full border-2 border-white dark:border-zinc-900 flex items-center justify-center">
                                <Check className="w-3.5 h-3.5 text-white" strokeWidth={3} />
                            </div>
                        </div>
                    </div>
                )}

                <h2 className="text-[22px] font-extrabold text-[#0f172a] dark:text-white tracking-tight mb-2">
                    Success!
                </h2>
                
                {!isEmail && !isBackgroundImport && isDownloadAble && (
                    <div className="flex justify-center mb-3">
                        <span className="bg-blue-50 dark:bg-blue-900/20 text-[#294ee6] dark:text-blue-400 text-[11px] font-bold px-3 py-1 rounded-full border border-blue-100 dark:border-blue-900/40">
                           🚫 Download Restricted
                        </span>
                    </div>
                )}

                <p className="text-[13px] text-[#475569] dark:text-zinc-400 font-medium leading-[1.5] mb-5 px-1">
                    {isBackgroundImport ? (
                        <>Your cloud import has started in the background. You will receive an email once it is ready!</>
                    ) : isEmail ? (
                        <>Your file(s) have been uploaded.<br/>You can expect an email shortly.</>
                    ) : (
                        <>Your file(s) have been uploaded. Use<br/>the link below to share them.</>
                    )}
                </p>

                {/* User Message */}
                {message && (
                    <div className="w-full bg-[#fcfdfe] dark:bg-zinc-800/50 border border-[#f1f4f9] dark:border-zinc-700/80 rounded-[12px] p-4 mb-6 relative">
                        <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-white dark:bg-zinc-900 px-2 text-gray-400">
                            <MessageSquare className="w-4 h-4" />
                        </div>
                        <p className="text-[13px] text-[#6b7280] dark:text-zinc-400 font-medium italic line-clamp-4 break-words">
                            "{message}"
                        </p>
                    </div>
                )}

                <div className="w-full space-y-3 mt-4">
                    {isEmail || isBackgroundImport ? (
                        <>
                            <button 
                                onClick={onReset}
                                className="w-full h-[46px] bg-[#2b44c6] hover:bg-[#203494] text-white rounded-full font-bold text-[14px] transition-all flex items-center justify-center active:scale-[0.98]"
                            >
                                Okay
                            </button>
                        </>
                    ) : (
                        <>
                            {/* Link Input Field */}
                            <div className="relative flex items-center w-full bg-white dark:bg-zinc-800 border border-[#e5e7eb] dark:border-zinc-700/80 rounded-[12px] px-3 h-[46px] mb-3">
                                <Link2 className="w-4 h-4 text-[#3b82f6] mr-2 shrink-0" strokeWidth={2.5} />
                                <input 
                                    type="text" 
                                    readOnly 
                                    value={shareLink}
                                    className="flex-1 bg-transparent text-[13px] font-medium text-gray-900 dark:text-white outline-none truncate"
                                />
                                <div className="text-[#93c5fd] ml-2 shrink-0">
                                    {copied ? <CheckCircle2 className="w-[18px] h-[18px] text-[#3b82f6]" /> : <CheckCircle2 className="w-[18px] h-[18px]" />}
                                </div>
                            </div>

                            {/* Primary Action Button */}
                            <button 
                                onClick={handleCopy}
                                className="w-full h-[46px] bg-[#2b44c6] hover:bg-[#203494] text-white rounded-full font-bold text-[14px] transition-all flex items-center justify-center gap-2 active:scale-[0.98]"
                            >
                                {copied ? (
                                    <>
                                        <Check className="w-[16px] h-[16px]" strokeWidth={2.5} />
                                        Copied!
                                    </>
                                ) : (
                                    <>
                                        <Copy className="w-[16px] h-[16px]" strokeWidth={2.5} />
                                        Copy URL
                                    </>
                                )}
                            </button>
                        </>
                    )}
                </div>
                
                {!isEmail && !isBackgroundImport && (
                    <div className="w-full border-t border-[#f1f4f9] dark:border-zinc-800/50 pt-4 mt-4">
                        <button 
                            onClick={onReset}
                            className="flex items-center justify-center gap-1 w-full text-[13px] font-bold text-[#2b44c6] dark:text-blue-400 hover:text-[#1e3b9e] transition-colors"
                        >
                            Send more files <ChevronRight className="w-3.5 h-3.5" strokeWidth={2.5} />
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
};

export default SuccessCard;
