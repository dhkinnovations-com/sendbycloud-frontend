import React from 'react';
import { Helmet } from 'react-helmet-async';
import { ChevronRight, FileText } from 'lucide-react';
import { motion } from 'framer-motion';
import { cookieData } from './siteCookiesData';
import Footer from '../../../shared/components/Footer';

const CookiePolicy = () => {
    const renderFormattedText = (text) => {
        if (!text) return '';
        const regex = /((?:https?:\/\/[^\s]+)|(?:[a-zA-Z0-9._-]+@[a-zA-Z0-9._-]+\.[a-zA-Z0-9._-]+))/g;
        const parts = text.split(regex);
        return (
            <>
                {parts.map((part, i) => {
                    if (!part) return null;
                    if (part.includes('@') && !part.startsWith('http')) {
                        return (
                            <a key={i} href={`mailto:${part}`} className="text-[#2e3d8e] dark:text-blue-400 hover:underline font-semibold">
                                {part}
                            </a>
                        );
                    } else if (part.startsWith('http')) {
                        return (
                            <a key={i} href={part} target="_blank" rel="noopener noreferrer" className="text-[#2e3d8e] dark:text-blue-400 hover:underline font-semibold">
                                {part}
                            </a>
                        );
                    }
                    return part;
                })}
            </>
        );
    };

    const renderParagraph = (paragraph) => {
        if (!paragraph) return null;

        // 1. Check for bullet list item
        const isBullet = paragraph.startsWith('•\t') || paragraph.startsWith('• ');
        if (isBullet) {
            const cleanedText = paragraph.replace(/^[•\t\s]+/, '');
            return (
                <div className="relative pl-6 text-[14.5px] sm:text-[15px] text-slate-600 dark:text-[#8b92b3] leading-relaxed mb-2.5">
                    <span className="absolute left-1.5 top-[0.65em] w-1.5 h-1.5 rounded-full bg-blue-600 dark:bg-[#4f6ef7]" />
                    <span>{renderFormattedText(cleanedText)}</span>
                </div>
            );
        }

        // 2. Check for subheading (e.g., 2.1, 13.2)
        const isSubheading = /^\d+\.\d+/.test(paragraph);
        if (isSubheading) {
            return (
                <h3 className="text-[15px] sm:text-[16px] font-bold text-slate-900 dark:text-white mt-6 mb-3 tracking-tight">
                    {renderFormattedText(paragraph)}
                </h3>
            );
        }

        // 3. Check for notice or warning box
        const hasDoubleSpace = paragraph.includes('  ');
        if (hasDoubleSpace) {
            const parts = paragraph.split('  ');
            const title = parts[0];
            const body = parts.slice(1).join('  ');

            // Verify if title is fully uppercase (contains at least one letter and no lowercase)
            const isUppercase = /[A-Z]/.test(title) && title === title.toUpperCase();
            if (isUppercase) {
                const isWarning = /NOT A BACKUP|DATA LOSS|DELETED OR EXPIRED|SECURITY DISCLAIMER|DISCLAIMER OF WARRANTIES|LIMITATION OF LIABILITY|CLASS-ACTION WAIVER|ACKNOWLEDGEMENT/.test(title);

                if (isWarning) {
                    return (
                        <div className="bg-orange-500/[0.04] dark:bg-[#ff6b2b]/[0.04] border border-orange-500/10 dark:border-[#ff6b2b]/15 border-l-[3px] border-l-[#ff6b2b] rounded-xl p-4 my-4">
                            <p className="text-[13.5px] text-slate-650 dark:text-[#8b92b3] leading-[1.8]">
                                <strong className="text-slate-900 dark:text-white font-semibold mr-1.5">{title}</strong>
                                {renderFormattedText(body)}
                            </p>
                        </div>
                    );
                } else {
                    return (
                        <div className="bg-[var(--sbc-primary-600)]/[0.04] dark:bg-blue-400/[0.04] border border-[#2e3d8e]/10 dark:border-blue-400/15 border-l-[3px] border-l-[#2e3d8e] dark:border-l-blue-400 rounded-xl p-4 my-4">
                            <p className="text-[13.5px] text-slate-650 dark:text-[#8b92b3] leading-[1.8]">
                                <strong className="text-slate-900 dark:text-white font-semibold mr-1.5">{title}</strong>
                                {renderFormattedText(body)}
                            </p>
                        </div>
                    );
                }
            }
        }

        // Default paragraph
        return (
            <p className="text-[14.5px] sm:text-[15px] text-slate-600 dark:text-[#8b92b3] leading-[1.8] mb-3">
                {renderFormattedText(paragraph)}
            </p>
        );
    };

    return (
        <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-zinc-950 dark:text-white pt-[120px] lg:pt-[150px] relative overflow-hidden font-sans transition-colors duration-300">
      <Helmet>
        <title>Cookie Policy | SendByCloud</title>
        <meta name="description" content="SendByCloud Cookie Policy." />
        <link rel="canonical" href="https://www.sendbycloud.com/cookie-policy" />
        <meta name="robots" content="noindex, follow" />
      </Helmet>
            {/* Ambient Background Lights - using radial-gradient instead of blur() for Safari perf */}
            <div className="absolute top-0 right-0 w-[700px] h-[700px] pointer-events-none" style={{ background: 'radial-gradient(circle at top right, rgba(147,197,253,0.18) 0%, transparent 65%)' }} />
            <div className="absolute bottom-0 left-0 w-[600px] h-[600px] pointer-events-none" style={{ background: 'radial-gradient(circle at bottom left, rgba(129,140,248,0.15) 0%, transparent 65%)' }} />

            <div className="max-w-6xl mx-auto w-full relative z-10 pb-32 px-6 lg:px-12">

                {/* Header */}
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.6 }}
                    className="mb-12"
                >

                    <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black tracking-tight leading-[1.1] text-transparent bg-clip-text bg-gradient-to-br from-slate-900 via-slate-800 to-indigo-900 dark:from-white dark:via-zinc-100 dark:to-zinc-500 mb-4">
                        Cookie Policy
                    </h1>
                    <p className="text-[13px] font-bold text-slate-500 dark:text-zinc-400 flex items-center gap-2">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                        Last updated: <strong className="text-slate-800 dark:text-zinc-200 font-semibold">PENDING LEGAL APPROVAL — draft (not published)</strong>
                    </p>
                </motion.div>

                {/* Content Container */}
                <motion.div
                    initial={{ opacity: 0, y: 30 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.8, delay: 0.2 }}
                    className="bg-white dark:bg-zinc-900 border border-slate-100 dark:border-zinc-800/80 rounded-[32px] p-6 sm:p-10 lg:p-12 shadow-[0_20px_50px_rgba(0,0,0,0.02)] dark:shadow-none relative overflow-y-auto max-h-[70vh] scrollbar-thin scrollbar-thumb-slate-200 dark:scrollbar-thumb-zinc-700"
                >
                    {/* Soft interior card accent */}
                    <div className="absolute top-0 right-0 w-64 h-64 pointer-events-none" style={{ background: 'radial-gradient(circle at top right, rgba(46,61,142,0.07) 0%, transparent 70%)' }} />

                    <div className="space-y-10 relative z-10 text-[14.5px] sm:text-[15px] leading-relaxed">
                        {cookieData && cookieData.map((section, index) => (
                            <React.Fragment key={index}>
                                <section className="group">
                                    <h2 className="text-[18px] sm:text-[20px] font-black text-slate-900 dark:text-white mb-3 flex items-center gap-2.5 tracking-tight">
                                        <span className="text-[#2e3d8e] dark:text-blue-400 font-black">{section.id && section.id.includes('section-') ? section.id.replace('section-', '') + '.' : ''}</span> {section.title}
                                    </h2>
                                    <div className="text-slate-600 dark:text-[#8b92b3] font-medium pl-8 space-y-4">
                                        {section.content.map((paragraph, pIndex) => (
                                            <React.Fragment key={pIndex}>
                                                {renderParagraph(paragraph)}
                                            </React.Fragment>
                                        ))}
                                    </div>
                                </section>

                                {index < cookieData.length - 1 && (
                                    <div className="h-px w-full bg-gradient-to-r from-slate-100 via-slate-100 to-transparent dark:from-zinc-800/50 dark:via-zinc-800/50 dark:to-transparent" />
                                )}
                            </React.Fragment>
                        ))}
                    </div>
                </motion.div>

                <p className="text-center text-slate-400 dark:text-zinc-500 mt-12 text-[13px] font-bold">
                    Have questions regarding our cookie policy?
                    <a href="/contact" className="text-[#2e3d8e] dark:text-blue-400 hover:underline transition-colors font-bold group inline-flex items-center gap-1 ml-1.5">
                        Contact Support
                        <ChevronRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                    </a>
                </p>

            </div>
            <Footer />
        </div>
    );
};

export default CookiePolicy;
