import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, User, Mail, Tag, AlertCircle, Loader2 } from 'lucide-react';

const AddContactModal = ({ isOpen, onClose, onAdd, initialData = null, isLoading = false }) => {
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [group, setGroup] = useState('CLIENT');
    const [errorMsg, setErrorMsg] = useState('');

    useEffect(() => {
        if (initialData) {
            setName(initialData.name || '');
            setEmail(initialData.email || '');
            setGroup(initialData.group ? initialData.group.toUpperCase() : 'CLIENT');
        } else {
            setName('');
            setEmail('');
            setGroup('CLIENT');
        }
        setErrorMsg('');
    }, [initialData, isOpen]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setErrorMsg('');
        if (!name.trim()) {
            setErrorMsg('Please enter a contact name.');
            return;
        }
        if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
            setErrorMsg('Please enter a valid email address.');
            return;
        }

        try {
            await onAdd({
                ...(initialData?._id ? { id: initialData._id } : {}),
                name: name.trim(),
                email: email.trim().toLowerCase(),
                group: group || 'CLIENT',
            });
            setName('');
            setEmail('');
            setGroup('CLIENT');
            onClose();
        } catch (err) {
            setErrorMsg(err?.data?.msg || err?.message || 'Failed to save contact.');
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
                        className="relative w-full max-w-[440px] bg-[#101217] text-white border border-white/10 rounded-[28px] p-6 sm:p-7 shadow-2xl z-10"
                    >
                        <div className="flex items-center justify-between mb-5">
                            <h3 className="text-xl font-bold tracking-tight text-white">
                                {initialData ? 'Edit contact' : 'Add new contact'}
                            </h3>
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

                        <form onSubmit={handleSubmit} className="space-y-4">
                            <div>
                                <label className="block text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-2">
                                    Name
                                </label>
                                <div className="relative">
                                    <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
                                    <input
                                        type="text"
                                        required
                                        value={name}
                                        onChange={(e) => setName(e.target.value)}
                                        placeholder="Full name"
                                        className="w-full pl-10 pr-4 py-2.5 bg-[#181a20] border border-white/10 focus:border-blue-500 rounded-xl text-sm text-white placeholder-gray-500 outline-none transition-colors"
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="block text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-2">
                                    Email
                                </label>
                                <div className="relative">
                                    <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
                                    <input
                                        type="email"
                                        required
                                        value={email}
                                        onChange={(e) => setEmail(e.target.value)}
                                        placeholder="contact@example.com"
                                        className="w-full pl-10 pr-4 py-2.5 bg-[#181a20] border border-white/10 focus:border-blue-500 rounded-xl text-sm text-white placeholder-gray-500 outline-none transition-colors"
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="block text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-2">
                                    Group / Category
                                </label>
                                <div className="relative">
                                    <Tag className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
                                    <select
                                        value={group}
                                        onChange={(e) => setGroup(e.target.value)}
                                        className="w-full pl-10 pr-4 py-2.5 bg-[#181a20] border border-white/10 focus:border-blue-500 rounded-xl text-sm text-white outline-none cursor-pointer"
                                    >
                                        <option value="CLIENT">Client</option>
                                        <option value="TEAM">Team</option>
                                        <option value="VENDOR">Vendor</option>
                                        <option value="PERSONAL">Personal</option>
                                        <option value="NEW CONTACT">New Contact</option>
                                    </select>
                                </div>
                            </div>

                            <div className="flex items-center justify-end gap-3 pt-4 border-t border-white/5">
                                <button
                                    type="button"
                                    onClick={onClose}
                                    disabled={isLoading}
                                    className="px-4 py-2 rounded-xl text-xs font-semibold text-gray-400 hover:text-white cursor-pointer disabled:opacity-50"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={isLoading}
                                    className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white font-bold text-xs shadow-lg shadow-blue-600/30 transition-all cursor-pointer flex items-center gap-2"
                                >
                                    {isLoading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                                    <span>{initialData ? 'Save Changes' : 'Add Contact'}</span>
                                </button>
                            </div>
                        </form>
                    </motion.div>
                </div>
            )}
        </AnimatePresence>
    );
};

export default AddContactModal;
