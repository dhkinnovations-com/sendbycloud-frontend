import React, { useState, useMemo, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { 
    Users, 
    Gift, 
    Search, 
    Download, 
    UserPlus, 
    Send, 
    MoreVertical, 
    Check, 
    X, 
    Trash2, 
    HardDrive,
    CheckCircle2,
    Clock,
    Share2,
    Copy,
    ExternalLink,
    Star,
    StarOff,
    Edit2,
    Loader2,
    Plus,
    Tag,
} from 'lucide-react';
import { 
    useGetContactsQuery, 
    useGetContactTagsQuery,
    useCreateContactTagMutation,
    useAddContactMutation, 
    useUpdateContactMutation, 
    useDeleteContactMutation, 
    useBatchDeleteContactsMutation 
} from '../referals/api/contactApi';
import { 
    useGetMyReferralStatsQuery, 
    useGetReferralStatsQuery, 
    useGetReferralInvitesQuery, 
    useSendReferralInviteMutation, 
    useInviteReferralMutation, 
    useGetReferralListQuery 
} from '../referals/api/referalApi';
import { useSettingsApiQuery } from '../../auth/api/auth';
import ImportContactsModal from '../referals/pages/ImportContactsModal';
import AddContactModal from '../referals/pages/AddContactModal';
import InviteReferralModal from '../referals/pages/InviteReferralModal';

// Contact category badge color mappings (exact matches to reference design)
const getGroupBadgeStyle = (group) => {
    const g = (group || '').toUpperCase();
    if (g === 'CLIENT') {
        return 'bg-[#122e70] text-[#4d86ff] border border-[#1b439c]/60';
    }
    if (g === 'TEAM') {
        return 'bg-[#3b1259] text-[#c074fc] border border-[#5d1d8c]/60';
    }
    if (g === 'VENDOR') {
        return 'bg-[#0f402c] text-[#34d399] border border-[#135d3f]/60';
    }
    if (g === 'PERSONAL') {
        return 'bg-[#18325a] text-[#60a5fa] border border-[#234882]/60';
    }
    return 'bg-[#212631] text-[#9ca3af] border border-white/10';
};

// Format bytes to MB or GB as defined in referal.md
export const formatBytesToMBorGB = (bytes) => {
    if (!bytes || bytes === 0) return "0 MB";
    const gb = bytes / (1024 * 1024 * 1024);
    if (gb >= 1) return `${parseFloat(gb.toFixed(1))} GB`;
    const mb = bytes / (1024 * 1024);
    return `${Math.round(mb)} MB`;
};

// Referral status badge styles (handling both UPPERCASE enums and Title Case)
const getStatusBadgeStyle = (status) => {
    const s = (status || '').toUpperCase().replace(/\s+/g, '_');
    if (s === 'SUCCESSFUL') {
        return 'bg-[#0c4028] text-[#34d399] border border-[#125c3a]/60';
    }
    if (s === 'INVITATION_SENT') {
        return 'bg-[#4a340d] text-[#fbbf24] border border-[#715014]/60';
    }
    if (s === 'REGISTRATION_STARTED') {
        return 'bg-[#102d66] text-[#60a5fa] border border-[#18449c]/60';
    }
    return 'bg-[#222836] text-[#94a3b8] border border-white/10';
};

const formatStatusText = (status) => {
    const s = (status || '').toUpperCase().replace(/\s+/g, '_');
    if (s === 'SUCCESSFUL') return 'Successful';
    if (s === 'INVITATION_SENT') return 'Invitation sent';
    if (s === 'REGISTRATION_STARTED') return 'Registration started';
    if (s === 'READY_TO_INVITE') return 'Ready to invite';
    return status || 'Ready to invite';
};

// Default seed contacts if user hasn't added any yet
const INITIAL_CONTACTS = [
    { id: 'c-1', name: 'Maya Rao', email: 'maya@studio.test', group: 'Client', lastActivity: 'Today' },
    { id: 'c-2', name: 'Daniel Kim', email: 'daniel@studio.test', group: 'Team', lastActivity: 'Oct 8, 2026' },
    { id: 'c-3', name: 'Aisha Khan', email: 'aisha@studio.test', group: 'New Contact', lastActivity: 'Oct 6, 2026' },
    { id: 'c-4', name: 'Leo Martin', email: 'leo@studio.test', group: 'Client', lastActivity: 'Oct 5, 2026' },
    { id: 'c-5', name: 'Nisha Verma', email: 'nisha@studio.test', group: 'Personal', lastActivity: 'Oct 2, 2026' },
    { id: 'c-6', name: 'Ravi Teja', email: 'ravi@studio.test', group: 'Vendor', lastActivity: 'Sep 28, 2026' },
    { id: 'c-7', name: 'Sara Park', email: 'sara@studio.test', group: 'Client', lastActivity: 'Sep 21, 2026' },
    { id: 'c-8', name: 'James Lee', email: 'james@studio.test', group: 'Team', lastActivity: 'Sep 14, 2026' },
];

const INITIAL_REFERRALS = [
    { id: 'r-1', name: 'John Smith', email: 'john@test.studio.test', invitedAt: 'Oct 10, 2026', status: 'Ready to invite', reward: '—' },
    { id: 'r-2', name: 'Emma Patel', email: 'emma@studio.test', invitedAt: 'Oct 8, 2026', status: 'Invitation sent', reward: '—' },
    { id: 'r-3', name: 'Liam Chen', email: 'liam@studio.test', invitedAt: 'Oct 6, 2026', status: 'Registration started', reward: '—' },
    { id: 'r-4', name: 'Sophie Park', email: 'sophie@studio.test', invitedAt: 'Oct 4, 2026', status: 'Successful', reward: '+100 MB permanent' },
    { id: 'r-5', name: 'Daniel Rivera', email: 'daniel@studio.test', invitedAt: 'Sep 28, 2026', status: 'Successful', reward: '+100 MB permanent' },
    { id: 'r-6', name: 'Aisha Khan', email: 'aisha@studio.test', invitedAt: 'Sep 21, 2026', status: 'Ready to invite', reward: '—' },
    { id: 'r-7', name: 'Mateo Torres', email: 'mateo@studio.test', invitedAt: 'Sep 14, 2026', status: 'Invitation sent', reward: '—' },
];

// Avatar background colors based on initials
const AVATAR_COLORS = [
    'bg-[#1940a5]',
    'bg-[#5b21b6]',
    'bg-[#065f46]',
    'bg-[#9a3412]',
    'bg-[#1e3a8a]',
    'bg-[#831843]',
    'bg-[#854d0e]',
    'bg-[#4c1d95]',
];

const getInitials = (name, email) => {
    if (name) {
        const parts = name.trim().split(/\s+/);
        if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
        return name.slice(0, 2).toUpperCase();
    }
    return (email || 'U').slice(0, 2).toUpperCase();
};

const getAvatarBg = (str = '') => {
    let hash = 0;
    for (let i = 0; i < str.length; i++) hash = str.charCodeAt(i) + ((hash << 5) - hash);
    return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
};

const ReferralsTab = () => {
    const navigate = useNavigate();
    const [activeTab, setActiveTab] = useState('contacts'); // 'contacts' | 'referrals'
    
    // API Data
    const { data: myStatsResponse } = useGetMyReferralStatsQuery();
    const statsData = myStatsResponse?.data || {};
    const refStats = statsData.stats || {};
    const referralCode = statsData.code || '';

    const { data: settingsData } = useSettingsApiQuery();

    // Modals
    const [isImportModalOpen, setIsImportModalOpen] = useState(false);
    const [isAddContactModalOpen, setIsAddContactModalOpen] = useState(false);
    const [isInviteModalOpen, setIsInviteModalOpen] = useState(false);
    const [targetImportTab, setTargetImportTab] = useState('contacts');
    const [detailsModalItem, setDetailsModalItem] = useState(null);
    const [editingContact, setEditingContact] = useState(null);
    const [openActionDropdownId, setOpenActionDropdownId] = useState(null);

    // Toast notification
    const [toastMessage, setToastMessage] = useState('');
    const showToast = (msg) => {
        setToastMessage(msg);
        setTimeout(() => setToastMessage(''), 3000);
    };

    // Close action dropdown on outside click
    useEffect(() => {
        const handleClickOutside = () => setOpenActionDropdownId(null);
        window.addEventListener('click', handleClickOutside);
        return () => window.removeEventListener('click', handleClickOutside);
    }, []);

    // Search query & debouncing
    const [searchQuery, setSearchQuery] = useState('');
    const [debouncedSearch, setDebouncedSearch] = useState('');
    useEffect(() => {
        const timer = setTimeout(() => {
            setDebouncedSearch(searchQuery);
        }, 300);
        return () => clearTimeout(timer);
    }, [searchQuery]);

    // Group filter: 'All' | tag slug (e.g. CLIENT) | 'Favorites'
    const [contactFilter, setContactFilter] = useState('All');
    const [isCreateTagModalOpen, setIsCreateTagModalOpen] = useState(false);
    const [newTagName, setNewTagName] = useState('');
    const [createTagError, setCreateTagError] = useState('');
    const [referralStatusFilter, setReferralStatusFilter] = useState('All statuses');

    // Referrals Invites API Data
    const referralStatusQueryParam = referralStatusFilter === 'All statuses'
        ? 'all'
        : referralStatusFilter.toUpperCase().replace(/\s+/g, '_');

    const { 
        data: invitesResponse, 
        isLoading: isInvitesLoading, 
        isFetching: isInvitesFetching 
    } = useGetReferralInvitesQuery({
        status: referralStatusQueryParam,
        search: debouncedSearch.trim() || undefined,
        page: 1,
        limit: 100,
    });

    const referralInvites = useMemo(() => {
        return invitesResponse?.data || [];
    }, [invitesResponse]);

    const [sendReferralInvite, { isLoading: isSendingInvite }] = useSendReferralInviteMutation();

    const contactGroupQuery = useMemo(() => {
        if (contactFilter === 'All') return 'all';
        if (contactFilter === 'Favorites') return 'favorites';
        return contactFilter;
    }, [contactFilter]);

    // Contacts API Data
    const { 
        data: contactsResponse, 
        isLoading: isContactsLoading, 
        isFetching: isContactsFetching 
    } = useGetContactsQuery({
        group: contactGroupQuery,
        search: debouncedSearch.trim() || undefined,
        page: 1,
        limit: 100,
    });

    useGetContactTagsQuery();

    const contacts = useMemo(() => {
        return contactsResponse?.data || [];
    }, [contactsResponse]);

    const counts = useMemo(() => {
        return contactsResponse?.counts || {};
    }, [contactsResponse]);

    const contactTags = useMemo(() => {
        const fromApi = contactsResponse?.tags || counts?.tags;
        if (Array.isArray(fromApi) && fromApi.length > 0) return fromApi;
        return [{ id: 'client', name: 'Client', slug: 'CLIENT', count: 0, isDefault: true }];
    }, [contactsResponse, counts]);

    const tagLabelBySlug = useMemo(() => {
        const map = new Map();
        contactTags.forEach((t) => map.set(String(t.slug || '').toUpperCase(), t.name));
        return map;
    }, [contactTags]);

    const formatContactGroupLabel = (group) => {
        const slug = String(group || 'CLIENT').toUpperCase();
        return tagLabelBySlug.get(slug) || slug.replace(/_/g, ' ');
    };

    const [createContactTag, { isLoading: isCreatingTag }] = useCreateContactTagMutation();

    // Contact Mutations
    const [addContact, { isLoading: isAddingContact }] = useAddContactMutation();
    const [updateContact, { isLoading: isUpdatingContact }] = useUpdateContactMutation();
    const [deleteContact, { isLoading: isDeletingContact }] = useDeleteContactMutation();
    const [batchDeleteContacts, { isLoading: isBatchDeleting }] = useBatchDeleteContactsMutation();

    // Selection sets (using MongoDB _id or fallback id)
    const [selectedContactIds, setSelectedContactIds] = useState(new Set());
    const [selectedReferralIds, setSelectedReferralIds] = useState(new Set());

    // Referral stats resolution
    const referral = settingsData?.referral || settingsData?.settings?.referral || statsData;
    const isReferralBonusActive = Boolean(referral?.isReferralBonusActive);
    const referralBonusExpiresAt = referral?.referralBonusExpiresAt;
    const daysLeft = referralBonusExpiresAt
        ? Math.max(0, Math.ceil((new Date(referralBonusExpiresAt) - new Date()) / (1000 * 60 * 60 * 24)))
        : null;

    const permanentReferralBytes = refStats?.permanentStorageEarnedBytes ?? 0;
    const totalInvitationsSent = refStats?.invitationsSent ?? 0;
    const successfulSignups = refStats?.successfulSignups ?? 0;

    // Normalized shareable link
    const shareableLink = referralCode 
        ? `${window.location.origin}/register?ref=${referralCode}` 
        : `${window.location.origin}/register`;

    const filteredContacts = contacts;
    const filteredReferrals = referralInvites;

    // Toggle contact selection
    const toggleSelectContact = (id) => {
        setSelectedContactIds((prev) => {
            const next = new Set(prev);
            if (next.has(id)) next.delete(id);
            else next.add(id);
            return next;
        });
    };

    const toggleSelectAllContacts = () => {
        if (selectedContactIds.size === filteredContacts.length) {
            setSelectedContactIds(new Set());
        } else {
            setSelectedContactIds(new Set(filteredContacts.map(c => c._id || c.id)));
        }
    };

    // Toggle referral selection
    const toggleSelectReferral = (id) => {
        setSelectedReferralIds((prev) => {
            const next = new Set(prev);
            if (next.has(id)) next.delete(id);
            else next.add(id);
            return next;
        });
    };

    const toggleSelectAllReferrals = () => {
        if (selectedReferralIds.size === filteredReferrals.length) {
            setSelectedReferralIds(new Set());
        } else {
            setSelectedReferralIds(new Set(filteredReferrals.map(r => r._id || r.id)));
        }
    };

    const [isSendingInvites, setIsSendingInvites] = useState(false);

    // Format contact activity date
    const formatActivityDate = (contact) => {
        const val = contact.lastActivity || contact.createdAt;
        if (!val) return 'Today';
        try {
            const d = new Date(val);
            if (isNaN(d.getTime())) return val;
            const now = new Date();
            const diffDays = Math.floor((now - d) / (1000 * 60 * 60 * 24));
            if (diffDays === 0) return 'Today';
            if (diffDays === 1) return 'Yesterday';
            return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
        } catch {
            return 'Today';
        }
    };

    // Format referral invite date
    const formatInviteDate = (item) => {
        const val = item.invitedAt || item.createdAt;
        if (!val) return '—';
        try {
            const d = new Date(val);
            if (isNaN(d.getTime())) return val;
            const now = new Date();
            const diffDays = Math.floor((now - d) / (1000 * 60 * 60 * 24));
            if (diffDays === 0) return 'Today';
            if (diffDays === 1) return 'Yesterday';
            return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
        } catch {
            return '—';
        }
    };

    // Actions - Send referral invitations to selected contacts
    const handleSendReferrals = async () => {
        const selectedList = contacts.filter(c => selectedContactIds.has(c._id || c.id));
        if (selectedList.length === 0) return;

        setIsSendingInvites(true);
        let sentCount = 0;
        try {
            for (const item of selectedList) {
                try {
                    await sendReferralInvite({ 
                        email: item.email, 
                        name: item.name, 
                        contactId: item._id || item.id 
                    }).unwrap();
                    sentCount++;
                } catch (e) {}
            }

            showToast(`Referral invitations sent to ${sentCount} contact${sentCount !== 1 ? 's' : ''}!`);
            setSelectedContactIds(new Set());
        } catch (err) {
            showToast('Failed to send referral invitations. Please try again.');
        } finally {
            setIsSendingInvites(false);
        }
    };

    const handleSendReferralsFromReferralTab = async () => {
        const selectedList = referralInvites.filter(r => selectedReferralIds.has(r._id || r.id));
        if (selectedList.length === 0) return;

        setIsSendingInvites(true);
        let sentCount = 0;
        try {
            for (const item of selectedList) {
                try {
                    await sendReferralInvite({ 
                        email: item.email, 
                        name: item.name,
                        contactId: item.contactId || item._id || item.id 
                    }).unwrap();
                    sentCount++;
                } catch (e) {}
            }

            showToast(`Referral invitations sent to ${sentCount} recipient${sentCount !== 1 ? 's' : ''}!`);
            setSelectedReferralIds(new Set());
        } catch (err) {
            showToast('Failed to send referral invitations.');
        } finally {
            setIsSendingInvites(false);
        }
    };

    const handleSendSingleInvite = async (refItem) => {
        try {
            await sendReferralInvite({
                email: refItem.email,
                name: refItem.name,
                contactId: refItem.contactId || refItem._id || refItem.id,
            }).unwrap();
            showToast(`Invitation sent to ${refItem.email}!`);
        } catch (err) {
            showToast(err?.data?.msg || `Failed to send invite to ${refItem.email}`);
        }
    };

    // Import contacts handler (creates records via addContact mutation or sends referral invites)
    const handleImportContacts = async (importedList) => {
        if (targetImportTab === 'referrals') {
            let addedCount = 0;
            for (const item of importedList) {
                try {
                    await addContact({
                        name: item.name,
                        email: item.email,
                        group: (item.group || 'CLIENT').toUpperCase(),
                    }).unwrap();
                    addedCount++;
                } catch {
                    // continue on next contact
                }
            }
            showToast(`Imported ${addedCount} contact${addedCount !== 1 ? 's' : ''} for referrals!`);
        } else {
            let addedCount = 0;
            for (const item of importedList) {
                try {
                    await addContact({
                        name: item.name,
                        email: item.email,
                        group: (item.group || 'CLIENT').toUpperCase(),
                    }).unwrap();
                    addedCount++;
                } catch (err) {
                    // continue on next contact
                }
            }
            showToast(`Successfully imported ${addedCount} contact${addedCount !== 1 ? 's' : ''}!`);
        }
    };

    // Add / Edit contact handler
    const handleSaveContact = async (contactData) => {
        if (contactData.id) {
            await updateContact(contactData).unwrap();
            showToast(`Contact "${contactData.name}" updated successfully.`);
        } else {
            await addContact(contactData).unwrap();
            showToast(`Contact "${contactData.name}" added successfully.`);
        }
        setEditingContact(null);
    };

    // Single contact delete handler
    const handleDeleteSingleContact = async (contact) => {
        const id = contact._id || contact.id;
        try {
            await deleteContact(id).unwrap();
            showToast(`Contact "${contact.name}" removed.`);
            setSelectedContactIds(prev => {
                const next = new Set(prev);
                next.delete(id);
                return next;
            });
        } catch (err) {
            showToast(err?.data?.msg || 'Failed to delete contact.');
        }
    };

    // Batch delete handler
    const handleBatchDeleteContacts = async () => {
        const ids = Array.from(selectedContactIds);
        if (!ids.length) return;
        try {
            await batchDeleteContacts(ids).unwrap();
            showToast(`${ids.length} contact${ids.length > 1 ? 's' : ''} deleted.`);
            setSelectedContactIds(new Set());
        } catch (err) {
            showToast(err?.data?.msg || 'Failed to delete contacts.');
        }
    };

    // Favorite toggle handler
    const handleToggleFavorite = async (contact) => {
        const id = contact._id || contact.id;
        try {
            await updateContact({
                id,
                isFavorite: !contact.isFavorite
            }).unwrap();
            showToast(contact.isFavorite ? 'Removed from favorites' : 'Marked as favorite');
        } catch (err) {
            showToast('Failed to update favorite status');
        }
    };

    const handleCreateTag = async (e) => {
        e?.preventDefault?.();
        setCreateTagError('');
        const name = newTagName.trim();
        if (!name) {
            setCreateTagError('Enter a tag name');
            return;
        }
        try {
            await createContactTag({ name }).unwrap();
            setNewTagName('');
            setIsCreateTagModalOpen(false);
            showToast('Tag created');
        } catch (err) {
            setCreateTagError(err?.data?.msg || 'Could not create tag');
        }
    };

    // Change group handler
    const handleChangeGroup = async (contact, newGroup) => {
        const id = contact._id || contact.id;
        try {
            await updateContact({
                id,
                group: newGroup
            }).unwrap();
            showToast(`Group changed to ${newGroup}`);
        } catch (err) {
            showToast('Failed to update group');
        }
    };

    const handleInviteReferral = async ({ email, name }) => {
        try {
            await sendReferralInvite({ email, name }).unwrap();
            showToast(`Invitation sent to ${email}!`);
        } catch (err) {
            showToast(err?.data?.msg || `Failed to send invite to ${email}`);
        }
    };

    return (
        <div className="w-full text-slate-100 font-sans -mt-2 sm:-mt-4">
            {/* Top Toast Banner */}
            <AnimatePresence>
                {toastMessage && (
                    <motion.div
                        initial={{ opacity: 0, y: -16 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -16 }}
                        className="fixed top-24 right-8 z-[100] px-5 py-3 rounded-2xl bg-blue-600 text-white font-semibold text-xs shadow-2xl flex items-center gap-2 border border-blue-400/30"
                    >
                        <CheckCircle2 className="w-4 h-4 text-emerald-300" />
                        <span>{toastMessage}</span>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Header: Title, Description, and Header Action Buttons */}
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
                <div>
                    <h1 className="text-3xl font-extrabold tracking-tight text-white mb-1.5">
                        {activeTab === 'contacts' ? 'Contacts' : 'Referrals'}
                    </h1>
                    <p className="text-sm font-medium text-gray-400">
                        {activeTab === 'contacts'
                            ? 'Manage contacts and send referral invites.'
                            : 'Invite new users and track successful signups.'}
                    </p>
                </div>

                <div className="flex items-center gap-3 self-stretch sm:self-auto">
                    <button
                        onClick={() => {
                            setTargetImportTab(activeTab);
                            setIsImportModalOpen(true);
                        }}
                        className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-2xl bg-[#1c1f26] hover:bg-[#252932] border border-white/10 text-white text-xs font-bold transition-all cursor-pointer shadow-sm"
                    >
                        <Download className="w-3.5 h-3.5 text-gray-400 rotate-180" />
                        <span>Import contacts</span>
                    </button>

                    {activeTab === 'contacts' ? (
                        <button
                            onClick={() => setIsAddContactModalOpen(true)}
                            className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-2xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold transition-all cursor-pointer shadow-lg shadow-blue-600/30"
                        >
                            <UserPlus className="w-3.5 h-3.5" />
                            <span>Add contact</span>
                        </button>
                    ) : (
                        <button
                            onClick={() => setIsInviteModalOpen(true)}
                            className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-2xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold transition-all cursor-pointer shadow-lg shadow-blue-600/30"
                        >
                            <Send className="w-3.5 h-3.5" />
                            <span>Invite referral</span>
                        </button>
                    )}
                </div>
            </div>

            {/* Sub Tabs: Contacts vs Referrals */}
            <div className="flex items-center gap-6 border-b border-white/10 mb-6">
                <button
                    onClick={() => {
                        setActiveTab('contacts');
                        setSearchQuery('');
                    }}
                    className={`flex items-center gap-2 pb-3.5 text-sm font-bold transition-colors cursor-pointer relative ${
                        activeTab === 'contacts'
                            ? 'text-blue-400'
                            : 'text-gray-400 hover:text-gray-200'
                    }`}
                >
                    <Users className="w-4 h-4" />
                    <span>Contacts</span>
                    {activeTab === 'contacts' && (
                        <motion.div
                            layoutId="tabUnderline"
                            className="absolute bottom-0 left-0 right-0 h-[2px] bg-blue-500 rounded-full"
                        />
                    )}
                </button>

                <button
                    onClick={() => {
                        setActiveTab('referrals');
                        setSearchQuery('');
                    }}
                    className={`flex items-center gap-2 pb-3.5 text-sm font-bold transition-colors cursor-pointer relative ${
                        activeTab === 'referrals'
                            ? 'text-blue-400'
                            : 'text-gray-400 hover:text-gray-200'
                    }`}
                >
                    <Gift className="w-4 h-4" />
                    <span>Referrals</span>
                    {activeTab === 'referrals' && (
                        <motion.div
                            layoutId="tabUnderline"
                            className="absolute bottom-0 left-0 right-0 h-[2px] bg-blue-500 rounded-full"
                        />
                    )}
                </button>
            </div>

            {/* VIEW 1: CONTACTS */}
            {activeTab === 'contacts' && (
                <div>
                    {/* Filter & Search Bar */}
                    <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3 mb-5">
                        {/* Search Input */}
                        <div className="relative flex-1 max-w-md">
                            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
                            <input
                                type="text"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                placeholder="Search name, email, or group"
                                className="w-full pl-10 pr-4 py-2 bg-[#12141a] border border-white/10 focus:border-blue-500/60 rounded-full text-xs text-white placeholder-gray-500 outline-none transition-colors"
                            />
                        </div>

                        {/* Category Filter Pills with counts */}
                        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5">
                            <button
                                type="button"
                                onClick={() => setContactFilter('All')}
                                className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer whitespace-nowrap flex items-center gap-2 ${
                                    contactFilter === 'All'
                                        ? 'bg-blue-600 text-white shadow-md shadow-blue-600/30'
                                        : 'bg-[#14161d] text-gray-400 hover:text-white hover:bg-[#1a1d26] border border-white/5'
                                }`}
                            >
                                <span>All</span>
                                <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-extrabold ${
                                    contactFilter === 'All' ? 'bg-white/20 text-white' : 'bg-white/5 text-gray-400'
                                }`}>
                                    {counts?.all ?? 0}
                                </span>
                            </button>
                            {contactTags.map((tag) => {
                                const isActive = contactFilter === tag.slug;
                                return (
                                    <button
                                        key={tag.id || tag.slug}
                                        type="button"
                                        onClick={() => setContactFilter(tag.slug)}
                                        className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer whitespace-nowrap flex items-center gap-2 ${
                                            isActive
                                                ? 'bg-blue-600 text-white shadow-md shadow-blue-600/30'
                                                : 'bg-[#14161d] text-gray-400 hover:text-white hover:bg-[#1a1d26] border border-white/5'
                                        }`}
                                    >
                                        <span>{tag.name}</span>
                                        <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-extrabold ${
                                            isActive ? 'bg-white/20 text-white' : 'bg-white/5 text-gray-400'
                                        }`}>
                                            {tag.count ?? 0}
                                        </span>
                                    </button>
                                );
                            })}
                            <button
                                type="button"
                                onClick={() => setContactFilter('Favorites')}
                                className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer whitespace-nowrap flex items-center gap-2 ${
                                    contactFilter === 'Favorites'
                                        ? 'bg-blue-600 text-white shadow-md shadow-blue-600/30'
                                        : 'bg-[#14161d] text-gray-400 hover:text-white hover:bg-[#1a1d26] border border-white/5'
                                }`}
                            >
                                <span>Favorites</span>
                                <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-extrabold ${
                                    contactFilter === 'Favorites' ? 'bg-white/20 text-white' : 'bg-white/5 text-gray-400'
                                }`}>
                                    {counts?.favorites ?? 0}
                                </span>
                            </button>
                            <button
                                type="button"
                                onClick={() => {
                                    setCreateTagError('');
                                    setNewTagName('');
                                    setIsCreateTagModalOpen(true);
                                }}
                                className="px-3 py-1.5 rounded-full text-xs font-bold border border-dashed border-white/15 text-gray-400 hover:text-white hover:border-blue-500/50 hover:bg-blue-600/10 flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                                title="Create a new tag"
                            >
                                <Plus className="w-3.5 h-3.5" />
                                New tag
                            </button>
                        </div>
                    </div>

                    {/* Table View */}
                    <div className="border border-white/10 rounded-2xl overflow-hidden bg-[#0c0d12]">
                        <div className="overflow-x-auto">
                            <table className="w-full text-left border-collapse">
                                <thead>
                                    <tr className="border-b border-white/10 text-[11px] font-bold text-gray-400 select-none">
                                        <th className="py-3.5 pl-5 pr-2 w-10">
                                            <input
                                                type="checkbox"
                                                checked={filteredContacts.length > 0 && selectedContactIds.size === filteredContacts.length}
                                                onChange={toggleSelectAllContacts}
                                                className="w-4 h-4 rounded border-gray-600 text-blue-600 focus:ring-0 focus:ring-offset-0 bg-[#171922] cursor-pointer"
                                            />
                                        </th>
                                        <th className="py-3.5 px-3">Contact</th>
                                        <th className="py-3.5 px-3">Group</th>
                                        <th className="py-3.5 px-3">Last activity</th>
                                        <th className="py-3.5 pr-5 text-right w-12"></th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-white/5 text-xs">
                                    {isContactsLoading ? (
                                        <tr>
                                            <td colSpan="5" className="py-12 text-center text-gray-400 font-medium">
                                                <div className="flex items-center justify-center gap-2 text-xs">
                                                    <Loader2 className="w-4 h-4 animate-spin text-blue-500" />
                                                    <span>Loading contacts...</span>
                                                </div>
                                            </td>
                                        </tr>
                                    ) : filteredContacts.length === 0 ? (
                                        <tr>
                                            <td colSpan="5" className="py-12 text-center text-gray-500 font-medium">
                                                No contacts found. Click "Add contact" or "Import contacts" to get started.
                                            </td>
                                        </tr>
                                    ) : (
                                        filteredContacts.map((contact) => {
                                            const contactId = contact._id || contact.id;
                                            const isSelected = selectedContactIds.has(contactId);
                                            const isActionOpen = openActionDropdownId === contactId;

                                            return (
                                                <tr
                                                    key={contactId}
                                                    onClick={() => toggleSelectContact(contactId)}
                                                    className={`hover:bg-white/[0.02] transition-colors cursor-pointer ${
                                                        isSelected ? 'bg-blue-600/[0.04]' : ''
                                                    }`}
                                                >
                                                    <td className="py-3 pl-5 pr-2" onClick={(e) => e.stopPropagation()}>
                                                        <input
                                                            type="checkbox"
                                                            checked={isSelected}
                                                            onChange={() => toggleSelectContact(contactId)}
                                                            className="w-4 h-4 rounded border-gray-600 text-blue-600 focus:ring-0 focus:ring-offset-0 bg-[#171922] cursor-pointer"
                                                        />
                                                    </td>
                                                    <td className="py-3 px-3">
                                                        <div className="flex items-center gap-3">
                                                            <div className={`w-8 h-8 rounded-full ${getAvatarBg(contact.name || contact.email)} flex items-center justify-center text-white font-extrabold text-[11px] shrink-0`}>
                                                                {getInitials(contact.name, contact.email)}
                                                            </div>
                                                            <div className="min-w-0 flex-1">
                                                                <div className="flex items-center gap-2">
                                                                    <p className="font-bold text-white text-[13px] leading-tight truncate">
                                                                        {contact.name}
                                                                    </p>
                                                                    <button
                                                                        type="button"
                                                                        onClick={(e) => {
                                                                            e.stopPropagation();
                                                                            handleToggleFavorite(contact);
                                                                        }}
                                                                        title={contact.isFavorite ? 'Remove from favorites' : 'Mark as favorite'}
                                                                        className="text-gray-500 hover:text-amber-400 transition-colors"
                                                                    >
                                                                        <Star className={`w-3.5 h-3.5 ${contact.isFavorite ? 'text-amber-400 fill-amber-400' : ''}`} />
                                                                    </button>
                                                                </div>
                                                                <p className="text-[11px] text-gray-400 font-normal truncate mt-0.5">
                                                                    {contact.email}
                                                                </p>
                                                            </div>
                                                        </div>
                                                    </td>
                                                    <td className="py-3 px-3">
                                                        <span className={`inline-block px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider ${getGroupBadgeStyle(contact.group)}`}>
                                                            {formatContactGroupLabel(contact.group)}
                                                        </span>
                                                    </td>
                                                    <td className="py-3 px-3 text-gray-300 font-medium">
                                                        {formatActivityDate(contact)}
                                                    </td>
                                                    <td className="py-3 pr-5 text-right relative" onClick={(e) => e.stopPropagation()}>
                                                        <button
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                setOpenActionDropdownId(isActionOpen ? null : contactId);
                                                            }}
                                                            className="p-1 rounded-lg hover:bg-white/10 text-gray-400 hover:text-white transition-colors cursor-pointer"
                                                            title="Actions"
                                                        >
                                                            <MoreVertical className="w-4 h-4" />
                                                        </button>

                                                        {/* Action Dropdown Menu */}
                                                        {isActionOpen && (
                                                            <div className="absolute right-5 top-10 w-44 bg-[#161820] border border-white/10 rounded-xl shadow-2xl py-1.5 z-30 text-left">
                                                                <button
                                                                    onClick={() => {
                                                                        setOpenActionDropdownId(null);
                                                                        setEditingContact(contact);
                                                                        setIsAddContactModalOpen(true);
                                                                    }}
                                                                    className="w-full px-3 py-2 text-xs font-semibold text-gray-300 hover:text-white hover:bg-white/5 flex items-center gap-2 cursor-pointer transition-colors"
                                                                >
                                                                    <Edit2 className="w-3.5 h-3.5 text-blue-400" />
                                                                    <span>Edit contact</span>
                                                                </button>
                                                                <button
                                                                    onClick={() => {
                                                                        setOpenActionDropdownId(null);
                                                                        handleToggleFavorite(contact);
                                                                    }}
                                                                    className="w-full px-3 py-2 text-xs font-semibold text-gray-300 hover:text-white hover:bg-white/5 flex items-center gap-2 cursor-pointer transition-colors"
                                                                >
                                                                    <Star className="w-3.5 h-3.5 text-amber-400" />
                                                                    <span>{contact.isFavorite ? 'Unmark favorite' : 'Mark as favorite'}</span>
                                                                </button>

                                                                <div className="border-t border-white/5 my-1" />
                                                                <div className="px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-gray-500">
                                                                    Change Group
                                                                </div>
                                                                {contactTags.map((tag) => (
                                                                    <button
                                                                        key={tag.slug}
                                                                        onClick={() => {
                                                                            setOpenActionDropdownId(null);
                                                                            handleChangeGroup(contact, tag.slug);
                                                                        }}
                                                                        className={`w-full px-3 py-1.5 text-[11px] font-medium text-left hover:bg-white/5 cursor-pointer transition-colors ${
                                                                            (contact.group || '').toUpperCase() === tag.slug ? 'text-blue-400 font-bold' : 'text-gray-300'
                                                                        }`}
                                                                    >
                                                                        {tag.name}
                                                                    </button>
                                                                ))}

                                                                <div className="border-t border-white/5 my-1" />
                                                                <button
                                                                    onClick={() => {
                                                                        setOpenActionDropdownId(null);
                                                                        handleDeleteSingleContact(contact);
                                                                    }}
                                                                    className="w-full px-3 py-2 text-xs font-semibold text-red-400 hover:bg-red-500/10 flex items-center gap-2 cursor-pointer transition-colors"
                                                                >
                                                                    <Trash2 className="w-3.5 h-3.5 text-red-400" />
                                                                    <span>Delete contact</span>
                                                                </button>
                                                            </div>
                                                        )}
                                                    </td>
                                                </tr>
                                            );
                                        })
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>

                    {/* Floating Bottom Selection Bar (exact reference styling with Batch Delete & Send Invites) */}
                    <AnimatePresence>
                        {selectedContactIds.size > 0 && (
                            <motion.div
                                initial={{ opacity: 0, y: 30 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: 30 }}
                                className="fixed bottom-6 left-1/2 -translate-x-1/2 w-[92%] max-w-4xl bg-[#15171e]/95 backdrop-blur-xl border border-white/15 rounded-2xl px-6 py-3.5 shadow-[0_20px_50px_rgba(0,0,0,0.8)] z-40 flex items-center justify-between"
                            >
                                <div className="flex items-center gap-4">
                                    <span className="text-sm font-bold text-white">
                                        {selectedContactIds.size} {selectedContactIds.size === 1 ? 'contact' : 'contacts'} selected
                                    </span>
                                    <span className="text-gray-600">|</span>
                                    <button
                                        onClick={() => setSelectedContactIds(new Set())}
                                        className="text-xs font-semibold text-blue-400 hover:text-blue-300 cursor-pointer"
                                    >
                                        Clear
                                    </button>
                                </div>

                                <div className="flex items-center gap-3">
                                    <button
                                        onClick={handleBatchDeleteContacts}
                                        disabled={isBatchDeleting}
                                        className="px-4 py-2.5 rounded-xl bg-red-600/20 hover:bg-red-600/30 border border-red-500/30 text-red-300 text-xs font-bold flex items-center gap-2 transition-all cursor-pointer disabled:opacity-50"
                                    >
                                        <Trash2 className="w-3.5 h-3.5" />
                                        <span>{isBatchDeleting ? 'Deleting...' : 'Delete selected'}</span>
                                    </button>

                                    <button
                                        onClick={handleSendReferrals}
                                        disabled={isSendingInvites}
                                        className="px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-xs font-bold flex items-center gap-2 shadow-lg shadow-blue-600/30 transition-all cursor-pointer"
                                    >
                                        <Send className="w-3.5 h-3.5" />
                                        <span>{isSendingInvites ? 'Sending invites...' : 'Send invites'}</span>
                                    </button>
                                </div>
                            </motion.div>
                        )}
                    </AnimatePresence>
                </div>
            )}

            {/* VIEW 2: REFERRALS */}
            {activeTab === 'referrals' && (
                <div>
                    {/* Top Stat Cards (Reference 3) */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-3">
                        {/* Invitations sent */}
                        <div className="bg-[#101217] border border-white/10 rounded-2xl p-5 flex items-center gap-4 shadow-sm">
                            <div className="w-12 h-12 rounded-2xl bg-blue-600/15 text-blue-400 flex items-center justify-center shrink-0">
                                <Send className="w-5 h-5" />
                            </div>
                            <div>
                                <p className="text-xs font-medium text-gray-400">Invitations sent</p>
                                <p className="text-2xl sm:text-3xl font-extrabold text-white mt-0.5">{totalInvitationsSent}</p>
                            </div>
                        </div>

                        {/* Successful signups */}
                        <div className="bg-[#101217] border border-white/10 rounded-2xl p-5 flex items-center gap-4 shadow-sm">
                            <div className="w-12 h-12 rounded-2xl bg-emerald-500/15 text-emerald-400 flex items-center justify-center shrink-0">
                                <Users className="w-5 h-5" />
                            </div>
                            <div>
                                <p className="text-xs font-medium text-gray-400">Successful signups</p>
                                <p className="text-2xl sm:text-3xl font-extrabold text-white mt-0.5">{successfulSignups}</p>
                            </div>
                        </div>

                        {/* Permanent storage earned */}
                        <div className="bg-[#101217] border border-white/10 rounded-2xl p-5 flex items-center gap-4 shadow-sm">
                            <div className="w-12 h-12 rounded-2xl bg-purple-500/15 text-purple-400 flex items-center justify-center shrink-0">
                                <HardDrive className="w-5 h-5" />
                            </div>
                            <div>
                                <p className="text-xs font-medium text-gray-400">Permanent storage earned</p>
                                <p className="text-2xl sm:text-3xl font-extrabold text-white mt-0.5">
                                    {formatBytesToMBorGB(permanentReferralBytes)}
                                </p>
                                <p className="text-[10px] text-gray-500 font-medium">of 15 GB maximum</p>
                            </div>
                        </div>
                    </div>

                    {/* Expiry Banner if Bonus Active */}
                    {isReferralBonusActive && daysLeft !== null && (
                        <div className="mb-4 bg-gradient-to-r from-amber-500/15 via-orange-500/10 to-amber-500/15 border border-amber-500/30 rounded-2xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                            <div className="flex items-center gap-3">
                                <Clock className="w-5 h-5 text-amber-400 shrink-0" />
                                <div>
                                    <p className="text-xs sm:text-sm font-bold text-white">
                                        Your 15 GB bonus expires in <span className="text-amber-400 font-black">{daysLeft} days</span>.
                                    </p>
                                    <p className="text-[11px] text-gray-400">
                                        Refer friends to keep up to 30 GB permanently (+100 MB permanent storage earned per invite).
                                    </p>
                                </div>
                            </div>
                            <div className="flex items-center gap-2">
                                <button
                                    onClick={() => {
                                        navigator.clipboard.writeText(shareableLink);
                                        showToast('Referral link copied to clipboard!');
                                    }}
                                    className="px-3.5 py-1.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 font-bold text-xs transition-colors flex items-center gap-1.5 cursor-pointer"
                                >
                                    <Copy className="w-3.5 h-3.5" />
                                    <span>Copy Referral Link</span>
                                </button>
                            </div>
                        </div>
                    )}

                    <p className="text-xs text-gray-400 mb-4 font-medium">
                        Earn 100 MB permanent storage for every successful signup.
                    </p>

                    {/* Filter & Search Bar */}
                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 mb-5">
                        <div className="relative flex-1 max-w-md">
                            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
                            <input
                                type="text"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                placeholder="Search name or email"
                                className="w-full pl-10 pr-4 py-2 bg-[#12141a] border border-white/10 focus:border-blue-500/60 rounded-full text-xs text-white placeholder-gray-500 outline-none transition-colors"
                            />
                        </div>

                        {/* Status Filter Dropdown */}
                        <div className="flex items-center gap-2">
                            <select
                                value={referralStatusFilter}
                                onChange={(e) => setReferralStatusFilter(e.target.value)}
                                className="px-4 py-2 rounded-2xl bg-[#14161d] border border-white/10 text-xs font-semibold text-gray-300 outline-none cursor-pointer"
                            >
                                <option value="All statuses">All statuses</option>
                                <option value="Ready to invite">Ready to invite</option>
                                <option value="Invitation sent">Invitation sent</option>
                                <option value="Registration started">Registration started</option>
                                <option value="Successful">Successful</option>
                            </select>
                        </div>
                    </div>

                    {/* Referrals Table (Reference 3) */}
                    <div className="border border-white/10 rounded-2xl overflow-hidden bg-[#0c0d12]">
                        <div className="overflow-x-auto">
                            <table className="w-full text-left border-collapse">
                                <thead>
                                    <tr className="border-b border-white/10 text-[11px] font-bold text-gray-400 select-none">
                                        <th className="py-3.5 pl-5 pr-2 w-10">
                                            <input
                                                type="checkbox"
                                                checked={filteredReferrals.length > 0 && selectedReferralIds.size === filteredReferrals.length}
                                                onChange={toggleSelectAllReferrals}
                                                className="w-4 h-4 rounded border-gray-600 text-blue-600 focus:ring-0 focus:ring-offset-0 bg-[#171922] cursor-pointer"
                                            />
                                        </th>
                                        <th className="py-3.5 px-3">Referral</th>
                                        <th className="py-3.5 px-3">Invited</th>
                                        <th className="py-3.5 px-3">Status</th>
                                        <th className="py-3.5 px-3">Reward</th>
                                        <th className="py-3.5 px-3 text-center">Action</th>
                                        <th className="py-3.5 pr-5 text-right w-10"></th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-white/5 text-xs">
                                    {isInvitesLoading ? (
                                        <tr>
                                            <td colSpan="7" className="py-12 text-center text-gray-400 font-medium">
                                                <div className="flex items-center justify-center gap-2 text-xs">
                                                    <Loader2 className="w-4 h-4 animate-spin text-blue-500" />
                                                    <span>Loading referral invites...</span>
                                                </div>
                                            </td>
                                        </tr>
                                    ) : filteredReferrals.length === 0 ? (
                                        <tr>
                                            <td colSpan="7" className="py-12 text-center text-gray-500 font-medium">
                                                No referral records match your search.
                                            </td>
                                        </tr>
                                    ) : (
                                        filteredReferrals.map((item) => {
                                            const itemId = item._id || item.id;
                                            const isSelected = selectedReferralIds.has(itemId);
                                            const isReadyToInvite = (item.status || '').toUpperCase().replace(/\s+/g, '_') === 'READY_TO_INVITE';
                                            const isSuccessful = (item.status || '').toUpperCase().replace(/\s+/g, '_') === 'SUCCESSFUL';

                                            return (
                                                <tr
                                                    key={itemId}
                                                    onClick={() => toggleSelectReferral(itemId)}
                                                    className={`hover:bg-white/[0.02] transition-colors cursor-pointer ${
                                                        isSelected ? 'bg-blue-600/[0.04]' : ''
                                                    }`}
                                                >
                                                    <td className="py-3 pl-5 pr-2" onClick={(e) => e.stopPropagation()}>
                                                        <input
                                                            type="checkbox"
                                                            checked={isSelected}
                                                            onChange={() => toggleSelectReferral(itemId)}
                                                            className="w-4 h-4 rounded border-gray-600 text-blue-600 focus:ring-0 focus:ring-offset-0 bg-[#171922] cursor-pointer"
                                                        />
                                                    </td>
                                                    <td className="py-3 px-3">
                                                        <div className="flex items-center gap-3">
                                                            <div className={`w-8 h-8 rounded-full ${getAvatarBg(item.name || item.email)} flex items-center justify-center text-white font-extrabold text-[11px] shrink-0`}>
                                                                {getInitials(item.name, item.email)}
                                                            </div>
                                                            <div className="min-w-0">
                                                                <p className="font-bold text-white text-[13px] leading-tight truncate">
                                                                    {item.name || 'Friend'}
                                                                </p>
                                                                <p className="text-[11px] text-gray-400 font-normal truncate mt-0.5">
                                                                    {item.email}
                                                                </p>
                                                            </div>
                                                        </div>
                                                    </td>
                                                    <td className="py-3 px-3 text-gray-300 font-medium">
                                                        {formatInviteDate(item)}
                                                    </td>
                                                    <td className="py-3 px-3">
                                                        <span className={`inline-block px-2.5 py-1 rounded-full text-[10px] font-black tracking-wider ${getStatusBadgeStyle(item.status)}`}>
                                                            {formatStatusText(item.status)}
                                                        </span>
                                                    </td>
                                                    <td className="py-3 px-3">
                                                        {isSuccessful ? (
                                                            <span className="font-bold text-emerald-400">+100 MB permanent</span>
                                                        ) : (
                                                            <span className="text-gray-400 font-medium">—</span>
                                                        )}
                                                    </td>
                                                    <td className="py-3 px-3 text-center" onClick={(e) => e.stopPropagation()}>
                                                        {isReadyToInvite ? (
                                                            <button
                                                                onClick={() => handleSendSingleInvite(item)}
                                                                disabled={isSendingInvite}
                                                                className="px-4 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white font-bold text-xs transition-colors shadow-sm cursor-pointer"
                                                            >
                                                                Send invite
                                                            </button>
                                                        ) : (
                                                            <button
                                                                onClick={() => setDetailsModalItem(item)}
                                                                className="text-xs font-semibold text-blue-400 hover:text-blue-300 cursor-pointer"
                                                            >
                                                                View details
                                                            </button>
                                                        )}
                                                    </td>
                                                    <td className="py-3 pr-5 text-right" onClick={(e) => e.stopPropagation()}>
                                                        <button
                                                            onClick={() => setDetailsModalItem(item)}
                                                            className="p-1 rounded-lg hover:bg-white/10 text-gray-400 hover:text-white transition-colors cursor-pointer"
                                                            title="Details"
                                                        >
                                                            <MoreVertical className="w-4 h-4" />
                                                        </button>
                                                    </td>
                                                </tr>
                                            );
                                        })
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>

                    {/* Floating Bottom Selection Bar for Referrals */}
                    <AnimatePresence>
                        {selectedReferralIds.size > 0 && (
                            <motion.div
                                initial={{ opacity: 0, y: 30 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: 30 }}
                                className="fixed bottom-6 left-1/2 -translate-x-1/2 w-[92%] max-w-4xl bg-[#15171e]/95 backdrop-blur-xl border border-white/15 rounded-2xl px-6 py-3.5 shadow-[0_20px_50px_rgba(0,0,0,0.8)] z-40 flex items-center justify-between"
                            >
                                <div className="flex items-center gap-4">
                                    <span className="text-sm font-bold text-white">
                                        {selectedReferralIds.size} {selectedReferralIds.size === 1 ? 'referral' : 'referrals'} selected
                                    </span>
                                    <span className="text-gray-600">|</span>
                                    <button
                                        onClick={() => setSelectedReferralIds(new Set())}
                                        className="text-xs font-semibold text-blue-400 hover:text-blue-300 cursor-pointer"
                                    >
                                        Clear
                                    </button>
                                </div>

                                <button
                                    onClick={handleSendReferralsFromReferralTab}
                                    disabled={isSendingInvites}
                                    className="px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-xs font-bold flex items-center gap-2 shadow-lg shadow-blue-600/30 transition-all cursor-pointer"
                                >
                                    <Send className="w-3.5 h-3.5" />
                                    <span>{isSendingInvites ? 'Sending invites...' : 'Send invites'}</span>
                                </button>
                            </motion.div>
                        )}
                    </AnimatePresence>
                </div>
            )}

            {/* Modals */}
            <ImportContactsModal
                isOpen={isImportModalOpen}
                onClose={() => setIsImportModalOpen(false)}
                onImport={handleImportContacts}
                target={targetImportTab}
            />

            <AddContactModal
                isOpen={isAddContactModalOpen}
                onClose={() => {
                    setIsAddContactModalOpen(false);
                    setEditingContact(null);
                }}
                onAdd={handleSaveContact}
                initialData={editingContact}
                isLoading={isAddingContact || isUpdatingContact}
                tags={contactTags}
            />

            <AnimatePresence>
                {isCreateTagModalOpen && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            onClick={() => setIsCreateTagModalOpen(false)}
                            className="fixed inset-0 bg-black/75 backdrop-blur-sm"
                        />
                        <motion.form
                            initial={{ opacity: 0, scale: 0.96, y: 8 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.96, y: 8 }}
                            onSubmit={handleCreateTag}
                            className="relative w-full max-w-sm bg-[#101217] border border-white/10 rounded-2xl p-6 shadow-2xl z-10"
                        >
                            <div className="flex items-center justify-between mb-4">
                                <h3 className="text-lg font-bold text-white">Create tag</h3>
                                <button type="button" onClick={() => setIsCreateTagModalOpen(false)} className="text-gray-400 hover:text-white">
                                    <X className="w-5 h-5" />
                                </button>
                            </div>
                            <p className="text-xs text-gray-500 mb-4">
                                Tags organize contacts (e.g. Team, Vendor). You start with Client only.
                            </p>
                            {createTagError && (
                                <p className="text-xs text-red-400 mb-3">{createTagError}</p>
                            )}
                            <label className="block text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-2">
                                Tag name
                            </label>
                            <div className="relative mb-5">
                                <Tag className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
                                <input
                                    type="text"
                                    value={newTagName}
                                    onChange={(e) => setNewTagName(e.target.value)}
                                    placeholder="e.g. Team"
                                    maxLength={40}
                                    className="w-full pl-10 pr-4 py-2.5 bg-[#181a20] border border-white/10 focus:border-blue-500 rounded-xl text-sm text-white placeholder-gray-500 outline-none"
                                />
                            </div>
                            <div className="flex justify-end gap-2">
                                <button
                                    type="button"
                                    onClick={() => setIsCreateTagModalOpen(false)}
                                    className="px-4 py-2 text-xs font-semibold text-gray-400 hover:text-white"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={isCreatingTag}
                                    className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold disabled:opacity-60 flex items-center gap-2"
                                >
                                    {isCreatingTag && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                                    Create tag
                                </button>
                            </div>
                        </motion.form>
                    </div>
                )}
            </AnimatePresence>

            <InviteReferralModal
                isOpen={isInviteModalOpen}
                onClose={() => setIsInviteModalOpen(false)}
                onInvite={handleInviteReferral}
                referralLink={shareableLink}
                isInviting={isSendingInvite}
            />

            {/* View Details Modal for Referrals */}
            <AnimatePresence>
                {detailsModalItem && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            onClick={() => setDetailsModalItem(null)}
                            className="fixed inset-0 bg-black/75 backdrop-blur-sm"
                        />
                        <motion.div
                            initial={{ opacity: 0, scale: 0.96 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.96 }}
                            className="relative w-full max-w-[420px] bg-[#101217] text-white border border-white/10 rounded-[28px] p-6 shadow-2xl z-10"
                        >
                            <div className="flex items-center justify-between mb-4">
                                <h3 className="text-lg font-bold text-white">Referral Details</h3>
                                <button onClick={() => setDetailsModalItem(null)} className="p-1 rounded-full hover:bg-white/10 text-gray-400">
                                    <X className="w-4 h-4" />
                                </button>
                            </div>
                            <div className="space-y-3 text-xs mb-6 bg-[#181a20] p-4 rounded-2xl border border-white/5">
                                <div className="flex justify-between">
                                    <span className="text-gray-400 font-medium">Name:</span>
                                    <span className="font-bold text-white">{detailsModalItem.name}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-gray-400 font-medium">Email:</span>
                                    <span className="font-bold text-white">{detailsModalItem.email}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-gray-400 font-medium">Date Invited:</span>
                                    <span className="font-bold text-white">{detailsModalItem.invitedAt}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-gray-400 font-medium">Status:</span>
                                    <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${getStatusBadgeStyle(detailsModalItem.status)}`}>
                                        {detailsModalItem.status}
                                    </span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-gray-400 font-medium">Reward:</span>
                                    <span className="font-bold text-emerald-400">{detailsModalItem.reward}</span>
                                </div>
                            </div>
                            <button
                                onClick={() => setDetailsModalItem(null)}
                                className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs"
                            >
                                Close
                            </button>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>
        </div>
    );
};

export default ReferralsTab;
