/* eslint-disable */
import React from 'react';
import { motion } from 'framer-motion';

const TermsAgreementCard = ({ onAgree }) => {
    return (
        <motion.div 
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            className="flex flex-col h-full bg-white dark:bg-zinc-900 rounded-[24px] p-8 sm:p-10 text-left border border-transparent dark:border-zinc-800 relative overflow-hidden"
            style={{ minHeight: '480px' }}
        >
            <div className="flex-1 flex flex-col">
                {/* Logo Area */}
                <div className="w-[60px] h-[60px] bg-black dark:bg-[#141520] rounded-full flex items-center justify-center mb-10 border border-transparent dark:border-zinc-800 shadow-md">
                    <svg width="28" height="28" viewBox="0 0 24 24" fill="currentColor" className="text-white dark:text-blue-400" xmlns="http://www.w3.org/2000/svg">
                        <path d="M17.5 19C19.9853 19 22 16.9853 22 14.5C22 12.1325 20.1782 10.2036 17.859 10.021C17.3828 6.6433 14.478 4 11 4C7.13401 4 4 7.13401 4 11C4 11.2338 4.01144 11.4649 4.03362 11.6924C1.78201 12.3996 0 14.4842 0 17C0 19.7614 2.23858 22 5 22H17.5Z" />
                    </svg>
                </div>
                
                <h1 className="text-[44px] text-black dark:text-white mb-10 tracking-tight leading-[1.1] font-normal" style={{ fontFamily: 'Georgia, serif' }}>
                    You're <span className="font-extrabold" style={{ fontFamily: 'Arial, sans-serif' }}>almost</span><br />there
                </h1>
                
                <p className="text-[17px] text-[#4a4a4a] dark:text-zinc-400 leading-[1.5] mb-10 pb-4 max-w-[280px]">
                    To continue, please agree to our <a href="/terms" className="underline decoration-1 underline-offset-2 hover:text-black dark:hover:text-white transition-colors">Terms of Service</a>, and acknowledge our <a href="/privacy" className="underline decoration-1 underline-offset-2 hover:text-black dark:hover:text-white transition-colors">Privacy Policy</a>.
                </p>
                
                <div className="mt-auto">
                    <button 
                        onClick={onAgree}
                        className="w-full h-[56px] bg-[var(--sbc-primary-600)] hover:bg-[var(--sbc-primary-700)] dark:bg-[var(--sbc-primary-600)] dark:hover:bg-[var(--sbc-primary-700)] text-white rounded-full font-medium text-[17px] transition-colors"
                    >
                        I agree
                    </button>
                </div>
            </div>
        </motion.div>
    );
};

export default TermsAgreementCard;
