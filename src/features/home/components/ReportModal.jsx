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
                        initial={{ opacity: 0, scale: 0.95, y: 20 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.95, y: 20 }}
                        className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[95%] max-w-2xl bg-white dark:bg-[#12141a] rounded-[24px] shadow-2xl z-[160] overflow-hidden border border-gray-100 dark:border-zinc-800 text-left"
                    >
                        <div className="flex items-center justify-between p-5 sm:p-6 border-b border-gray-100 dark:border-zinc-800 bg-gray-50/50 dark:bg-white/5 text-left">
                            <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-xl bg-red-100 dark:bg-red-500/20 flex items-center justify-center">
                                    <Flag className="w-5 h-5 text-red-600 dark:text-red-400" />
                                </div>
                                <h2 className="text-[18px] sm:text-[20px] font-black text-gray-900 dark:text-white">Report Content</h2>
                            </div>
                            <button
                                onClick={onClose}
                                className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-gray-100 dark:hover:bg-zinc-800 text-gray-500 transition-colors"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        <form onSubmit={handleSubmit} className="p-5 sm:p-6 flex flex-col gap-4 max-h-[70vh] overflow-y-auto">
                            <div className="flex flex-col gap-1.5">
                                <label className="text-[13px] font-bold text-gray-700 dark:text-zinc-300">Category *</label>
                                <select
                                    name="category"
                                    value={form.category}
                                    onChange={handleChange}
                                    className="w-full bg-gray-50 dark:bg-zinc-900 border border-gray-200 dark:border-zinc-800 rounded-xl px-4 py-3 text-[14px] text-gray-900 dark:text-white focus:ring-2 focus:ring-red-500 focus:border-transparent outline-none transition-all"
                                >
                                    <option value="" disabled>Select a reason...</option>
                                    {categories.map(cat => (
                                        <option key={cat} value={cat}>{cat}</option>
                                    ))}
                                </select>
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div className="flex flex-col gap-1.5">
                                    <label className="text-[13px] font-bold text-gray-700 dark:text-zinc-300">Name *</label>
                                    <input
                                        type="text"
                                        name="name"
                                        value={form.name}
                                        onChange={handleChange}
                                        placeholder="Jane Doe"
                                        className="w-full bg-gray-50 dark:bg-zinc-900 border border-gray-200 dark:border-zinc-800 rounded-xl px-4 py-3 text-[14px] text-gray-900 dark:text-white focus:ring-2 focus:ring-red-500 focus:border-transparent outline-none transition-all"
                                    />
                                </div>
                                <div className="flex flex-col gap-1.5">
                                    <label className="text-[13px] font-bold text-gray-700 dark:text-zinc-300">Company (Optional)</label>
                                    <input
                                        type="text"
                                        name="company"
                                        value={form.company}
                                        onChange={handleChange}
                                        placeholder="Acme Corp"
                                        className="w-full bg-gray-50 dark:bg-zinc-900 border border-gray-200 dark:border-zinc-800 rounded-xl px-4 py-3 text-[14px] text-gray-900 dark:text-white focus:ring-2 focus:ring-red-500 focus:border-transparent outline-none transition-all"
                                    />
                                </div>
                            </div>

                            <div className="flex flex-col gap-1.5">
                                <label className="text-[13px] font-bold text-gray-700 dark:text-zinc-300">Email Address *</label>
                                <input
                                    type="email"
                                    name="email"
                                    value={form.email}
                                    onChange={handleChange}
                                    placeholder="jane.doe@example.com"
                                    className="w-full bg-gray-50 dark:bg-zinc-900 border border-gray-200 dark:border-zinc-800 rounded-xl px-4 py-3 text-[14px] text-gray-900 dark:text-white focus:ring-2 focus:ring-red-500 focus:border-transparent outline-none transition-all"
                                />
                            </div>

                            <div className="flex flex-col gap-1.5">
                                <label className="text-[13px] font-bold text-gray-700 dark:text-zinc-300">Subject *</label>
                                <input
                                    type="text"
                                    name="subject"
                                    value={form.subject}
                                    onChange={handleChange}
                                    readOnly
                                    className="w-full bg-gray-100 dark:bg-zinc-950/50 border border-gray-200 dark:border-zinc-800 rounded-xl px-4 py-3 text-[14px] text-gray-500 dark:text-zinc-400 font-bold focus:outline-none cursor-not-allowed opacity-80"
                                />
                            </div>

                            <div className="flex flex-col gap-1.5">
                                <label className="text-[13px] font-bold text-gray-700 dark:text-zinc-300">Message *</label>
                                <textarea
                                    name="message"
                                    value={form.message}
                                    onChange={handleChange}
                                    placeholder="Please provide specifics..."
                                    rows={4}
                                    className="w-full bg-gray-50 dark:bg-zinc-900 border border-gray-200 dark:border-zinc-800 rounded-xl px-4 py-3 text-[14px] text-gray-900 dark:text-white focus:ring-2 focus:ring-red-500 focus:border-transparent outline-none transition-all resize-none"
                                />
                            </div>

                            <div className="mt-2 flex items-center justify-end gap-3 pt-4 border-t border-gray-100 dark:border-zinc-800">
                                <button
                                    type="button"
                                    onClick={onClose}
                                    className="px-5 py-2.5 rounded-xl text-[14px] font-bold text-gray-600 dark:text-zinc-400 hover:bg-gray-100 dark:hover:bg-zinc-800 transition-colors"
                                    disabled={isLoading}
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={isLoading}
                                    className="px-6 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-[14px] font-bold shadow-lg shadow-red-500/30 transition-all active:scale-95 disabled:opacity-70 flex items-center gap-2"
                                >
                                    {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : "Submit Report"}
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
