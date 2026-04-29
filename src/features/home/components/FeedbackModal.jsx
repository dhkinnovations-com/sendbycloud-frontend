import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Send, User, Mail, MessageSquare, CheckCircle2, Loader2, Heart, Sparkles } from 'lucide-react';
import { useSelector } from 'react-redux';
import { selectCurrentUser } from '../../../store/authSlice';
import { useCreateFeedbackMutation } from '../../myAccount/api/Report';

const FeedbackModal = ({ isOpen, onClose }) => {
    const user = useSelector(selectCurrentUser);
    const [createFeedback, { isLoading }] = useCreateFeedbackMutation();
    const [isSubmitted, setIsSubmitted] = useState(false);

    const [formData, setFormData] = useState({
        name: '',
        email: '',
        message: ''
    });

    useEffect(() => {
        if (user) {
            setFormData(prev => ({
                ...prev,
                name: user.name || '',
                email: user.email || ''
            }));
        }
    }, [user, isOpen]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            await createFeedback(formData).unwrap();
            setIsSubmitted(true);
            setTimeout(() => {
                onClose();
                setTimeout(() => setIsSubmitted(false), 500);
            }, 3000);
        } catch (error) {
            console.error('Failed to submit feedback:', error);
        }
    };

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    return (
        <div
            className={`absolute top-0 bottom-0 left-full w-[320px] sm:w-[330px] bg-white dark:bg-[#12141a] shadow-[20px_0_60px_rgba(0,0,0,0.1)] dark:shadow-[20px_0_60px_rgba(0,0,0,0.4)] flex flex-col transition-all duration-700 ease-[cubic-bezier(0.19,1,0.22,1)] z-10 border-l border-gray-100 dark:border-white/5 min-h-[480px] ${isOpen
                ? 'translate-x-0 opacity-100 visible rounded-r-[24px]'
                : 'translate-x-full opacity-0 invisible rounded-r-[24px]'
                }`}
        >
            {/* Header Area */}
            <div className="bg-gradient-to-br from-[#2b3a8c] via-[#24337a] to-[#1e2a6a] pt-7 px-6 pb-6 rounded-tr-[24px] relative overflow-hidden shrink-0">
                <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full blur-2xl -translate-y-1/2 translate-x-1/3 pointer-events-none"></div>
                <div className="absolute bottom-0 left-0 w-24 h-24 bg-blue-400/10 rounded-full blur-xl translate-y-1/2 -translate-x-1/2 pointer-events-none"></div>
                
                <div className="flex items-center justify-between mb-4 relative z-10">
                    <div className="flex items-center gap-2.5">
                        <div className="w-9 h-9 bg-white/20 backdrop-blur-md rounded-xl flex items-center justify-center border border-white/20">
                            <Heart className="w-5 h-5 text-white fill-white/20" />
                        </div>
                        <div>
                            <h3 className="text-[16px] font-bold text-white tracking-tight">Feedback</h3>
                            <div className="flex items-center gap-1">
                                <span className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse"></span>
                                <span className="text-[10px] font-bold text-white/70 uppercase tracking-wider">Improving SBC</span>
                            </div>
                        </div>
                    </div>
                    <button
                        onClick={onClose}
                        className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-white/10 text-white/80 transition-colors"
                    >
                        <X className="w-4 h-4" />
                    </button>
                </div>
                <p className="text-blue-50/90 text-[12px] leading-relaxed relative z-10 font-medium">
                    Help us shape the future of SendByCloud while your files upload.
                </p>
            </div>

            <div className="flex-1 overflow-y-auto scrollbar-hide">
                <div className="p-5">
                    {isSubmitted ? (
                        <motion.div
                            initial={{ opacity: 0, scale: 0.9 }}
                            animate={{ opacity: 1, scale: 1 }}
                            className="flex flex-col items-center justify-center py-14 text-center"
                        >
                            <div className="w-14 h-14 bg-green-100 dark:bg-green-500/10 rounded-full flex items-center justify-center mb-5 border border-green-200 dark:border-green-500/20">
                                <CheckCircle2 className="w-7 h-7 text-green-600 dark:text-green-400" />
                            </div>
                            <h4 className="text-lg font-bold text-gray-900 dark:text-white mb-1.5">You're Awesome!</h4>
                            <p className="text-gray-500 dark:text-zinc-500 text-[13px]">Your feedback was received.</p>
                        </motion.div>
                    ) : (
                        <form onSubmit={handleSubmit} className="space-y-4">
                            <div className="space-y-4">
                                <div className="space-y-1.5">
                                    <label className="text-[10px] font-bold text-gray-400 dark:text-zinc-500 uppercase tracking-[0.1em] ml-1">Full Name</label>
                                    <div className="relative group">
                                        <div className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-[#2b3a8c] dark:group-focus-within:text-blue-400 transition-colors">
                                            <User className="w-4 h-4" />
                                        </div>
                                        <input
                                            type="text"
                                            name="name"
                                            required
                                            placeholder="John Doe"
                                            value={formData.name}
                                            onChange={handleChange}
                                            className="w-full bg-gray-50 dark:bg-white/5 border border-gray-100 dark:border-white/10 rounded-xl py-2.5 pl-10 pr-4 text-[13px] outline-none focus:ring-2 focus:ring-[#2b3a8c]/20 focus:border-[#2b3a8c]/50 transition-all dark:text-white placeholder:text-gray-400 dark:placeholder:text-zinc-600"
                                        />
                                    </div>
                                </div>

                                <div className="space-y-1.5">
                                    <label className="text-[10px] font-bold text-gray-400 dark:text-zinc-500 uppercase tracking-[0.1em] ml-1">Email Address</label>
                                    <div className="relative group">
                                        <div className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-[#2b3a8c] dark:group-focus-within:text-blue-400 transition-colors">
                                            <Mail className="w-4 h-4" />
                                        </div>
                                        <input
                                            type="email"
                                            name="email"
                                            required
                                            placeholder="john@example.com"
                                            value={formData.email}
                                            onChange={handleChange}
                                            className="w-full bg-gray-50 dark:bg-white/5 border border-gray-100 dark:border-white/10 rounded-xl py-2.5 pl-10 pr-4 text-[13px] outline-none focus:ring-2 focus:ring-[#2b3a8c]/20 focus:border-[#2b3a8c]/50 transition-all dark:text-white placeholder:text-gray-400 dark:placeholder:text-zinc-600"
                                        />
                                    </div>
                                </div>

                                <div className="space-y-1.5">
                                    <label className="text-[10px] font-bold text-gray-400 dark:text-zinc-500 uppercase tracking-[0.1em] ml-1">Your Message</label>
                                    <div className="relative group">
                                        <div className="absolute left-3.5 top-3.5 text-gray-400 group-focus-within:text-[#2b3a8c] dark:group-focus-within:text-blue-400 transition-colors">
                                            <MessageSquare className="w-4 h-4" />
                                        </div>
                                        <textarea
                                            name="message"
                                            required
                                            rows="4"
                                            placeholder="What can we do better?"
                                            value={formData.message}
                                            onChange={handleChange}
                                            className="w-full bg-gray-50 dark:bg-white/5 border border-gray-100 dark:border-white/10 rounded-xl py-2.5 pl-10 pr-4 text-[13px] outline-none focus:ring-2 focus:ring-[#2b3a8c]/20 focus:border-[#2b3a8c]/50 transition-all dark:text-white resize-none placeholder:text-gray-400 dark:placeholder:text-zinc-600"
                                        ></textarea>
                                    </div>
                                </div>
                            </div>

                            <button
                                type="submit"
                                disabled={isLoading}
                                className="w-full relative group overflow-hidden bg-[#2b3a8c] hover:bg-[#1e2a6a] disabled:opacity-50 text-white font-bold py-3 rounded-xl shadow-lg shadow-[#2b3a8c]/25 transition-all active:scale-[0.98] mt-2"
                            >
                                <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-1000"></div>
                                {isLoading ? (
                                    <Loader2 className="w-4 h-4 animate-spin mx-auto" />
                                ) : (
                                    <div className="flex items-center justify-center gap-2">
                                        <Send className="w-4 h-4" />
                                        <span className="text-[13px]">Send Feedback</span>
                                    </div>
                                )}
                            </button>
                        </form>
                    )}
                </div>
            </div>

            <div className="p-4 bg-gray-50/50 dark:bg-white/5 rounded-br-[24px]">
                <div className="flex items-center justify-center gap-1.5 opacity-40">
                    <Sparkles className="w-3 h-3 text-[#2b3a8c] dark:text-blue-400" />
                    <p className="text-[9px] font-bold text-gray-500 dark:text-zinc-400 uppercase tracking-widest">
                        Powered by SendByCloud
                    </p>
                </div>
            </div>
        </div>
    );
};

export default FeedbackModal;
