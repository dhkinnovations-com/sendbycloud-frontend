import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { selectIsAuthenticated } from '../../../store/authSlice';
import {
    UserPlus,
    Mail,
    X,
    Check,
    Search,
    Trash2,
    Loader2,
    LogOut,
    UsersRound,
    HardDrive,
    MoreVertical,
    Ban,
    RotateCcw,
    Send,
} from 'lucide-react';
import Toast from '../../../shared/components/Toast';
import { formatBytes } from '../../../shared/utils/formatBytes';
import { useUserStorageQuery } from '../../auth/api/auth';
import {
    useGetTeamOverviewQuery,
    useInviteTeamMemberMutation,
    useRemoveTeamMemberMutation,
    useSuspendTeamMemberMutation,
    useUnsuspendTeamMemberMutation,
    useResendTeamMemberInviteMutation,
    useLeaveTeamMutation,
} from '../api/teamApi';
import { teamJoinPath } from '../../../shared/utils/teamInviteFlow';

const MEMBER_ACTIONS_MENU_WIDTH = 192;

const initials = (name, email) => {
    const base = (name || email || '?').trim();
    const parts = base.split(/\s+/);
    if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    return base.slice(0, 2).toUpperCase();
};

const ProgressBar = ({ value, color = '#2b3a8c' }) => (
    <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-zinc-800 overflow-hidden">
        <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${Math.min(100, Math.max(0, value))}%` }}
            transition={{ duration: 0.6, ease: 'easeOut' }}
            className="h-full rounded-full"
            style={{ background: color }}
        />
    </div>
);

const memberStatusBadge = (status) => {
    const s = String(status || 'pending').toLowerCase();
    if (s === 'active') {
        return (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-400 dark:border-emerald-900/50">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                Active
            </span>
        );
    }
    if (s === 'suspended') {
        return (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-red-50 text-red-700 border border-red-200 dark:bg-red-950/30 dark:text-red-400 dark:border-red-900/40">
                <span className="w-1.5 h-1.5 rounded-full bg-red-500" />
                Suspended
            </span>
        );
    }
    return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-amber-50 text-amber-800 border border-amber-200 dark:bg-amber-950/30 dark:text-amber-400 dark:border-amber-900/40">
            Pending
        </span>
    );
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
    const { data: storageData } = useUserStorageQuery(undefined, { skip: !isAuthenticated });

    const team = data?.team;
    const userCanManageTeam = Boolean(data?.userCanManageTeam);

    const [inviteMember, { isLoading: inviting }] = useInviteTeamMemberMutation();
    const [removeMember, { isLoading: removing }] = useRemoveTeamMemberMutation();
    const [suspendMember, { isLoading: suspending }] = useSuspendTeamMemberMutation();
    const [unsuspendMember, { isLoading: unsuspending }] = useUnsuspendTeamMemberMutation();
    const [resendInvite, { isLoading: resending }] = useResendTeamMemberInviteMutation();
    const [leaveTeam, { isLoading: leaving }] = useLeaveTeamMutation();

    const [toast, setToast] = useState(null);
    const [showInviteModal, setShowInviteModal] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const [inviteEmail, setInviteEmail] = useState('');
    const [memberActionsMenu, setMemberActionsMenu] = useState(null);
    const [actionMemberId, setActionMemberId] = useState(null);

    useEffect(() => {
        if (!memberActionsMenu) return undefined;
        const close = () => setMemberActionsMenu(null);
        const onPointerDown = (e) => {
            const menuEl = document.getElementById('team-member-actions-menu');
            if (menuEl?.contains(e.target)) return;
            if (e.target.closest('[data-team-member-actions-trigger]')) return;
            close();
        };
        window.addEventListener('resize', close);
        window.addEventListener('scroll', close, true);
        document.addEventListener('mousedown', onPointerDown);
        return () => {
            window.removeEventListener('resize', close);
            window.removeEventListener('scroll', close, true);
            document.removeEventListener('mousedown', onPointerDown);
        };
    }, [memberActionsMenu]);

    const memberActionBusy = removing || suspending || unsuspending || resending;

    const toggleMemberActionsMenu = (event, row) => {
        event.stopPropagation();
        if (memberActionsMenu?.rowKey === row.key) {
            setMemberActionsMenu(null);
            return;
        }
        const rect = event.currentTarget.getBoundingClientRect();
        const margin = 8;
        let left = rect.right - MEMBER_ACTIONS_MENU_WIDTH;
        left = Math.max(margin, Math.min(left, window.innerWidth - MEMBER_ACTIONS_MENU_WIDTH - margin));
        let top = rect.bottom + 6;
        const menuHeightEstimate = 160;
        if (top + menuHeightEstimate > window.innerHeight - margin) {
            top = Math.max(margin, rect.top - menuHeightEstimate - 6);
        }
        setMemberActionsMenu({
            rowKey: row.key,
            memberId: row.memberId,
            status: row.status,
            top,
            left,
        });
    };

    const closeMemberActionsMenu = () => setMemberActionsMenu(null);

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
            refetch();
        } catch (err) {
            setToast({ type: 'error', message: err?.data?.msg || 'Invite failed' });
        }
    };

    const handleRemove = async (memberId) => {
        if (!window.confirm('Remove this member from your team? They will lose access to the shared pool.')) return;
        setActionMemberId(memberId);
        closeMemberActionsMenu();
        try {
            await removeMember(memberId).unwrap();
            setToast({ type: 'success', message: 'Member removed' });
            refetch();
        } catch (err) {
            setToast({ type: 'error', message: err?.data?.msg || 'Remove failed' });
        } finally {
            setActionMemberId(null);
        }
    };

    const handleSuspend = async (memberId) => {
        if (!window.confirm('Suspend this member? They will lose team access until you restore them.')) return;
        setActionMemberId(memberId);
        closeMemberActionsMenu();
        try {
            await suspendMember(memberId).unwrap();
            setToast({ type: 'success', message: 'Member suspended' });
            refetch();
        } catch (err) {
            setToast({ type: 'error', message: err?.data?.msg || 'Suspend failed' });
        } finally {
            setActionMemberId(null);
        }
    };

    const handleUnsuspend = async (memberId) => {
        setActionMemberId(memberId);
        closeMemberActionsMenu();
        try {
            await unsuspendMember(memberId).unwrap();
            setToast({ type: 'success', message: 'Member restored' });
            refetch();
        } catch (err) {
            setToast({ type: 'error', message: err?.data?.msg || 'Restore failed' });
        } finally {
            setActionMemberId(null);
        }
    };

    const handleResendInvite = async (memberId) => {
        setActionMemberId(memberId);
        closeMemberActionsMenu();
        try {
            const res = await resendInvite(memberId).unwrap();
            setToast({ type: 'success', message: res.msg || 'Invitation resent' });
            refetch();
        } catch (err) {
            setToast({ type: 'error', message: err?.data?.msg || 'Resend failed' });
        } finally {
            setActionMemberId(null);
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

    const isMember = team?.role === 'member';
    const isOwner = team?.role === 'owner';
    const canInvite = Boolean(
        team?.canManage && (isOwner || team?.role === 'admin') && !isMember
    );
    const hasTeamWorkspace = Boolean(team);

    const quotaBytes =
        team?.quotaBytes ||
        storageData?.teamQuotaBytes ||
        storageData?.personalQuotaBytes ||
        0;
    const usedBytes = team?.poolUsedBytes ?? 0;
    const poolPct = quotaBytes > 0 ? Math.min(100, (usedBytes / quotaBytes) * 100) : 0;
    const quotaLabel =
        team?.userStorage ||
        team?.formattedQuota ||
        storageData?.userStorage ||
        data?.userStorage ||
        '—';

    const teamTableRows = useMemo(() => {
        if (!team) return [];
        const breakdown = team.usageBreakdown?.length ? team.usageBreakdown : usageRows;
        const storageByEmail = new Map();
        breakdown.forEach((r) => {
            if (r.email) storageByEmail.set(String(r.email).toLowerCase(), r.storageUsed || 0);
        });

        const rows = [];
        const ownerEmail = team.owner?.email?.toLowerCase() || '';

        if (team.owner) {
            rows.push({
                key: 'owner',
                memberId: null,
                name: team.owner.name || 'Owner',
                email: team.owner.email || '',
                role: 'owner',
                status: 'active',
                storageUsed: storageByEmail.get(ownerEmail) ?? team.owner.storageUsed ?? 0,
                isOwner: true,
            });
        }

        const seenEmails = new Set(ownerEmail ? [ownerEmail] : []);
        (team.members || []).forEach((m) => {
            const em = (m.email || '').toLowerCase();
            seenEmails.add(em);
            rows.push({
                key: m.id,
                memberId: m.id,
                name: m.name || m.email?.split('@')[0] || 'Member',
                email: m.email || '',
                role: m.role || 'member',
                status: m.status || 'pending',
                storageUsed: m.storageUsed ?? storageByEmail.get(em) ?? 0,
                isOwner: false,
            });
        });

        breakdown.forEach((r) => {
            if (r.isOwner) return;
            const em = (r.email || '').toLowerCase();
            if (em && seenEmails.has(em)) return;
            if (!em && r.id !== 'self') return;
            rows.push({
                key: r.id || em || `row-${rows.length}`,
                memberId: null,
                name: r.name || 'Member',
                email: r.email || '',
                role: r.role || 'member',
                status: r.status || 'active',
                storageUsed: r.storageUsed || 0,
                isOwner: false,
            });
            if (em) seenEmails.add(em);
        });

        return rows;
    }, [team, usageRows]);

    const filteredTableRows = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        if (!q) return teamTableRows;
        return teamTableRows.filter(
            (r) =>
                r.name?.toLowerCase().includes(q) ||
                r.email?.toLowerCase().includes(q)
        );
    }, [teamTableRows, searchQuery]);

    const seatLabel = useMemo(() => {
        if (!team?.canManage) return null;
        const max = team.maxMembers ?? team.maxSeats;
        const used = team.seatCount ?? 0;
        if (max == null) return `${used} members`;
        if (max === -1) return `${used} members · Unlimited`;
        return `${used} / ${max} seats`;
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
                    className="px-5 py-2.5 rounded-xl bg-[#2b3a8c] text-white text-sm font-bold"
                >
                    Try again
                </button>
            </div>
        );
    }

    if (!hasTeamWorkspace) {
        return (
            <div className="w-full max-w-2xl mx-auto">
                {toast && (
                    <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />
                )}
                <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-slate-50/50 dark:bg-zinc-800/30 p-10 sm:p-12 text-center shadow-sm dark:shadow-none">
                    <div className="w-16 h-16 mx-auto mb-6 rounded-2xl bg-[#2b3a8c]/10 dark:bg-blue-500/10 flex items-center justify-center">
                        <UsersRound className="w-8 h-8 text-[#2b3a8c] dark:text-blue-400" />
                    </div>
                    <h1 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">No team yet</h1>
                    <p className="mt-3 text-sm text-slate-600 dark:text-zinc-400 leading-relaxed">
                        You&apos;re not sharing a workspace with anyone. If a colleague sends you an invite, open the
                        link from your email to join their pool.
                    </p>
                    {userCanManageTeam ? (
                        <p className="mt-4 text-sm text-slate-600 dark:text-zinc-400">
                            Your plan includes team seats — refresh this page or{' '}
                            <button
                                type="button"
                                onClick={() => refetch()}
                                className="font-bold text-[#2b3a8c] dark:text-blue-400 hover:underline"
                            >
                                try again
                            </button>{' '}
                            to set up your workspace.
                        </p>
                    ) : (
                        <p className="mt-4 text-sm text-slate-500 dark:text-zinc-500">
                            To invite people and share one storage pool, choose{' '}
                            <Link to="/pricing" className="font-bold text-[#2b3a8c] dark:text-blue-400 hover:underline">
                                Pro (300 GB or higher)
                            </Link>{' '}
                            on the pricing page.
                        </p>
                    )}
                    <div className="mt-8 flex flex-col sm:flex-row gap-3 justify-center">
                        {userCanManageTeam && (
                            <Link
                                to="/my-account/billing"
                                className="px-6 py-3 rounded-xl border border-slate-200 dark:border-white/10 text-sm font-bold text-slate-700 dark:text-zinc-200 hover:bg-slate-50 dark:hover:bg-white/5"
                            >
                                View billing
                            </Link>
                        )}
                        <Link
                            to="/pricing"
                            className="px-6 py-3 rounded-xl bg-[#2b3a8c] hover:bg-[#243074] text-white text-sm font-bold"
                        >
                            View plans
                        </Link>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="max-w-6xl mx-auto w-full px-4 sm:px-6 py-8">
            {toast && (
                <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />
            )}

            <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-8">
                <div>
                    <h1 className="text-2xl sm:text-3xl font-black text-[#2b3a8c] dark:text-white tracking-tight">
                        Team
                    </h1>
                    <p className="text-sm text-gray-600 dark:text-zinc-400 mt-1 max-w-xl">
                        {isMember
                            ? `You’re on ${team.owner?.name || team.owner?.email || 'this team'}’s shared pool. Billing and invites are managed by the owner.`
                            : 'Invite colleagues and share one storage pool across your workspace.'}
                    </p>
                </div>
                <div className="flex flex-wrap gap-2 shrink-0">
                    {isMember && (
                        <button
                            type="button"
                            onClick={handleLeave}
                            disabled={leaving}
                            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-sm font-bold text-slate-700 dark:text-zinc-300 hover:bg-slate-50 dark:hover:bg-zinc-800 disabled:opacity-60"
                        >
                            <LogOut className="w-4 h-4" />
                            Leave team
                        </button>
                    )}
                    {canInvite && (
                        <button
                            type="button"
                            onClick={() => setShowInviteModal(true)}
                            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#2b3a8c] hover:bg-[#243074] text-white text-sm font-bold disabled:opacity-60"
                        >
                            <UserPlus className="w-4 h-4" />
                            Invite member
                        </button>
                    )}
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-8">
                <section className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 shadow-sm">
                    <div className="flex items-start justify-between gap-3 mb-5">
                        <div>
                            <h2 className="text-lg font-black text-gray-900 dark:text-white">Shared pool</h2>
                            <p className="text-sm text-gray-500 dark:text-zinc-400 mt-1">
                                {quotaLabel} total for everyone on this team
                            </p>
                        </div>
                        <div className="p-2.5 rounded-xl bg-[#2b3a8c]/10 dark:bg-blue-500/10">
                            <HardDrive className="w-5 h-5 text-[#2b3a8c] dark:text-blue-400" />
                        </div>
                    </div>
                    <div className="space-y-2">
                        <div className="flex justify-between text-xs font-semibold text-gray-600 dark:text-zinc-400">
                            <span className="flex items-center gap-1.5">
                                <HardDrive className="w-3.5 h-3.5 text-[#2b3a8c]" />
                                Pool usage
                            </span>
                            <span className="text-gray-900 dark:text-white tabular-nums">
                                {formatBytes(usedBytes)}{' '}
                                <span className="text-gray-400 dark:text-zinc-500 font-medium">/ {quotaLabel}</span>
                            </span>
                        </div>
                        <ProgressBar
                            value={poolPct}
                            color={poolPct > 90 ? '#F47920' : '#2b3a8c'}
                        />
                        <p className="text-[11px] text-gray-400 dark:text-zinc-500">
                            {poolPct.toFixed(1)}% of shared quota
                        </p>
                    </div>
                </section>

                <section className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 shadow-sm flex flex-col">
                    <div className="flex items-start justify-between gap-3 mb-5">
                        <div>
                            <h2 className="text-lg font-black text-gray-900 dark:text-white">People</h2>
                            <p className="text-sm text-gray-500 dark:text-zinc-400 mt-1">
                                {teamTableRows.length} on this workspace
                            </p>
                        </div>
                        <div className="p-2.5 rounded-xl bg-[#2b3a8c]/10 dark:bg-blue-500/10">
                            <UsersRound className="w-5 h-5 text-[#2b3a8c] dark:text-blue-400" />
                        </div>
                    </div>
                    <div className="mt-auto space-y-3">
                        {seatLabel && (
                            <p className="text-2xl font-black text-gray-900 dark:text-white tracking-tight">
                                {seatLabel}
                            </p>
                        )}
                        {!seatLabel && (
                            <p className="text-2xl font-black text-gray-900 dark:text-white tracking-tight">
                                {teamTableRows.length} members
                            </p>
                        )}
                        {(team?.pendingCount ?? 0) > 0 && (
                            <p className="text-xs text-amber-600 dark:text-amber-400 rounded-xl bg-amber-50 dark:bg-amber-950/20 border border-amber-100 dark:border-amber-900/30 px-3 py-2 font-medium">
                                {team.pendingCount} invitation{team.pendingCount === 1 ? '' : 's'} pending
                            </p>
                        )}
                        {isMember && (
                            <p className="text-xs text-gray-500 dark:text-zinc-400">
                                Storage you upload counts toward this shared pool.
                            </p>
                        )}
                    </div>
                </section>
            </div>

            <section className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-sm">
                <div className="px-5 sm:px-6 py-4 border-b border-slate-100 dark:border-zinc-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <h2 className="text-base font-black text-gray-900 dark:text-white">Team members</h2>
                    {teamTableRows.length > 3 && (
                        <div className="relative w-full sm:max-w-xs">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                            <input
                                type="text"
                                placeholder="Search by name or email…"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-950 text-sm font-medium text-gray-900 dark:text-white placeholder:text-gray-400 outline-none focus:border-[#2b3a8c] focus:ring-2 focus:ring-[#2b3a8c]/10"
                            />
                        </div>
                    )}
                </div>

                <div className="overflow-x-auto overflow-y-visible">
                    <table className="w-full min-w-[640px] text-left">
                        <thead>
                            <tr className="border-b border-slate-100 dark:border-zinc-800 bg-slate-50/80 dark:bg-zinc-950/50">
                                <th className="px-5 sm:px-6 py-3.5 text-[11px] font-black uppercase tracking-wider text-slate-500">
                                    Member
                                </th>
                                <th className="px-4 py-3.5 text-[11px] font-black uppercase tracking-wider text-slate-500">
                                    Role
                                </th>
                                <th className="px-4 py-3.5 text-[11px] font-black uppercase tracking-wider text-slate-500">
                                    Status
                                </th>
                                <th className="px-4 py-3.5 text-[11px] font-black uppercase tracking-wider text-slate-500 text-right">
                                    Storage
                                </th>
                                {canInvite && (
                                    <th className="px-5 sm:px-6 py-3.5 text-[11px] font-black uppercase tracking-wider text-slate-500 text-right w-16">
                                        {' '}
                                    </th>
                                )}
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-zinc-800">
                            {filteredTableRows.length === 0 ? (
                                <tr>
                                    <td
                                        colSpan={canInvite ? 5 : 4}
                                        className="px-6 py-12 text-center text-sm text-slate-500 dark:text-zinc-500"
                                    >
                                        No one matches your search.
                                    </td>
                                </tr>
                            ) : (
                                filteredTableRows.map((row) => (
                                    <tr
                                        key={row.key}
                                        className="hover:bg-slate-50/80 dark:hover:bg-zinc-800/30 transition-colors relative"
                                    >
                                        <td className="px-5 sm:px-6 py-4">
                                            <div className="flex items-center gap-3 min-w-0">
                                                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#2C50CC] to-[#4F70FF] flex items-center justify-center text-xs font-bold text-white shrink-0">
                                                    {initials(row.name, row.email)}
                                                </div>
                                                <div className="min-w-0">
                                                    <p className="text-sm font-bold text-gray-900 dark:text-white truncate">
                                                        {row.name}
                                                    </p>
                                                    {row.email && (
                                                        <p className="text-xs text-gray-500 dark:text-zinc-500 truncate">
                                                            {row.email}
                                                        </p>
                                                    )}
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-4 py-4">
                                            <span className="text-[11px] font-bold px-2 py-1 rounded-md bg-[#2b3a8c]/10 text-[#2b3a8c] dark:text-blue-400 capitalize">
                                                {row.role}
                                            </span>
                                        </td>
                                        <td className="px-4 py-4">{memberStatusBadge(row.status)}</td>
                                        <td className="px-4 py-4 text-sm font-black text-gray-900 dark:text-white text-right tabular-nums">
                                            {formatBytes(row.storageUsed || 0)}
                                        </td>
                                        {canInvite && (
                                            <td className="px-5 sm:px-6 py-4 text-right relative overflow-visible">
                                                {!row.isOwner && row.memberId && (
                                                    <button
                                                        type="button"
                                                        data-team-member-actions-trigger
                                                        disabled={memberActionBusy && actionMemberId === row.memberId}
                                                        onClick={(e) => toggleMemberActionsMenu(e, row)}
                                                        className="p-2 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-zinc-800"
                                                        aria-label="Member actions"
                                                        aria-expanded={memberActionsMenu?.rowKey === row.key}
                                                    >
                                                        {memberActionBusy && actionMemberId === row.memberId ? (
                                                            <Loader2 className="w-4 h-4 animate-spin" />
                                                        ) : (
                                                            <MoreVertical className="w-4 h-4" />
                                                        )}
                                                    </button>
                                                )}
                                            </td>
                                        )}
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>

                {canInvite && (team?.members?.length ?? 0) === 0 && (
                    <div className="px-6 py-8 text-center border-t border-slate-100 dark:border-zinc-800">
                        <p className="text-sm text-slate-500 dark:text-zinc-500 mb-3">
                            No members yet — invite someone to share your {quotaLabel} pool.
                        </p>
                        <button
                            type="button"
                            onClick={() => setShowInviteModal(true)}
                            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#2b3a8c] text-white text-sm font-bold hover:bg-[#243074]"
                        >
                            <UserPlus className="w-4 h-4" />
                            Send invite
                        </button>
                    </div>
                )}
            </section>

            {memberActionsMenu &&
                typeof document !== 'undefined' &&
                createPortal(
                    (() => {
                        const memberStatus = String(memberActionsMenu.status || 'pending').toLowerCase();
                        const isPendingInvite = memberStatus === 'pending';
                        const { memberId, top, left } = memberActionsMenu;
                        return (
                            <div
                                id="team-member-actions-menu"
                                role="menu"
                                className="fixed z-[2000] w-48 rounded-xl border border-slate-200 dark:border-zinc-600 bg-white dark:bg-zinc-900 shadow-2xl py-1.5 text-left"
                                style={{ top, left, width: MEMBER_ACTIONS_MENU_WIDTH }}
                                onMouseDown={(e) => e.stopPropagation()}
                            >
                                {isPendingInvite ? (
                                    <button
                                        type="button"
                                        role="menuitem"
                                        onClick={() => handleResendInvite(memberId)}
                                        className="w-full px-3 py-2.5 text-xs font-semibold text-slate-700 dark:text-zinc-200 hover:bg-slate-50 dark:hover:bg-zinc-800 flex items-center gap-2"
                                    >
                                        <Send className="w-3.5 h-3.5 text-[#2b3a8c] dark:text-blue-400" />
                                        Send invite
                                    </button>
                                ) : (
                                    <>
                                        {memberStatus === 'active' && (
                                            <button
                                                type="button"
                                                role="menuitem"
                                                onClick={() => handleSuspend(memberId)}
                                                className="w-full px-3 py-2.5 text-xs font-semibold text-slate-700 dark:text-zinc-200 hover:bg-slate-50 dark:hover:bg-zinc-800 flex items-center gap-2"
                                            >
                                                <Ban className="w-3.5 h-3.5 text-amber-600" />
                                                Suspend
                                            </button>
                                        )}
                                        {memberStatus === 'suspended' && (
                                            <button
                                                type="button"
                                                role="menuitem"
                                                onClick={() => handleUnsuspend(memberId)}
                                                className="w-full px-3 py-2.5 text-xs font-semibold text-slate-700 dark:text-zinc-200 hover:bg-slate-50 dark:hover:bg-zinc-800 flex items-center gap-2"
                                            >
                                                <RotateCcw className="w-3.5 h-3.5 text-emerald-600" />
                                                Restore access
                                            </button>
                                        )}
                                        <div className="my-1 border-t border-slate-100 dark:border-zinc-800" />
                                        <button
                                            type="button"
                                            role="menuitem"
                                            onClick={() => handleRemove(memberId)}
                                            className="w-full px-3 py-2.5 text-xs font-semibold text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 flex items-center gap-2"
                                        >
                                            <Trash2 className="w-3.5 h-3.5" />
                                            Delete from team
                                        </button>
                                    </>
                                )}
                            </div>
                        );
                    })(),
                    document.body
                )}

            <AnimatePresence>
                {showInviteModal && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center p-6">
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            className="absolute inset-0 bg-black/50 backdrop-blur-sm"
                            onClick={() => setShowInviteModal(false)}
                        />
                        <motion.div
                            initial={{ opacity: 0, scale: 0.95, y: 12 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.95, y: 12 }}
                            className="relative w-full max-w-lg bg-white dark:bg-zinc-900 border border-slate-200 dark:border-white/10 rounded-3xl p-8"
                        >
                            <div className="flex items-center justify-between mb-6">
                                <h3 className="text-xl font-black text-slate-900 dark:text-white">Invite team member</h3>
                                <button
                                    type="button"
                                    onClick={() => setShowInviteModal(false)}
                                    className="text-slate-400 hover:text-slate-700 dark:hover:text-white"
                                >
                                    <X className="w-6 h-6" />
                                </button>
                            </div>
                            <label className="text-[11px] font-black text-slate-500 uppercase tracking-widest">Email</label>
                            <div className="relative mt-2 mb-6">
                                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                                <input
                                    type="email"
                                    value={inviteEmail}
                                    onChange={(e) => setInviteEmail(e.target.value)}
                                    placeholder="colleague@company.com"
                                    className="w-full h-12 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-white/10 rounded-xl pl-12 pr-4 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#2b3a8c]/30"
                                />
                            </div>
                            <p className="text-xs text-slate-500 dark:text-zinc-400 mb-8 leading-relaxed">
                                They&apos;ll share your team storage pool. You can remove members anytime.
                            </p>
                            <div className="flex gap-3">
                                <button
                                    type="button"
                                    onClick={() => setShowInviteModal(false)}
                                    className="flex-1 h-12 rounded-xl border border-slate-200 dark:border-white/10 text-slate-800 dark:text-white font-bold text-sm"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="button"
                                    disabled={inviting}
                                    onClick={handleInvite}
                                    className="flex-[2] h-12 rounded-xl bg-[#2b3a8c] text-white font-black text-sm flex items-center justify-center gap-2 disabled:opacity-60"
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
