import React, { useState } from 'react';
 
// eslint-disable-next-line no-unused-vars
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowUpRight, TrendingUp, DollarSign, CreditCard, ShieldCheck, ArrowRight, X, Building2, Globe, Check, Calendar, ChevronDown, Filter } from 'lucide-react';

const payoutOptions = [
    { id: 'bank', name: 'Bank Transfer', desc: 'Direct to your bank account', icon: Building2 },
    { id: 'paypal', name: 'PayPal', desc: 'Instant transfer to PayPal', icon: Globe },
    { id: 'stripe', name: 'Stripe', desc: 'Direct deposit via Stripe', icon: CreditCard }
];

// Custom SVG Area Chart Component
const EarningsChart = ({ earningsData, chartView }) => {
    const points = earningsData.chartData[chartView];
    const max = Math.max(...points);
    const height = 160;
    const width = 500;
    const padding = 20;

    const getX = (i) => (i * (width - (padding * 2))) / (points.length - 1) + padding;
    const getY = (val) => height - (val / max * (height - (padding * 2))) - padding;

    const pathData = points.reduce((acc, point, i) =>
        acc + (i === 0 ? `M ${getX(i)} ${getY(point)}` : ` L ${getX(i)} ${getY(point)}`), '');

    const areaData = pathData + ` L ${getX(points.length - 1)} ${height} L ${getX(0)} ${height} Z`;

    return (
        <div className="relative w-full h-[200px] mt-6">
            <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-full overflow-visible">
                <defs>
                    <linearGradient id="chartGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#4f46e5" stopOpacity="0.3" />
                        <stop offset="100%" stopColor="#4f46e5" stopOpacity="0" />
                    </linearGradient>
                </defs>
                <motion.path
                    initial={{ pathLength: 0, opacity: 0 }}
                    animate={{ pathLength: 1, opacity: 1 }}
                    transition={{ duration: 1.5, ease: "easeInOut" }}
                    d={pathData}
                    fill="none"
                    stroke="#4f46e5"
                    strokeWidth="3"
                    strokeLinecap="round"
                />
                <motion.path
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ duration: 1, delay: 0.5 }}
                    d={areaData}
                    fill="url(#chartGradient)"
                />
                {points.map((p, i) => (
                    <motion.circle
                        key={i}
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        transition={{ delay: 1 + (i * 0.1) }}
                        cx={getX(i)}
                        cy={getY(p)}
                        r="4"
                        fill="white"
                        stroke="#4f46e5"
                        strokeWidth="2"
                        className="cursor-pointer hover:r-6 transition-all"
                    />
                ))}
            </svg>
            {/* Y-Axis Labels */}
            <div className="absolute left-0 top-0 h-full flex flex-col justify-between text-[10px] font-bold text-gray-400 dark:text-zinc-500 py-4">
                <span>${max}</span>
                <span>$0</span>
            </div>
        </div>
    );
};

