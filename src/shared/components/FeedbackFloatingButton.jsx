import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { MessageSquare, X } from 'lucide-react';
import FeedbackModal from '../../features/home/components/FeedbackModal';

/** Site-wide feedback FAB (replaces Sentry "Report a Bug" widget). */
export default function FeedbackFloatingButton() {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className="hidden sm:flex fixed bottom-6 right-6 z-[200] flex-col items-end pointer-events-none">
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            className="mb-4 w-[340px] pointer-events-auto origin-bottom-right"
          >
            <FeedbackModal isOpen onClose={() => setIsOpen(false)} />
          </motion.div>
        )}
      </AnimatePresence>

      <motion.button
        type="button"
        onClick={() => setIsOpen((open) => !open)}
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        aria-expanded={isOpen}
        aria-label={isOpen ? 'Close feedback' : 'Open feedback'}
        className="h-12 px-5 bg-[var(--sbc-primary-600)] hover:bg-[var(--sbc-primary-700)] text-white rounded-full flex items-center justify-center gap-2 shadow-2xl transition-colors pointer-events-auto font-bold"
      >
        {isOpen ? <X className="w-5 h-5" /> : <MessageSquare className="w-5 h-5" />}
        <span>{isOpen ? 'Close' : 'Feedback'}</span>
      </motion.button>
    </div>
  );
}
