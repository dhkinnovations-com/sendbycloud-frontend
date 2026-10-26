import React, { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { selectIsAuthenticated } from '../../../store/authSlice';
import {
    Users,
    UserPlus,
    Mail,
    Shield,
    X,
    Check,
    Clock,
    Search,
    ShieldCheck,
    UserCheck,
    Trash2,
    HardDrive,
    Loader2,
    LogOut,
} from 'lucide-react';
import Toast from '../../../shared/components/Toast';
import { formatBytes } from '../../../shared/utils/formatBytes';
import {
    useGetTeamOverviewQuery,
    useInviteTeamMemberMutation,
    useRemoveTeamMemberMutation,
    useLeaveTeamMutation,
} from '../api/teamApi';
import { teamJoinPath } from '../../../shared/utils/teamInviteFlow';

const initials = (name, email) => {
    const base = (name || email || '?').trim();
    const parts = base.split(/\s+/);
    if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    return base.slice(0, 2).toUpperCase();
};

const SubUsersTab = () => {
    const [searchParams] = useSearchParams();
    const navigate = useNavigate();
    const inviteToken = searchParams.get('invite');
    const isAuthenticated = useSelector(selectIsAuthenticated);

    useEffect(() => {
        if (inviteToken) {
            navigate(teamJoinPath(inviteToken), { replace: true });
        }
    }, [inviteToken, navigate]);

    const { data, isLoading, isError, error, refetch } = useGetTeamOverviewQuery(undefined, {
        skip: !isAuthenticated,
    });
    const team = data?.team;

    const [inviteMember, { isLoading: inviting }] = useInviteTeamMemberMutation();
    const [removeMember, { isLoading: removing }] = useRemoveTeamMemberMutation();
    const [leaveTeam, { isLoading: leaving }] = useLeaveTeamMutation();

    const [toast, setToast] = useState(null);
    const [showInviteModal, setShowInviteModal] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const [inviteEmail, setInviteEmail] = useState('');

    const handleInvite = async () => {
        const email = inviteEmail.trim();
        if (!email) {
            setToast({ type: 'error', message: 'Enter an email address' });
            return;
        }
        try {
            const res = await inviteMember({ email, role: 'member' }).unwrap();
            setToast({ type: 'success', message: res.msg || 'Invitation sent' });
            setInviteEmail('');
            setShowInviteModal(false);
        } catch (err) {
            setToast({ type: 'error', message: err?.data?.msg || 'Invite failed' });
        }
    };

    const handleRemove = async (memberId) => {
        if (!window.confirm('Remove this member from your team?')) return;
        try {
            await removeMember(memberId).unwrap();
            setToast({ type: 'success', message: 'Member removed' });
        } catch (err) {
            setToast({ type: 'error', message: err?.data?.msg || 'Remove failed' });
        }
    };

    const handleLeave = async () => {
        if (!window.confirm('Leave this team? You will use your own storage quota again.')) return;
        try {
            await leaveTeam().unwrap();
            setToast({ type: 'success', message: 'Left team' });
            refetch();
        } catch (err) {
            setToast({ type: 'error', message: err?.data?.msg || 'Could not leave team' });
        }
    };

    const usageRows = useMemo(() => {
        if (!team) return [];
        if (team.usageBreakdown?.length) return team.usageBreakdown;
        if (team.role === 'member' && team.owner) {
            return [
                { ...team.owner, role: 'owner', status: 'active', isOwner: true },
                {
                    id: 'self',
                    name: 'You',
                    email: '',
                    role: 'member',
                    status: 'active',
                    storageUsed: team.personalStorageUsed || 0,
                },
            ];
        }
        if (team.role === 'owner' && team.owner) {
            return [
                {
                    id: team.owner.id || 'owner',
                    name: team.owner.name || 'You',
                    email: team.owner.email || '',
                    role: 'owner',
                    status: 'active',
                    storageUsed: team.owner.storageUsed ?? team.personalStorageUsed ?? 0,
                    isOwner: true,
                },
            ];
        }
        return [];
    }, [team]);

    const isOwner = team?.role === 'owner';
    const canInvite = Boolean(team?.canManage);

    const filteredMembers = useMemo(() => {
        const list = team?.members || [];
        const q = searchQuery.toLowerCase();
        if (!q) return list;
        return list.filter(
            (m) =>
                m.email?.toLowerCase().includes(q) ||
                m.name?.toLowerCase().includes(q)
        );
    }, [team?.members, searchQuery]);

    const seatLabel = useMemo(() => {
        if (!team?.canManage) return null;
        const max = team.maxMembers;
        const used = team.seatCount ?? 0;
        if (max == null) return `${used} members`;
        return `${used}/${max} seats`;
    }, [team]);

    if (inviteToken) {
        return (
            <div className="flex items-center justify-center py-24 text-zinc-500">
                <Loader2 className="w-8 h-8 animate-spin mr-3" />
                Opening invitation…
            </div>
        );
    }

    if (isLoading) {
        return (
            <div className="flex items-center justify-center py-24 text-zinc-500">
                <Loader2 className="w-8 h-8 animate-spin mr-3" />
                Loading team…
            </div>
        );
    }

    if (isError) {
        let errMsg = error?.data?.msg || error?.data?.message;
        if (!errMsg && error?.status === 'PARSING_ERROR') {
            errMsg =
                'Team API returned an invalid response. Use the latest backend locally, or deploy sbc-backend-v2 to production.';
        }
        if (!errMsg && error?.status === 404) {
            errMsg = 'Team API not found on this server. Deploy the latest backend (includes /api/team).';
        }
        if (!errMsg) {
            errMsg =
                typeof error?.error === 'string' && !error.error.includes('<!DOCTYPE')
                    ? error.error
                    : 'Could not load team.';
        }
        return (
            <div className="py-16 text-center text-zinc-500 px-6">
                <p className="mb-4">{errMsg}</p>
                <button
                    type="button"
                    onClick={() => refetch()}
                    className="px-5 py-2.5 rounded-xl bg-white/10 text-white text-sm font-bold"
                >
                    Try again
                </button>
            </div>
        );
    }

    return (
        <div className="w-full flex flex-col h-full overflow-hidden">
            {toast && (
                <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />
            )}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
                <div>
                    <h1 className="text-2xl font-black text-[#2b3a8c] dark:text-white tracking-tight flex items-center gap-3">
                        <Users className="w-8 h-8 text-[#2b3a8c] dark:text-blue-500" />
                        Team
                    </h1>
                    <p className="text-slate-500 dark:text-zinc-500 text-sm font-medium mt-1">
                        {team?.role === 'member'
                            ? `Shared storage with ${team.owner?.name || team.owner?.email}`
                            : 'Invite members and share one storage pool.'}
                    </p>
                </div>

                <div className="flex flex-wrap gap-2">
                    {team?.role === 'member' && (
                        <button
                            type="button"
                            onClick={handleLeave}
                            disabled={leaving}
                            className="px-5 py-3 rounded-2xl border border-slate-200 dark:border-white/10 text-slate-700 dark:text-zinc-300 text-sm font-bold flex items-center gap-2 hover:bg-slate-50 dark:hover:bg-white/5"
                        >
                            <LogOut className="w-4 h-4" />
                            Leave team
                        </button>
                    )}
                    {canInvite && (
                        <button
                            type="button"
                            onClick={() => setShowInviteModal(true)}
                            className="bg-[#2b3a8c] hover:bg-[#243074] text-white px-6 py-3 rounded-2xl font-bold text-sm transition-all flex items-center justify-center gap-2 shadow-lg shadow-blue-600/20 active:scale-95"
                        >
                            <UserPlus className="w-4 h-4" />
                            Invite member
                        </button>
                    )}
                    {isOwner && !canInvite && (
                        <Link
                            to="/pricing"
                            className="bg-[#F47920] hover:bg-[#e06a10] text-white px-6 py-3 rounded-2xl font-bold text-sm transition-all flex items-center justify-center gap-2 shadow-md"
                        >
                            <UserPlus className="w-4 h-4" />
                            Upgrade to invite
                        </Link>
                    )}
                </div>
            </div>

            {isOwner && !canInvite && (
                <div className="mb-8 p-6 rounded-2xl border border-amber-200 dark:border-amber-500/30 bg-amber-50 dark:bg-amber-500/10">
                    <p className="text-amber-900 dark:text-amber-100 text-sm font-semibold leading-relaxed">
                        Adding people requires a <strong>Pro plan (300 GB or higher)</strong>. Free, Lite, and Plus
                        (100 GB) accounts don&apos;t include team seats yet.
                    </p>
                    <p className="text-amber-800/80 dark:text-amber-200/80 text-xs mt-2">
                        After you upgrade, use <strong>Invite member</strong> here to email colleagues. They join via
                        link and share your storage pool.
                    </p>
                    <Link
                        to="/pricing"
                        className="inline-flex items-center gap-2 mt-4 text-sm font-bold text-[#2b3a8c] dark:text-blue-400 hover:underline"
                    >
                        View plans with team seats
                    </Link>
                </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
                <div className="bg-slate-50 dark:bg-[#141520] border border-slate-200 dark:border-white/5 rounded-2xl p-5 flex items-center gap-4">
                    <div className="w-12 h-12 bg-blue-500/10 rounded-xl flex items-center justify-center">
                        <HardDrive className="w-6 h-6 text-blue-500" />
                    </div>
                    <div>
                        <p className="text-[11px] font-black text-slate-500 dark:text-zinc-500 uppercase tracking-widest">Shared pool</p>
                        <p className="text-xl font-black text-slate-900 dark:text-white">
                            {formatBytes(team?.poolUsedBytes || 0)}
                            <span className="text-slate-500 dark:text-zinc-500 text-sm font-bold"> / {team?.userStorage || '—'}</span>
                        </p>
                    </div>
                </div>
                {canInvite && (
                    <>
                        <div className="bg-slate-50 dark:bg-[#141520] border border-slate-200 dark:border-white/5 rounded-2xl p-5 flex items-center gap-4">
                            <div className="w-12 h-12 bg-green-500/10 rounded-xl flex items-center justify-center">
                                <UserCheck className="w-6 h-6 text-green-500" />
                            </div>
                            <div>
                                <p className="text-[11px] font-black text-slate-500 dark:text-zinc-500 uppercase tracking-widest">Seats</p>
                                <p className="text-xl font-black text-slate-900 dark:text-white">{seatLabel}</p>
                            </div>
                        </div>
                        <div className="bg-slate-50 dark:bg-[#141520] border border-slate-200 dark:border-white/5 rounded-2xl p-5 flex items-center gap-4">
                            <div className="w-12 h-12 bg-amber-500/10 rounded-xl flex items-center justify-center">
                                <Clock className="w-6 h-6 text-amber-500" />
                            </div>
                            <div>
                                <p className="text-[11px] font-black text-slate-500 dark:text-zinc-500 uppercase tracking-widest">Pending</p>
                                <p className="text-xl font-black text-slate-900 dark:text-white">{team?.pendingCount ?? 0}</p>
                            </div>
                        </div>
                    </>
                )}
            </div>

            <div className="mb-10">
                <h2 className="text-sm font-black text-slate-500 dark:text-zinc-400 uppercase tracking-widest mb-4">Storage by person</h2>
                <div className="bg-slate-50 dark:bg-[#0a0b10] border border-slate-200 dark:border-white/5 rounded-2xl overflow-hidden">
                    <table className="w-full text-left">
                        <thead>
                            <tr className="border-b border-white/5 bg-white/[0.02]">
                                <th className="px-6 py-4 text-[11px] font-black text-zinc-500 uppercase">Person</th>
                                <th className="px-6 py-4 text-[11px] font-black text-zinc-500 uppercase">Role</th>
                                <th className="px-6 py-4 text-[11px] font-black text-zinc-500 uppercase text-right">Used</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-white/5">
                            {usageRows.length === 0 ? (
                                <tr>
                                    <td colSpan={3} className="px-6 py-10 text-center text-sm text-slate-500 dark:text-zinc-500">
                                        No usage data yet.
                                    </td>
                                </tr>
                            ) : (
                            usageRows.map((row) => {
                                const pct =
                                    team?.quotaBytes > 0
                                        ? Math.min(100, ((row.storageUsed || 0) / team.quotaBytes) * 100)
                                        : 0;
                                return (
                                    <tr key={row.id} className="hover:bg-slate-100/80 dark:hover:bg-white/[0.02]">
                                        <td className="px-6 py-4">
                                            <div className="flex items-center gap-3">
                                                <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-[#2e3d8e] to-indigo-600 flex items-center justify-center text-white text-xs font-black">
                                                    {initials(row.name, row.email)}
                                                </div>
                                                <div>
                                                    <p className="text-sm font-bold text-slate-900 dark:text-white">{row.name}</p>
                                                    {row.email && (
                                                        <p className="text-xs text-slate-500 dark:text-zinc-500">{row.email}</p>
                                                    )}
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-6 py-4 text-sm text-slate-600 dark:text-zinc-400 capitalize">{row.role}</td>
                                        <td className="px-6 py-4 text-right">
                                            <p className="text-sm font-bold text-slate-900 dark:text-white">{formatBytes(row.storageUsed || 0)}</p>
                                            <p className="text-[11px] text-slate-400 dark:text-zinc-600">{pct.toFixed(1)}% of pool</p>
                                        </td>
                                    </tr>
                                );
                            }))}
                        </tbody>
                    </table>
                </div>
            </div>

            {canInvite && (
                <>
                    <div className="relative mb-4 max-w-md">
                        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-zinc-600" />
                        <input
                            type="text"
                            placeholder="Search members…"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="w-full h-12 bg-[#141520] border border-white/5 rounded-xl pl-12 pr-4 text-sm text-white placeholder:text-zinc-600 focus:outline-none focus:border-blue-500/50"
                        />
                    </div>

                    <div className="bg-[#0a0b10] border border-white/5 rounded-3xl overflow-hidden">
                        <table className="w-full text-left">
                            <thead>
                                <tr className="bg-white/5 border-b border-white/5">
                                    <th className="px-6 py-4 text-[11px] font-black text-zinc-500 uppercase">Member</th>
                                    <th className="px-6 py-4 text-[11px] font-black text-zinc-500 uppercase">Role</th>
                                    <th className="px-6 py-4 text-[11px] font-black text-zinc-500 uppercase">Status</th>
                                    <th className="px-6 py-4 text-[11px] font-black text-zinc-500 uppercase text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-white/5">
                                {filteredMembers.map((member) => (
                                    <tr key={member.id} className="hover:bg-white/[0.02] group">
                                        <td className="px-6 py-4">
                                            <div className="flex items-center gap-3">
                                                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#2e3d8e] to-indigo-600 flex items-center justify-center text-white text-xs font-black">
                                                    {initials(member.name, member.email)}
                                                </div>
                                                <div>
                                                    <p className="text-sm font-bold text-white">{member.name}</p>
                                                    <p className="text-xs text-zinc-500">{member.email}</p>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-6 py-4">
                                            <span className="text-sm text-zinc-300 capitalize flex items-center gap-2">
                                                {member.role === 'admin' ? (
                                                    <ShieldCheck className="w-4 h-4 text-blue-500" />
                                                ) : (
                                                    <Shield className="w-4 h-4 text-zinc-600" />
                                                )}
                                                {member.role}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4">
                                            <span
                                                className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-[11px] font-black uppercase ${
                                                    member.status === 'active'
                                                        ? 'bg-green-500/10 text-green-500 border border-green-500/20'
                                                        : 'bg-amber-500/10 text-amber-500 border border-amber-500/20'
                                                }`}
                                            >
                                                {member.status}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4 text-right">
                                            <button
                                                type="button"
                                                disabled={removing}
                                                onClick={() => handleRemove(member.id)}
                                                className="p-2 hover:bg-red-500/10 rounded-lg text-zinc-500 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity"
                                                aria-label="Remove member"
                                            >
                                                <Trash2 className="w-5 h-5" />
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                        {filteredMembers.length === 0 && (
                            <div className="py-12 px-6 text-center">
                                <p className="text-slate-500 dark:text-zinc-500 text-sm mb-4">
                                    No team members yet. Send an invite by email — they&apos;ll join with a link.
                                </p>
                                <button
                                    type="button"
                                    onClick={() => setShowInviteModal(true)}
                                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#2b3a8c] text-white text-sm font-bold hover:bg-[#243074]"
                                >
                                    <UserPlus className="w-4 h-4" />
                                    Invite your first member
                                </button>
                            </div>
                        )}
                    </div>
                </>
            )}

            <AnimatePresence>
                {showInviteModal && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center p-6">
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
                            onClick={() => setShowInviteModal(false)}
                        />
                        <motion.div
                            initial={{ opacity: 0, scale: 0.95, y: 12 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.95, y: 12 }}
                            className="relative w-full max-w-lg bg-[#0a0b10] border border-white/10 rounded-[32px] shadow-2xl p-8"
                        >
                            <div className="flex items-center justify-between mb-6">
                                <h3 className="text-xl font-black text-white">Invite team member</h3>
                                <button type="button" onClick={() => setShowInviteModal(false)} className="text-zinc-500 hover:text-white">
                                    <X className="w-6 h-6" />
                                </button>
                            </div>
                            <label className="text-[11px] font-black text-zinc-500 uppercase tracking-widest">Email</label>
                            <div className="relative mt-2 mb-6">
                                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-zinc-600" />
                                <input
                                    type="email"
                                    value={inviteEmail}
                                    onChange={(e) => setInviteEmail(e.target.value)}
                                    placeholder="colleague@company.com"
                                    className="w-full h-12 bg-white/5 border border-white/10 rounded-xl pl-12 pr-4 text-sm text-white focus:outline-none focus:border-blue-500/50"
                                />
                            </div>
                            <p className="text-xs text-zinc-500 mb-8 leading-relaxed">
                                Members can upload and use shared storage. Only you (the account owner) can invite or remove people.
                            </p>
                            <div className="flex gap-3">
                                <button
                                    type="button"
                                    onClick={() => setShowInviteModal(false)}
                                    className="flex-1 h-12 rounded-2xl border border-white/10 text-white font-bold text-sm"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="button"
                                    disabled={inviting}
                                    onClick={handleInvite}
                                    className="flex-[2] h-12 rounded-2xl bg-[var(--sbc-primary-600)] text-white font-black text-sm flex items-center justify-center gap-2 disabled:opacity-60"
                                >
                                    {inviting ? 'Sending…' : 'Send invitation'}
                                    <Check className="w-4 h-4" />
                                </button>
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>
        </div>
    );
};

export default SubUsersTab;
