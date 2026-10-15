import React, { useState } from 'react';
// eslint-disable-next-line no-unused-vars
import { motion, AnimatePresence } from 'framer-motion';
import { 
    Users, 
    UserPlus, 
    Mail, 
    Shield, 
    MoreHorizontal, 
    X, 
    Check, 
    Clock, 
    Search,
    ShieldCheck,
    UserCheck,
    Trash2
} from 'lucide-react';

const SubUsersTab = () => {
    const [showInviteModal, setShowInviteModal] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');

    // Mock data for "wow" effect
    const [members] = useState([
        { id: 1, name: 'Zeeshan Ahmad', email: 'zeeshan@example.com', role: 'Owner', status: 'active', avatar: 'ZA' },
        { id: 2, name: 'Sarah Connor', email: 'sarah.c@tech.com', role: 'Admin', status: 'active', avatar: 'SC' },
        { id: 3, name: 'Mike Ross', email: 'mike@firm.com', role: 'Viewer', status: 'pending', avatar: 'MR' },
    ]);

    const activeMembers = members.filter(m => 
        m.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
        m.email.toLowerCase().includes(searchQuery.toLowerCase())
    );

    return (
        <div className="w-full flex flex-col h-full overflow-hidden">
            {/* Header Area */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
                <div>
                    <h1 className="text-2xl font-black text-white tracking-tight flex items-center gap-3">
                        <Users className="w-8 h-8 text-blue-500" />
                        Team Management
                    </h1>
                    <p className="text-zinc-500 text-sm font-medium mt-1">Manage your team members and their access levels.</p>
                </div>
                
                <button 
                    onClick={() => setShowInviteModal(true)}
                    className="bg-[var(--sbc-primary-600)] hover:bg-[var(--sbc-primary-700)] text-white px-6 py-3 rounded-2xl font-bold text-sm transition-all flex items-center justify-center gap-2 shadow-lg shadow-blue-600/20 active:scale-95 border-t border-white/10"
                >
                    <UserPlus className="w-4 h-4" />
                    Invite Member
                </button>
            </div>

            {/* Dashboard Stats / Search Area */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
                <div className="bg-[#141520] border border-white/5 rounded-2xl p-5 flex items-center gap-4">
                    <div className="w-12 h-12 bg-blue-500/10 rounded-xl flex items-center justify-center">
                        <UserCheck className="w-6 h-6 text-blue-500" />
                    </div>
                    <div>
                        <p className="text-[11px] font-black text-zinc-500 uppercase tracking-widest">Active Members</p>
                        <p className="text-xl font-black text-white">12/20</p>
                    </div>
                </div>
                <div className="bg-[#141520] border border-white/5 rounded-2xl p-5 flex items-center gap-4">
                    <div className="w-12 h-12 bg-amber-500/10 rounded-xl flex items-center justify-center">
                        <Clock className="w-6 h-6 text-amber-500" />
                    </div>
                    <div>
                        <p className="text-[11px] font-black text-zinc-500 uppercase tracking-widest">Pending Invites</p>
                        <p className="text-xl font-black text-white">4</p>
                    </div>
                </div>
                <div className="relative flex items-center">
                    <Search className="absolute left-5 w-5 h-5 text-zinc-600" />
                    <input 
                        type="text" 
                        placeholder="Search members..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="w-full h-full bg-[#141520] border border-white/5 rounded-2xl pl-14 pr-6 text-sm text-white placeholder:text-zinc-600 focus:outline-none focus:border-blue-500/50 transition-colors py-5"
                    />
                </div>
            </div>

            {/* Members List Table */}
            <div className="bg-[#0a0b10] border border-white/5 rounded-3xl overflow-hidden shadow-2xl relative">
                <div className="absolute inset-0 bg-[var(--sbc-primary-600)]/5 blur-[100px] pointer-events-none" />
                <div className="overflow-x-auto relative z-10">
                    <table className="w-full text-left border-collapse">
                        <thead>
                            <tr className="bg-white/5 border-b border-white/5">
                                <th className="px-8 py-5 text-[11px] font-black text-zinc-500 uppercase tracking-widest">Member</th>
                                <th className="px-8 py-5 text-[11px] font-black text-zinc-500 uppercase tracking-widest">Role</th>
                                <th className="px-8 py-5 text-[11px] font-black text-zinc-500 uppercase tracking-widest">Status</th>
                                <th className="px-8 py-5 text-[11px] font-black text-zinc-500 uppercase tracking-widest text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-white/5">
                            {activeMembers.map((member) => (
                                <motion.tr 
                                    layout
                                    initial={{ opacity: 0 }}
                                    animate={{ opacity: 1 }}
                                    key={member.id} 
                                    className="hover:bg-white/[0.02] transition-colors group"
                                >
                                    <td className="px-8 py-5">
                                        <div className="flex items-center gap-4">
                                            <div className="w-10 h-10 bg-gradient-to-br from-[#2e3d8e] to-indigo-600 rounded-xl flex items-center justify-center text-white font-black text-xs shadow-lg">
                                                {member.avatar}
                                            </div>
                                            <div className="flex flex-col">
                                                <span className="text-sm font-bold text-white leading-tight">{member.name}</span>
                                                <span className="text-[12px] text-zinc-500">{member.email}</span>
                                            </div>
                                        </div>
                                    </td>
                                    <td className="px-8 py-5">
                                        <div className="flex items-center gap-2">
                                            {member.role === 'Owner' || member.role === 'Admin' ? (
                                                <ShieldCheck className="w-4 h-4 text-blue-500" />
                                            ) : (
                                                <Shield className="w-4 h-4 text-zinc-600" />
                                            )}
                                            <span className="text-sm font-semibold text-zinc-300">{member.role}</span>
                                        </div>
                                    </td>
                                    <td className="px-8 py-5">
                                        <div className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-[11px] font-black uppercase tracking-tight ${
                                            member.status === 'active' 
                                            ? 'bg-green-500/10 text-green-500 border border-green-500/20' 
                                            : 'bg-amber-500/10 text-amber-500 border border-amber-500/20'
                                        }`}>
                                            <div className={`w-1.5 h-1.5 rounded-full ${member.status === 'active' ? 'bg-green-500 animate-pulse' : 'bg-amber-500'}`} />
                                            {member.status}
                                        </div>
                                    </td>
                                    <td className="px-8 py-5 text-right">
                                        <div className="flex justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                            <button className="p-2 hover:bg-white/5 rounded-lg text-zinc-500 hover:text-white transition-colors">
                                                <MoreHorizontal className="w-5 h-5" />
                                            </button>
                                            <button className="p-2 hover:bg-red-500/10 rounded-lg text-zinc-500 hover:text-red-500 transition-colors">
                                                <Trash2 className="w-5 h-5" />
                                            </button>
                                        </div>
                                    </td>
                                </motion.tr>
                            ))}
                        </tbody>
                    </table>
                </div>
                
                {activeMembers.length === 0 && (
                    <div className="py-20 flex flex-col items-center justify-center text-center">
                        <Search className="w-12 h-12 text-zinc-800 mb-4" />
                        <p className="text-zinc-500 font-medium">No members found matching your search.</p>
                    </div>
                )}
            </div>

            {/* Invite Modal */}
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
                            initial={{ opacity: 0, scale: 0.9, y: 20 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.9, y: 20 }}
                            className="relative w-full max-w-lg bg-[#0a0b10] border border-white/10 rounded-[32px] shadow-2xl p-8 overflow-hidden"
                        >
                            <div className="absolute top-0 right-0 w-64 h-64 bg-[var(--sbc-primary-600)]/10 blur-[100px] pointer-events-none" />
                            
                            <div className="flex items-center justify-between mb-8 relative z-10">
                                <div>
                                    <h3 className="text-2xl font-black text-white tracking-tight">Invite Team Member</h3>
                                    <p className="text-zinc-500 text-sm font-medium mt-1">Send an invitation to join your team.</p>
                                </div>
                                <button 
                                    onClick={() => setShowInviteModal(false)}
                                    className="w-10 h-10 flex items-center justify-center hover:bg-white/5 rounded-full text-zinc-500 transition-colors"
                                >
                                    <X className="w-6 h-6" />
                                </button>
                            </div>

                            <div className="space-y-6 relative z-10">
                                <div className="space-y-2">
                                    <label className="text-[11px] font-black text-zinc-500 uppercase tracking-widest ml-1">Email Address</label>
                                    <div className="relative">
                                        <Mail className="absolute left-5 top-1/2 -translate-y-1/2 w-5 h-5 text-zinc-600" />
                                        <input 
                                            type="email" 
                                            placeholder="colleague@company.com"
                                            className="w-full h-14 bg-white/5 border border-white/10 rounded-2xl pl-14 pr-6 text-sm text-white focus:outline-none focus:border-blue-500/50 transition-colors placeholder:text-zinc-600"
                                        />
                                    </div>
                                </div>

                                <div className="space-y-4">
                                    <label className="text-[11px] font-black text-zinc-500 uppercase tracking-widest ml-1">Assign Role</label>
                                    <div className="grid grid-cols-2 gap-3">
                                        <button className="flex flex-col items-start p-4 bg-[var(--sbc-primary-600)]/10 border-2 border-blue-500/50 rounded-2xl text-left transition-all">
                                            <div className="flex items-center justify-between w-full mb-2">
                                                <ShieldCheck className="w-5 h-5 text-blue-500" />
                                                <Check className="w-4 h-4 text-blue-500" />
                                            </div>
                                            <span className="text-sm font-black text-white leading-tight">Admin</span>
                                            <span className="text-[11px] text-zinc-500 font-medium">Full access</span>
                                        </button>
                                        <button className="flex flex-col items-start p-4 bg-white/5 border-2 border-transparent rounded-2xl text-left hover:border-white/10 transition-all opacity-60">
                                            <div className="flex items-center justify-between w-full mb-2">
                                                <Users className="w-5 h-5 text-zinc-500" />
                                            </div>
                                            <span className="text-sm font-black text-white leading-tight">Viewer</span>
                                            <span className="text-[11px] text-zinc-500 font-medium">Read only</span>
                                        </button>
                                    </div>
                                </div>
                            </div>

                            <div className="mt-10 flex gap-3 relative z-10">
                                <button 
                                    onClick={() => setShowInviteModal(false)}
                                    className="flex-1 h-14 bg-white/5 hover:bg-white/10 text-white rounded-2xl font-bold text-sm transition-all flex items-center justify-center border border-white/5"
                                >
                                    Cancel
                                </button>
                                <button className="flex-[2] h-14 bg-[var(--sbc-primary-600)] hover:bg-[var(--sbc-primary-700)] text-white rounded-2xl font-black text-sm transition-all flex items-center justify-center gap-2 shadow-lg shadow-blue-600/20 border-t border-white/10">
                                    Send Invitation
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
