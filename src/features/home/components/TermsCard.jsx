import React from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import logoDark from '../../../assets/sbc-logo-dark1.svg';
import logoBright from '../../../assets/sbc-logo-bright.svg';

const TermsCard = ({ onAgree }) => {
    return (
        <motion.div 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="flex flex-col relative z-10 bg-white/40 dark:bg-zinc-900/40 rounded-[inherit] min-h-0 flex-1 px-8 py-10 items-start justify-center"
        >
            {/* Logo Pill */}
            <div className="h-14 bg-transparent flex items-center justify-center mb-8 shrink-0 drop-shadow-[0_4px_12px_rgba(255,255,255,0.8)] dark:drop-shadow-[0_4px_12px_rgba(0,0,0,0.9)]">
                <img src={logoBright} alt="SBC Logo" className="h-[32px] sm:h-[36px] w-auto object-contain dark:hidden mb-0.5" />
                <img src={logoDark} alt="SBC Logo" className="h-[32px] sm:h-[36px] w-auto object-contain hidden dark:block mb-0.5" />
            </div>

            <h2 className="text-[32px] sm:text-[36px] font-medium leading-[1.1] text-gray-900 dark:text-white mb-6 tracking-tight">
                You're <span className="font-black">almost</span><br/>there
            </h2>

            <p className="text-[14px] sm:text-[15px] text-gray-600 dark:text-zinc-400 mb-8 leading-relaxed font-medium">
                To continue, please agree to our <Link to="/terms" className="text-gray-900 dark:text-white underline underline-offset-4 decoration-2 decoration-gray-200 dark:decoration-zinc-700 hover:decoration-[#3b82f6] dark:hover:decoration-blue-500 transition-colors">Terms of Service</Link>, and acknowledge our <Link to="/terms" className="text-gray-900 dark:text-white underline underline-offset-4 decoration-2 decoration-gray-200 dark:decoration-zinc-700 hover:decoration-[#3b82f6] dark:hover:decoration-blue-500 transition-colors">Privacy Policy</Link>.
            </p>

            <button 
                onClick={onAgree}
                className="w-full bg-[#2e3d8e] hover:bg-[#2563eb] text-white rounded-[16px] py-4 text-[16px] font-bold transition-all active:scale-[0.98] shadow-xl shadow-blue-500/20 mt-auto"
            >
                I agree
            </button>
        </motion.div>
    );
};

export default TermsCard;
