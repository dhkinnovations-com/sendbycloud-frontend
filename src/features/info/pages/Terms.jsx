import React from 'react';
import { motion } from 'framer-motion';
import { CheckCircle2, ChevronRight, FileText } from 'lucide-react';

const Terms = () => {
    return (
        <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-zinc-950 dark:text-white pt-[120px] lg:pt-[150px] pb-32 px-6 lg:px-12 relative overflow-hidden font-sans transition-colors duration-300">
            {/* Ambient Background Lights - using radial-gradient instead of blur() for Safari perf */}
            <div className="absolute top-0 right-0 w-[700px] h-[700px] pointer-events-none" style={{background: 'radial-gradient(circle at top right, rgba(147,197,253,0.18) 0%, transparent 65%)'}} />
            <div className="absolute bottom-0 left-0 w-[600px] h-[600px] pointer-events-none" style={{background: 'radial-gradient(circle at bottom left, rgba(129,140,248,0.15) 0%, transparent 65%)'}} />

            <div className="max-w-4xl mx-auto w-full relative z-10">

                {/* Header */}
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.6 }}
                    className="mb-12"
                >
                    <div className="inline-flex items-center gap-2 px-3.5 py-1.5 bg-[#2e3d8e]/5 dark:bg-blue-500/10 border border-[#2e3d8e]/10 dark:border-blue-500/20 text-[#2e3d8e] dark:text-blue-400 font-black uppercase tracking-wider text-[11px] rounded-full shadow-sm mb-4">
                        <FileText className="w-3.5 h-3.5" /> Legal Information
                    </div>
                    <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black tracking-tight leading-[1.1] text-transparent bg-clip-text bg-gradient-to-br from-slate-900 via-slate-800 to-indigo-900 dark:from-white dark:via-zinc-100 dark:to-zinc-500 mb-4">
                        Terms of Service
                    </h1>
                    <p className="text-[13px] font-bold text-slate-500 dark:text-zinc-400 flex items-center gap-2">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                        Last updated: <strong className="text-slate-800 dark:text-zinc-200">October 24, 2023</strong>
                    </p>
                </motion.div>

                {/* Content Container */}
                <motion.div
                    initial={{ opacity: 0, y: 30 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.8, delay: 0.2 }}
                    className="bg-white dark:bg-zinc-900 border border-slate-100 dark:border-zinc-800/80 rounded-[32px] p-6 sm:p-10 lg:p-12 shadow-[0_20px_50px_rgba(0,0,0,0.02)] dark:shadow-none relative overflow-hidden"
                >
                    {/* Soft interior card accent */}
                    <div className="absolute top-0 right-0 w-64 h-64 pointer-events-none" style={{background: 'radial-gradient(circle at top right, rgba(46,61,142,0.07) 0%, transparent 70%)'}} />

                    <div className="space-y-10 relative z-10 text-[14.5px] sm:text-[15px] leading-relaxed">

                        <section className="group">
                            <h2 className="text-[18px] sm:text-[20px] font-black text-slate-900 dark:text-white mb-3 flex items-center gap-2.5 tracking-tight">
                                <span className="text-[#2e3d8e] dark:text-blue-400 font-black">01.</span> Agreement to Terms
                            </h2>
                            <p className="text-slate-600 dark:text-zinc-400 font-medium pl-8">
                                By accessing or using SendByCloud, you agree to be bound by these Terms and our Privacy Policy. If you do not agree to all of the terms and conditions outlined here, you may not access or use our services. We reserve the right to update these terms at any given time without prior notice.
                            </p>
                        </section>

                        <div className="h-px w-full bg-gradient-to-r from-slate-100 via-slate-100 to-transparent dark:from-zinc-800/50 dark:via-zinc-800/50 dark:to-transparent" />

                        <section className="group">
                            <h2 className="text-[18px] sm:text-[20px] font-black text-slate-900 dark:text-white mb-3 flex items-center gap-2.5 tracking-tight">
                                <span className="text-[#2e3d8e] dark:text-blue-400 font-black">02.</span> Service Usage and Transfers
                            </h2>
                            <p className="mb-5 text-slate-600 dark:text-zinc-400 font-medium pl-8">
                                Our service enables you to upload, host, share and transfer files ("Content"). You are completely responsible for the Content that you send via the Service.
                            </p>
                            <div className="pl-8 space-y-3.5">
                                {[
                                    "You must not upload viruses, malware, or any other malicious code.",
                                    "You must not share illegal or highly inappropriate content.",
                                    "Files are stored temporarily on our servers for the sole purpose of delivery and will be permanently deleted upon expiration of the transfer window."
                                ].map((item, idx) => (
                                    <div key={idx} className="flex items-start gap-3.5 p-4 rounded-2xl bg-slate-50 dark:bg-zinc-800/30 border border-slate-100/50 dark:border-zinc-800/50 hover:border-[#2e3d8e]/20 dark:hover:border-blue-500/20 transition-all duration-300 shadow-sm shadow-slate-100/10 dark:shadow-none">
                                        <CheckCircle2 className="w-5 h-5 text-[#2e3d8e] dark:text-blue-400 shrink-0 mt-0.5" />
                                        <span className="text-slate-700 dark:text-zinc-300 font-medium text-[13.5px] sm:text-[14px]">{item}</span>
                                    </div>
                                ))}
                            </div>
                        </section>

                        <div className="h-px w-full bg-gradient-to-r from-slate-100 via-slate-100 to-transparent dark:from-zinc-800/50 dark:via-zinc-800/50 dark:to-transparent" />

                        <section className="group">
                            <h2 className="text-[18px] sm:text-[20px] font-black text-slate-900 dark:text-white mb-3 flex items-center gap-2.5 tracking-tight">
                                <span className="text-[#2e3d8e] dark:text-blue-400 font-black">03.</span> User Accounts
                            </h2>
                            <p className="text-slate-600 dark:text-zinc-400 font-medium pl-8">
                                When you register an account with us, you guarantee that you are above the age of 18, and that the information you provide is accurate at all times. Premium subscriptions are billed in advance on a recurring basis as outlined at the time of purchase. Failure to pay may result in immediate suspension.
                            </p>
                        </section>

                        <div className="h-px w-full bg-gradient-to-r from-slate-100 via-slate-100 to-transparent dark:from-zinc-800/50 dark:via-zinc-800/50 dark:to-transparent" />

                        <section className="group">
                            <h2 className="text-[18px] sm:text-[20px] font-black text-slate-900 dark:text-white mb-3 flex items-center gap-2.5 tracking-tight">
                                <span className="text-[#2e3d8e] dark:text-blue-400 font-black">04.</span> Limitation of Liability
                            </h2>
                            <p className="text-slate-600 dark:text-zinc-400 font-medium pl-8">
                                In no event shall SendByCloud, nor its directors, employees, partners or affiliates, be liable for any indirect, incidental, special, consequential or punitive damages, including without limitation, loss of profits, data, use, goodwill, or other intangible losses, resulting from your access to or inability to access or use the Service.
                            </p>
                        </section>

                    </div>
                </motion.div>

                <p className="text-center text-slate-400 dark:text-zinc-500 mt-12 text-[13px] font-bold">
                    Have questions regarding these terms?
                    <a href="/contact" className="text-[#2e3d8e] dark:text-blue-400 hover:underline transition-colors font-bold group inline-flex items-center gap-1 ml-1.5">
                        Contact Support
                        <ChevronRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                    </a>
                </p>

            </div>
        </div>
    );
};

export default Terms;
