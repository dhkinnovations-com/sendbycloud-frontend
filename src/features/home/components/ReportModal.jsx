/* eslint-disable */
import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Flag, Loader2 } from 'lucide-react';
import { useSelector } from 'react-redux';
import { useCreateReportMutation } from '../../myAccount/api/Report';
import Toast from '../../../shared/components/Toast';
import { selectCurrentUser } from '../../../store/authSlice';

const ReportModal = ({ isOpen, onClose, transferId }) => {
    const user = useSelector(selectCurrentUser);
    const [createReport, { isLoading }] = useCreateReportMutation();
    const [toast, setToast] = useState(null);

    const [form, setForm] = useState({
        category: '',
        name: '',
        email: '',
        company: '',
        subject: '',
        message: ''
    });

    useEffect(() => {
        if (transferId && !form.subject) {
            setForm(prev => ({ ...prev, subject: `Report for ${transferId}` }));
        }
    }, [transferId, isOpen]);

    // Populate form with logged-in user data
    useEffect(() => {
        if (user && isOpen) {
            setForm(prev => ({
                ...prev,
                name: user.name || user.fullName || prev.name,
                email: user.email || prev.email,
                company: user.company || user.companyName || prev.company
            }));
        }
    }, [user, isOpen]);

    const categories = [
        "Copyright Infringement",
        "Inappropriate Content",
        "Spam or Malware",
        "Privacy Violation",
        "Other"
    ];

    const handleChange = (e) => {
        setForm(prev => ({ ...prev, [e.target.name]: e.target.value }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!form.category || !form.name || !form.email || !form.subject || !form.message) {
            setToast({ message: "Please fill in all required fields", type: "error" });
            return;
        }

        try {
            await createReport(form).unwrap();
            setToast({ message: "Report submitted successfully. We will review it shortly.", type: "success" });
            setTimeout(() => {
                setForm({ category: '', name: '', email: '', company: '', subject: transferId ? `Report for ${transferId}` : '', message: '' });
                onClose();
            }, 2000);
        } catch (error) {
            setToast({ message: error.data?.msg || "Failed to submit report. Please try again.", type: "error" });
        }
    };

    // Body scroll lock
    useEffect(() => {
        if (isOpen) {
            document.body.style.overflow = 'hidden';
        } else {
            document.body.style.overflow = 'unset';
        }
        return () => { document.body.style.overflow = 'unset'; };
    }, [isOpen]);

    return (
        <AnimatePresence>
            {isOpen && (
                <>
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={onClose}
                        className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[150]"
                    />

                    <motion.div
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: 10 }}
                        className="absolute inset-0 w-full h-full bg-white dark:bg-[#1C1C2E] z-[160] overflow-y-auto text-left flex flex-col justify-center"
                    >
                        <button
                            onClick={onClose}
                            aria-label="Close"
                            className="absolute top-[12px] right-[12px] bg-transparent border-none text-slate-400 hover:text-slate-600 dark:text-white/40 dark:hover:text-white transition-colors text-[14px] leading-none flex z-10 outline-none cursor-pointer"
                        >
                            <X className="w-3.5 h-3.5" />
                        </button>

                        <div className="pt-[16px] px-[16px] pb-[12px] flex flex-col items-center gap-[4px] border-b border-slate-100 dark:border-white/5">
                            <div className="w-[44px] h-[44px] rounded-full bg-blue-50 dark:bg-[#1A2340] border-[1.5px] border-[#3B72F0] flex items-center justify-center text-[#3B72F0] mb-0.5">
                                <Flag className="w-5 h-5" />
                            </div>
                            <p className="text-[15px] font-bold text-slate-900 dark:text-white tracking-[-0.01em]">Report this link</p>
                            <div className="flex items-center gap-[4px] font-mono text-[9px] text-slate-400 dark:text-white/30 mt-[1px]">
                                ID: <span className="text-slate-600 dark:text-white/50 font-medium">{transferId || 'Unknown'}</span>
                            </div>
                        </div>

                        <form onSubmit={handleSubmit} className="flex flex-col">
                            <div className="pt-[10px] px-[14px] pb-0 flex flex-col gap-[6px]">
                                <div className="grid grid-cols-2 gap-[6px]">
                                    <div className="flex flex-col gap-[2px]">
                                        <label className="text-[8px] font-semibold tracking-[0.07em] uppercase text-slate-500 dark:text-white/30">
                                            Name <span className="text-[#E55]">*</span>
                                        </label>
                                        <input
                                            type="text" name="name" value={form.name} onChange={handleChange} placeholder="Your name"
                                            className="bg-slate-50 dark:bg-[#252535] border border-slate-200 dark:border-white/5 rounded-[6px] py-[6px] px-[8px] font-sans text-[10.5px] text-slate-800 dark:text-white/70 outline-none w-full placeholder:text-slate-400 dark:placeholder:text-white/20 focus:border-[#3B72F0]/40 transition-colors"
                                        />
                                    </div>
                                    <div className="flex flex-col gap-[2px]">
                                        <label className="text-[8px] font-semibold tracking-[0.07em] uppercase text-slate-500 dark:text-white/30">
                                            Company <span className="text-[7.5px] font-normal normal-case tracking-normal text-slate-400 dark:text-white/20">(opt)</span>
                                        </label>
                                        <input
                                            type="text" name="company" value={form.company} onChange={handleChange} placeholder="Company"
                                            className="bg-slate-50 dark:bg-[#252535] border border-slate-200 dark:border-white/5 rounded-[6px] py-[6px] px-[8px] font-sans text-[10.5px] text-slate-800 dark:text-white/70 outline-none w-full placeholder:text-slate-400 dark:placeholder:text-white/20 focus:border-[#3B72F0]/40 transition-colors"
                                        />
                                    </div>
                                </div>

                                <div className="flex flex-col gap-[2px]">
                                    <label className="text-[8px] font-semibold tracking-[0.07em] uppercase text-slate-500 dark:text-white/30">
                                        Email <span className="text-[#E55]">*</span>
                                    </label>
                                    <input
                                        type="email" name="email" value={form.email} onChange={handleChange} placeholder="you@example.com"
                                        className="bg-slate-50 dark:bg-[#252535] border border-slate-200 dark:border-white/5 rounded-[6px] py-[6px] px-[8px] font-sans text-[10.5px] text-slate-800 dark:text-white/70 outline-none w-full placeholder:text-slate-400 dark:placeholder:text-white/20 focus:border-[#3B72F0]/40 transition-colors"
                                    />
                                </div>

                                <div className="flex flex-col gap-[2px]">
                                    <label className="text-[8px] font-semibold tracking-[0.07em] uppercase text-slate-500 dark:text-white/30">
                                        Subject <span className="text-[#E55]">*</span>
                                    </label>
                                    <select
                                        name="category" value={form.category} onChange={handleChange}
                                        className="bg-slate-50 dark:bg-[#252535] border border-slate-200 dark:border-white/5 rounded-[6px] py-[6px] px-[8px] font-sans text-[10.5px] text-slate-800 dark:text-white/70 outline-none w-full appearance-none cursor-pointer focus:border-[#3B72F0]/40 transition-colors"
                                    >
                                        <option value="" disabled>Select a reason</option>
                                        <option>Malicious content</option>
                                        <option>Copyright infringement</option>
                                        <option>Inappropriate content</option>
                                        <option>Phishing / scam</option>
                                        <option>Other</option>
                                    </select>
                                </div>

                                <div className="flex flex-col gap-[2px]">
                                    <label className="text-[8px] font-semibold tracking-[0.07em] uppercase text-slate-500 dark:text-white/30">
                                        Message <span className="text-[#E55]">*</span>
                                    </label>
                                    <textarea
                                        name="message" value={form.message} onChange={handleChange} placeholder="Describe the issue…"
                                        className="bg-slate-50 dark:bg-[#252535] border border-slate-200 dark:border-white/5 rounded-[6px] py-[6px] px-[8px] font-sans text-[10.5px] text-slate-800 dark:text-white/70 outline-none w-full resize-none h-[40px] placeholder:text-slate-400 dark:placeholder:text-white/20 focus:border-[#3B72F0]/40 transition-colors"
                                    ></textarea>
                                </div>
                            </div>

                            <div className="p-[10px_14px_14px]">
                                <button
                                    type="submit"
                                    disabled={isLoading}
                                    className="w-full h-[36px] bg-[var(--sbc-primary-600)] hover:bg-[var(--sbc-primary-700)] text-white border-none rounded-full font-sans text-[12px] font-bold cursor-pointer flex items-center justify-center gap-[6px] transition-colors disabled:opacity-70"
                                >
                                    {isLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <>Submit report</>}
                                </button>
                            </div>
                        </form>
                    </motion.div>
                </>
            )}

            {toast && (
                <Toast
                    message={toast.message}
                    type={toast.type}
                    onClose={() => setToast(null)}
                />
            )}
        </AnimatePresence>
    );
};

export default ReportModal;
