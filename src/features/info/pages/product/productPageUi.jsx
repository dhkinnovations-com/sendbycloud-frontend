import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { ChevronDown } from 'lucide-react';

export const containerVariants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { staggerChildren: 0.08 } },
};

export const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.55, ease: [0.25, 0.46, 0.45, 0.94] },
  },
};

export const AmbientGlow = () => (
  <div className="fixed top-[-20%] left-1/2 w-[900px] h-[900px] -translate-x-1/2 bg-[radial-gradient(circle,rgba(46,61,142,0.05)_0%,transparent_70%)] dark:bg-[radial-gradient(circle,rgba(255,255,255,0.03)_0%,transparent_70%)] pointer-events-none z-0 mix-blend-multiply dark:mix-blend-screen animate-pulse duration-[8000ms]" />
);

export const PageShell = ({ children }) => (
  <div className="min-h-screen bg-slate-50 dark:bg-zinc-950 text-slate-900 dark:text-white font-sans selection:bg-[var(--sbc-primary-600)]/30 overflow-x-hidden pt-24">
    <AmbientGlow />
    {children}
  </div>
);

const btnPrimary =
  'inline-flex items-center justify-center gap-2 px-8 py-4 bg-[var(--sbc-primary-600)] hover:bg-[var(--sbc-primary-700)] dark:bg-[var(--sbc-primary-600)] dark:hover:bg-[var(--sbc-primary-700)] text-white text-[16px] font-semibold rounded-xl transition-all hover:-translate-y-0.5';
const btnSecondary =
  'inline-flex items-center justify-center px-8 py-4 border border-slate-300 dark:border-white/10 hover:border-[#2e3d8e] dark:hover:border-blue-500 text-slate-700 dark:text-[#8b92b3] hover:text-[#2e3d8e] dark:hover:text-white text-[16px] font-semibold rounded-xl transition-all bg-transparent';

export const PrimaryCta = ({ children, to = '/', onClick, className = '' }) => {
  const props = { className: `${btnPrimary} ${className}` };
  if (to.startsWith('http')) {
    return (
      <a href={to} {...props} onClick={onClick}>
        {children}
      </a>
    );
  }
  return (
    <Link to={to} {...props} onClick={onClick}>
      {children}
    </Link>
  );
};

export const SecondaryCta = ({ children, to = '/register', onClick, className = '' }) => (
  <Link to={to} className={`${btnSecondary} ${className}`} onClick={onClick}>
    {children}
  </Link>
);

export const Eyebrow = ({ children }) => (
  <span className="block text-xs font-semibold tracking-[0.12em] uppercase text-slate-500 dark:text-white/60 mb-4">
    {children}
  </span>
);

export const SectionHeading = ({ children, className = '' }) => (
  <h2
    className={`text-[clamp(26px,3.5vw,40px)] font-bold tracking-tight leading-[1.1] ${className}`}
  >
    {children}
  </h2>
);

export const Prose = ({ children, className = '' }) => (
  <p className={`text-[16px] md:text-[17px] text-slate-600 dark:text-[#8b92b3] leading-[1.75] ${className}`}>
    {children}
  </p>
);

export const FAQItem = ({ question, answer }) => {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <div className="border-b border-slate-200 dark:border-white/10">
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="w-full py-6 flex items-center justify-between text-left focus:outline-none"
        aria-expanded={isOpen}
      >
        <span className="text-lg font-semibold text-slate-900 dark:text-white pr-4">{question}</span>
        <ChevronDown
          className={`w-5 h-5 text-slate-500 dark:text-[#8b92b3] transition-transform duration-300 flex-shrink-0 ${
            isOpen ? 'rotate-180' : ''
          }`}
        />
      </button>
      <motion.div
        initial={false}
        animate={{ height: isOpen ? 'auto' : 0, opacity: isOpen ? 1 : 0 }}
        transition={{ duration: 0.3 }}
        className="overflow-hidden"
      >
        <div className="pb-6 text-slate-600 dark:text-[#8b92b3] leading-relaxed">{answer}</div>
      </motion.div>
    </div>
  );
};

export const FaqSection = ({ title = 'Frequently Asked Questions', items }) => (
  <section className="py-20 md:py-28 px-5 bg-slate-100/50 dark:bg-zinc-900/30">
    <motion.div
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, margin: '-100px' }}
      variants={containerVariants}
      className="max-w-[800px] mx-auto"
    >
      <motion.div variants={itemVariants} className="text-center mb-16">
        <SectionHeading>{title}</SectionHeading>
      </motion.div>
      <motion.div variants={itemVariants} className="border-t border-slate-200 dark:border-white/10">
        {items.map((item) => (
          <FAQItem key={item.q} question={item.q} answer={item.a} />
        ))}
      </motion.div>
    </motion.div>
  </section>
);

export const buildFaqJsonLd = (items) => ({
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: items.map(({ q, a }) => ({
    '@type': 'Question',
    name: q,
    acceptedAnswer: { '@type': 'Answer', text: a },
  })),
});