import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';
import FeedbackModal from '../../features/home/components/FeedbackModal';

const linkClass =
  'text-[#6F7C99] hover:text-[#2e3d8e] dark:text-gray-400 dark:hover:text-white text-[13px] font-medium transition-colors';
const columnTitleClass =
  'text-[11px] font-black uppercase tracking-[0.14em] text-[#1A2B6B] dark:text-white';

const Footer = ({ topNotice = null }) => {
  const [isFeedbackModalOpen, setIsFeedbackModalOpen] = useState(false);

  return (
    <section className="w-full bg-[#F4F6FB] dark:bg-zinc-950 pt-10 pb-10 px-4 sm:px-6 lg:px-8 xl:px-10">
      {topNotice ? (
        <div className="max-w-[1400px] mx-auto mb-8 text-center text-xs leading-relaxed text-[#6F7C99] dark:text-zinc-500">
          {topNotice}
        </div>
      ) : null}

      <footer className="max-w-[1400px] mx-auto w-full text-left">
        <div className="bg-white dark:bg-[#0f111a] border border-[#E8ECF4] dark:border-[#1e2136] rounded-[32px] px-8 py-10 md:px-12 md:py-12 lg:px-14 lg:py-14 shadow-[0_8px_30px_rgba(26,43,107,0.06)] dark:shadow-none">
          <div className="grid grid-cols-1 lg:grid-cols-[minmax(220px,280px)_1fr] gap-12 lg:gap-10 xl:gap-14">
            <div className="flex flex-col">
              <Link to="/" className="inline-flex shrink-0 w-fit hover:opacity-90 transition-opacity mb-4">
                <img
                  src="/assets/brand/sbc-logo-white.svg"
                  alt="SendByCloud"
                  width="220"
                  height="48"
                  className="h-[52px] w-auto object-contain dark:hidden"
                />
                <img
                  src="/assets/brand/sbc-logo-dark.svg"
                  alt="SendByCloud"
                  width="220"
                  height="48"
                  className="h-[52px] w-auto object-contain hidden dark:block"
                />
              </Link>
              <p className="text-[#6F7C99] dark:text-gray-400 text-[14px] font-medium leading-[1.65] max-w-[280px]">
                A clean cloud delivery platform for sending large files, previewing work, and managing access with
                confidence.
              </p>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-x-8 gap-y-10 sm:gap-x-6 lg:gap-x-10">
              <div className="flex flex-col gap-3">
                <h4 className={columnTitleClass}>Product</h4>
                <ul className="flex flex-col gap-2.5">
                  <li>
                    <Link to="/pricing" className={linkClass}>
                      Plans &amp; Pricing
                    </Link>
                  </li>
                  <li>
                    <Link to="/send-large-files" className={linkClass}>
                      Send Large Files
                    </Link>
                  </li>
                  <li>
                    <Link to="/secure-file-sharing" className={linkClass}>
                      Secure File Sharing
                    </Link>
                  </li>
                  <li>
                    <Link to="/send-large-video-files" className={linkClass}>
                      Send Large Video Files
                    </Link>
                  </li>
                  <li>
                    <Link to="/video-file-sharing" className={linkClass}>
                      Video File Sharing
                    </Link>
                  </li>
                  <li>
                    <Link to="/password-protected-file-sharing" className={linkClass}>
                      Password-Protected File Sharing
                    </Link>
                  </li>
                  <li>
                    <Link to="/expire-and-one-time-download" className={linkClass}>
                      Expiring and One-Time Downloads
                    </Link>
                  </li>
                  <li>
                    <Link to="/audio-file-sharing" className={linkClass}>
                      Audio File Sharing
                    </Link>
                  </li>
                  <li>
                    <Link to="/downloads" className={linkClass}>
                      Downloads
                    </Link>
                  </li>
                </ul>
              </div>

              <div className="flex flex-col gap-3">
                <h4 className={columnTitleClass}>Solutions</h4>
                <ul className="flex flex-col gap-2.5">
                  <li>
                    <Link to="/file-sharing-for-video-editors" className={linkClass}>
                      Video Editors
                    </Link>
                  </li>
                  <li>
                    <Link to="/file-sharing-for-photographers" className={linkClass}>
                      Photographers
                    </Link>
                  </li>
                  <li>
                    <Link to="/file-sharing-for-agencies" className={linkClass}>
                      Agencies
                    </Link>
                  </li>
                </ul>
              </div>

              <div className="flex flex-col gap-3">
                <h4 className={columnTitleClass}>Company</h4>
                <ul className="flex flex-col gap-2.5">
                  <li>
                    <Link to="/blog" className={linkClass}>
                      Blog
                    </Link>
                  </li>
                  <li>
                    <Link to="/about" className={linkClass}>
                      About Us
                    </Link>
                  </li>
                  <li>
                    <Link to="/contact" className={linkClass}>
                      Contact Us
                    </Link>
                  </li>
                  <li>
                    <button type="button" onClick={() => setIsFeedbackModalOpen(true)} className={`${linkClass} text-left`}>
                      Feedback
                    </button>
                  </li>
                </ul>
              </div>

              <div className="flex flex-col gap-3">
                <h4 className={columnTitleClass}>Legal</h4>
                <ul className="flex flex-col gap-2.5">
                  <li>
                    <Link to="/terms" className={linkClass}>
                      Terms of Service
                    </Link>
                  </li>
                  <li>
                    <Link to="/privacy" className={linkClass}>
                      Privacy Policy
                    </Link>
                  </li>
                  <li>
                    <Link to="/acceptable-use" className={linkClass}>
                      Acceptable Use Policy
                    </Link>
                  </li>
                  <li>
                    <Link to="/cookie-policy" className={linkClass}>
                      Cookie Policy
                    </Link>
                  </li>
                </ul>
              </div>
            </div>
          </div>

          <div className="mt-10 pt-8 border-t border-[#EEF2FA] dark:border-white/10">
            <p className="text-[#9aa3b8] dark:text-gray-500 text-[13px] font-medium">
              © 2026 SendByCloud. All rights reserved.
            </p>
          </div>
        </div>
      </footer>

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
    </section>
  );
};

export default Footer;
