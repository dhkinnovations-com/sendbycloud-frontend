/* eslint-disable */
import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
    X,
    Send,
    CheckCircle2,
    Loader2
} from 'lucide-react';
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
        message: '',
        rating: 0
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
            await createFeedback({
                ...formData,
                rating: Number(formData.rating)
            }).unwrap();
            setIsSubmitted(true);
            setTimeout(() => {
                onClose();
                setTimeout(() => setIsSubmitted(false), 500);
            }, 3000);
        } catch (error) {
            console.error('Failed to submit feedback:', error);
            alert(`API Error: ${error?.data?.msg || error?.message || 'Failed to submit'}`);
        }
    };

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    return (
        <div className="w-full max-w-[340px] bg-white dark:bg-[#161827] flex flex-col shadow-2xl z-50 rounded-[22px] overflow-hidden mx-auto">
            {/* Header Area */}
            <div className="bg-[var(--sbc-primary-600)] p-5 flex items-start justify-between gap-2 shrink-0">
                <div className="flex-1">
                    <p className="text-[20px] font-bold text-white tracking-tight leading-tight">Feedback</p>
                    <p className="text-[12px] font-semibold text-white/90 mt-1">Got a minute?</p>
                    <p className="text-[11px] text-white/65 mt-1 leading-[1.55]">
                        Every suggestion helps us improve the SendByCloud experience.
                    </p>
                </div>
                <button
                    onClick={onClose}
                    className="shrink-0 mt-0.5 text-white/75 hover:text-white transition-colors outline-none"
                    aria-label="Close"
                >
                    <X className="w-[18px] h-[18px]" strokeWidth={2.5} />
                </button>
            </div>

            <div className="flex-1 overflow-y-auto">
                <div className="p-4 sm:px-[18px] sm:pb-[20px] sm:pt-[16px]">
                    {isSubmitted ? (
                        <motion.div
                            initial={{ opacity: 0, scale: 0.9 }}
                            animate={{ opacity: 1, scale: 1 }}
                            className="flex flex-col items-center justify-center py-10 text-center"
                        >
                            <div className="w-12 h-12 bg-green-100 dark:bg-green-500/10 rounded-full flex items-center justify-center mb-4 border border-green-200 dark:border-green-500/20">
                                <CheckCircle2 className="w-6 h-6 text-green-600 dark:text-green-400" />
                            </div>
                            <h4 className="text-base font-bold text-gray-900 dark:text-white mb-1">You're Awesome!</h4>
                            <p className="text-gray-500 dark:text-[#CBD5E1] text-[12px]">Your feedback was received.</p>
                        </motion.div>
                    ) : (
                        <form onSubmit={handleSubmit} className="flex flex-col gap-3">
                            {/* Full Name & Email */}
                            <div className="flex gap-2">
                                <div className="flex flex-col gap-1 flex-1">
                                    <label className="text-[9px] font-semibold uppercase tracking-[0.07em] text-[#94A3B8] dark:text-[#4E5A7A]">Full Name</label>
                                    <input
                                        type="text" name="name" required
                                        value={formData.name} onChange={handleChange}
                                        placeholder="Your name"
                                        className="w-full rounded-[10px] py-2 px-[11px] text-[11px] outline-none transition-colors border-[1.5px] border-[#E8ECF4] bg-[#F8FAFC] text-[#374151] placeholder:text-[#CBD5E1] focus:border-[#2e3d8e] dark:border-[#252B42] dark:bg-[#1E2235] dark:text-[#CBD5E1] dark:placeholder:text-[#3B4566] dark:focus:border-[#4E70E8]"
                                    />
                                </div>
                                <div className="flex flex-col gap-1 flex-1">
                                    <label className="text-[9px] font-semibold uppercase tracking-[0.07em] text-[#94A3B8] dark:text-[#4E5A7A]">Email</label>
                                    <input
                                        type="email" name="email" required
                                        value={formData.email} onChange={handleChange}
                                        placeholder="Your email"
                                        className="w-full rounded-[10px] py-2 px-[11px] text-[11px] outline-none transition-colors border-[1.5px] border-[#E8ECF4] bg-[#F8FAFC] text-[#374151] placeholder:text-[#CBD5E1] focus:border-[#2e3d8e] dark:border-[#252B42] dark:bg-[#1E2235] dark:text-[#CBD5E1] dark:placeholder:text-[#3B4566] dark:focus:border-[#4E70E8]"
                                    />
                                </div>
                            </div>

                            {/* Rating */}
                            <div className="flex flex-col gap-1">
                                <label className="text-[9px] font-semibold uppercase tracking-[0.07em] text-[#94A3B8] dark:text-[#4E5A7A]">Rate your experience</label>
                                <div className="flex items-center justify-between rounded-[10px] py-2 px-[13px] border-[1.5px] border-[#E8ECF4] bg-[#F8FAFC] dark:border-[#252B42] dark:bg-[#1E2235]">
                                    <div className="flex gap-1">
                                        {[1, 2, 3, 4, 5].map((star) => (
                                            <button
                                                key={star}
                                                type="button"
                                                onClick={() => setFormData(prev => ({ ...prev, rating: star }))}
                                                className={`text-[22px] leading-none transition-transform hover:scale-[1.15] outline-none ${star <= formData.rating ? 'text-[#F59E0B]' : 'text-[#E2E8F0] dark:text-[#2E3A5A]'}`}
                                            >
                                                ★
                                            </button>
                                        ))}
                                    </div>
                                    <span className="text-[12px] font-bold text-[#0F172A] dark:text-[#CBD5E1]">{formData.rating} / 5</span>
                                </div>
                            </div>

                            {/* Message */}
                            <div className="flex flex-col gap-1">
                                <label className="text-[9px] font-semibold uppercase tracking-[0.07em] text-[#94A3B8] dark:text-[#4E5A7A]">Your Message</label>
                                <textarea
                                    name="message" required
                                    value={formData.message} onChange={handleChange}
                                    placeholder="What can we do better?"
                                    className="w-full rounded-[10px] py-[9px] px-[11px] text-[11px] outline-none transition-colors border-[1.5px] border-[#E8ECF4] bg-[#F8FAFC] text-[#374151] placeholder:text-[#CBD5E1] focus:border-[#2e3d8e] dark:border-[#252B42] dark:bg-[#1E2235] dark:text-[#CBD5E1] dark:placeholder:text-[#3B4566] dark:focus:border-[#4E70E8] resize-none min-h-[64px]"
                                ></textarea>
                            </div>

                            {/* Submit Button */}
                            <button
                                type="submit"
                                disabled={isLoading}
                                className="w-full h-[46px] rounded-full bg-[var(--sbc-primary-600)] hover:bg-[var(--sbc-primary-700)] text-white font-bold text-[14px] flex items-center justify-center gap-2 transition-colors disabled:opacity-50 mt-[4px]"
                            >
                                {isLoading ? <Loader2 className="w-[16px] h-[16px] animate-spin" /> : <Send className="w-[16px] h-[16px]" strokeWidth={2} />}
                                Send Feedback
                            </button>
                        </form>
                    )}
                </div>
            </div>
        </div>
    );
};

export default FeedbackModal;
