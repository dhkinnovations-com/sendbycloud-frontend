/* eslint-disable */
import { useState } from 'react';
import PrerenderAwareHelmet from '../../../shared/components/PrerenderAwareHelmet';
import { motion, AnimatePresence } from 'framer-motion';
import {
    Mail,
    Send,
    CheckCircle2,
    AlertCircle
} from 'lucide-react';
import Footer from '../../../shared/components/Footer';
import { BASE_URL, contact_url } from '../../../app/constant';

const Contact = () => {
    const [formData, setFormData] = useState({ firstName: '', lastName: '', email: '', message: '' });
    const [status, setStatus] = useState('idle'); // idle, loading, success, error
    const [errorMessage, setErrorMessage] = useState('');

    const handleChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!formData.firstName || !formData.lastName || !formData.email || !formData.message) {
            setErrorMessage('All fields are required');
            setStatus('error');
            return;
        }

        setStatus('loading');
        setErrorMessage('');
        
        try {
            const res = await fetch(`${BASE_URL}${contact_url}/contact-us`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(formData)
            });
            const data = await res.json();
            
            if (data.status) {
                setStatus('success');
                setFormData({ firstName: '', lastName: '', email: '', message: '' });
                setTimeout(() => setStatus('idle'), 5000);
            } else {
                setStatus('error');
                setErrorMessage(data.msg || 'Something went wrong');
            }
        } catch (err) {
            setStatus('error');
            setErrorMessage(err.message || 'Failed to connect to server');
        }
    };

    return (
        <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-zinc-950 dark:text-white pt-[120px] lg:pt-[150px] relative overflow-hidden font-sans transition-colors duration-300">
      <PrerenderAwareHelmet>
        <title>Contact SendByCloud | Support and Enquiries</title>
        <meta name="description" content="Contact the SendByCloud team for product support, business enquiries and help with professional large-file delivery." />
        <link rel="canonical" href="https://www.sendbycloud.com/contact" />
        <meta property="og:title" content="Contact SendByCloud | Support and Enquiries" />
        <meta property="og:description" content="Contact the SendByCloud team for product support, business enquiries and help with professional large-file delivery." />
        <meta property="og:url" content="https://www.sendbycloud.com/contact" />
        <meta name="twitter:title" content="Contact SendByCloud | Support and Enquiries" />
        <meta name="twitter:description" content="Contact the SendByCloud team for product support, business enquiries and help with professional large-file delivery." />
        <meta name="robots" content="index, follow" />
      </PrerenderAwareHelmet>
            <div className="absolute top-0 right-0 w-[700px] h-[700px] pointer-events-none" style={{ background: 'radial-gradient(circle at top right, rgba(147,197,253,0.18) 0%, transparent 65%)' }} />
            <div className="absolute bottom-0 left-0 w-[600px] h-[600px] pointer-events-none" style={{ background: 'radial-gradient(circle at bottom left, rgba(129,140,248,0.15) 0%, transparent 65%)' }} />

            <main className="max-w-7xl mx-auto w-full relative z-10 pb-24 px-6 lg:px-12 flex flex-col lg:flex-row gap-12 lg:gap-20 items-center justify-between">
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.8, ease: "easeOut" }}
                    className="w-full lg:w-[45%] flex flex-col items-start"
                >
                    {/* <div className="inline-flex items-center gap-2 px-3.5 py-1.5 bg-[var(--sbc-primary-600)]/5 dark:bg-blue-500/10 border border-[#2e3d8e]/10 dark:border-blue-500/20 text-[#2e3d8e] dark:text-blue-400 font-black uppercase tracking-wider text-[11px] rounded-full shadow-sm mb-6">
                        <Mail className="w-3.5 h-3.5" /> Contact Us
                    </div> */}
                    <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black tracking-tight leading-[1.1] text-transparent bg-clip-text bg-gradient-to-br from-slate-900 via-slate-800 to-indigo-900 dark:from-white dark:via-zinc-100 dark:to-zinc-500">
                        Get In Touch With Us
                    </h1>
                    <p className="text-[15px] sm:text-[16px] text-slate-500 dark:text-zinc-400 font-medium leading-relaxed mt-6 max-w-md">
                        Have a question about SendByCloud, need help with a file transfer, or want to explore a solution for your business? Get in touch with us.
                    </p>

                    {/* Email Contact Item */}
                    <a href="mailto:hello@sendbycloud.com" className="flex items-center gap-4 mt-12 group cursor-pointer">
                        <div className="w-12 h-12 rounded-2xl flex items-center justify-center bg-white dark:bg-zinc-900 border border-slate-100 dark:border-zinc-800 shadow-sm shadow-slate-100/50 dark:shadow-none transition-all duration-300 group-hover:scale-105 group-hover:shadow-md group-hover:border-[#2e3d8e]/20 dark:group-hover:border-blue-500/20">
                            <Mail className="w-5 h-5 text-[#2e3d8e] dark:text-blue-400" />
                        </div>
                        <div className="flex flex-col">
                            <span className="text-[10px] font-black text-slate-400 dark:text-zinc-500 uppercase tracking-widest mb-0.5">Email us</span>
                            <span className="text-[15px] font-black text-slate-800 dark:text-zinc-200 transition-colors group-hover:text-[#2e3d8e] dark:group-hover:text-blue-400">
                                hello@sendbycloud.com
                            </span>
                        </div>
                    </a>
                </motion.div>

                {/* Right Column: Clean Forms Module */}
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.8, delay: 0.1, ease: "easeOut" }}
                    className="w-full lg:w-[50%]"
                >
                    <div className="bg-white dark:bg-zinc-900 border border-slate-100 dark:border-zinc-800/80 rounded-[32px] p-6 sm:p-10 lg:p-12 shadow-[0_20px_50px_rgba(0,0,0,0.02)] dark:shadow-none relative overflow-hidden">
                        {/* Soft interior card accent */}
                        <div className="absolute top-0 right-0 w-full h-[500px] pointer-events-none" style={{ background: 'radial-gradient(circle at top right, rgba(46,61,142,0.06) 0%, transparent 60%)' }} />

                        <form className="flex flex-col gap-6 relative z-10" onSubmit={handleSubmit}>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                                <div className="flex flex-col gap-2">
                                    <label className="text-[12px] font-bold text-slate-500 dark:text-zinc-400 tracking-wider uppercase ml-1">First name</label>
                                    <input
                                        type="text"
                                        name="firstName"
                                        value={formData.firstName}
                                        onChange={handleChange}
                                        placeholder="Enter your first name"
                                        className="w-full px-5 py-4 bg-slate-50 dark:bg-zinc-800/40 border border-slate-100 dark:border-zinc-800 rounded-2xl text-[14px] font-medium text-slate-800 dark:text-zinc-100 outline-none focus:bg-white dark:focus:bg-zinc-900 focus:border-[#2e3d8e] dark:focus:border-blue-500 focus:ring-4 focus:ring-[#2e3d8e]/5 dark:focus:ring-blue-500/5 transition-all placeholder:text-slate-400 dark:placeholder:text-zinc-500"
                                    />
                                </div>
                                <div className="flex flex-col gap-2">
                                    <label className="text-[12px] font-bold text-slate-500 dark:text-zinc-400 tracking-wider uppercase ml-1">Last name</label>
                                    <input
                                        type="text"
                                        name="lastName"
                                        value={formData.lastName}
                                        onChange={handleChange}
                                        placeholder="Enter your last name"
                                        className="w-full px-5 py-4 bg-slate-50 dark:bg-zinc-800/40 border border-slate-100 dark:border-zinc-800 rounded-2xl text-[14px] font-medium text-slate-800 dark:text-zinc-100 outline-none focus:bg-white dark:focus:bg-zinc-900 focus:border-[#2e3d8e] dark:focus:border-blue-500 focus:ring-4 focus:ring-[#2e3d8e]/5 dark:focus:ring-blue-500/5 transition-all placeholder:text-slate-400 dark:placeholder:text-zinc-500"
                                    />
                                </div>
                            </div>

                            <div className="flex flex-col gap-2">
                                <label className="text-[12px] font-bold text-slate-500 dark:text-zinc-400 tracking-wider uppercase ml-1">Email address</label>
                                <input
                                    type="email"
                                    name="email"
                                    value={formData.email}
                                    onChange={handleChange}
                                    placeholder="Enter your email address"
                                    className="w-full px-5 py-4 bg-slate-50 dark:bg-zinc-800/40 border border-slate-100 dark:border-zinc-800 rounded-2xl text-[14px] font-medium text-slate-800 dark:text-zinc-100 outline-none focus:bg-white dark:focus:bg-zinc-900 focus:border-[#2e3d8e] dark:focus:border-blue-500 focus:ring-4 focus:ring-[#2e3d8e]/5 dark:focus:ring-blue-500/5 transition-all placeholder:text-slate-400 dark:placeholder:text-zinc-500"
                                />
                            </div>

                            <div className="flex flex-col gap-2">
                                <label className="text-[12px] font-bold text-slate-500 dark:text-zinc-400 tracking-wider uppercase ml-1">How can we help?</label>
                                <textarea
                                    name="message"
                                    value={formData.message}
                                    onChange={handleChange}
                                    placeholder="Tell us what's on your mind..."
                                    className="w-full px-5 py-4 bg-slate-50 dark:bg-zinc-800/40 border border-slate-100 dark:border-zinc-800 rounded-2xl text-[14px] font-medium text-slate-800 dark:text-zinc-100 outline-none focus:bg-white dark:focus:bg-zinc-900 focus:border-[#2e3d8e] dark:focus:border-blue-500 focus:ring-4 focus:ring-[#2e3d8e]/5 dark:focus:ring-blue-500/5 transition-all placeholder:text-slate-400 dark:placeholder:text-zinc-500 resize-none h-[140px]"
                                />
                            </div>

                            <AnimatePresence>
                                {status === 'error' && (
                                    <motion.div
                                        initial={{ opacity: 0, y: -10 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        exit={{ opacity: 0, y: -10 }}
                                        className="flex items-center gap-2 p-3 bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/20 text-red-600 dark:text-red-400 rounded-xl text-[13px] font-medium"
                                    >
                                        <AlertCircle className="w-4 h-4 shrink-0" />
                                        {errorMessage}
                                    </motion.div>
                                )}
                                
                                {status === 'success' && (
                                    <motion.div
                                        initial={{ opacity: 0, y: -10 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        exit={{ opacity: 0, y: -10 }}
                                        className="flex items-center gap-2 p-3 bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/20 text-emerald-600 dark:text-emerald-400 rounded-xl text-[13px] font-medium"
                                    >
                                        <CheckCircle2 className="w-4 h-4 shrink-0" />
                                        Thank you! Your message has been sent successfully.
                                    </motion.div>
                                )}
                            </AnimatePresence>

                            <motion.button
                                whileHover={status !== 'loading' ? { scale: 1.01 } : {}}
                                whileTap={status !== 'loading' ? { scale: 0.99 } : {}}
                                disabled={status === 'loading'}
                                className="flex items-center justify-center gap-2.5 mt-2 w-full h-[56px] bg-[var(--sbc-primary-600)] hover:bg-[var(--sbc-primary-700)] dark:bg-white dark:hover:bg-zinc-100 dark:text-black text-white rounded-2xl font-bold text-[15px] transition-all duration-300 shadow-md shadow-[#2e3d8e]/10 dark:shadow-none group disabled:opacity-70 disabled:cursor-not-allowed"
                            >
                                {status === 'loading' ? (
                                    <div className="w-5 h-5 border-2 border-white/30 dark:border-black/30 border-t-white dark:border-t-black rounded-full animate-spin" />
                                ) : (
                                    <>
                                        Send message
                                        <Send className="w-4 h-4 text-white dark:text-black group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                                    </>
                                )}
                            </motion.button>
                        </form>
                    </div>
                </motion.div>

            </main>
            <Footer />
        </div>
    );
};

export default Contact;
