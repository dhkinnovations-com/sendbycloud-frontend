import React from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, DownloadCloud, DollarSign, Eye, Activity } from 'lucide-react';

const StatsPage = () => {
    const { id } = useParams();
    const navigate = useNavigate();

    // Mock stats data since no API is available yet
    const statsData = {
        views: 245,
        downloads: 89,
        earnings: '$445.00',
        conversionRate: '36%',
        recentActivity: [
            { time: '2 mins ago', action: 'Downloaded from New York, USA' },
            { time: '1 hour ago', action: 'Viewed from London, UK' },
            { time: '3 hours ago', action: 'Purchased link access ($5.00)' },
            { time: '1 day ago', action: 'Downloaded from Tokyo, Japan' }
        ]
    };

    return (
        <div className="w-full flex flex-col gap-8 animate-in fade-in slide-in-from-bottom-4 duration-500 ease-out">
            {/* Header */}
            <div className="flex flex-col gap-4">
                <button 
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
                        Real-time analytics for link ID: <span className="font-bold text-[#2e3d8e] dark:text-blue-400">{id}</span>
                    </p>
                </div>
            </div>

            {/* Core Stats Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white dark:bg-zinc-900/50 p-6 rounded-[24px] border border-gray-100 dark:border-zinc-800 shadow-sm flex flex-col gap-4 relative overflow-hidden group hover:shadow-md transition-shadow">
                    <div className="w-12 h-12 bg-blue-50 dark:bg-blue-500/10 rounded-2xl flex items-center justify-center border border-blue-100 dark:border-blue-500/20">
                        <Eye className="w-6 h-6 text-blue-500" />
                    </div>
                    <div>
                        <p className="text-[11px] font-bold text-gray-500 dark:text-zinc-500 uppercase tracking-widest mb-1">Total Views</p>
                        <h3 className="text-3xl font-black text-gray-900 dark:text-white tracking-tight">{statsData.views}</h3>
                    </div>
                </div>

                <div className="bg-white dark:bg-zinc-900/50 p-6 rounded-[24px] border border-gray-100 dark:border-zinc-800 shadow-sm flex flex-col gap-4 relative overflow-hidden group hover:shadow-md transition-shadow">
                    <div className="w-12 h-12 bg-emerald-50 dark:bg-emerald-500/10 rounded-2xl flex items-center justify-center border border-emerald-100 dark:border-emerald-500/20">
                        <DownloadCloud className="w-6 h-6 text-emerald-500" />
                    </div>
                    <div>
                        <p className="text-[11px] font-bold text-gray-500 dark:text-zinc-500 uppercase tracking-widest mb-1">Downloads</p>
                        <h3 className="text-3xl font-black text-gray-900 dark:text-white tracking-tight">{statsData.downloads}</h3>
                    </div>
                </div>

                <div className="bg-white dark:bg-zinc-900/50 p-6 rounded-[24px] border border-gray-100 dark:border-zinc-800 shadow-sm flex flex-col gap-4 relative overflow-hidden group hover:shadow-md transition-shadow">
                    <div className="w-12 h-12 bg-purple-50 dark:bg-purple-500/10 rounded-2xl flex items-center justify-center border border-purple-100 dark:border-purple-500/20">
                        <Activity className="w-6 h-6 text-purple-500" />
                    </div>
                    <div>
                        <p className="text-[11px] font-bold text-gray-500 dark:text-zinc-500 uppercase tracking-widest mb-1">Conversion Rate</p>
                        <h3 className="text-3xl font-black text-gray-900 dark:text-white tracking-tight">{statsData.conversionRate}</h3>
                    </div>
                </div>

                <div className="bg-white dark:bg-zinc-900/50 p-6 rounded-[24px] border border-gray-100 dark:border-zinc-800 shadow-sm flex flex-col gap-4 relative overflow-hidden group hover:shadow-md transition-shadow">
                    <div className="w-12 h-12 bg-amber-50 dark:bg-amber-500/10 rounded-2xl flex items-center justify-center border border-amber-100 dark:border-amber-500/20">
                        <DollarSign className="w-6 h-6 text-amber-500" />
                    </div>
                    <div>
                        <p className="text-[11px] font-bold text-gray-500 dark:text-zinc-500 uppercase tracking-widest mb-1">Total Earned</p>
                        <h3 className="text-3xl font-black text-gray-900 dark:text-white tracking-tight">{statsData.earnings}</h3>
                    </div>
                </div>
            </div>

            {/* Additional details layout */}
            <div className="bg-white dark:bg-zinc-900/50 border border-gray-100 dark:border-zinc-800 rounded-[32px] p-6 text-left md:p-8 flex flex-col gap-6 shadow-sm">
                <h3 className="text-lg font-extrabold text-gray-900 dark:text-white">Recent Interactions</h3>
                <div className="flex flex-col gap-5 relative pl-2">
                    <div className="absolute left-[15px] top-2 bottom-2 w-px bg-gray-200 dark:bg-zinc-800" />
                    {statsData.recentActivity.map((act, i) => (
                        <div key={i} className="flex items-center gap-5 relative z-10 group">
                            <div className="w-4 h-4 bg-white dark:bg-zinc-950 border-[3px] border-[#2e3d8e] dark:border-blue-500 rounded-full shrink-0 group-hover:scale-125 transition-transform" />
                            <div className="flex flex-col bg-gray-50 dark:bg-zinc-800/50 px-4 py-2.5 rounded-2xl border border-gray-100 dark:border-zinc-800/80">
                                <span className="text-[14px] font-bold text-gray-800 dark:text-zinc-200">{act.action}</span>
                                <span className="text-[11px] font-bold text-gray-400 dark:text-zinc-500 uppercase tracking-wide">{act.time}</span>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
};

export default StatsPage;
