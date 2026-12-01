import React from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, DownloadCloud, DollarSign, Eye, Activity, Loader2, ShoppingCart } from 'lucide-react';
import { useGetPaidProductStatsQuery } from '../../paidLinks/api/paidLinksApi';

const formatRelativeTime = (dateInput) => {
    if (!dateInput) return '';
    const then = new Date(dateInput).getTime();
    const now = Date.now();
    const sec = Math.max(0, Math.floor((now - then) / 1000));
    if (sec < 60) return `${sec || 1} sec ago`;
    const min = Math.floor(sec / 60);
    if (min < 60) return `${min} min${min === 1 ? '' : 's'} ago`;
    const hr = Math.floor(min / 60);
    if (hr < 24) return `${hr} hour${hr === 1 ? '' : 's'} ago`;
    const day = Math.floor(hr / 24);
    if (day < 30) return `${day} day${day === 1 ? '' : 's'} ago`;
    return new Date(dateInput).toLocaleDateString();
};

const StatsPage = () => {
    const { id: shortId } = useParams();
    const navigate = useNavigate();

    const { data, isLoading, isError, error } = useGetPaidProductStatsQuery(shortId, {
        skip: !shortId,
    });

    const stats = data?.data;

    if (isLoading) {
        return (
            <div className="w-full flex items-center justify-center py-24">
                <Loader2 className="w-10 h-10 animate-spin text-indigo-500" />
            </div>
        );
    }

    if (isError || !stats) {
        return (
            <div className="w-full flex flex-col gap-4 py-12">
                <button
                    type="button"
                    onClick={() => navigate('/my-account/uploads')}
                    className="flex items-center gap-2 text-[13px] font-bold text-gray-500 w-fit px-3 py-1.5 bg-gray-100 dark:bg-zinc-800 rounded-lg"
                >
                    <ArrowLeft className="w-4 h-4" />
                    Back to Uploads
                </button>
                <p className="text-red-500 font-medium">
                    {error?.data?.msg || 'Could not load performance data for this link.'}
                </p>
            </div>
        );
    }

    const earningsLabel = new Intl.NumberFormat(undefined, {
        style: 'currency',
        currency: (stats.currency || 'usd').toUpperCase(),
    }).format(stats.revenue || 0);

    const conversionLabel = `${stats.conversionRate ?? 0}%`;
    const recentActivity = stats.recentActivity || [];

    return (
        <div className="w-full flex flex-col gap-8 animate-in fade-in slide-in-from-bottom-4 duration-500 ease-out">
            <div className="flex flex-col gap-4">
                <button
                    type="button"
                    onClick={() => navigate('/my-account/uploads')}
                    className="flex items-center gap-2 text-[13px] font-bold text-gray-500 hover:text-gray-900 dark:text-zinc-400 dark:hover:text-white transition-colors w-fit px-3 py-1.5 bg-gray-100 dark:bg-zinc-800 rounded-lg hover:bg-gray-200 dark:hover:bg-zinc-700"
                >
                    <ArrowLeft className="w-4 h-4" />
                    Back to Uploads
                </button>
                <div className="flex flex-col gap-1">
                    <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-gray-900 dark:text-white tracking-tight">
                        Transfer Performance
                    </h1>
                    <p className="text-[15px] text-gray-500 dark:text-zinc-400 font-medium tracking-wide">
                        Real-time analytics for link ID:{' '}
                        <span className="font-bold text-[#2e3d8e] dark:text-blue-400">{stats.shortId}</span>
                        {stats.title ? (
                            <span className="text-zinc-500"> · {stats.title}</span>
                        ) : null}
                    </p>
                </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white dark:bg-zinc-900/50 p-6 rounded-[24px] border border-gray-100 dark:border-zinc-800 shadow-sm flex flex-col gap-4">
                    <div className="w-12 h-12 bg-blue-50 dark:bg-blue-500/10 rounded-2xl flex items-center justify-center border border-blue-100 dark:border-blue-500/20">
                        <Eye className="w-6 h-6 text-blue-500" />
                    </div>
                    <div>
                        <p className="text-[11px] font-bold text-gray-500 dark:text-zinc-500 uppercase tracking-widest mb-1">Total Views</p>
                        <h3 className="text-3xl font-black text-gray-900 dark:text-white tracking-tight">{stats.views ?? 0}</h3>
                        <p className="text-[11px] text-zinc-500 mt-1">Landing page opens</p>
                    </div>
                </div>

                <div className="bg-white dark:bg-zinc-900/50 p-6 rounded-[24px] border border-gray-100 dark:border-zinc-800 shadow-sm flex flex-col gap-4">
                    <div className="w-12 h-12 bg-emerald-50 dark:bg-emerald-500/10 rounded-2xl flex items-center justify-center border border-emerald-100 dark:border-emerald-500/20">
                        <DownloadCloud className="w-6 h-6 text-emerald-500" />
                    </div>
                    <div>
                        <p className="text-[11px] font-bold text-gray-500 dark:text-zinc-500 uppercase tracking-widest mb-1">Downloads</p>
                        <h3 className="text-3xl font-black text-gray-900 dark:text-white tracking-tight">{stats.downloads ?? 0}</h3>
                    </div>
                </div>

                <div className="bg-white dark:bg-zinc-900/50 p-6 rounded-[24px] border border-gray-100 dark:border-zinc-800 shadow-sm flex flex-col gap-4">
                    <div className="w-12 h-12 bg-purple-50 dark:bg-purple-500/10 rounded-2xl flex items-center justify-center border border-purple-100 dark:border-purple-500/20">
                        <Activity className="w-6 h-6 text-purple-500" />
                    </div>
                    <div>
                        <p className="text-[11px] font-bold text-gray-500 dark:text-zinc-500 uppercase tracking-widest mb-1">Conversion Rate</p>
                        <h3 className="text-3xl font-black text-gray-900 dark:text-white tracking-tight">{conversionLabel}</h3>
                        <p className="text-[11px] text-zinc-500 mt-1">
                            {stats.successfulPurchases ?? 0} sale{(stats.successfulPurchases ?? 0) === 1 ? '' : 's'}
                            {stats.checkoutAttempts ? ` · ${stats.checkoutAttempts} checkouts started` : ''}
                        </p>
                    </div>
                </div>

                <div className="bg-white dark:bg-zinc-900/50 p-6 rounded-[24px] border border-gray-100 dark:border-zinc-800 shadow-sm flex flex-col gap-4">
                    <div className="w-12 h-12 bg-amber-50 dark:bg-amber-500/10 rounded-2xl flex items-center justify-center border border-amber-100 dark:border-amber-500/20">
                        <DollarSign className="w-6 h-6 text-amber-500" />
                    </div>
                    <div>
                        <p className="text-[11px] font-bold text-gray-500 dark:text-zinc-500 uppercase tracking-widest mb-1">Total Earned</p>
                        <h3 className="text-3xl font-black text-gray-900 dark:text-white tracking-tight">{earningsLabel}</h3>
                        <p className="text-[11px] text-zinc-500 mt-1">Price {new Intl.NumberFormat(undefined, { style: 'currency', currency: (stats.currency || 'usd').toUpperCase() }).format(stats.price || 0)}</p>
                    </div>
                </div>
            </div>

            <div className="bg-white dark:bg-zinc-900/50 border border-gray-100 dark:border-zinc-800 rounded-[32px] p-6 text-left md:p-8 flex flex-col gap-6 shadow-sm">
                <div className="flex items-center justify-between gap-4">
                    <h3 className="text-lg font-extrabold text-gray-900 dark:text-white">Recent Interactions</h3>
                    <span className="text-xs font-bold text-zinc-500 uppercase tracking-wide flex items-center gap-1">
                        <ShoppingCart className="w-3.5 h-3.5" />
                        Live from sales
                    </span>
                </div>
                {recentActivity.length === 0 ? (
                    <p className="text-sm text-zinc-500 py-6 text-center">
                        No purchases yet. Share your paid link to start earning.
                    </p>
                ) : (
                    <div className="flex flex-col gap-5 relative pl-2">
                        <div className="absolute left-[15px] top-2 bottom-2 w-px bg-gray-200 dark:bg-zinc-800" />
                        {recentActivity.map((act, i) => (
                            <div key={`${act.at}-${i}`} className="flex items-center gap-5 relative z-10 group">
                                <div className="w-4 h-4 bg-white dark:bg-zinc-950 border-[3px] border-[#2e3d8e] dark:border-blue-500 rounded-full shrink-0 group-hover:scale-125 transition-transform" />
                                <div className="flex flex-col bg-gray-50 dark:bg-zinc-800/50 px-4 py-2.5 rounded-2xl border border-gray-100 dark:border-zinc-800/80">
                                    <span className="text-[14px] font-bold text-gray-800 dark:text-zinc-200">{act.action}</span>
                                    <span className="text-[11px] font-bold text-gray-400 dark:text-zinc-500 uppercase tracking-wide">
                                        {formatRelativeTime(act.at)}
                                    </span>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
};

export default StatsPage;
