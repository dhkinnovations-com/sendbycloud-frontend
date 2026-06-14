import React from 'react';
import { motion } from 'framer-motion';
import { CloudUpload, Eye, Play, BarChart2, PlayCircle, ArrowRight } from 'lucide-react';
import Footer from '../../../shared/components/Footer';
import { Link } from 'react-router-dom';

const About = () => {
    return (
        <div className="min-h-screen bg-white text-slate-900 dark:bg-[#060813] dark:text-white pt-[140px] relative overflow-hidden font-sans transition-colors duration-500">
            {/* Ambient Backgrounds */}
            <div className="absolute top-0 right-0 w-[800px] h-[800px] pointer-events-none" style={{background: 'radial-gradient(circle at top right, rgba(46,61,142,0.05) 0%, transparent 60%)'}} />
            <div className="absolute top-[20%] left-[-10%] w-[600px] h-[600px] pointer-events-none" style={{background: 'radial-gradient(circle at center left, rgba(46,61,142,0.03) 0%, transparent 60%)'}} />

            <div className="max-w-6xl mx-auto px-6 lg:px-16 relative z-10">
                {/* Hero Section */}
                <div className="flex flex-col lg:flex-row items-center gap-12 lg:gap-20 mb-24">
                    {/* Left text */}
                    <motion.div 
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.6 }}
                        className="flex-1 flex flex-col items-start"
                    >
                        <div className="inline-flex items-center gap-1.5 text-[#2e3d8e] dark:text-blue-400 font-black uppercase tracking-widest text-[11px] mb-6">
                            ABOUT US <ArrowRight className="w-3.5 h-3.5" />
                        </div>
                        <h1 className="text-[40px] sm:text-5xl lg:text-[64px] font-black tracking-tight leading-[1.05] text-slate-900 dark:text-white mb-6">
                            File delivery,<br/>
                            made <span className="text-[#2e3d8e] dark:text-blue-400">simple.</span>
                        </h1>
                        <p className="text-slate-500 dark:text-zinc-400 text-[17px] leading-relaxed mb-10 max-w-lg font-medium">
                            SendByCloud is a modern cloud platform for sending, previewing, streaming, and managing large files with clarity and control.
                        </p>
                        
                        <div className="flex flex-wrap items-center gap-4">
                            <Link to="/register" className="h-12 px-8 bg-[#2e3d8e] hover:bg-[#202b66] text-white rounded-xl font-bold text-[14.5px] flex items-center justify-center shadow-lg shadow-[#2e3d8e]/20 transition-all hover:scale-[1.02] active:scale-[0.98]">
                                Get started free
                            </Link>
                        </div>
                    </motion.div>

                    {/* Right Image/Mockup */}
                    <motion.div 
                        initial={{ opacity: 0, x: 20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ duration: 0.8, delay: 0.2 }}
                        className="flex-1 w-full relative"
                    >
                        {/* Dummy UI representing the dashboard */}
                        <div className="w-full aspect-[4/3] bg-white dark:bg-[#0c0f1d] rounded-2xl border border-slate-200 dark:border-slate-800/50 shadow-[0_20px_50px_-12px_rgba(0,0,0,0.1)] dark:shadow-2xl overflow-hidden relative flex flex-col pointer-events-none">
                            {/* Header */}
                            <div className="h-12 border-b border-slate-100 dark:border-white/5 flex items-center px-4 justify-between">
                                <div className="text-slate-800 dark:text-white font-bold text-[13px] flex items-center gap-2">
                                    SendByCloud
                                </div>
                                <div className="flex gap-3">
                                    <div className="w-6 h-6 rounded-full bg-slate-100 dark:bg-white/10"></div>
                                    <div className="w-6 h-6 rounded-full bg-blue-500"></div>
                                </div>
                            </div>
                            {/* Body */}
                            <div className="flex flex-1">
                                {/* Sidebar */}
                                <div className="w-1/4 border-r border-slate-100 dark:border-white/5 p-4 space-y-3 hidden sm:block">
                                    <div className="h-8 rounded-lg bg-[#2e3d8e] w-full mb-6"></div>
                                    <div className="h-4 rounded bg-slate-100 dark:bg-white/5 w-3/4"></div>
                                    <div className="h-4 rounded bg-slate-100 dark:bg-white/5 w-1/2"></div>
                                    <div className="h-4 rounded bg-slate-100 dark:bg-white/5 w-2/3"></div>
                                </div>
                                {/* Main content */}
                                <div className="flex-1 p-4 sm:p-6">
                                    <div className="h-5 rounded bg-slate-200 dark:bg-white/10 w-1/4 mb-6 sm:mb-8"></div>
                                    <div className="grid grid-cols-2 gap-3 sm:gap-4">
                                        <div className="aspect-square sm:aspect-video bg-slate-50 dark:bg-white/5 border border-slate-100 dark:border-white/5 rounded-xl"></div>
                                        <div className="aspect-square sm:aspect-video bg-slate-50 dark:bg-white/5 border border-slate-100 dark:border-white/5 rounded-xl"></div>
                                        <div className="aspect-square sm:aspect-video bg-slate-50 dark:bg-white/5 border border-slate-100 dark:border-white/5 rounded-xl"></div>
                                        <div className="aspect-square sm:aspect-video bg-slate-50 dark:bg-white/5 border border-slate-100 dark:border-white/5 rounded-xl"></div>
                                    </div>
                                </div>
                            </div>
                            
                            {/* Overlay small modal */}
                            <div className="absolute bottom-6 right-6 w-48 bg-white dark:bg-[#1a1d2d] rounded-2xl border border-slate-200 dark:border-white/10 shadow-xl dark:shadow-2xl p-4 hidden sm:block">
                                <div className="h-4 bg-slate-200 dark:bg-white/10 rounded w-2/3 mb-4"></div>
                                <div className="h-3 bg-slate-100 dark:bg-white/5 rounded w-full mb-2"></div>
                                <div className="h-3 bg-slate-100 dark:bg-white/5 rounded w-1/2 mb-6"></div>
                                <div className="h-8 bg-blue-500 rounded-lg w-full"></div>
                            </div>
                        </div>
                    </motion.div>
                </div>

                {/* Text Description */}
                <motion.div 
                    initial={{ opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.6 }}
                    className="max-w-3xl mx-auto text-center mb-24 space-y-8"
                >
                    <p className="text-[17px] sm:text-[19px] text-slate-600 dark:text-zinc-300 leading-relaxed font-medium">
                        We built SendByCloud to make file sharing feel more professional — from the moment a file is uploaded to the moment it is opened, reviewed, or downloaded.
                    </p>
                    <p className="text-[17px] sm:text-[19px] text-slate-600 dark:text-zinc-300 leading-relaxed font-medium">
                        We help users upload, preview, stream, share, and track files through clean delivery links — without making the process complicated.
                    </p>
                    <p className="text-[17px] sm:text-[19px] text-slate-600 dark:text-zinc-300 leading-relaxed font-medium">
                        Whether you are sharing work with a client, sending videos for review, delivering documents, or managing files with your team, SendByCloud gives you a clearer way to deliver files in the cloud.
                    </p>
                </motion.div>

                {/* 4 Feature Columns */}
                <motion.div 
                    initial={{ opacity: 0, y: 30 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.8 }}
                    className="bg-white dark:bg-[#0c0f1d]/50 rounded-[32px] p-8 lg:p-12 border border-slate-200/60 dark:border-white/5 shadow-sm mb-32 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10 lg:gap-6 divide-y sm:divide-y-0 sm:divide-x divide-slate-100 dark:divide-white/5"
                >
                    <div className="flex flex-col items-center text-center pt-6 sm:pt-0 sm:px-4">
                        <div className="w-12 h-12 flex items-center justify-center text-[#2e3d8e] dark:text-blue-400 mb-5">
                            <CloudUpload className="w-8 h-8" strokeWidth={1.5} />
                        </div>
                        <h4 className="text-[17px] font-bold text-slate-900 dark:text-white mb-2 tracking-tight">Upload</h4>
                        <p className="text-[13px] text-slate-500 dark:text-zinc-400 leading-relaxed font-medium">Fast, reliable uploads for files of any size.</p>
                    </div>

                    <div className="flex flex-col items-center text-center pt-10 sm:pt-0 sm:px-4">
                        <div className="w-12 h-12 flex items-center justify-center text-[#2e3d8e] dark:text-blue-400 mb-5">
                            <Eye className="w-8 h-8" strokeWidth={1.5} />
                        </div>
                        <h4 className="text-[17px] font-bold text-slate-900 dark:text-white mb-2 tracking-tight">Preview</h4>
                        <p className="text-[13px] text-slate-500 dark:text-zinc-400 leading-relaxed font-medium">Instant previews for videos, documents, and more.</p>
                    </div>

                    <div className="flex flex-col items-center text-center pt-10 sm:pt-0 sm:px-4 lg:pt-0">
                        <div className="w-12 h-12 flex items-center justify-center text-[#2e3d8e] dark:text-blue-400 mb-5">
                            <Play className="w-8 h-8" strokeWidth={1.5} />
                        </div>
                        <h4 className="text-[17px] font-bold text-slate-900 dark:text-white mb-2 tracking-tight">Stream</h4>
                        <p className="text-[13px] text-slate-500 dark:text-zinc-400 leading-relaxed font-medium">Smooth streaming for high-quality playback anywhere.</p>
                    </div>

                    <div className="flex flex-col items-center text-center pt-10 sm:pt-0 sm:px-4 lg:pt-0">
                        <div className="w-12 h-12 flex items-center justify-center text-[#2e3d8e] dark:text-blue-400 mb-5">
                            <BarChart2 className="w-8 h-8" strokeWidth={1.5} />
                        </div>
                        <h4 className="text-[17px] font-bold text-slate-900 dark:text-white mb-2 tracking-tight">Track</h4>
                        <p className="text-[13px] text-slate-500 dark:text-zinc-400 leading-relaxed font-medium">See activity and insights with secure link tracking.</p>
                    </div>
                </motion.div>

            </div>

            {/* Bottom CTA */}
            <div className="w-full bg-white dark:bg-zinc-900/40 pt-20 pb-0 text-center border-t border-slate-200/60 dark:border-white/5">
                <motion.div 
                    initial={{ opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.6 }}
                    className="max-w-3xl mx-auto flex flex-col items-center px-6 mb-24"
                >
                    <p className="text-[17px] sm:text-[19px] text-slate-600 dark:text-zinc-300 leading-relaxed font-medium mb-12">
                        SendByCloud is designed for creators, freelancers, teams, agencies, and anyone who wants a better way to deliver files in the cloud.
                    </p>
                    <h2 className="text-3xl sm:text-4xl font-black text-slate-900 dark:text-white tracking-tight mb-4">
                        A better file delivery experience for everyone.
                    </h2>
                    <p className="text-[15px] text-slate-500 dark:text-zinc-400 font-medium mb-10">
                        Fast uploads. Smooth previews. Secure sharing. Simple control.
                    </p>
                    <Link to="/register" className="h-12 px-8 bg-[#2e3d8e] hover:bg-[#202b66] text-white rounded-xl font-bold text-[14.5px] flex items-center justify-center shadow-md transition-transform hover:scale-[1.02] active:scale-[0.98]">
                        Get started free
                    </Link>
                </motion.div>
                
                <Footer />
            </div>
        </div>
    );
};

export default About;
