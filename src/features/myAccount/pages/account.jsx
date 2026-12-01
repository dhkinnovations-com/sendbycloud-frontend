/* eslint-disable */
import React, { useState, useEffect } from "react";
import { Link, Outlet, useLocation, useNavigate } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import { motion } from "framer-motion";
import {
    CloudUpload,
    DownloadCloud,
    Image as ImageIcon,
    Video as VideoIcon,
    Users,
    UsersRound,
    Lock,
    Settings,
    Wallet,
    Bell,
    Link2,
    Sparkles,
} from "lucide-react";
import { CREATOR_STUDIO_URL } from "../../../app/constant";
import { useBillingAccess } from "../hooks/useBillingAccess";

const navItems = [
    { icon: CloudUpload, label: "My Uploads", path: "/my-account/uploads" },
    { icon: Sparkles, label: "Creator Studio", href: CREATOR_STUDIO_URL, external: true },
    { icon: Link2, label: "Paid Links", path: "/my-account/paid-links" },
    { icon: DownloadCloud, label: "Received", path: "/my-account/received" },
    { icon: VideoIcon, label: "Videos", path: "/my-account/videos" },
    { icon: ImageIcon, label: "Backgrounds", path: "/my-account/backgrounds" },
    { icon: Users, label: "Referrals", path: "/my-account/referrals" },
    { icon: Wallet, label: "Billing", path: "/my-account/billing" },
    { icon: UsersRound, label: "Team", path: "/my-account/sub-users" },
    { icon: Lock, label: "Security", path: "/my-account/password" },
    { icon: Bell, label: "Notifications", path: "/my-account/notifications" },
    // { icon: Wallet, label: "Earnings", path: "/my-account/earnings" },
    { icon: Settings, label: "Settings", path: "/my-account/settings" },
];

