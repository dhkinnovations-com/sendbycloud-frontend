import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Wallet, ArrowUpRight, TrendingUp, History, DollarSign, CreditCard, ShieldCheck, ArrowRight, X, Building2, Banknote, Globe, Check, Calendar, ChevronDown, Filter } from 'lucide-react';

const EarningsTab = () => {
    const [isWithdrawModalOpen, setIsWithdrawModalOpen] = React.useState(false);
    const [isPayoutModalOpen, setIsPayoutModalOpen] = React.useState(false);
    const [payoutMethod, setPayoutMethod] = React.useState('bank'); // 'bank', 'paypal', 'stripe'
    const [timeFilter, setTimeFilter] = React.useState('all'); // 'this-month', 'last-month', 'this-year', 'custom'
    const [activeHistoryTab, setActiveHistoryTab] = React.useState('sales'); // 'sales', 'payouts'

    const earningsData = {
        balance: 124.50,
        totalSales: 48,
        pending: 12.00,
        transactions: [
            { id: 1, title: 'React Mastery Course', amount: 25.00, date: '2024-03-20', status: 'completed' },
            { id: 2, title: 'Asset Pack v2', amount: 15.00, date: '2024-03-18', status: 'completed' },
            { id: 3, title: 'Video Tutorial #4', amount: 10.00, date: '2024-03-15', status: 'pending' },
            { id: 4, title: 'Code Template Bundle', amount: 45.00, date: '2024-03-10', status: 'completed' },
            { id: 5, title: 'Design System Kit', amount: 29.50, date: '2024-03-08', status: 'completed' },
        ],
        payoutHistory: [
            { id: 1, method: 'Bank Transfer', amount: 250.00, date: '2024-03-01', status: 'completed' },
            { id: 2, method: 'PayPal', amount: 120.00, date: '2024-02-15', status: 'completed' },
            { id: 3, method: 'Bank Transfer', amount: 310.00, date: '2024-01-20', status: 'completed' },
        ]
    };

    const timeOptions = [
        { id: 'all', name: 'All Time' },
        { id: 'this-month', name: 'This Month' },
        { id: 'last-month', name: 'Last Month' },
        { id: 'this-year', name: 'This Year' },
        { id: 'custom', name: 'Custom Range' },
    ];

    const payoutOptions = [
        { id: 'bank', name: 'Bank Transfer', icon: Building2, desc: 'Directly to your bank account' },
        { id: 'paypal', name: 'PayPal', icon: Banknote, desc: 'Instant transfer to PayPal wallet' },
        { id: 'stripe', name: 'Stripe Connect', icon: Globe, desc: 'Professional merchant payouts' },
    ];

    return (
        <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-8"
        >
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Earnings History</h2>
                    <p className="text-gray-500 dark:text-zinc-400 text-sm mt-1">Monitor your sales, balance and withdrawals.</p>
                </div>
                <div className="flex gap-3">
                    <button 
                        onClick={() => setIsWithdrawModalOpen(true)}
                        className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-2xl text-sm font-bold transition-all shadow-lg shadow-indigo-500/20 flex items-center gap-2"
                    >
                        <ArrowUpRight className="w-4 h-4" />
                        Withdraw Funds
                    </button>
                    <button 
                        onClick={() => setIsPayoutModalOpen(true)}
                        className="px-5 py-2.5 bg-white dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 text-gray-700 dark:text-zinc-200 rounded-2xl text-sm font-bold transition-all hover:bg-gray-50 dark:hover:bg-zinc-700 flex items-center gap-2"
                    >
                        <CreditCard className="w-4 h-4" />
                        Payout Methods
                    </button>
                </div>
            </div>

            {/* Top Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="bg-gradient-to-br from-indigo-600 to-blue-700 rounded-3xl p-8 text-white shadow-xl relative overflow-hidden group">
                    <div className="absolute top-0 right-0 p-6 opacity-10 transition-transform group-hover:scale-110 duration-500">
                        <Wallet className="w-32 h-32" />
                    </div>
                    <div className="relative z-10">
                        <span className="text-white/70 text-sm font-bold uppercase tracking-wider">Available Balance</span>
                        <div className="text-5xl font-bold mt-2 flex items-baseline gap-1">
                            <span className="text-2xl font-medium">$</span>
                            {earningsData.balance.toFixed(2)}
                        </div>
                        <div className="mt-8 flex items-center gap-2 text-white/80 text-sm font-medium">
                            <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse" />
                            Ready for withdrawal
                        </div>
                    </div>
                </div>

                <div className="bg-white dark:bg-zinc-900 rounded-3xl p-8 border border-gray-100 dark:border-zinc-800 shadow-sm">
                    <div className="flex items-center gap-3 mb-4">
                        <div className="w-10 h-10 bg-blue-100 dark:bg-blue-900/30 rounded-xl flex items-center justify-center">
                            <TrendingUp className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                        </div>
                        <span className="text-gray-500 dark:text-zinc-400 text-sm font-bold uppercase tracking-wider">Total Sales</span>
                    </div>
                    <div className="text-4xl font-bold text-gray-900 dark:text-white">{earningsData.totalSales}</div>
                    <div className="mt-4 flex items-center gap-1.5 text-green-600 text-sm font-bold">
                        <ArrowUpRight className="w-4 h-4" />
                        +12% from last month
                    </div>
                </div>

                <div className="bg-white dark:bg-zinc-900 rounded-3xl p-8 border border-gray-100 dark:border-zinc-800 shadow-sm">
                    <div className="flex items-center gap-3 mb-4">
                        <div className="w-10 h-10 bg-amber-100 dark:bg-amber-900/30 rounded-xl flex items-center justify-center">
                            <History className="w-5 h-5 text-amber-600 dark:text-amber-400" />
                        </div>
                        <span className="text-gray-500 dark:text-zinc-400 text-sm font-bold uppercase tracking-wider">Pending Clearance</span>
                    </div>
                    <div className="text-4xl font-bold text-gray-900 dark:text-white">${earningsData.pending.toFixed(2)}</div>
                    <p className="mt-4 text-gray-400 dark:text-zinc-500 text-sm">Funds currently in 7-day holding</p>
                </div>
            </div>

            {/* Payout Info Alert */}
            <div className="bg-indigo-50 dark:bg-indigo-900/20 rounded-3xl p-6 border border-indigo-100 dark:border-indigo-900/30 flex items-start gap-4">
                <div className="w-10 h-10 bg-white dark:bg-zinc-800 rounded-xl flex items-center justify-center shrink-0 shadow-sm">
                    <ShieldCheck className="w-5 h-5 text-indigo-600" />
                </div>
                <div>
                    <h4 className="text-indigo-900 dark:text-indigo-300 font-bold mb-1">Automatic Payouts</h4>
                    <p className="text-indigo-700/70 dark:text-indigo-400/70 text-sm leading-relaxed max-w-2xl">
                        Your funds are automatically transferred to your primary payout method every Friday if your balance exceeds $50.00. Use the button above to request an instant withdrawal.
                    </p>
                </div>
            </div>

            {/* Filter and Content Header */}
            <div className="bg-white dark:bg-zinc-900 rounded-3xl border border-gray-100 dark:border-zinc-800 shadow-sm overflow-hidden mt-8">
                <div className="p-6 md:p-8 border-b border-gray-50 dark:border-zinc-800 flex flex-col md:flex-row md:items-center justify-between gap-6">
                    <div className="flex items-center gap-1 bg-gray-100/80 dark:bg-zinc-800/80 p-1.5 rounded-2xl w-fit">
                        <button 
                            onClick={() => setActiveHistoryTab('sales')}
                            className={`px-6 py-2.5 rounded-xl text-sm font-bold transition-all ${activeHistoryTab === 'sales' ? 'bg-white dark:bg-zinc-700 text-indigo-600 dark:text-white shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
                        >
                            Earnings Activity
                        </button>
                        <button 
                            onClick={() => setActiveHistoryTab('payouts')}
                            className={`px-6 py-2.5 rounded-xl text-sm font-bold transition-all ${activeHistoryTab === 'payouts' ? 'bg-white dark:bg-zinc-700 text-indigo-600 dark:text-white shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
                        >
                            Payout History
                        </button>
                    </div>

                    <div className="flex items-center gap-3">
                        <div className="relative group">
                            <Calendar className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 group-hover:text-indigo-500 transition-colors" />
                            <select 
                                value={timeFilter}
                                onChange={(e) => setTimeFilter(e.target.value)}
                                className="pl-11 pr-10 py-3 bg-gray-50 dark:bg-zinc-800 border-none rounded-2xl text-[13px] font-bold text-gray-700 dark:text-zinc-200 focus:ring-4 focus:ring-indigo-500/10 cursor-pointer appearance-none min-w-[160px]"
                            >
                                {timeOptions.map(opt => (
                                    <option key={opt.id} value={opt.id}>{opt.name}</option>
                                ))}
                            </select>
                            <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
                        </div>
                        
                        <button className="p-3 bg-gray-50 dark:bg-zinc-800 rounded-2xl border border-transparent hover:border-gray-200 dark:hover:border-zinc-700 transition-all group">
                            <Filter className="w-4 h-4 text-gray-400 group-hover:text-indigo-600" />
                        </button>
                    </div>
                </div>
                
                <div className="overflow-x-auto">
                    <table className="w-full text-left">
                        <thead>
                            <tr className="bg-gray-50/50 dark:bg-zinc-800/30">
                                <th className="px-8 py-5 text-[10px] font-bold text-gray-400 dark:text-zinc-500 uppercase tracking-widest">
                                    {activeHistoryTab === 'sales' ? 'Item / Transfer Name' : 'Payout Method'}
                                </th>
                                <th className="px-8 py-5 text-[10px] font-bold text-gray-400 dark:text-zinc-500 uppercase tracking-widest">
                                    {activeHistoryTab === 'sales' ? 'Order ID' : 'Transaction ID'}
                                </th>
                                <th className="px-8 py-5 text-[10px] font-bold text-gray-400 dark:text-zinc-500 uppercase tracking-widest text-center">Date</th>
                                <th className="px-8 py-5 text-[10px] font-bold text-gray-400 dark:text-zinc-500 uppercase tracking-widest text-right">Amount</th>
                                <th className="px-8 py-5 text-[10px] font-bold text-gray-400 dark:text-zinc-500 uppercase tracking-widest text-center">Status</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-50 dark:divide-zinc-800">
                            {activeHistoryTab === 'sales' ? (
                                earningsData.transactions.map((tx) => (
                                    <tr key={tx.id} className="hover:bg-gray-50/50 dark:hover:bg-zinc-800/40 transition-colors">
                                        <td className="px-8 py-6">
                                            <div className="flex items-center gap-4">
                                                <div className="w-9 h-9 rounded-xl bg-indigo-50 dark:bg-indigo-900/30 flex items-center justify-center">
                                                    <DollarSign className="w-4.5 h-4.5 text-indigo-600" />
                                                </div>
                                                <span className="text-sm font-bold text-gray-900 dark:text-white">{tx.title}</span>
                                            </div>
                                        </td>
                                        <td className="px-8 py-6 italic text-[12px] font-medium text-gray-400 dark:text-zinc-500">#ORD-{tx.id + 7500}</td>
                                        <td className="px-8 py-6 text-sm font-semibold text-gray-600 dark:text-zinc-400 text-center">{tx.date}</td>
                                        <td className="px-8 py-6 text-right">
                                            <span className="text-[15px] font-bold text-green-600">+${tx.amount.toFixed(2)}</span>
                                        </td>
                                        <td className="px-8 py-6">
                                            <div className="flex justify-center">
                                                <span className={`px-4 py-1.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                                                    tx.status === 'completed' 
                                                    ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' 
                                                    : 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400'
                                                }`}>
                                                    {tx.status}
                                                </span>
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            ) : (
                                earningsData.payoutHistory.map((tx) => (
                                    <tr key={tx.id} className="hover:bg-gray-50/50 dark:hover:bg-zinc-800/40 transition-colors">
                                        <td className="px-8 py-6">
                                            <div className="flex items-center gap-4">
                                                <div className="w-9 h-9 rounded-xl bg-blue-50 dark:bg-blue-900/30 flex items-center justify-center">
                                                    <CreditCard className="w-4.5 h-4.5 text-blue-600" />
                                                </div>
                                                <span className="text-sm font-bold text-gray-900 dark:text-white capitalize">{tx.method}</span>
                                            </div>
                                        </td>
                                        <td className="px-8 py-6 italic text-[12px] font-medium text-gray-400 dark:text-zinc-500">#TXN-{tx.id + 1024}</td>
                                        <td className="px-8 py-6 text-sm font-semibold text-gray-600 dark:text-zinc-400 text-center">{tx.date}</td>
                                        <td className="px-8 py-6 text-right">
                                            <span className="text-[15px] font-bold text-gray-900 dark:text-white">-${tx.amount.toFixed(2)}</span>
                                        </td>
                                        <td className="px-8 py-6">
                                            <div className="flex justify-center">
                                                <span className={`px-4 py-1.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400`}>
                                                    {tx.status}
                                                </span>
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Withdraw Modal */}
            <AnimatePresence>
                {isWithdrawModalOpen && (
                    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6">
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            onClick={() => setIsWithdrawModalOpen(false)}
                            className="absolute inset-0 bg-zinc-950/60 backdrop-blur-sm"
                        />
                        <motion.div
                            initial={{ scale: 0.9, opacity: 0, y: 20 }}
                            animate={{ scale: 1, opacity: 1, y: 0 }}
                            exit={{ scale: 0.9, opacity: 0, y: 20 }}
                            className="bg-white dark:bg-zinc-900 w-full max-w-md rounded-[32px] shadow-2xl overflow-hidden relative z-10 border border-gray-100 dark:border-zinc-800"
                        >
                            <div className="p-8">
                                <div className="flex items-center justify-between mb-8">
                                    <div className="w-12 h-12 bg-indigo-50 dark:bg-indigo-900/30 rounded-2xl flex items-center justify-center">
                                        <ArrowUpRight className="w-6 h-6 text-indigo-600" />
                                    </div>
                                    <button onClick={() => setIsWithdrawModalOpen(false)} className="p-2 hover:bg-gray-100 dark:hover:bg-zinc-800 rounded-full transition-colors">
                                        <X className="w-5 h-5 text-gray-400" />
                                    </button>
                                </div>

                                <h3 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">Withdraw Funds</h3>
                                <p className="text-gray-500 dark:text-zinc-400 text-sm mb-6">Enter the amount you'd like to transfer to your {payoutMethod} account.</p>

                                <div className="space-y-4">
                                    <div className="relative">
                                        <span className="absolute left-6 top-1/2 -translate-y-1/2 text-2xl font-bold text-gray-400">$</span>
                                        <input
                                            type="number"
                                            defaultValue={earningsData.balance}
                                            className="w-full bg-gray-50 dark:bg-zinc-800 border-none rounded-3xl py-6 pl-12 pr-6 text-3xl font-bold text-gray-900 dark:text-white focus:ring-4 focus:ring-indigo-500/10 outline-none"
                                        />
                                    </div>
                                    <div className="flex justify-between px-2">
                                        <span className="text-xs font-bold text-gray-400 uppercase">Available: ${earningsData.balance.toFixed(2)}</span>
                                        <button className="text-xs font-bold text-indigo-600 hover:text-indigo-700 uppercase" onClick={(e) => {
                                            const input = e.currentTarget.parentElement.previousSibling.querySelector('input');
                                            input.value = earningsData.balance;
                                        }}>Max Amount</button>
                                    </div>
                                </div>

                                <button className="w-full mt-8 py-5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-[24px] font-bold shadow-xl shadow-indigo-500/30 transition-all flex items-center justify-center gap-3 active:scale-[0.98]">
                                    Confirm Withdrawal
                                    <ArrowRight className="w-5 h-5" />
                                </button>
                                
                                <p className="mt-6 text-center text-[11px] text-gray-400 dark:text-zinc-500 px-4">
                                    Processing may take 3-5 business days depending on your payout method and bank.
                                </p>
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>

            {/* Payout Methods Modal */}
            <AnimatePresence>
                {isPayoutModalOpen && (
                    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6">
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            onClick={() => setIsPayoutModalOpen(false)}
                            className="absolute inset-0 bg-zinc-950/60 backdrop-blur-sm"
                        />
                        <motion.div
                            initial={{ scale: 0.9, opacity: 0, y: 20 }}
                            animate={{ scale: 1, opacity: 1, y: 0 }}
                            exit={{ scale: 0.9, opacity: 0, y: 20 }}
                            className="bg-white dark:bg-zinc-900 w-full max-w-md rounded-[32px] shadow-2xl overflow-hidden relative z-10 border border-gray-100 dark:border-zinc-800"
                        >
                            <div className="p-8">
                                <div className="flex items-center justify-between mb-8">
                                    <div className="w-12 h-12 bg-blue-50 dark:bg-blue-900/30 rounded-2xl flex items-center justify-center">
                                        <CreditCard className="w-6 h-6 text-blue-600" />
                                    </div>
                                    <button onClick={() => setIsPayoutModalOpen(false)} className="p-2 hover:bg-gray-100 dark:hover:bg-zinc-800 rounded-full transition-colors">
                                        <X className="w-5 h-5 text-gray-400" />
                                    </button>
                                </div>

                                <h3 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">Payout Method</h3>
                                <p className="text-gray-500 dark:text-zinc-400 text-sm mb-6">Choose how you would like to receive your earnings.</p>

                                <div className="space-y-3">
                                    {payoutOptions.map((option) => (
                                        <button
                                            key={option.id}
                                            onClick={() => setPayoutMethod(option.id)}
                                            className={`w-full flex items-center gap-4 p-5 rounded-3xl border-2 transition-all ${
                                                payoutMethod === option.id 
                                                ? 'border-blue-500 bg-blue-50/50 dark:bg-blue-500/10' 
                                                : 'border-transparent bg-gray-50 dark:bg-zinc-800 hover:border-gray-200 dark:hover:border-zinc-700'
                                            }`}
                                        >
                                            <div className={`w-12 h-12 rounded-2xl flex items-center justify-center transition-colors ${
                                                payoutMethod === option.id 
                                                ? 'bg-blue-500 text-white shadow-lg shadow-blue-500/30' 
                                                : 'bg-white dark:bg-zinc-700 text-gray-400'
                                            }`}>
                                                <option.icon className="w-6 h-6" />
                                            </div>
                                            <div className="flex-1 text-left">
                                                <h4 className="font-bold text-gray-900 dark:text-white text-sm">{option.name}</h4>
                                                <p className="text-xs text-gray-500 dark:text-zinc-400">{option.desc}</p>
                                            </div>
                                            {payoutMethod === option.id && (
                                                <div className="w-6 h-6 bg-blue-500 rounded-full flex items-center justify-center">
                                                    <Check className="w-3.5 h-3.5 text-white" />
                                                </div>
                                            )}
                                        </button>
                                    ))}
                                </div>

                                <button className="w-full mt-8 py-5 bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 rounded-[24px] font-bold shadow-xl transition-all hover:scale-[1.02] active:scale-[0.98]">
                                    Save Preference
                                </button>
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>
        </motion.div>
    );
};

export default EarningsTab;
