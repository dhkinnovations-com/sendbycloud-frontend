import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ShieldCheck, Zap, Globe, Sparkles, ArrowRight, ArrowUpRight, Cpu, Lock, Earth } from 'lucide-react';

const About = () => {
    const [activePillar, setActivePillar] = useState(0);

    const pillars = [
        {
            title: "Global Scalability",
            desc: "Designed to operate seamlessly across continents. Our server infrastructure scales dynamically in real-time, matching regional demands and ensuring that creative intellectual properties are distributed securely with zero friction.",
            icon: Earth,
            metric: "120+ Countries Served",
            color: "from-blue-500 to-indigo-500"
        },
        {
            title: "Cryptographic Integrity",
            desc: "Security isn't an afterthought; it is our foundation. By utilizing zero-knowledge concepts and TLS 1.3 protocol handshakes, your data is completely invisible to third parties from the moment of dispatch until delivery.",
            icon: Lock,
            metric: "AES-256 Bit Encryption",
            color: "from-purple-500 to-pink-500"
        },
        {
            title: "Performance Optimization",
            desc: "Our proprietary transfer algorithm segments large assets into smaller pieces, sending them concurrently through high-bandwidth channels. Experience uninterrupted uploads without browser lag.",
            icon: Cpu,
            metric: "Sub-millisecond Latency",
            color: "from-emerald-500 to-teal-500"
        }
    ];

    return (
        <div className="min-h-screen bg-white text-black dark:bg-[#060813] dark:text-white pt-[140px] pb-32 px-6 lg:px-16 relative overflow-hidden font-sans transition-colors duration-500">
            {/* Ambient Lighting - radial-gradient instead of blur() for Safari performance */}
            <div className="absolute top-0 left-0 w-[800px] h-[800px] pointer-events-none" style={{background: 'radial-gradient(circle at top left, rgba(96,130,230,0.12) 0%, transparent 60%)'}} />
            <div className="absolute bottom-0 right-0 w-[700px] h-[700px] pointer-events-none" style={{background: 'radial-gradient(circle at bottom right, rgba(168,85,247,0.08) 0%, transparent 60%)'}} />
            <div className="absolute top-[30%] left-[50%] -translate-x-1/2 w-[800px] h-[300px] pointer-events-none" style={{background: 'radial-gradient(ellipse at center, rgba(99,102,241,0.06) 0%, transparent 70%)'}} />

            <div className="max-w-6xl mx-auto relative z-10">
                {/* Hero Section */}
                <div className="text-center mb-28 max-w-3xl mx-auto flex flex-col items-center">
                    <motion.div
                        initial={{ opacity: 0, y: 15 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.6 }}
                        className="inline-flex items-center gap-1.5 bg-[#f3f4f6]/80 dark:bg-white/[0.03] backdrop-blur-xl px-4 py-1.5 rounded-full text-[11px] font-black uppercase tracking-[0.2em] text-[#2e3d8e] dark:text-blue-400 mb-8 border border-gray-200/50 dark:border-white/[0.06] shadow-sm"
                    >
                        <Sparkles className="w-3.5 h-3.5 text-blue-500 dark:text-blue-450" /> Who we are
                    </motion.div>

                    <motion.h1
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.8, delay: 0.1 }}
                        className="text-4xl md:text-6xl font-black mb-8 tracking-tight leading-[1.15] text-gray-900 dark:text-white"
                    >
                        Redefining how the <br />
                        world <span className="font-extralight italic bg-clip-text bg-gradient-to-r from-blue-500 to-indigo-500 dark:from-blue-400 dark:to-indigo-300 text-transparent">shares.</span>
                    </motion.h1>

                    <motion.p
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.8, delay: 0.2 }}
                        className="text-[16px] text-gray-500 dark:text-zinc-400 font-medium leading-relaxed mb-10 max-w-xl"
                    >
                        We're on a mission to completely revolutionize the way creative professionals and businesses transfer their most important assets securely across the globe.
                    </motion.p>

                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.8, delay: 0.3 }}
                    >
                        <button
                            className="h-12 border-2 border-gray-900 text-gray-900 hover:bg-gray-900 hover:text-white dark:border-white/90 dark:text-white/90 dark:hover:bg-white dark:hover:text-black px-8 rounded-full font-bold text-[13.5px] transition-all flex items-center justify-center gap-1.5 mx-auto shadow-sm active:scale-[0.98]"
                        >
                            Meet the team
                            <ArrowRight className="w-4 h-4 transition-transform duration-300 group-hover:translate-x-1" />
                        </button>
                    </motion.div>
                </div>

                {/* Number Stats Floating Capsule */}
                <motion.div
                    initial={{ opacity: 0, y: 30 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.8 }}
                    className="bg-[#fcfdfe]/60 dark:bg-[#0c0f1d]/50 backdrop-blur-2xl rounded-[32px] p-8 md:p-10 border border-gray-150/40 dark:border-white/[0.05] shadow-[0_8px_30px_rgba(0,0,0,0.02)] dark:shadow-none w-full grid grid-cols-2 md:grid-cols-4 gap-8 mb-32 relative overflow-hidden"
                >
                    <div className="absolute inset-0 bg-gradient-to-r from-blue-500/[0.02] to-indigo-500/[0.02] pointer-events-none" />
                    {[
                        { num: "50M+", label: "Files transferred" },
                        { num: "99.9%", label: "Uptime SLA" },
                        { num: "120+", label: "Countries" },
                        { num: "24/7", label: "Expert support" }
                    ].map((stat, idx) => (
                        <div key={idx} className="flex flex-col items-center text-center relative z-10">
                            <h4 className="text-3xl md:text-4xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-gray-900 to-gray-700 dark:from-white dark:to-white/70 mb-1.5 tracking-tight">
                                {stat.num}
                            </h4>
                            <p className="text-[10px] font-black text-gray-400 dark:text-zinc-500 uppercase tracking-[0.15em]">
                                {stat.label}
                            </p>
                        </div>
                    ))}
                </motion.div>

                {/* Grid of Luxurious Ambient Cards */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 w-full mb-36">
                    {/* Card 1 */}
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true }}
                        transition={{ duration: 0.6, delay: 0.1 }}
                        whileHover={{ y: -6 }}
                        className="bg-gray-50/30 dark:bg-[#0c0f1d]/30 backdrop-blur-2xl rounded-[28px] p-8 border border-gray-150/50 dark:border-white/[0.04] flex flex-col items-start text-left group overflow-hidden relative shadow-[0_4px_24px_rgba(0,0,0,0.01)] hover:shadow-lg hover:shadow-blue-500/[0.02] transition-all duration-300"
                    >
                        <div className="absolute inset-0 bg-gradient-to-b from-blue-500/[0.02] dark:from-blue-500/[0.04] to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                        <div className="w-11 h-11 bg-blue-50 dark:bg-blue-500/10 text-blue-600 dark:text-blue-400 rounded-xl flex items-center justify-center mb-6 relative border border-blue-100/50 dark:border-blue-500/20 group-hover:scale-105 transition-transform duration-500">
                            <Zap className="w-5 h-5 relative z-10" />
                        </div>
                        <h3 className="text-[18px] font-black text-gray-900 dark:text-white mb-3 tracking-tight">Lightning Fast</h3>
                        <p className="text-gray-500 dark:text-zinc-400 font-medium text-[13.5px] leading-relaxed">Built on a globally distributed edge network, our transfers utilize maximum bandwidth available to both sender and receiver without throttling.</p>
                    </motion.div>

                    {/* Card 2 */}
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true }}
                        transition={{ duration: 0.6, delay: 0.2 }}
                        whileHover={{ y: -6 }}
                        className="bg-gray-50/30 dark:bg-[#0c0f1d]/30 backdrop-blur-2xl rounded-[28px] p-8 border border-gray-150/50 dark:border-white/[0.04] flex flex-col items-start text-left group overflow-hidden relative shadow-[0_4px_24px_rgba(0,0,0,0.01)] hover:shadow-lg hover:shadow-purple-500/[0.02] transition-all duration-300 md:translate-y-6"
                    >
                        <div className="absolute inset-0 bg-gradient-to-b from-purple-500/[0.02] dark:from-purple-500/[0.04] to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                        <div className="w-11 h-11 bg-purple-50 dark:bg-purple-500/10 text-purple-600 dark:text-purple-400 rounded-xl flex items-center justify-center mb-6 relative border border-purple-100/50 dark:border-purple-500/20 group-hover:scale-105 transition-transform duration-500">
                            <ShieldCheck className="w-5 h-5 relative z-10" />
                        </div>
                        <h3 className="text-[18px] font-black text-gray-900 dark:text-white mb-3 tracking-tight">Military Security</h3>
                        <p className="text-gray-500 dark:text-zinc-400 font-medium text-[13.5px] leading-relaxed">AES-256 encryption at rest and TLS 1.3 in transit. We employ strict compliance standards to ensure your corporate intellectual property is untouchable.</p>
                    </motion.div>

                    {/* Card 3 */}
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true }}
                        transition={{ duration: 0.6, delay: 0.3 }}
                        whileHover={{ y: -6 }}
                        className="bg-gray-50/30 dark:bg-[#0c0f1d]/30 backdrop-blur-2xl rounded-[28px] p-8 border border-gray-150/50 dark:border-white/[0.04] flex flex-col items-start text-left group overflow-hidden relative shadow-[0_4px_24px_rgba(0,0,0,0.01)] hover:shadow-lg hover:shadow-indigo-500/[0.02] transition-all duration-300"
                    >
                        <div className="absolute inset-0 bg-gradient-to-b from-indigo-500/[0.02] dark:from-indigo-500/[0.04] to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                        <div className="w-11 h-11 bg-indigo-50 dark:bg-indigo-500/10 text-indigo-600 dark:text-indigo-450 rounded-xl flex items-center justify-center mb-6 relative border border-indigo-100/50 dark:border-indigo-500/20 group-hover:scale-105 transition-transform duration-500">
                            <Globe className="w-5 h-5 relative z-10" />
                        </div>
                        <h3 className="text-[18px] font-black text-gray-900 dark:text-white mb-3 tracking-tight">Accessible Anywhere</h3>
                        <p className="text-gray-500 dark:text-zinc-400 font-medium text-[13.5px] leading-relaxed">Whether on your phone, tablet or desktop, SendByCloud delivers a seamless, pixel-perfect experience across all modern devices and workflows.</p>
                    </motion.div>
                </div>

                {/* High-End Stripe-like Interactive Showcase */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center bg-[#f8faff]/40 dark:bg-[#0c0f1d]/20 border border-gray-150/40 dark:border-white/[0.04] p-8 md:p-12 rounded-[32px] relative overflow-hidden backdrop-blur-3xl shadow-sm">
                    <div className="absolute top-0 left-0 w-24 h-24 pointer-events-none" style={{background: 'radial-gradient(circle at top left, rgba(59,130,246,0.08) 0%, transparent 70%)'}} />

                    <div className="lg:col-span-5 text-left relative z-10">
                        <span className="text-[10px] font-black tracking-[0.25em] text-blue-500 uppercase block mb-3">Our Infrastructure</span>
                        <h2 className="text-3xl font-black text-gray-900 dark:text-white tracking-tight mb-6">
                            The pillars of our <br />
                            global network.
                        </h2>

                        {/* Selector Tabs */}
                        <div className="space-y-3">
                            {pillars.map((pillar, idx) => {
                                const Icon = pillar.icon;
                                return (
                                    <button
                                        key={idx}
                                        onClick={() => setActivePillar(idx)}
                                        className={`w-full flex items-center gap-3.5 p-3 rounded-2xl transition-all text-left group border ${activePillar === idx
                                                ? 'bg-[#2e3d8e] text-white border-transparent shadow-md'
                                                : 'bg-transparent text-gray-500 hover:text-gray-800 dark:text-zinc-400 dark:hover:text-white border-transparent'
                                            }`}
                                    >
                                        <div className={`p-2 rounded-xl transition-all ${activePillar === idx ? 'bg-white/10 text-white' : 'bg-gray-100 dark:bg-white/[0.03] text-gray-400 dark:text-zinc-500 group-hover:scale-105'
                                            }`}>
                                            <Icon className="w-4 h-4" />
                                        </div>
                                        <div className="flex flex-col">
                                            <span className="text-[13.5px] font-bold tracking-tight">{pillar.title}</span>
                                            <span className={`text-[10px] font-medium tracking-tight ${activePillar === idx ? 'text-white/60' : 'text-gray-400'}`}>
                                                {pillar.metric}
                                            </span>
                                        </div>
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    <div className="lg:col-span-7 h-[300px] flex items-center justify-center relative overflow-hidden bg-gray-50/50 dark:bg-black/10 border border-gray-150/40 dark:border-white/[0.03] rounded-[24px] p-8 md:p-10 shadow-[inner_0_4px_12px_rgba(0,0,0,0.02)]">
                        <AnimatePresence mode="wait">
                            <motion.div
                                key={activePillar}
                                initial={{ opacity: 0, x: 20 }}
                                animate={{ opacity: 1, x: 0 }}
                                exit={{ opacity: 0, x: -20 }}
                                transition={{ duration: 0.4 }}
                                className="text-left w-full relative z-10 flex flex-col justify-between h-full"
                            >
                                <div>
                                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-extrabold uppercase tracking-wider text-blue-500 dark:text-blue-400 bg-blue-500/5 border border-blue-500/10 mb-6">
                                        <Cpu className="w-3.5 h-3.5" /> {pillars[activePillar].metric}
                                    </span>
                                    <h3 className="text-xl font-bold text-gray-900 dark:text-white tracking-tight mb-4">
                                        {pillars[activePillar].title}
                                    </h3>
                                    <p className="text-[13.5px] leading-relaxed text-gray-500 dark:text-zinc-400 font-medium">
                                        {pillars[activePillar].desc}
                                    </p>
                                </div>

                                <div className="flex items-center gap-1 text-[11px] font-black text-gray-900 dark:text-white tracking-widest uppercase hover:underline cursor-pointer group mt-4">
                                    Read Architecture Docs
                                    <ArrowUpRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                                </div>
                            </motion.div>
                        </AnimatePresence>
                    </div>
                </div>

            </div>
        </div>
    );
};

export default About;
