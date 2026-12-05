//NPM 
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { X, Facebook, Instagram, Linkedin, Youtube } from 'lucide-react';
import FeedbackModal from '../../features/home/components/FeedbackModal';

const SOCIAL_LINKS = [
    {
        label: 'Facebook',
        href: 'https://www.facebook.com/sendbycloud',
        Icon: Facebook,
    },
    {
        label: 'LinkedIn',
        href: 'https://in.linkedin.com/company/sendbycloud',
        Icon: Linkedin,
    },
    {
        label: 'Instagram',
        href: 'https://www.instagram.com/sendbycloud/',
        Icon: Instagram,
    },
    {
        label: 'YouTube',
        href: 'https://www.youtube.com/@Sendby_cloud',
        Icon: Youtube,
    },
];

const Footer = () => {
    const [isFeedbackModalOpen, setIsFeedbackModalOpen] = useState(false);

    return (
        <footer className="w-full mt-8 md:mt-12 pb-8 px-5 md:px-12 lg:px-20 mx-auto relative text-left">
            <div className="flex flex-col max-w-[1200px] mx-auto w-full bg-white dark:bg-[#0f111a] border border-slate-200 dark:border-[#1e2136] rounded-[32px] p-8 md:p-12 lg:p-16 shadow-[0_8px_30px_rgb(0,0,0,0.04)] dark:shadow-none">

                {/* Top Section */}
                <div className="flex flex-col lg:flex-row w-full mb-8 lg:mb-12 gap-10 lg:gap-0">

                    {/* Brand Section - Left */}
                    <div className="w-full lg:w-1/3 flex flex-col lg:pr-12">
                        <div className="flex items-center gap-2 mb-3">
                            <Link to="/" className="flex shrink-0 hover:scale-[1.02] active:scale-95 transition-transform">
                                <img src="/assets/brand/sbc-logo-white.svg" alt="SendByCloud" width="220" height="48" className="h-[48px] w-auto object-contain dark:hidden" />
                                <img src="/assets/brand/sbc-logo-dark.svg" alt="SendByCloud" width="220" height="48" className="h-[48px] w-auto object-contain hidden dark:block" />
                            </Link>
                        </div>
                        <p className="text-slate-500 dark:text-gray-400 text-[14px] font-medium leading-relaxed max-w-[260px]">
                            A clean cloud delivery platform for sending large files, previewing work, and managing access with confidence.
                        </p>
                    </div>

                    {/* Links Section - Right */}
                    <div className="w-full lg:w-2/3 grid grid-cols-2 sm:grid-cols-4 gap-8 lg:gap-12 justify-items-start lg:justify-items-end">
                        {/* Product */}
                        <div className="flex flex-col gap-3 w-full lg:max-w-[140px]">
                            <h4 className="text-[11px] font-black uppercase tracking-widest text-slate-900 dark:text-white">Product</h4>
                            <ul className="flex flex-col gap-2">
                                <li><a href="https://www.sendbycloud.com/send-large-files" className="text-slate-500 hover:text-slate-900 dark:text-gray-400 dark:hover:text-white text-[13px] font-medium transition-colors">Send Large Files</a></li>
                                <li><a href="https://www.sendbycloud.com/secure-file-sharing" className="text-slate-500 hover:text-slate-900 dark:text-gray-400 dark:hover:text-white text-[13px] font-medium transition-colors">Secure File Sharing</a></li>
                                <li><a href="https://www.sendbycloud.com/send-large-video-files" className="text-slate-500 hover:text-slate-900 dark:text-gray-400 dark:hover:text-white text-[13px] font-medium transition-colors">Send Large Video Files</a></li>
                                <li><a href="https://www.sendbycloud.com/file-preview" className="text-slate-500 hover:text-slate-900 dark:text-gray-400 dark:hover:text-white text-[13px] font-medium transition-colors">File Preview</a></li>
                                <li><a href="https://www.sendbycloud.com/video-file-sharing" className="text-slate-500 hover:text-slate-900 dark:text-gray-400 dark:hover:text-white text-[13px] font-medium transition-colors">Video File Sharing</a></li>
                                <li><a href="https://www.sendbycloud.com/password-protected-file-sharing" className="text-slate-500 hover:text-slate-900 dark:text-gray-400 dark:hover:text-white text-[13px] font-medium transition-colors">Password-Protected File Sharing</a></li>
                                <li><a href="https://www.sendbycloud.com/expire-and-one-time-download" className="text-slate-500 hover:text-slate-900 dark:text-gray-400 dark:hover:text-white text-[13px] font-medium transition-colors">Expiring and One-Time Downloads</a></li>
                                <li><a href="https://www.sendbycloud.com/audio-file-sharing" className="text-slate-500 hover:text-slate-900 dark:text-gray-400 dark:hover:text-white text-[13px] font-medium transition-colors">Audio File Sharing</a></li>
                            </ul>
                        </div>

                        {/* Solutions */}
                        <div className="flex flex-col gap-3 w-full lg:max-w-[140px]">
                            <h4 className="text-[11px] font-black uppercase tracking-widest text-slate-900 dark:text-white">Solutions</h4>
                            <ul className="flex flex-col gap-2">
                                <li><Link to="/solutions" className="text-slate-500 hover:text-slate-900 dark:text-gray-400 dark:hover:text-white text-[13px] font-medium transition-colors">All solutions</Link></li>
                                <li><a href="https://www.sendbycloud.com/file-sharing-for-video-editors" className="text-slate-500 hover:text-slate-900 dark:text-gray-400 dark:hover:text-white text-[13px] font-medium transition-colors">Video Editors</a></li>
                                <li><a href="https://www.sendbycloud.com/file-sharing-for-photographers" className="text-slate-500 hover:text-slate-900 dark:text-gray-400 dark:hover:text-white text-[13px] font-medium transition-colors">Photographers</a></li>
                                <li><a href="https://www.sendbycloud.com/file-sharing-for-agencies" className="text-slate-500 hover:text-slate-900 dark:text-gray-400 dark:hover:text-white text-[13px] font-medium transition-colors">Agencies</a></li>
                            </ul>
                        </div>

                        {/* Company */}
                        <div className="flex flex-col gap-3 w-full lg:max-w-[140px]">
                            <h4 className="text-[11px] font-black uppercase tracking-widest text-slate-900 dark:text-white">Company</h4>
                            <ul className="flex flex-col gap-2">
                                <li><a href="https://www.sendbycloud.com/blog" className="text-slate-500 hover:text-slate-900 dark:text-gray-400 dark:hover:text-white text-[13px] font-medium transition-colors">Blog</a></li>
                                <li><a href="https://www.sendbycloud.com/about" className="text-slate-500 hover:text-slate-900 dark:text-gray-400 dark:hover:text-white text-[13px] font-medium transition-colors">About Us</a></li>
                                <li><a href="https://www.sendbycloud.com/contact" className="text-slate-500 hover:text-slate-900 dark:text-gray-400 dark:hover:text-white text-[13px] font-medium transition-colors">Contact Us</a></li>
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

                        {/* Legal */}
                        <div className="flex flex-col gap-3 w-full lg:max-w-[140px]">
                            <h4 className="text-[11px] font-black uppercase tracking-widest text-slate-900 dark:text-white">Legal</h4>
                            <ul className="flex flex-col gap-2">
                                <li><a href="https://www.sendbycloud.com/terms" className="text-slate-500 hover:text-slate-900 dark:text-gray-400 dark:hover:text-white text-[13px] font-medium transition-colors">Terms of Service</a></li>
                                <li><a href="https://www.sendbycloud.com/privacy" className="text-slate-500 hover:text-slate-900 dark:text-gray-400 dark:hover:text-white text-[13px] font-medium transition-colors">Privacy Policy</a></li>
                                <li><a href="https://www.sendbycloud.com/acceptable-use" className="text-slate-500 hover:text-slate-900 dark:text-gray-400 dark:hover:text-white text-[13px] font-medium transition-colors">Acceptable Use Policy</a></li>
                                <li><a href="https://www.sendbycloud.com/cookie-policy" className="text-slate-500 hover:text-slate-900 dark:text-gray-400 dark:hover:text-white text-[13px] font-medium transition-colors">Cookie Policy</a></li>
                            </ul>
                        </div>
                    </div>
                </div>

                {/* Bottom Bar - copyright + socials under the divider */}
                <div className="w-full pt-8 border-t border-slate-200 dark:border-white/5 flex flex-col sm:flex-row items-center justify-between gap-4">
                    <p className="text-slate-400 dark:text-gray-500 text-[13px] font-medium order-2 sm:order-1">
                        © 2026 SendByCloud. All rights reserved.
                    </p>
                    <div className="flex items-center gap-2 order-1 sm:order-2" aria-label="Social media">
                        {SOCIAL_LINKS.map(({ label, href, Icon }) => (
                            <a
                                key={label}
                                href={href}
                                target="_blank"
                                rel="noopener noreferrer"
                                aria-label={`SendByCloud on ${label}`}
                                title={label}
                                className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 dark:border-white/10 text-slate-500 dark:text-gray-400 hover:text-[var(--sbc-primary-600)] hover:border-[var(--sbc-primary-600)]/40 dark:hover:text-white dark:hover:border-white/30 transition-colors"
                            >
                                <Icon className="h-[16px] w-[16px]" strokeWidth={2} />
                            </a>
                        ))}
                    </div>
                </div>
            </div>

            {/* Chatbot-style Feedback Widget (Only visible when opened from footer) */}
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

                <AnimatePresence>
                    {isFeedbackModalOpen && (
                        <motion.button
                            initial={{ opacity: 0, scale: 0.8 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.8 }}
                            onClick={() => setIsFeedbackModalOpen(false)}
                            whileHover={{ scale: 1.05 }}
                            whileTap={{ scale: 0.95 }}
                            className="h-12 px-5 bg-[var(--sbc-primary-600)] hover:bg-[var(--sbc-primary-700)] text-white rounded-full flex items-center justify-center gap-2 shadow-2xl transition-colors pointer-events-auto font-bold"
                        >
                            <X className="w-5 h-5" />
                            <span>Close</span>
                        </motion.button>
                    )}
                </AnimatePresence>
            </div>
        </footer>
    );
};

export default Footer;
