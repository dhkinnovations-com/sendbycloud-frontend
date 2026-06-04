import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Check, Copy, CheckCircle2, MessageSquare, FileText, Cloud, Hourglass, Sparkles } from 'lucide-react';

const SuccessCard = ({ shareLink, onReset, isDownloadAble, isEmail, isBackgroundImport, message }) => {
    const [copied, setCopied] = useState(false);

    const handleCopy = () => {
        navigator.clipboard.writeText(shareLink);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    return (
        <div className="flex flex-col items-center justify-center p-8 text-center h-full">
            {/* Celebration Icon */}
            <div className="relative mb-8 flex justify-center">
                <motion.div
                    initial={{ scale: 0.5, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ type: "spring", stiffness: 200, damping: 20 }}
                    className="relative w-28 h-28 rounded-full bg-[#2e3d8e]/10 flex items-center justify-center"
                >
                    <div className="absolute inset-0 rounded-full bg-[#2e3d8e]/20 blur-xl animate-pulse" />
                    
                    <motion.div
                        initial={{ scale: 0, y: 10 }}
                        animate={{ scale: 1, y: 0 }}
                        transition={{ delay: 0.2, type: "spring", stiffness: 200, damping: 20 }}
                        className="w-20 h-20 bg-gradient-to-tr from-[#2e3d8e] to-[#4a5cd0] shadow-[0_0_30px_rgba(46,61,142,0.4)] rounded-2xl flex items-center justify-center relative z-10 rotate-3"
                    >
                        {isBackgroundImport ? (
                            <Cloud className="w-10 h-10 text-white animate-pulse" strokeWidth={2} />
                        ) : (
                            <FileText className="w-10 h-10 text-white" strokeWidth={2} />
                        )}
                        
                        {/* Orange Badge */}
                        <motion.div 
                            initial={{ scale: 0 }}
                            animate={{ scale: 1 }}
                            transition={{ delay: 0.5, type: "spring", stiffness: 300, damping: 15 }}
                            className="absolute -bottom-2 -right-2 w-8 h-8 bg-gradient-to-br from-orange-400 to-orange-500 rounded-full border-[3px] border-white dark:border-zinc-800 flex items-center justify-center shadow-lg"
                        >
                            {isBackgroundImport ? (
                                <Hourglass className="w-4 h-4 text-white animate-[spin_6s_linear_infinite]" strokeWidth={3} />
                            ) : (
                                <Check className="w-4 h-4 text-white" strokeWidth={4} />
                            )}
                        </motion.div>
                    </motion.div>
                </motion.div>
            </div>

            <h2 className="text-[32px] font-black text-[#111827] dark:text-gray-100 mb-2">Success!</h2>
            
            {!isEmail && !isBackgroundImport && isDownloadAble && (
                <div className="flex justify-center mb-3">
                    <span className="bg-blue-50 dark:bg-blue-900/20 text-[#2e3d8e] dark:text-blue-400 text-[10px] font-bold px-2.5 py-1 rounded-full border border-blue-100 dark:border-blue-900/40">
                       🚫 Download Restricted
                    </span>
                </div>
            )}

            <p className="text-[15px] text-gray-500 dark:text-zinc-400 font-medium leading-relaxed mb-6">
                {isBackgroundImport ? (
                    <>Your cloud import has started in the background. You will receive an email once it is ready!</>
                ) : isEmail ? (
                    <>Your file(s) have been uploaded, you<br /> can expect an email shortly.</>
                ) : (
                    <>Your file(s) have been uploaded, you<br /> can use the link below.</>
                )}
            </p>

            {isBackgroundImport && (
                <div className="mt-2 mb-8 flex justify-center">
                    <span className="bg-gradient-to-r from-amber-500 via-orange-500 to-rose-500 text-white text-[11px] font-extrabold px-5 py-2 rounded-full shadow-[0_4px_15px_rgba(249,115,22,0.35)] tracking-wide uppercase inline-flex items-center gap-1.5 animate-pulse">
                        <Sparkles className="w-3.5 h-3.5 text-white" />
                        Enjoy SBC+
                    </span>
                </div>
            )}

            {/* User Message */}
            {message && (
                <div className="w-full bg-blue-50/50 dark:bg-blue-900/10 border border-blue-100/50 dark:border-blue-900/20 rounded-2xl p-4 mb-8 relative">
                    <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-white dark:bg-[#12141c] px-2 text-blue-500 rounded-full">
                        <MessageSquare className="w-4 h-4" />
                    </div>
                    <p className="text-[13px] text-gray-600 dark:text-zinc-400 font-medium italic">
                        "{message}"
                    </p>
                </div>
            )}

            {isEmail || isBackgroundImport ? (
                <button 
                    onClick={onReset}
                    className="w-full bg-[#2e3d8e] hover:bg-[#1a235a] text-white rounded-full py-4 font-bold text-[16px] shadow-xl shadow-blue-900/20 transition-all flex items-center justify-center active:scale-[0.98]"
                >
                    Okay
                </button>
            ) : (
                <>
                    {/* Link Input Field */}
                    <div className="w-full mb-8">
                        <div className="relative group">
                            <input 
                                type="text" 
                                readOnly 
                                value={shareLink}
                                className="w-full bg-white dark:bg-zinc-800 border-2 border-gray-100 dark:border-zinc-700 rounded-2xl px-4 py-4 text-[14px] font-semibold text-gray-700 dark:text-zinc-300 outline-none pr-12 focus:border-blue-500 transition-all shadow-sm"
                            />
                            <div className="absolute right-4 top-1/2 -translate-y-1/2 text-blue-500">
                                <CheckCircle2 className="w-5 h-5" />
                            </div>
                        </div>
                    </div>

                    {/* Primary Action Button */}
                    <button 
                        onClick={handleCopy}
                        className="w-full bg-[#2e3d8e] hover:bg-[#1a235a] text-white rounded-full py-4 font-bold text-[16px] shadow-xl shadow-blue-900/20 transition-all flex items-center justify-center gap-2 group relative overflow-hidden active:scale-[0.98]"
                    >
                        {copied ? (
                            <>
                                <Check className="w-5 h-5" />
                                Copied!
                            </>
                        ) : (
                            <>
                                <Copy className="w-5 h-5 group-hover:scale-110 transition-transform" />
                                Copy URL
                            </>
                        )}
                    </button>

                    {/* Secondary Action */}
                    <button 
                        onClick={onReset}
                        className="mt-6 text-[14px] font-bold text-gray-400 hover:text-[#2e3d8e] transition-colors"
                    >
                        Send more files
                    </button>
                </>
            )}
        </div>
    );
};

export default SuccessCard;
