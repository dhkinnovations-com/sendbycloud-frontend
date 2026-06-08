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
        <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="flex flex-col items-center justify-center h-full bg-white dark:bg-[#18181b] rounded-[inherit] p-6 sm:p-8 text-center max-w-[420px] w-full mx-auto relative"
        >
            {/* Close Button */}
            <button 
                onClick={onReset}
                className="absolute top-5 right-5 text-gray-400 hover:text-gray-600 dark:hover:text-zinc-300 transition-colors"
            >
                <X className="w-5 h-5" />
            </button>

            {/* Celebration Icon */}
            {isBackgroundImport ? (
                <div className="relative mb-6 mt-4 flex justify-center">
                    <div className="w-[88px] h-[88px] rounded-full flex items-center justify-center border-[3px] border-blue-600 dark:border-blue-500">
                        <Check className="w-10 h-10 text-blue-600 dark:text-blue-500" strokeWidth={3} />
                    </div>
                </div>
            ) : (
                <div className="relative mb-6 mt-4 flex justify-center">
                    <div className="w-[88px] h-[88px] rounded-full bg-blue-50/50 dark:bg-blue-900/10 flex items-center justify-center relative border border-gray-100 dark:border-zinc-800/60">
                        <div className="w-[72px] h-[72px] rounded-full bg-blue-50 dark:bg-blue-900/30 flex items-center justify-center">
                            <FileText className="w-8 h-8 text-blue-600 dark:text-blue-500" strokeWidth={2.5} />
                        </div>
                        
                        <div className="absolute -bottom-1 -right-1 w-7 h-7 bg-orange-500 rounded-full border-2 border-white dark:border-[#18181b] flex items-center justify-center shadow-sm">
                            <Check className="w-3.5 h-3.5 text-white" strokeWidth={4} />
                        </div>
                    </div>
                </div>
            )}

            <h2 className="text-[24px] font-bold text-gray-900 dark:text-white mb-3 tracking-tight">Success!</h2>
            
            {!isEmail && !isBackgroundImport && isDownloadAble && (
                <div className="flex justify-center mb-3">
                    <span className="bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 text-[11px] font-bold px-3 py-1 rounded-full border border-blue-100 dark:border-blue-900/40">
                       🚫 Download Restricted
                    </span>
                </div>
            )}

            <p className="text-[15px] text-gray-500 dark:text-zinc-400 font-medium leading-relaxed mb-7 max-w-[280px]">
                {isBackgroundImport ? (
                    <>Your cloud import has started in the background. You will receive an email once it is ready!</>
                ) : isEmail ? (
                    <>Your file(s) have been uploaded. You can expect an email shortly.</>
                ) : (
                    <>Your file(s) have been uploaded.<br />Use the link below to share them.</>
                )}
            </p>

            {/* User Message */}
            {message && (
                <div className="w-full bg-gray-50 dark:bg-zinc-800/50 border border-gray-200 dark:border-zinc-700/80 rounded-xl p-4 mb-7 relative">
                    <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-white dark:bg-[#18181b] px-2 text-gray-400">
                        <MessageSquare className="w-4 h-4" />
                    </div>
                    <p className="text-[13px] text-gray-600 dark:text-zinc-400 font-medium italic">
                        "{message}"
                    </p>
                </div>
            )}

            <div className="w-full space-y-4">
                {isEmail || isBackgroundImport ? (
                    <>
                        <div className="w-full h-px bg-gray-100 dark:bg-zinc-800/80 mb-2"></div>
                        <button 
                            onClick={onReset}
                            className="w-full h-[54px] bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-medium text-[16px] transition-all flex items-center justify-center active:scale-[0.98]"
                        >
                            Okay
                        </button>
                    </>
                ) : (
                    <>
                        {/* Link Input Field */}
                        <div className="relative flex items-center w-full bg-transparent border border-gray-200 dark:border-zinc-700/80 rounded-xl px-4 h-[54px]">
                            <Link2 className="w-5 h-5 text-blue-500 mr-3 shrink-0" />
                            <input 
                                type="text" 
                                readOnly 
                                value={shareLink}
                                className="flex-1 bg-transparent text-[15px] font-medium text-gray-900 dark:text-white outline-none truncate"
                            />
                            <div className="text-blue-500 ml-3 shrink-0">
                                {copied ? <CheckCircle2 className="w-5 h-5" /> : <CheckCircle2 className="w-5 h-5 opacity-50" />}
                            </div>
                        </div>

                        {/* Primary Action Button */}
                        <button 
                            onClick={handleCopy}
                            className="w-full h-[54px] bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-medium text-[16px] transition-all flex items-center justify-center gap-2 active:scale-[0.98]"
                        >
                            {copied ? (
                                <>
                                    <Check className="w-5 h-5" />
                                    Copied!
                                </>
                            ) : (
                                <>
                                    <Copy className="w-5 h-5" />
                                    Copy URL
                                </>
                            )}
                        </button>
                        
                        <div className="w-full h-px bg-gray-100 dark:bg-zinc-800/80 my-4"></div>

                        {/* Secondary Action */}
                        <button 
                            onClick={onReset}
                            className="flex items-center justify-center gap-1 w-full text-[15px] font-medium text-blue-600 dark:text-blue-500 hover:text-blue-700 dark:hover:text-blue-400 transition-colors pt-2 pb-2"
                        >
                            Send more files <ChevronRight className="w-4 h-4" />
                        </button>
                    </>
                )}
            </div>
        </motion.div>
    );
};

export default SuccessCard;
