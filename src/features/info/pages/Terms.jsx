import React from 'react';
import { motion } from 'framer-motion';
import { ChevronRight } from 'lucide-react';
import { termsData } from './termsData';
import Footer from '../../../shared/components/Footer';

const Terms = () => {
    // Parser for definitions, emails, and URLs
    const renderFormattedText = (text) => {
        if (!text) return '';

        // 1. Format definition terms (smart quotes “Term” followed by means/has)
        const defRegex = /^(“[^”]+”)( means| has the meaning)/;
        let formattedText = text;
        let termPrefix = null;

        if (defRegex.test(text)) {
            const match = text.match(defRegex);
            const term = match[1]; // “Term”
            formattedText = text.substring(term.length);
            termPrefix = <strong className="text-slate-900 dark:text-white font-semibold">{term}</strong>;
        }

        // 2. Format links and emails
        const regex = /((?:https?:\/\/[^\s]+)|(?:[a-zA-Z0-9._-]+@[a-zA-Z0-9._-]+\.[a-zA-Z0-9._-]+))/g;
        const parts = formattedText.split(regex);

        return (
            <>
                {termPrefix}
                {parts.map((part, i) => {
                    if (!part) return null;
                    if (part.includes('@') && !part.startsWith('http')) {
                        return (
                            <a key={i} href={`mailto:${part}`} className="text-blue-600 dark:text-[#4f6ef7] hover:underline font-semibold">
                                {part}
                            </a>
                        );
                    } else if (part.startsWith('http')) {
                        return (
                            <a key={i} href={part} target="_blank" rel="noopener noreferrer" className="text-blue-600 dark:text-[#4f6ef7] hover:underline font-semibold">
                                {part}
                            </a>
                        );
                    }
                    return part;
                })}
            </>
        );
    };

    // Parser for paragraphs to detect notices, warnings, lists, and subheadings
    const renderParagraph = (paragraph) => {
        if (!paragraph) return null;

        // 1. Check for bullet list item
        const isBullet = paragraph.startsWith('•\t') || paragraph.startsWith('• ');
        if (isBullet) {
            const cleanedText = paragraph.replace(/^[•\t\s]+/, '');
            return (
                <div className="relative pl-6 text-[15px] text-slate-600 dark:text-[#8b92b3] leading-relaxed mb-2.5">
                    <span className="absolute left-1 top-[0.65em] w-1.5 h-1.5 rounded-full bg-blue-600 dark:bg-[#4f6ef7]" />
                    <span>{renderFormattedText(cleanedText)}</span>
                </div>
            );
        }

        // 2. Check for subheading (e.g., 2.1, 13.2)
        const isSubheading = /^\d+\.\d+/.test(paragraph);
        if (isSubheading) {
            return (
                <h3 className="text-[15px] font-bold text-slate-900 dark:text-white mt-8 mb-3 tracking-tight">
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
                        <div className="bg-orange-500/[0.04] dark:bg-[#ff6b2b]/[0.04] border border-orange-500/10 dark:border-[#ff6b2b]/15 border-l-[3px] border-l-[#ff6b2b] rounded-xl p-[1.1rem] pl-[1.35rem] pr-[1.35rem] my-6">
                            <p className="text-[13.5px] text-slate-650 dark:text-[#8b92b3] leading-[1.8]">
                                <strong className="text-slate-900 dark:text-white font-semibold mr-1.5">{title}</strong>
                                {renderFormattedText(body)}
                            </p>
                        </div>
                    );
                } else {
                    return (
                        <div className="bg-blue-500/[0.04] dark:bg-[#4f6ef7]/[0.04] border border-blue-500/10 dark:border-[#4f6ef7]/15 border-l-[3px] border-l-[#4f6ef7] rounded-xl p-[1.1rem] pl-[1.35rem] pr-[1.35rem] my-6">
                            <p className="text-[14px] text-slate-650 dark:text-[#8b92b3] leading-[1.8]">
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
            <p className="text-[15px] text-slate-600 dark:text-[#8b92b3] leading-[1.85] mb-4">
                {renderFormattedText(paragraph)}
            </p>
        );
    };

    // Render registered contact details table
    const renderContactTable = (content) => {
        const contactPairs = [];
        for (let i = 1; i < content.length; i += 2) {
            if (content[i] && content[i + 1]) {
                contactPairs.push({
                    label: content[i],
                    value: content[i + 1]
                });
            }
        }

        return (
            <div className="overflow-x-auto w-full my-6">
                <table className="w-full border-collapse">
                    <tbody>
                        {contactPairs.map((pair, pIdx) => (
                            <tr key={pIdx} className="border-b border-slate-100 dark:border-white/5 last:border-b-0">
                                <td className="py-[0.85rem] font-semibold text-slate-900 dark:text-white text-[14px] w-[45%] pr-4 align-top">
                                    {pair.label}
                                </td>
                                <td className="py-[0.85rem] text-slate-600 dark:text-[#8b92b3] text-[14px] align-top">
                                    {pair.value.includes('@') && !pair.value.startsWith('http') ? (
                                        <a href={`mailto:${pair.value}`} className="text-blue-600 dark:text-[#4f6ef7] hover:underline font-semibold">
                                            {pair.value}
                                        </a>
                                    ) : pair.value.startsWith('http') ? (
                                        <a href={pair.value} target="_blank" rel="noopener noreferrer" className="text-blue-600 dark:text-[#4f6ef7] hover:underline font-semibold">
                                            {pair.value}
                                        </a>
                                    ) : (
                                        pair.value
                                    )}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        );
    };

    return (
        <div className="min-h-screen bg-slate-50 text-slate-700 dark:bg-zinc-950 dark:text-[#8b92b3] pt-[120px] lg:pt-[150px] relative overflow-hidden font-sans transition-colors duration-300">
            {/* Ambient Background Lights */}
            <div className="absolute top-[-10%] left-1/2 -translate-x-1/2 w-[1000px] h-[1000px] pointer-events-none rounded-full dark:opacity-100 opacity-60 transition-opacity duration-300" style={{ background: 'radial-gradient(circle, rgba(79,110,247,0.08) 0%, transparent 70%)' }} />
            <div className="absolute bottom-[-10%] left-[-10%] w-[600px] h-[600px] pointer-events-none rounded-full dark:opacity-100 opacity-60 transition-opacity duration-300" style={{ background: 'radial-gradient(circle, rgba(129,140,248,0.06) 0%, transparent 65%)' }} />

            {/* Header / Hero Section */}
            <div className="max-w-[720px] mx-auto w-full relative z-10 px-6 pt-8 pb-12 text-center">
                {/* Hero Badge */}
                <motion.div
                    initial={{ opacity: 0, y: 15 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.6 }}
                    className="inline-flex items-center gap-2 text-[11px] font-bold tracking-widest uppercase text-blue-600 bg-blue-500/10 border border-blue-500/20 dark:text-[#4f6ef7] dark:bg-[#4f6ef7]/10 dark:border-[#4f6ef7]/20 px-4 py-1.5 rounded-full mb-6"
                >
                    <span className="w-1.5 h-1.5 rounded-full bg-blue-600 dark:bg-[#4f6ef7] animate-pulse" />
                    Legal
                </motion.div>

                {/* Main Heading */}
                <motion.h1
                    initial={{ opacity: 0, y: 15 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.6, delay: 0.08 }}
                    className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-slate-900 dark:text-white mb-4 leading-none"
                >
                    Terms of <em className="not-italic text-blue-600 dark:text-[#4f6ef7] font-semibold">Service.</em>
                </motion.h1>

                {/* Last Updated Meta */}
                <motion.p
                    initial={{ opacity: 0, y: 15 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.6, delay: 0.16 }}
                    className="text-[13.5px] font-medium text-slate-500 dark:text-[#9ba3c4] flex items-center justify-center gap-1.5"
                >
                    Last updated: <strong className="text-slate-800 dark:text-white font-semibold">16 June 2025</strong>
                </motion.p>
            </div>

            {/* Content Container */}
            <motion.div
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.8, delay: 0.2 }}
                className="max-w-[720px] mx-auto w-full relative z-10 pb-20 px-6 text-[15px]"
            >
                {termsData && termsData.map((section, index) => {
                    const isIntro = section.id === 'intro';
                    const isContactSection = section.id === 'section-31';

                    return (
                        <div
                            key={index}
                            id={section.id}
                            className="py-12 border-b border-slate-200/60 dark:border-white/5 last:border-b-0"
                        >
                            {isIntro ? (
                                <div className="space-y-4">
                                    <span className="block text-[12px] font-black tracking-widest text-slate-400 dark:text-[#9ba3c4] uppercase mb-0.5">
                                        {section.content[0]}
                                    </span>
                                    <span className="block text-[12px] font-black tracking-widest text-slate-400 dark:text-[#9ba3c4] uppercase mb-4">
                                        {section.content[1]}
                                    </span>
                                    {/* Render introduction text */}
                                    {renderParagraph(section.content[2])}
                                </div>
                            ) : (
                                <div>
                                    {/* Section Header */}
                                    <div className="mb-6">
                                        <span className="block text-[12px] font-bold text-blue-600 dark:text-[#4f6ef7] tracking-widest uppercase mb-1">
                                            {section.id && section.id.includes('section-') ? section.id.replace('section-', '').padStart(2, '0') : ''}
                                        </span>
                                        <h2 className="text-[20px] sm:text-[24px] font-extrabold text-slate-900 dark:text-white tracking-tight leading-snug">
                                            {section.title}
                                        </h2>
                                    </div>

                                    <div className="space-y-4">
                                        {isContactSection ? (
                                            <>
                                                <p className="text-[15px] text-slate-650 dark:text-[#8b92b3] leading-relaxed mb-6">
                                                    {renderFormattedText(section.content[0])}
                                                </p>
                                                {renderContactTable(section.content)}
                                            </>
                                        ) : (
                                            section.content.map((paragraph, pIndex) => (
                                                <React.Fragment key={pIndex}>
                                                    {renderParagraph(paragraph)}
                                                </React.Fragment>
                                            ))
                                        )}
                                    </div>
                                </div>
                            )}
                        </div>
                    );
                })}

                {/* Contact Bar */}
                <div className="text-center text-slate-500 dark:text-[#9ba3c4] mt-16 pt-8 border-t border-slate-200/60 dark:border-white/5 text-[14.5px] font-medium">
                    Have questions regarding these terms? 
                    <a href="/contact" className="text-blue-600 dark:text-[#4f6ef7] hover:underline transition-colors font-semibold group inline-flex items-center gap-1 ml-1.5">
                        Contact Support
                        <ChevronRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                    </a>
                </div>
            </motion.div>
            <Footer />
        </div>
    );
};

export default Terms;