const Account = () => {
    const location = useLocation();
    const navigate = useNavigate();
    const [hoveredIdx, setHoveredIdx] = useState(null);
    const { teamOnlyNoBilling, isLoading: billingAccessLoading } = useBillingAccess();

    const visibleNavItems = navItems.filter(
        (item) =>
            item.path !== "/my-account/billing" ||
            billingAccessLoading ||
            !teamOnlyNoBilling
    );

    useEffect(() => {
        const urlParams = new URLSearchParams(window.location.search);
        if (urlParams.get('gdrive_connected') === 'true') {
            navigate('/');
        }
    }, [navigate]);

    useEffect(() => {
        if (
            !billingAccessLoading &&
            teamOnlyNoBilling &&
            location.pathname.endsWith("/billing")
        ) {
            navigate("/my-account/sub-users", { replace: true });
        }
    }, [billingAccessLoading, teamOnlyNoBilling, location.pathname, navigate]);

    const activeIdx = visibleNavItems.findIndex(
        (t) => t.path && (location.pathname === t.path || location.pathname.startsWith(`${t.path}/`))
    );

    return (
        <div className="min-h-screen w-full font-sans overflow-hidden bg-slate-50 dark:bg-zinc-950 transition-colors duration-300">
            <Helmet>
                <meta name="robots" content="noindex, follow" />
            </Helmet>

            <div className="absolute inset-0 opacity-[0.4] dark:opacity-[0.15] pointer-events-none mix-blend-overlay"
                style={{ backgroundImage: 'radial-gradient(circle at 50% -20%, #e0e7ff 0%, transparent 60%)' }} />

            <header className="relative w-full z-40 bg-white/70 dark:bg-zinc-900/70 backdrop-blur-3xl border-b border-indigo-50/80 dark:border-white/10 shadow-[0_4px_32px_rgba(0,0,0,0.03)] dark:shadow-none mt-[80px] lg:mt-[90px]">
                <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">

                    {/* Desktop Navigation */}
                    <nav className="hidden lg:flex items-center gap-1.5 bg-slate-50 dark:bg-zinc-900 border border-slate-100 dark:border-zinc-800 p-1 rounded-2xl shadow-inner dark:shadow-none">
                        {visibleNavItems.map((item, idx) => {
                            const isActive = !item.external && idx === (activeIdx >= 0 ? activeIdx : 0);
                            const navKey = item.path || item.href;
                            const navClass =
                                "relative px-5 py-2.5 rounded-xl text-[13px] font-bold outline-none transition-colors z-10 block";
                            const inner = (
                                <>
                                    {isActive && (
                                        <motion.div
                                            layoutId="accountTopbarActive"
                                            className="absolute inset-0 bg-white dark:bg-zinc-800 rounded-xl shadow-[0_2px_12px_rgba(0,0,0,0.06)] dark:shadow-[0_2px_12px_rgba(0,0,0,0.5)] border border-slate-200/60 dark:border-white/10"
                                            transition={{ type: "spring", stiffness: 400, damping: 35 }}
                                            style={{ zIndex: -1 }}
                                        />
                                    )}

                                    {!isActive && hoveredIdx === idx && (
                                        <motion.div
                                            layoutId="accountTopbarHover"
                                            className="absolute inset-0 bg-white/50 dark:bg-zinc-800/50 rounded-xl"
                                            transition={{ type: "spring", stiffness: 400, damping: 35 }}
                                            style={{ zIndex: -1 }}
                                        />
                                    )}

                                    <div className="flex items-center gap-2">
                                        <item.icon className={`w-4 h-4 transition-colors ${isActive ? 'text-indigo-600 dark:text-blue-400' : 'text-slate-400 dark:text-gray-400'}`} strokeWidth={isActive ? 2.5 : 2} />
                                        <span className={`transition-colors ${isActive ? 'text-indigo-900 dark:text-white' : 'text-slate-500 dark:text-gray-400'}`}>{item.label}</span>
                                    </div>
                                </>
                            );
                            if (item.external && item.href) {
                                return (
                                    <a
                                        key={navKey}
                                        href={item.href}
                                        onMouseEnter={() => setHoveredIdx(idx)}
                                        onMouseLeave={() => setHoveredIdx(null)}
                                        className={navClass}
                                    >
                                        {inner}
                                    </a>
                                );
                            }
                            return (
                                <Link
                                    key={navKey}
                                    to={item.path}
                                    onMouseEnter={() => setHoveredIdx(idx)}
                                    onMouseLeave={() => setHoveredIdx(null)}
                                    className={navClass}
                                >
                                    {inner}
                                </Link>
                            );
                        })}
                    </nav>

                    {/* Mobile Navigation - Horizontal Scrollable Tabs */}
                    <div className="lg:hidden flex-1 overflow-x-auto no-scrollbar py-2 -mx-2">
                        <div className="flex items-center gap-2 px-2 min-w-max">
                            {visibleNavItems.map((item, idx) => {
                                const isActive = !item.external && idx === (activeIdx >= 0 ? activeIdx : 0);
                                const mobileClass = `flex items-center gap-2 px-4 py-2.5 rounded-2xl text-[13px] font-bold transition-all whitespace-nowrap ${isActive
                                    ? 'bg-white dark:bg-zinc-800 text-indigo-900 dark:text-white shadow-sm border border-slate-200/60 dark:border-white/10'
                                    : 'text-slate-500 dark:text-gray-400 bg-transparent'
                                    }`;
                                if (item.external && item.href) {
                                    return (
                                        <a key={`mobile-${item.href}`} href={item.href} className={mobileClass}>
                                            <item.icon className="w-4 h-4 text-slate-400 dark:text-gray-400" />
                                            {item.label}
                                        </a>
                                    );
                                }
                                return (
                                    <Link
                                        key={`mobile-${item.path}`}
                                        to={item.path}
                                        className={mobileClass}
                                    >
                                        <item.icon className={`w-4 h-4 ${isActive ? 'text-indigo-600 dark:text-blue-400' : 'text-slate-400 dark:text-gray-400'}`} />
                                        {item.label}
                                    </Link>
                                );
                            })}
                        </div>
                    </div>

                </div>
            </header>

            <div className="pt-6 px-3 lg:px-6 pb-12 min-h-screen">
                <div className="max-w-7xl mx-auto flex gap-4 lg:gap-8">

                    {/* The Page Container */}
                    <div className="flex-1 bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 shadow-[0_8px_40px_rgba(0,0,0,0.03)] dark:shadow-none rounded-[24px] lg:rounded-[32px] overflow-hidden min-h-0 transition-colors duration-300">
                        <div className="p-4 sm:p-6 lg:p-10 h-full text-slate-900 dark:text-white">
                            <Outlet />
                        </div>
                    </div>
                </div>
            </div>

        </div>
    );
};

export default Account;