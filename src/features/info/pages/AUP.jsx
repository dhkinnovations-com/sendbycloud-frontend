import React, { useEffect } from 'react';
import { Helmet } from 'react-helmet-async';
import { motion } from 'framer-motion';
import { ChevronRight } from 'lucide-react';
import { aupData } from './aupData';
import Footer from '../../../shared/components/Footer';

const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
        opacity: 1,
        transition: { staggerChildren: 0.1 }
    }
};

const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: {
        opacity: 1,
        y: 0,
        transition: { duration: 0.6, ease: [0.25, 0.46, 0.45, 0.94] }
    }
};

const AUP = () => {
    useEffect(() => {
        window.scrollTo(0, 0);
    }, []);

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

    // Parser for paragraphs to detect notices, warnings, lists, and subheadings
    const renderParagraph = (paragraph) => {
        if (!paragraph) return null;

        // 1. Check for bullet list item
        const isBullet = paragraph.startsWith('•\t') || paragraph.startsWith('• ');
        if (isBullet) {
            const cleanedText = paragraph.replace(/^[•\t\s]+/, '');
            return (
                <div className="relative pl-6 text-[14px] text-slate-650 dark:text-[#8b92b3] leading-relaxed mb-2.5">
                    <span className="absolute left-1 top-[0.65em] w-1.5 h-1.5 rounded-full bg-blue-600 dark:bg-[#4f6ef7]" />
                    <span>{renderFormattedText(cleanedText)}</span>
                </div>
            );
        }

        // 2. Check for subheading (e.g., 2.1, 13.2)
        const isSubheading = /^\d+\.\d+/.test(paragraph);
        if (isSubheading) {
            return (
                <h3 className="text-[14px] font-bold text-slate-900 dark:text-white mt-8 mb-3 tracking-tight">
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
                const isWarning = /NOT A BACKUP|DATA LOSS|DELETED OR EXPIRED|SECURITY DISCLAIMER|DISCLAIMER OF WARRANTIES|LIMITATION OF LIABILITY|CLASS-ACTION WAIVER|ACKNOWLEDGEMENT|SENSITIVE AND REGULATED DATA/.test(title);

                if (isWarning) {
                    return (
                        <div className="bg-orange-500/[0.04] dark:bg-[#ff6b2b]/[0.04] border border-orange-500/10 dark:border-[#ff6b2b]/15 border-l-[3px] border-l-[#ff6b2b] rounded-xl p-[1.1rem] pl-[1.35rem] pr-[1.35rem] my-6">
                            <p className="text-[13px] text-slate-650 dark:text-[#8b92b3] leading-[1.8]">
                                <strong className="text-slate-900 dark:text-white font-semibold mr-1.5">{title}</strong>
                                {renderFormattedText(body)}
                            </p>
                        </div>
                    );
                } else {
                    return (
                        <div className="bg-[var(--sbc-primary-600)]/[0.04] dark:bg-blue-400/[0.04] border border-[#2e3d8e]/10 dark:border-blue-400/15 border-l-[3px] border-l-[#2e3d8e] dark:border-l-blue-400 rounded-xl p-[1.1rem] pl-[1.35rem] pr-[1.35rem] my-6">
                            <p className="text-[13px] text-slate-650 dark:text-[#8b92b3] leading-[1.8]">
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
            <p className="text-[14px] text-slate-650 dark:text-[#8b92b3] leading-[1.85] mb-4">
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
                                <td className="py-[0.85rem] text-slate-605 dark:text-[#8b92b3] text-[14px] align-top">
                                    {pair.value.includes('@') && !pair.value.startsWith('http') ? (
                                        <a href={`mailto:${pair.value}`} className="text-[#2e3d8e] dark:text-blue-400 hover:underline font-semibold">
                                            {pair.value}
                                        </a>
                                    ) : pair.value.startsWith('http') ? (
                                        <a href={pair.value} target="_blank" rel="noopener noreferrer" className="text-[#2e3d8e] dark:text-blue-400 hover:underline font-semibold">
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

    // Render resource limits table for Section 16
    const renderResourceTable = (content) => {
        let tableEndIndex = content.length;
        for (let i = 5; i < content.length; i++) {
            if (/^\d+\.\d+/.test(content[i])) { // matches "16.2"
                tableEndIndex = i;
                break;
            }
        }

        const headers = content.slice(2, 5);
        const tableData = content.slice(5, tableEndIndex);

        const rows = [];
        for (let i = 0; i < tableData.length; i += 3) {
            rows.push({
                resource: tableData[i],
                position: tableData[i + 1],
                notes: tableData[i + 2]
            });
        }

        const preTable = content.slice(0, 2);
        const postTable = content.slice(tableEndIndex);

        return (
            <>
                {preTable.map((p, i) => <React.Fragment key={`pre-${i}`}>{renderParagraph(p)}</React.Fragment>)}

                <div className="overflow-x-auto w-full my-6 border border-slate-200 dark:border-white/10 rounded-xl shadow-sm">
                    <table className="w-full text-left border-collapse min-w-[700px]">
                        <thead className="bg-[#1e293b] text-white">
                            <tr>
                                <th className="py-3 px-4 font-semibold text-[14px] w-[25%] border-r border-white/10">{headers[0]}</th>
                                <th className="py-3 px-4 font-semibold text-[14px] w-[40%] border-r border-white/10">{headers[1]}</th>
                                <th className="py-3 px-4 font-semibold text-[14px] w-[35%]">{headers[2]}</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200 dark:divide-white/10">
                            {rows.map((row, idx) => (
                                <tr key={idx} className="bg-white dark:bg-zinc-900/50 hover:bg-slate-50 dark:hover:bg-zinc-800/50 transition-colors">
                                    <td className="py-3 px-4 text-[14px] font-medium text-slate-900 dark:text-white border-r border-slate-200 dark:border-white/10 align-top">
                                        {renderFormattedText(row.resource)}
                                    </td>
                                    <td className="py-3 px-4 text-[14px] text-slate-650 dark:text-[#8b92b3] border-r border-slate-200 dark:border-white/10 align-top">
                                        {renderFormattedText(row.position)}
                                    </td>
                                    <td className="py-3 px-4 text-[14px] text-slate-650 dark:text-[#8b92b3] align-top italic">
                                        {renderFormattedText(row.notes)}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>

                {postTable.map((p, i) => <React.Fragment key={`post-${i}`}>{renderParagraph(p)}</React.Fragment>)}
            </>
        );
    };

    return (
        <div className="min-h-screen bg-slate-50 dark:bg-zinc-950 text-slate-900 dark:text-white font-sans selection:bg-[var(--sbc-primary-600)]/30 overflow-x-hidden pt-24">
      <Helmet>
        <title>Acceptable Use Policy | SendByCloud</title>
        <meta name="description" content="SendByCloud Acceptable Use Policy." />
        <link rel="canonical" href="https://www.sendbycloud.com/acceptable-use" />
        <meta name="robots" content="index, follow" />
      </Helmet>

            {/* Background ambient glow matching About.jsx */}
            <div className="fixed top-[-20%] left-1/2 w-[900px] h-[900px] -translate-x-1/2 bg-[radial-gradient(circle,rgba(46,61,142,0.05)_0%,transparent_70%)] dark:bg-[radial-gradient(circle,rgba(255,255,255,0.03)_0%,transparent_70%)] pointer-events-none z-0 mix-blend-multiply dark:mix-blend-screen animate-pulse duration-[8000ms]" />

            <main className="relative z-10">
                {/* HERO */}
                <section className="pt-24 pb-20 md:pt-32 md:pb-28 px-5">
                    <motion.div
                        initial="hidden" animate="visible" variants={containerVariants}
                        className="max-w-[1000px] mx-auto text-center"
                    >
                        <motion.span variants={itemVariants} className="block text-[11px] font-semibold tracking-[0.12em] uppercase text-slate-500 dark:text-white/60 mb-6">
                            Acceptable Use Policy
                        </motion.span>

                        <motion.h1 variants={itemVariants} className="text-[clamp(32px,5vw,64px)] font-bold tracking-tight leading-[1.05] text-slate-900 dark:text-white mb-6">
                            Acceptable Use Policy &<br /><em className="italic text-[#2e3d8e] font-semibold pr-2">Free Tier Fair Use Policy.</em>
                        </motion.h1>

                        <motion.p variants={itemVariants} className="text-[14px] md:text-base text-slate-550 dark:text-[#8b92b3] max-w-[620px] mx-auto leading-[1.65] mb-10">
                            Last updated: <strong className="text-slate-800 dark:text-white font-semibold">16th June 2026</strong>
                        </motion.p>
                    </motion.div>
                </section>

                {/* Content Container */}
                <section className="pb-28 px-5">
                    <motion.div
                        initial="hidden"
                        animate="visible"
                        variants={containerVariants}
                        className="max-w-[1000px] mx-auto w-full relative z-10 text-[15px]"
                    >
                        {aupData && aupData.map((section, index) => {
                            const isIntro = section.id === 'intro' || section.id === 'part';
                            const isContactSection = section.id === 'section-8' || section.id === 'section-31';
                            const isResourceSection = section.id === 'section-16';

                            return (
                                <motion.div
                                    variants={itemVariants}
                                    key={index}
                                    id={section.id}
                                    className="py-12 border-b border-slate-200/60 dark:border-white/5 last:border-b-0"
                                >
                                    {isIntro ? (
                                        <div className="space-y-4">
                                            {/* Render introduction text */}
                                            {section.content.map((paragraph, pIndex) => (
                                                <React.Fragment key={pIndex}>
                                                    {renderParagraph(paragraph)}
                                                </React.Fragment>
                                            ))}
                                        </div>
                                    ) : (
                                        <div>
                                            {/* Section Header */}
                                            <div className="mb-6">
                                                <span className="block text-[11px] font-semibold tracking-[0.12em] uppercase text-slate-500 dark:text-white/60 mb-2">
                                                    Section {section.id && section.id.includes('section-') ? section.id.replace('section-', '').padStart(2, '0') : ''}
                                                </span>
                                                <h2 className="text-[clamp(18px,2.5vw,24px)] font-bold tracking-tight leading-[1.2] text-slate-900 dark:text-white">
                                                    {section.title}
                                                </h2>
                                            </div>

                                            <div className="space-y-4">
                                                {isResourceSection ? (
                                                    renderResourceTable(section.content)
                                                ) : isContactSection && section.title.includes("Contact") && Array.isArray(section.content) && section.content.length > 2 && section.content[1].length < 50 ? (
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
                                </motion.div>
                            );
                        })}

                        {/* Contact Bar */}
                        <motion.div
                            variants={itemVariants}
                            className="text-center text-slate-500 dark:text-[#9ba3c4] mt-16 pt-8 border-t border-slate-200/60 dark:border-white/5 text-[14.5px] font-medium"
                        >
                            Have questions regarding our acceptable use policy?
                            <a href="/contact" className="text-[#2e3d8e] dark:text-blue-400 hover:underline transition-colors font-semibold group inline-flex items-center gap-1 ml-1.5">
                                Contact Support
                                <ChevronRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                            </a>
                        </motion.div>
                    </motion.div>
                </section>
            </main>
            <Footer />
        </div>
    );
};

export default AUP;
