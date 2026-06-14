import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { MessageSquare, X } from 'lucide-react';
import logoDark from '../../assets/sbc-logo-dark1.svg';
import logoBright from '../../assets/sbc-logo-bright.svg';
import FeedbackModal from '../../features/home/components/FeedbackModal';

const Footer = () => {
    const [isFeedbackModalOpen, setIsFeedbackModalOpen] = useState(false);

    return (
        <footer className="bg-slate-50 text-slate-900 dark:bg-[#060813] dark:text-white w-full rounded-t-3xl mt-20 md:mt-32 pb-8 pt-16 px-6 md:px-12 lg:px-20 mx-auto max-w-[1400px] relative">
            <div className="flex flex-col md:flex-row justify-between gap-12 md:gap-8 lg:gap-16">
                
                {/* Brand Section */}
                <div className="flex flex-col max-w-sm">
                    <div className="flex items-center gap-2 mb-6">
                        <Link to="/" className="flex shrink-0 hover:scale-[1.02] active:scale-95 transition-transform">
                            <img src={logoBright} alt="SendByCloud" className="h-[28px] w-auto object-contain dark:hidden" />
                            <img src={logoDark} alt="SendByCloud" className="h-[28px] w-auto object-contain hidden dark:block" />
                        </Link>
                    </div>
                    <p className="text-slate-500 dark:text-gray-400 text-[14px] font-medium leading-relaxed max-w-[280px]">
                        SendByCloud is the easiest way to send large files anywhere, securely and without limits.
                    </p>
                </div>

                {/* Links Section */}
                <div className="flex flex-col sm:flex-row gap-12 sm:gap-16 lg:gap-24">
                    {/* Product */}
                    <div className="flex flex-col gap-4">
                        <h4 className="text-[16px] font-bold text-slate-900 dark:text-white">Product</h4>
                        <ul className="flex flex-col gap-3">
                            <li><Link to="/about" className="text-slate-500 hover:text-slate-900 dark:text-gray-400 dark:hover:text-white text-[13px] font-medium transition-colors">About Us</Link></li>
                            <li><Link to="/contact" className="text-slate-500 hover:text-slate-900 dark:text-gray-400 dark:hover:text-white text-[13px] font-medium transition-colors">Contact Us</Link></li>
                        </ul>
                    </div>

                    {/* Legal */}
                    <div className="flex flex-col gap-4">
                        <h4 className="text-[16px] font-bold text-slate-900 dark:text-white">Legal</h4>
                        <ul className="flex flex-col gap-3">
                            <li><Link to="/terms" className="text-slate-500 hover:text-slate-900 dark:text-gray-400 dark:hover:text-white text-[13px] font-medium transition-colors">Terms of Use</Link></li>
                            <li><Link to="/privacy" className="text-slate-500 hover:text-slate-900 dark:text-gray-400 dark:hover:text-white text-[13px] font-medium transition-colors">Privacy Policy</Link></li>
                            <li><Link to="/cookie" className="text-slate-500 hover:text-slate-900 dark:text-gray-400 dark:hover:text-white text-[13px] font-medium transition-colors">Cookie Policy</Link></li>
                            <li><Link to="/acceptable-use" className="text-slate-500 hover:text-slate-900 dark:text-gray-400 dark:hover:text-white text-[13px] font-medium transition-colors leading-snug max-w-[150px]">Acceptable Use Policy &<br/>Free Tier Fair Use Policy</Link></li>
                        </ul>
                    </div>

                    {/* Support */}
                    <div className="flex flex-col gap-4">
                        <h4 className="text-[16px] font-bold text-slate-900 dark:text-white">Support</h4>
                        <ul className="flex flex-col gap-3">
                            <li>
                                <button 
                                    onClick={() => setIsFeedbackModalOpen(true)}
                                    className="text-slate-500 hover:text-slate-900 dark:text-gray-400 dark:hover:text-white text-[13px] font-medium transition-colors text-left"
                                >
                                    Feedback
                                </button>
                            </li>
                        </ul>
                    </div>
                </div>
            </div>

            {/* Bottom Bar */}
            <div className="mt-16 pt-8 border-t border-slate-200 dark:border-gray-800 flex flex-col md:flex-row items-center justify-between gap-4">
                <p className="text-slate-400 dark:text-gray-500 text-[12px] font-medium">
                    © 2026 SendByCloud. All rights reserved.
                </p>
            </div>

            {/* Chatbot-style Feedback Widget */}
            <div className="hidden sm:flex fixed bottom-6 right-6 z-[200] flex-col items-end pointer-events-none">
                <AnimatePresence>
                    {isFeedbackModalOpen && (
                        <motion.div
                            initial={{ opacity: 0, scale: 0.9, y: 20 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.9, y: 20 }}
                            className="mb-4 w-[340px] pointer-events-auto origin-bottom-right"
                        >
                            <FeedbackModal isOpen={true} onClose={() => setIsFeedbackModalOpen(false)} />
                        </motion.div>
                    )}
                </AnimatePresence>

                <motion.button
                    onClick={() => setIsFeedbackModalOpen(!isFeedbackModalOpen)}
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    className="h-12 px-5 bg-[#2e3d8e] hover:bg-[#1f295e] text-white rounded-full flex items-center justify-center gap-2 shadow-2xl transition-colors pointer-events-auto font-bold"
                >
                    {isFeedbackModalOpen ? <X className="w-5 h-5" /> : <MessageSquare className="w-5 h-5" />}
                    <span>{isFeedbackModalOpen ? 'Close' : 'Feedback'}</span>
                </motion.button>
            </div>
        </footer>
    );
};

export default Footer;
