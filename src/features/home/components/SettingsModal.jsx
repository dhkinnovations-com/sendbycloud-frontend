/* eslint-disable */
import React, { useState } from 'react';
import { HelpCircle, Mail, Link as LinkIcon, CheckCircle2, ShieldCheck, User as UserIcon, Wallet, ArrowUpRight, History, DollarSign, TrendingUp, CreditCard, Clock } from 'lucide-react';
import { useUpload } from '../../../shared/context/UploadContext';
import { motion, AnimatePresence } from 'framer-motion';

const SettingsModal = ({ isOpen }) => {
    const {
        selectedMethod, setSelectedMethod,
        selfDestruct, setSelfDestruct,
        password, setPassword,
        senderEmail,
        expiresIn, setExpiresIn,
        isReferralBonusActive,
        maxFileExpiryDays
    } = useUpload();

    const [activeTab, setActiveTab] = useState('settings');
    const userName = localStorage.getItem('name') || 'Guest User';

    // Mock data for earnings
    const earningsData = {
        balance: 124.50,
        totalSales: 48,
        pending: 12.00,
        transactions: [
            { id: 1, title: 'React Mastery Course', amount: 25.00, date: '2024-03-20', status: 'completed' },
            { id: 2, title: 'Asset Pack v2', amount: 15.00, date: '2024-03-18', status: 'completed' },
            { id: 3, title: 'Video Tutorial #4', amount: 10.00, date: '2024-03-15', status: 'pending' },
        ]
    };

    return (
        <div
            className={`absolute top-0 bottom-0 left-full w-[360px] bg-gradient-to-b from-[#f8fafc] to-[#f1f5f9] dark:from-zinc-900 dark:to-zinc-800 shadow-[20px_0_50px_rgba(0,0,0,0.1)] dark:shadow-[20px_0_50px_rgba(0,0,0,0.5)] flex flex-col transition-all duration-500 ease-[cubic-bezier(0.19,1,0.22,1)] z-10 dark:border-l dark:border-zinc-800 ${isOpen
                ? 'translate-x-0 opacity-100 visible rounded-r-[24px] rounded-l-none'
                : 'translate-x-full opacity-0 invisible rounded-[24px]'
                }`}
        >
            {/* Header with Tabs */}
            <div className="bg-gradient-to-r from-[#2b3a8c] to-[#1e2a6a] pt-6 px-6 pb-2 rounded-tr-[24px] relative overflow-hidden shrink-0">
                <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full blur-2xl -translate-y-1/2 translate-x-1/3 pointer-events-none"></div>
                
                <h3 className="text-[16px] font-bold text-white relative z-10 flex items-center justify-between mb-4">
                    <div className="flex items-center gap-2">
                        <div className="w-8 h-8 bg-white/20 backdrop-blur-sm rounded-xl flex items-center justify-center">
                            {activeTab === 'settings' ? <HelpCircle className="w-4 h-4 text-white" /> : <Wallet className="w-4 h-4 text-white" />}
                        </div>
                        {activeTab === 'settings' ? 'My Account' : 'My Earnings'}
                    </div>
                </h3>

                <div className="flex gap-1 bg-white/10 backdrop-blur-md p-1 rounded-xl relative z-10 border border-white/10 overflow-x-auto scrollbar-hide">
                    <button 
                        onClick={() => setActiveTab('settings')}
                        className={`flex-none px-4 py-1.5 text-[11px] font-bold rounded-lg transition-all duration-300 ${activeTab === 'settings' ? 'bg-white text-[#2e3d8e] shadow-lg' : 'text-white/70 hover:text-white hover:bg-white/5'}`}
                    >
                        Account
                    </button>
                    <button 
                        onClick={() => setActiveTab('earnings')}
                        className={`flex-none px-4 py-1.5 text-[11px] font-bold rounded-lg transition-all duration-300 ${activeTab === 'earnings' ? 'bg-white text-[#2e3d8e] shadow-lg' : 'text-white/70 hover:text-white hover:bg-white/5'}`}
                    >
                        Wallet
                    </button>
                    <button 
                        onClick={() => setActiveTab('sales')}
                        className={`flex-none px-4 py-1.5 text-[11px] font-bold rounded-lg transition-all duration-300 ${activeTab === 'sales' ? 'bg-white text-[#2e3d8e] shadow-lg' : 'text-white/70 hover:text-white hover:bg-white/5'}`}
                    >
                        Sales
                    </button>
                </div>
            </div>

            <div className="flex-1 overflow-y-auto scrollbar-hide">
                <AnimatePresence mode="wait">
                    {activeTab === 'settings' ? (
                        <motion.div 
                            key="settings"
                            initial={{ opacity: 0, x: -10 }}
                            animate={{ opacity: 1, x: 0 }}
                            exit={{ opacity: 0, x: 10 }}
                            className="p-6 space-y-6"
                        >
                            {/* Account Info Section */}
                            <div className="bg-white dark:bg-zinc-800/80 rounded-2xl p-4 shadow-sm border border-gray-100/50 dark:border-zinc-700/50">
                                <div className="flex items-center gap-2 mb-4">
                                    <div className="w-8 h-8 bg-indigo-100 dark:bg-indigo-900/30 rounded-xl flex items-center justify-center">
                                        <UserIcon className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                                    </div>
                                    <h4 className="text-[14px] font-bold text-gray-900 dark:text-white">Profile</h4>
                                </div>
                                <div className="space-y-3">
                                    <div className="flex flex-col">
                                        <span className="text-[10px] font-bold text-gray-400 dark:text-zinc-500 uppercase tracking-widest">Name</span>
                                        <span className="text-[13px] font-semibold text-gray-700 dark:text-zinc-200">{userName}</span>
                                    </div>
                                    <div className="flex flex-col">
                                        <span className="text-[10px] font-bold text-gray-400 dark:text-zinc-500 uppercase tracking-widest">Email</span>
                                        <span className="text-[13px] font-semibold text-gray-700 dark:text-zinc-200">{senderEmail || 'N/A'}</span>
                                    </div>
                                </div>
                                <div className="mt-4 pt-4 border-t border-gray-50 dark:border-zinc-700/50 grid grid-cols-2 gap-4">
                                    <div className="flex flex-col">
                                        <span className="text-[18px] font-bold text-gray-900 dark:text-white">24</span>
                                        <span className="text-[10px] font-bold text-gray-400 dark:text-zinc-500 uppercase">Active Links</span>
                                    </div>
                                    <div className="flex flex-col">
                                        <span className="text-[18px] font-bold text-gray-900 dark:text-white">1.2k</span>
                                        <span className="text-[10px] font-bold text-gray-400 dark:text-zinc-500 uppercase">Total DLs</span>
                                    </div>
                                </div>
                            </div>

                            {/* Share Method Section */}
                            <div className="bg-white dark:bg-zinc-800/80 rounded-2xl p-4 shadow-sm border border-gray-100/50 dark:border-zinc-700/50">
                                <div className="flex items-center gap-2 mb-4">
                                    <div className="w-8 h-8 bg-blue-100 dark:bg-blue-900/30 rounded-xl flex items-center justify-center">
                                        <LinkIcon className="w-4 h-4 text-[#2e3d8e] dark:text-blue-400" />
                                    </div>
                                    <h4 className="text-[14px] font-bold text-gray-900 dark:text-white">Share Method</h4>
                                </div>
                                <div className="grid grid-cols-2 gap-2">
                                    <button
                                        className={`rounded-xl py-3 text-[13px] font-semibold transition-all ${selectedMethod === 'email' ? 'bg-[#2e3d8e] text-white shadow-lg' : 'bg-gray-50 dark:bg-zinc-800 text-gray-700 dark:text-zinc-300'}`}
                                        onClick={() => setSelectedMethod('email')}
                                    >
                                        <Mail className="w-4 h-4 mx-auto mb-1" />
                                        Email
                                    </button>
                                    <button
                                        className={`rounded-xl py-3 text-[13px] font-semibold transition-all ${selectedMethod === 'link' ? 'bg-[#2e3d8e] text-white shadow-lg' : 'bg-gray-50 dark:bg-zinc-800 text-gray-700 dark:text-zinc-300'}`}
                                        onClick={() => setSelectedMethod('link')}
                                    >
                                        <LinkIcon className="w-4 h-4 mx-auto mb-1" />
                                        Link
                                    </button>
                                </div>
                            </div>

                            {/* Transfer Expiry Duration */}
                            <div className="bg-white dark:bg-zinc-800/80 rounded-2xl p-4 shadow-sm border border-gray-100/50 dark:border-zinc-700/50">
                                <div className="flex items-center justify-between mb-3">
                                    <div className="flex items-center gap-2">
                                        <div className="w-8 h-8 bg-amber-100 dark:bg-amber-900/30 rounded-xl flex items-center justify-center">
                                            <Clock className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                                        </div>
                                        <h4 className="text-[14px] font-bold text-gray-900 dark:text-white">Expiry Duration</h4>
                                    </div>
                                    {isReferralBonusActive && (
                                        <span className="text-[9px] font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-500/20 px-2 py-0.5 rounded-full">
                                            Perk Active
                                        </span>
                                    )}
                                </div>
                                <div className="grid grid-cols-4 gap-2">
                                    {[
                                        { v: '1', l: '1 Day' },
                                        { v: '3', l: '3 Days' },
                                        { v: '7', l: '7 Days' },
                                        { 
                                            v: '30', 
                                            l: '30 Days', 
                                            isPerk: true, 
                                            disabled: !isReferralBonusActive && maxFileExpiryDays !== 30 
                                        }
                                    ].map(({ v, l, isPerk, disabled }) => (
                                        <button
                                            key={v}
                                            type="button"
                                            onClick={() => {
                                                if (disabled) {
                                                    alert("30-Day Expiry is a Referral Perk! Refer friends to unlock 30-day link expiry and 30 GB bonus storage.");
                                                    return;
                                                }
                                                setExpiresIn(v);
                                            }}
                                            className={`rounded-xl py-2 px-1 text-[11px] font-bold transition-all text-center ${
                                                expiresIn === v 
                                                    ? 'bg-[#2e3d8e] text-white shadow-md' 
                                                    : disabled 
                                                        ? 'bg-gray-100 dark:bg-zinc-800/50 text-gray-400 dark:text-zinc-600 opacity-50 cursor-pointer' 
                                                        : 'bg-gray-50 dark:bg-zinc-800 text-gray-700 dark:text-zinc-300 hover:bg-gray-100'
                                            }`}
                                        >
                                            {l}
                                            {isPerk && (
                                                <span className={`block text-[8px] uppercase tracking-wider font-extrabold ${expiresIn === v ? 'text-amber-300' : 'text-emerald-500'}`}>
                                                    Perk
                                                </span>
                                            )}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {/* Security Section */}
                            <div className="bg-white dark:bg-zinc-800/80 rounded-2xl p-4 shadow-sm border border-gray-100/50 dark:border-zinc-700/50">
                                <div className="flex items-center gap-2 mb-4">
                                    <div className="w-8 h-8 bg-purple-100 dark:bg-purple-900/30 rounded-xl flex items-center justify-center">
                                        <ShieldCheck className="w-4 h-4 text-purple-600 dark:text-purple-400" />
                                    </div>
                                    <h4 className="text-[14px] font-bold text-gray-900 dark:text-white">Security</h4>
                                </div>
                                <input
                                    type="password"
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    placeholder="Set transfer password"
                                    className="w-full bg-gray-50 dark:bg-zinc-900 border border-gray-100 dark:border-zinc-700 rounded-xl py-2.5 px-4 text-[13px] outline-none focus:ring-2 focus:ring-purple-500/20"
                                />
                            </div>

                            {/* Earnings Summary Quick View */}
                            <div 
                                className="bg-gradient-to-br from-green-50 to-emerald-50 dark:from-green-950/20 dark:to-emerald-950/20 rounded-2xl p-4 border border-green-100 dark:border-green-900/30 cursor-pointer group"
                                onClick={() => setActiveTab('earnings')}
                            >
                                <div className="flex items-center justify-between mb-3">
                                    <div className="flex items-center gap-2">
                                        <div className="w-7 h-7 bg-green-100 dark:bg-green-900/40 rounded-lg flex items-center justify-center">
                                            <Wallet className="w-3.5 h-3.5 text-green-600 dark:text-green-400" />
                                        </div>
                                        <span className="text-[12px] font-bold text-gray-800 dark:text-zinc-200">Wallet</span>
                                    </div>
                                    <ArrowUpRight className="w-4 h-4 text-green-600 dark:text-green-400 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                                </div>
                                <div className="flex items-baseline gap-1">
                                    <span className="text-[12px] font-medium text-gray-400">$</span>
                                    <span className="text-xl font-bold text-gray-900 dark:text-white">{earningsData.balance.toFixed(2)}</span>
                                    <span className="text-[10px] text-green-600 font-bold ml-auto bg-green-100 dark:bg-green-900/40 px-2 py-0.5 rounded-full">Available</span>
                                </div>
                            </div>
                        </motion.div>
                    ) : activeTab === 'earnings' ? (
                        <motion.div 
                            key="earnings"
                            initial={{ opacity: 0, x: 10 }}
                            animate={{ opacity: 1, x: 0 }}
                            exit={{ opacity: 0, x: -10 }}
                            className="p-6 space-y-6"
                        >
                            {/* Balance Card */}
                            <div className="bg-gradient-to-br from-[#2b3a8c] to-[#1e2a6a] rounded-[24px] p-6 text-white shadow-xl relative overflow-hidden">
                                <div className="absolute top-0 right-0 p-4 opacity-10">
                                    <TrendingUp className="w-24 h-24" />
                                </div>
                                <div className="relative z-10">
                                    <span className="text-[12px] font-medium text-white/70 uppercase tracking-widest">Available Balance</span>
                                    <div className="text-4xl font-bold mt-1.5 flex items-baseline gap-1">
                                        <span className="text-2xl font-medium">$</span>
                                        {earningsData.balance.toFixed(2)}
                                    </div>
                                    <div className="flex gap-2 mt-6">
                                        <button className="flex-1 bg-white text-[#1e2a6a] py-2.5 rounded-xl text-[12px] font-bold hover:bg-blue-50 transition-colors flex items-center justify-center gap-2">
                                            <ArrowUpRight className="w-4 h-4" />
                                            Withdraw
                                        </button>
                                        <button className="w-12 bg-white/10 backdrop-blur-md rounded-xl flex items-center justify-center hover:bg-white/20 transition-colors">
                                            <CreditCard className="w-5 h-5" />
                                        </button>
                                    </div>
                                </div>
                            </div>

                            {/* Wallet Info */}
                            <div className="bg-amber-50 dark:bg-amber-950/20 rounded-2xl p-4 border border-amber-100 dark:border-amber-900/30">
                                <h5 className="text-[12px] font-bold text-amber-800 dark:text-amber-400 flex items-center gap-2 mb-2">
                                    <ShieldCheck className="w-4 h-4" />
                                    Payout Information
                                </h5>
                                <p className="text-[11px] text-amber-700/80 dark:text-amber-500/80 leading-relaxed">
                                    Payouts are processed every Friday. Minimum withdrawal amount is $50.00.
                                </p>
                            </div>

                            {/* Stats Grid */}
                            <div className="grid grid-cols-2 gap-3">
                                <div className="bg-white dark:bg-zinc-800/80 rounded-2xl p-4 border border-gray-100 dark:border-zinc-700/50">
                                    <div className="flex items-center gap-2 text-gray-500 dark:text-zinc-400 mb-1">
                                        <DollarSign className="w-3.5 h-3.5" />
                                        <span className="text-[10px] font-bold uppercase tracking-wider">Total Sales</span>
                                    </div>
                                    <div className="text-lg font-bold text-gray-900 dark:text-white">{earningsData.totalSales}</div>
                                </div>
                                <div className="bg-white dark:bg-zinc-800/80 rounded-2xl p-4 border border-gray-100 dark:border-zinc-700/50">
                                    <div className="flex items-center gap-2 text-gray-500 dark:text-zinc-400 mb-1">
                                        <History className="w-3.5 h-3.5" />
                                        <span className="text-[10px] font-bold uppercase tracking-wider">Pending</span>
                                    </div>
                                    <div className="text-lg font-bold text-gray-900 dark:text-white">${earningsData.pending.toFixed(2)}</div>
                                </div>
                            </div>
                        </motion.div>
                    ) : (
                        <motion.div 
                            key="sales"
                            initial={{ opacity: 0, x: 10 }}
                            animate={{ opacity: 1, x: 0 }}
                            exit={{ opacity: 0, x: -10 }}
                            className="p-6 space-y-6"
                        >
                            {/* History */}
                            <div className="space-y-4">
                                <div className="flex items-center justify-between">
                                    <h5 className="text-[13px] font-bold text-gray-900 dark:text-white flex items-center gap-2">
                                        <History className="w-4 h-4 text-[#2e3d8e]" />
                                        Sales History
                                    </h5>
                                    <span className="text-[10px] font-bold text-gray-400 bg-gray-100 dark:bg-zinc-800 px-2 py-1 rounded-lg">
                                        {earningsData.transactions.length} sales
                                    </span>
                                </div>
                                
                                <div className="space-y-2.5">
                                    {earningsData.transactions.map((tx) => (
                                        <div key={tx.id} className="bg-white dark:bg-zinc-800/50 rounded-xl p-3.5 flex items-center justify-between border border-gray-50 dark:border-zinc-800/30 transition-shadow hover:shadow-md cursor-pointer">
                                            <div className="flex flex-col gap-0.5">
                                                <span className="text-[12px] font-bold text-gray-800 dark:text-zinc-200 truncate max-w-[150px]">{tx.title}</span>
                                                <div className="flex items-center gap-2">
                                                    <span className="text-[10px] text-gray-400">{tx.date}</span>
                                                    <span className="w-1 h-1 bg-gray-300 rounded-full" />
                                                    <span className="text-[10px] text-gray-400">Order #{tx.id + 1000}</span>
                                                </div>
                                            </div>
                                            <div className="flex flex-col items-end gap-1.5">
                                                <span className="text-[13px] font-bold text-green-600">+${tx.amount.toFixed(2)}</span>
                                                <span className={`text-[9px] font-bold uppercase px-2 py-0.5 rounded-full ${tx.status === 'completed' ? 'bg-green-100 text-green-700' : 'bg-orange-100 text-orange-700'}`}>
                                                    {tx.status}
                                                </span>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>

                            <div className="bg-blue-50 dark:bg-blue-900/20 rounded-2xl p-4 border border-blue-100 dark:border-blue-900/30">
                                <p className="text-[11px] text-blue-700/80 dark:text-blue-400/80 text-center flex items-center justify-center gap-2">
                                    <DollarSign className="w-3.5 h-3.5" />
                                    Total earnings: <strong>${(earningsData.balance + earningsData.pending).toFixed(2)}</strong>
                                </p>
                            </div>

                            <button className="w-full text-center py-2.5 text-[11px] font-bold text-[#2e3d8e] hover:text-blue-700 transition-colors uppercase tracking-widest bg-blue-50/50 dark:bg-blue-900/10 rounded-xl">
                                Download Statement
                            </button>
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>
        </div>
    );
};

export default SettingsModal;