const EarningsTab = () => {
    const [isWithdrawModalOpen, setIsWithdrawModalOpen] = useState(false);
    const [isPayoutModalOpen, setIsPayoutModalOpen] = useState(false);
    const [payoutMethod, setPayoutMethod] = useState('bank');
    const [timeFilter, setTimeFilter] = useState('all');
    const [statusFilter, setStatusFilter] = useState('all');
    const [chartView, setChartView] = useState('weekly'); // 'weekly', 'monthly'
    const [activeTab, setActiveTab] = useState('overview'); // 'overview', 'activity', 'payouts'

    const earningsData = {
        balance: 124.50,
        totalSales: 48,
        pending: 12.00,
        chartData: {
            weekly: [32, 45, 42, 58, 54, 72, 68],
            monthly: [120, 150, 210, 180, 240, 310, 280, 350, 420, 390, 460, 520]
        },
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

    // Chart moved outside

    return (
        <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-8"
        >
            <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-6 bg-white dark:bg-zinc-900 p-8 rounded-[32px] border border-gray-100 dark:border-zinc-800 shadow-sm transition-all duration-300">
                <div className="flex flex-col md:flex-row md:items-center gap-6">
                    <div>
                        <h2 className="text-3xl font-black text-gray-900 dark:text-white tracking-tight">Earnings Dashboard</h2>
                        <p className="text-gray-500 dark:text-zinc-400 text-[15px] mt-1 font-medium italic">Your financial growth at a glance</p>
                    </div>
                    <div className="h-12 w-px bg-gray-100 dark:bg-zinc-800 hidden md:block" />
                    <div className="flex bg-gray-50/80 dark:bg-zinc-800/80 p-1.5 rounded-[22px] w-fit border border-gray-100 dark:border-zinc-700">
                        {['overview', 'activity', 'payouts'].map((tab) => (
                            <button
                                key={tab}
                                onClick={() => setActiveTab(tab)}
                                className={`px-6 py-2.5 rounded-2xl text-[13px] font-bold transition-all capitalize ${activeTab === tab ? 'bg-white dark:bg-zinc-700 text-indigo-600 dark:text-white shadow-xl shadow-indigo-500/10' : 'text-gray-500 hover:text-gray-700'}`}
                            >
                                {tab}
                            </button>
                        ))}
                    </div>
                </div>

                <div className="flex items-center gap-3">
                    <div className="relative group min-w-[180px]">
                        <Calendar className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 group-hover:text-indigo-500 transition-colors" />
                        <select
                            value={timeFilter}
                            onChange={(e) => setTimeFilter(e.target.value)}
                            className="w-full pl-11 pr-10 py-3.5 bg-gray-50 dark:bg-zinc-800/50 border border-gray-100 dark:border-zinc-700 rounded-2xl text-[13px] font-bold text-gray-700 dark:text-zinc-200 focus:ring-4 focus:ring-indigo-500/10 cursor-pointer appearance-none transition-all hover:bg-white dark:hover:bg-zinc-800"
                        >
                            {[
                                { id: 'all', name: 'All Time' },
                                { id: 'this-month', name: 'This Month' },
                                { id: 'last-month', name: 'Last Month' },
                                { id: 'this-year', name: 'This Year' },
                                { id: 'custom', name: 'Custom Range' },
                            ].map(opt => (
                                <option key={opt.id} value={opt.id}>{opt.name}</option>
                            ))}
                        </select>
                        <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
                    </div>
                    <button className="p-3.5 bg-gray-50 dark:bg-zinc-800/50 rounded-2xl border border-gray-100 dark:border-zinc-700 hover:bg-white dark:hover:bg-zinc-800 transition-all group">
                        <Filter className="w-5 h-5 text-gray-400 group-hover:text-indigo-600" />
                    </button>
                </div>
            </div>

            {activeTab === 'overview' ? (
                <div className="space-y-8">
                    {/* Fiverr Style Cards */}
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                        <div className="bg-white dark:bg-zinc-900 border border-gray-100 dark:border-zinc-800 p-6 rounded-2xl shadow-sm hover:shadow-md transition-shadow">
                            <p className="text-[11px] font-bold text-gray-400 uppercase tracking-widest mb-1">Total Earnings</p>
                            <h3 className="text-2xl font-black text-gray-900 dark:text-white">$1,450.00</h3>
                        </div>
                        <div className="bg-white dark:bg-zinc-900 border border-gray-100 dark:border-zinc-800 p-6 rounded-2xl shadow-sm border-l-4 border-l-green-500">
                            <p className="text-[11px] font-bold text-gray-400 uppercase tracking-widest mb-1">Available for Withdrawal</p>
                            <h3 className="text-2xl font-black text-gray-900 dark:text-white">${earningsData.balance.toFixed(2)}</h3>
                            <button 
                                onClick={() => setIsWithdrawModalOpen(true)}
                                className="mt-3 text-[11px] font-black text-indigo-600 hover:text-indigo-700 uppercase tracking-wider underline decoration-indigo-200 underline-offset-4"
                            >
                                Withdraw Funds
                            </button>
                        </div>
                        <div className="bg-white dark:bg-zinc-900 border border-gray-100 dark:border-zinc-800 p-6 rounded-2xl shadow-sm border-l-4 border-l-amber-500">
                            <p className="text-[11px] font-bold text-gray-400 uppercase tracking-widest mb-1">Pending Clearance</p>
                            <h3 className="text-2xl font-black text-gray-900 dark:text-white">${earningsData.pending.toFixed(2)}</h3>
                            <p className="mt-2 text-[10px] text-gray-400 font-medium">Clearance in 7 days</p>
                        </div>
                        <div className="bg-white dark:bg-zinc-900 border border-gray-100 dark:border-zinc-800 p-6 rounded-2xl shadow-sm">
                            <p className="text-[11px] font-bold text-gray-400 uppercase tracking-widest mb-1">Withdrawn to Date</p>
                            <h3 className="text-2xl font-black text-gray-900 dark:text-white">$680.00</h3>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                        {/* Left Stats & Chart */}
                        <div className="lg:col-span-2 space-y-8">
                            <div className="bg-white dark:bg-zinc-900 rounded-[32px] p-8 border border-gray-100 dark:border-zinc-800 shadow-sm overflow-hidden relative group">
                                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
                                    <div>
                                        <span className="text-gray-500 dark:text-zinc-400 text-xs font-bold uppercase tracking-wider">Revenue Growth</span>
                                        <h3 className="text-3xl font-black text-gray-900 dark:text-white mt-1 capitalize">{chartView} Analysis</h3>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <div className="flex bg-gray-50 dark:bg-zinc-800/50 p-1 rounded-xl border border-gray-100 dark:border-zinc-700">
                                            {['weekly', 'monthly'].map((view) => (
                                                <button
                                                    key={view}
                                                    onClick={() => setChartView(view)}
                                                    className={`px-4 py-1.5 rounded-lg text-[11px] font-black uppercase tracking-wider transition-all ${chartView === view ? 'bg-white dark:bg-zinc-700 text-indigo-600 dark:text-white shadow-sm' : 'text-gray-400 hover:text-gray-600'}`}
                                                >
                                                    {view}
                                                </button>
                                            ))}
                                        </div>
                                        <div className="flex items-center gap-2 bg-green-50 dark:bg-green-900/20 px-3 py-1.5 rounded-xl ml-2">
                                            <TrendingUp className="w-4 h-4 text-green-600" />
                                            <span className="text-xs font-bold text-green-600">+24.8%</span>
                                        </div>
                                    </div>
                                </div>
                                <EarningsChart earningsData={earningsData} chartView={chartView} />
                            </div>
                        </div>

                        <div className="space-y-6">
                            <div className="bg-white dark:bg-zinc-900 rounded-[32px] p-8 border border-gray-100 dark:border-zinc-800 shadow-sm flex flex-col justify-between h-fit">
                                <div className="flex items-center justify-between mb-6">
                                    <div className="w-12 h-12 bg-amber-50 dark:bg-amber-900/20 rounded-2xl flex items-center justify-center">
                                        <ShieldCheck className="w-6 h-6 text-amber-600" />
                                    </div>
                                    <button 
                                        onClick={() => setIsPayoutModalOpen(true)}
                                        className="text-[12px] font-bold text-indigo-600 hover:underline"
                                    >
                                        Edit
                                    </button>
                                </div>
                                <div>
                                    <span className="text-gray-500 dark:text-zinc-400 text-xs font-bold uppercase tracking-widest">Payout Method</span>
                                    <h4 className="text-[18px] font-black text-gray-900 dark:text-white mt-1 capitalize">{payoutMethod} Transfer</h4>
                                    <p className="text-[13px] text-gray-400 mt-1">Next auto-payout: <span className="text-gray-600 dark:text-zinc-300 font-bold">Friday, Mar 27</span></p>
                                </div>
                            </div>

                        </div>
                    </div>
                </div>
            ) : (
                <div className="bg-white dark:bg-zinc-900 rounded-[32px] border border-gray-100 dark:border-zinc-800 shadow-sm overflow-hidden">
                    <div className="p-6 md:p-8 border-b border-gray-50 dark:border-zinc-800 flex flex-col md:flex-row md:items-center justify-between gap-6">
                        <h3 className="text-xl font-black text-gray-900 dark:text-white capitalize tracking-tight">
                            {activeTab === 'activity' ? 'Earnings Activity' : 'Withdrawal Logs'}
                        </h3>

                        <div className="flex items-center gap-4">
                            <div className="flex bg-gray-50/50 dark:bg-zinc-800/50 p-1 rounded-xl border border-gray-100 dark:border-zinc-700">
                                {['all', 'completed', 'pending'].map((status) => (
                                    <button
                                        key={status}
                                        onClick={() => setStatusFilter(status)}
                                        className={`px-4 py-2 rounded-lg text-[11px] font-black uppercase tracking-wider transition-all ${statusFilter === status ? 'bg-white dark:bg-zinc-700 text-indigo-600 dark:text-white shadow-sm' : 'text-gray-400 hover:text-gray-600'}`}
                                    >
                                        {status}
                                    </button>
                                ))}
                            </div>
                        </div>
                    </div>

                    <div className="overflow-x-auto">
                        <table className="w-full text-left">
                            <thead>
                                <tr className="bg-gray-50/50 dark:bg-zinc-800/30">
                                    <th className="px-8 py-5 text-[10px] font-bold text-gray-400 dark:text-zinc-500 uppercase tracking-widest">
                                        {activeTab === 'activity' ? 'Item Name' : 'Method'}
                                    </th>
                                    <th className="px-8 py-5 text-[10px] font-bold text-gray-400 dark:text-zinc-500 uppercase tracking-widest text-center">Date</th>
                                    <th className="px-8 py-5 text-[10px] font-bold text-gray-400 dark:text-zinc-500 uppercase tracking-widest text-right">Amount</th>
                                    <th className="px-8 py-5 text-[10px] font-bold text-gray-400 dark:text-zinc-500 uppercase tracking-widest text-center">Status</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-50 dark:divide-zinc-800">
                                {activeTab === 'activity' ? (
                                    earningsData.transactions.map((tx) => (
                                        <tr key={tx.id} className="hover:bg-gray-50/50 dark:hover:bg-zinc-800/40 transition-colors group">
                                            <td className="px-8 py-6">
                                                <div className="flex items-center gap-4">
                                                    <div className="w-10 h-10 rounded-2xl bg-indigo-50 dark:bg-indigo-900/30 flex items-center justify-center group-hover:bg-indigo-600 transition-colors">
                                                        <DollarSign className="w-5 h-5 text-indigo-600 group-hover:text-white mt-0.5" />
                                                    </div>
                                                    <div>
                                                        <p className="text-sm font-black text-gray-900 dark:text-white">{tx.title}</p>
                                                        <p className="text-[11px] font-bold text-gray-400 uppercase tracking-tighter">#ORD-{tx.id + 7500}</p>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="px-8 py-6 text-[13px] font-bold text-gray-600 dark:text-zinc-400 text-center">{tx.date}</td>
                                            <td className="px-8 py-6 text-right">
                                                <span className="text-[15px] font-black text-green-600">+${tx.amount.toFixed(2)}</span>
                                            </td>
                                            <td className="px-8 py-6">
                                                <div className="flex justify-center">
                                                    <span className={`px-4 py-1.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${tx.status === 'completed'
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
                                        <tr key={tx.id} className="hover:bg-gray-50/50 dark:hover:bg-zinc-800/40 transition-colors group">
                                            <td className="px-8 py-6">
                                                <div className="flex items-center gap-4">
                                                    <div className="w-10 h-10 rounded-2xl bg-blue-50 dark:bg-blue-900/30 flex items-center justify-center group-hover:bg-[var(--sbc-primary-600)] transition-colors">
                                                        <CreditCard className="w-5 h-5 text-[#2e3d8e] group-hover:text-white" />
                                                    </div>
                                                    <div>
                                                        <p className="text-sm font-black text-gray-900 dark:text-white capitalize">{tx.method}</p>
                                                        <p className="text-[11px] font-bold text-gray-400 uppercase tracking-tighter">#TXN-{tx.id + 1024}</p>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="px-8 py-6 text-[13px] font-bold text-gray-600 dark:text-zinc-400 text-center">{tx.date}</td>
                                            <td className="px-8 py-6 text-right">
                                                <span className="text-[15px] font-black text-gray-900 dark:text-white">-${tx.amount.toFixed(2)}</span>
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
            )}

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
                                        <CreditCard className="w-6 h-6 text-[#2e3d8e]" />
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
                                            className={`w-full flex items-center gap-4 p-5 rounded-3xl border-2 transition-all ${payoutMethod === option.id
                                                    ? 'border-blue-500 bg-blue-50/50 dark:bg-blue-500/10'
                                                    : 'border-transparent bg-gray-50 dark:bg-zinc-800 hover:border-gray-200 dark:hover:border-zinc-700'
                                                }`}
                                        >
                                            <div className={`w-12 h-12 rounded-2xl flex items-center justify-center transition-colors ${payoutMethod === option.id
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
