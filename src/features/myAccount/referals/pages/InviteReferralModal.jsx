import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Mail, Send, CheckCircle2, Copy, AlertCircle } from 'lucide-react';

const InviteReferralModal = ({ isOpen, onClose, onInvite, referralLink, isInviting }) => {
    const [email, setEmail] = useState('');
    const [name, setName] = useState('');
    const [copied, setCopied] = useState(false);
    const [errorMsg, setErrorMsg] = useState('');

    const handleCopy = () => {
        if (referralLink) {
            navigator.clipboard.writeText(referralLink);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setErrorMsg('');
        if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
            setErrorMsg('Please enter a valid email address.');
            return;
        }

        try {
            await onInvite({ email: email.trim(), name: name.trim() });
            setEmail('');
            setName('');
            onClose();
        } catch (err) {
            setErrorMsg(err?.data?.message || err?.error || 'Failed to send invite.');
        }
    };

    return (
        <AnimatePresence>
            {isOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto">
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={onClose}
                        className="fixed inset-0 bg-black/75 backdrop-blur-sm"
                    />

                    <motion.div
                        initial={{ opacity: 0, scale: 0.96, y: 12 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.96, y: 12 }}
                        className="relative w-full max-w-[480px] bg-[#101217] text-white border border-white/10 rounded-[28px] p-6 sm:p-7 shadow-2xl z-10"
                    >
                        <div className="flex items-center justify-between mb-5">
                            <div>
                                <h3 className="text-xl font-bold tracking-tight text-white">
                                    Invite friend to SendByCloud
                                </h3>
                                <p className="text-xs text-gray-400 mt-1">
                                    They get 30 GB for 90 days. You earn +100 MB permanent storage!
                                </p>
                            </div>
                            <button
                                onClick={onClose}
                                className="p-2 rounded-full hover:bg-white/10 text-gray-400 hover:text-white transition-colors cursor-pointer"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        {errorMsg && (
                            <div className="mb-4 flex items-center gap-2 p-3 rounded-xl bg-red-500/15 border border-red-500/30 text-red-400 text-xs">
                                <AlertCircle className="w-4 h-4 shrink-0" />
                                <span>{errorMsg}</span>
                            </div>
                        )}

                        {/* Share link quick copy */}
                        {referralLink && (
                            <div className="mb-5 p-3.5 rounded-2xl bg-[#181a20] border border-white/10">
                                <span className="block text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-2">
                                    Your Referral Link
                                </span>
                                <div className="flex items-center gap-2">
                                    <input
                                        type="text"
                                        readOnly
                                        value={referralLink}
                                        className="flex-1 bg-transparent text-xs text-gray-300 font-mono outline-none truncate"
                                    />
                                    <button
                                        type="button"
                                        onClick={handleCopy}
                                        className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold transition-colors flex items-center gap-1.5 shrink-0"
                                    >
                                        {copied ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-300" /> : <Copy className="w-3.5 h-3.5" />}
                                        {copied ? 'Copied' : 'Copy'}
                                    </button>
                                </div>
                            </div>
                        )}

                        <form onSubmit={handleSubmit} className="space-y-4">
                            <div>
                                <label className="block text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-2">
                                    Friend's Name (Optional)
                                </label>
                                <input
                                    type="text"
                                    value={name}
                                    onChange={(e) => setName(e.target.value)}
                                    placeholder="e.g. John Smith"
                                    className="w-full px-4 py-2.5 bg-[#181a20] border border-white/10 focus:border-blue-500 rounded-xl text-sm text-white placeholder-gray-500 outline-none transition-colors"
                                />
                            </div>

                            <div>
                                <label className="block text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-2">
                                    Email Address
                                </label>
                                <div className="relative">
                                    <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
                                    <input
                                        type="email"
                                        required
                                        value={email}
                                        onChange={(e) => setEmail(e.target.value)}
                                        placeholder="friend@example.com"
                                        className="w-full pl-10 pr-4 py-2.5 bg-[#181a20] border border-white/10 focus:border-blue-500 rounded-xl text-sm text-white placeholder-gray-500 outline-none transition-colors"
                                    />
                                </div>
                            </div>

                            <div className="flex items-center justify-end gap-3 pt-4 border-t border-white/5">
                                <button
                                    type="button"
                                    onClick={onClose}
                                    className="px-4 py-2 rounded-xl text-xs font-semibold text-gray-400 hover:text-white cursor-pointer"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={isInviting}
                                    className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs shadow-lg shadow-blue-600/30 transition-all flex items-center gap-2 cursor-pointer disabled:opacity-60"
                                >
                                    <Send className="w-3.5 h-3.5" />
                                    {isInviting ? 'Sending…' : 'Send Invitation'}
                                </button>
                            </div>
                        </form>
                    </motion.div>
                </div>
            )}
        </AnimatePresence>
    );
};

export default InviteReferralModal;
