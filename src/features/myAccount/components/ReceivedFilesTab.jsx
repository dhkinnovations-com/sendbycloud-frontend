//
import { useState, useEffect } from 'react';
import {
    Search,
    Trash2,
    Eye,
    Copy,
    HardDrive,
    Calendar,
    Clock,
    DownloadCloud,
    FileText,
    CloudUpload,
    AlertCircle,
    Check,
    Lock
} from 'lucide-react';
import { RestrictedDownload } from '../../../shared/components/icons/RestrictedDownload';
 
// eslint-disable-next-line no-unused-vars
import googleDrivePng from '../../../assets/google-drive.png';
import { SbcAvatarRow, SbcIconButton } from '../../../shared/components/sbc';

import { PreviewModal } from '../../../shared/components/PreviewModal';
import { displayNameFromSender } from '../../../shared/utils/getInitials';
 
// eslint-disable-next-line no-unused-vars
import { motion, AnimatePresence } from 'framer-motion';
import { useAllReceivedQuery, useDeleteReceivedMutation } from '../api/myReceived';
import { useVerifyPasswordMutation } from '../../home/api/homeApi';
import PasswordProtectionCard from '../../home/components/PasswordProtectionCard';
import { useSelector } from 'react-redux';
import { selectCurrentUser } from '../../../store/authSlice';
import { isTransferPasswordProtected } from '../../../shared/utils/transferProtection.js';

//Received Files Tab Component
const ReceivedFilesTab = () => {
    const currentUser = useSelector(selectCurrentUser);
    const currentUserEmail = currentUser?.email || '';
    const [selectedFile, setSelectedFile] = useState(null);
    const [isPreviewOpen, setIsPreviewOpen] = useState(false);
    // eslint-disable-next-line no-unused-vars
    const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
    const [itemToDelete, setItemToDelete] = useState(null);
    const [pollingInterval, setPollingInterval] = useState(5000);
    const [optimisticallyDeletedIds, setOptimisticallyDeletedIds] = useState(new Set());

    const [copiedLinkId, setCopiedLinkId] = useState(null);
    const [unlockedTransferIds, setUnlockedTransferIds] = useState(() => new Set());
    const [pendingPreviewFile, setPendingPreviewFile] = useState(null);
    const [transferAccessError, setTransferAccessError] = useState('');
    const [verifyTransferPassword, { isLoading: isVerifyingTransferPassword }] = useVerifyPasswordMutation();

    const [searchQuery, setSearchQuery] = useState('');
    const [appliedSearch, setAppliedSearch] = useState('');
    const [page, setPage] = useState(1);
    const [limit, setLimit] = useState(10);

    // eslint-disable-next-line no-unused-vars
    const { data: receivedData, isLoading, isError } = useAllReceivedQuery(
        { search: appliedSearch, page, limit },
        { pollingInterval }
    );

    const [deleteReceived, { isLoading: isDeleting }] = useDeleteReceivedMutation();

    // Stop polling once no files are transcoding
    useEffect(() => {
        const hasTranscoding = (receivedData?.data || []).some(transfer =>
            (transfer.type === 'Video' || transfer.uploadType === 'Videos') && (
                !transfer.files || transfer.files.length === 0 || transfer.files.some(f => !f.qualities?.some(q => q.label === 'HLS_Master'))
            )
        );
         
        setPollingInterval(hasTranscoding ? 5000 : 0);
    }, [receivedData]);

    useEffect(() => {
        if (!selectedFile || !receivedData?.data) return;
        const updated = receivedData.data.find(f => (f._id || f.id) === (selectedFile._id || selectedFile.id));
         
        if (updated) setSelectedFile(updated);
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [receivedData]);

    // Debounce search
    useEffect(() => {
        const timer = setTimeout(() => {
            setAppliedSearch(searchQuery);
            setPage(1);
        }, 500);
        return () => clearTimeout(timer);
    }, [searchQuery]);

    const formatBytes = (bytes, decimals = 2) => {
        if (!bytes || bytes === 0) return '0 Bytes';
        const k = 1024;
        const dm = decimals < 0 ? 0 : decimals;
        const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
    };

    const localSearch = searchQuery.toLowerCase();
    const receivedFiles = (receivedData?.data || []).filter(file => {
        if (optimisticallyDeletedIds.has(file._id || file.id || file.shortId)) return false;
        if (file.status === 'deleted' || file.transferDetails?.status === 'deleted') return false;
        if (!localSearch) return true;
        
        const shortId = String(file.shortId || '').toLowerCase();
        const msg = String(file.message || '').toLowerCase();
        const sender = String(file.senderEmail || '').toLowerCase();
        const hasFileName = file.files?.some(f => {
            const name = typeof f === 'string' ? f : (f?.name || f?.key || f?.objectKey || '');
            return String(name).toLowerCase().includes(localSearch);
        });

        return shortId.includes(localSearch) || msg.includes(localSearch) || sender.includes(localSearch) || hasFileName;
    });
    const totalFiles = receivedData?.pagination?.total || receivedData?.totalFiles || 0;
    const totalPages = Math.ceil(totalFiles / limit) || 1;

    const handleDeleteClick = (id) => {
        setItemToDelete(id);
        setIsDeleteModalOpen(true);
    };

    const handleConfirmDelete = () => {
        if (!itemToDelete) return;
        const idToDelete = itemToDelete;
        setIsDeleteModalOpen(false);
        setItemToDelete(null);
        setOptimisticallyDeletedIds(prev => new Set(prev).add(idToDelete));

        deleteReceived(idToDelete).unwrap().catch(err => {
            console.error('Failed to delete received:', err);
            setOptimisticallyDeletedIds(prev => {
                const next = new Set(prev);
                next.delete(idToDelete);
                return next;
            });
        });
    };

    const handleCopyLink = (shortId) => {
        if (!shortId) return;
        const link = `${window.location.origin}/${shortId}`;
        navigator.clipboard.writeText(link)
            .then(() => {
                setCopiedLinkId(shortId);
                setTimeout(() => setCopiedLinkId(null), 3000);
            })
            .catch(err => console.error('Failed to copy:', err));
    };

    // eslint-disable-next-line no-unused-vars
    const [seenIds, setSeenIds] = useState(() => {
        const saved = localStorage.getItem('seen_received_file_ids');
        return saved ? JSON.parse(saved) : [];
    });

    useEffect(() => {
        return () => {
            if (receivedData?.data) {
                const currentIds = receivedData.data.map(f => f._id || f.id);
                const updatedSeen = [...new Set([...seenIds, ...currentIds])];
                localStorage.setItem('seen_received_file_ids', JSON.stringify(updatedSeen));
            }
        };
    }, [receivedData, seenIds]);

    const isNew = (file) => {
        const fileId = file?._id || file?.id;
        if (seenIds.includes(fileId)) return false;
        if (currentUserEmail && file?.seenByEmails?.includes(currentUserEmail)) return false;
        return true;
    };

    // eslint-disable-next-line no-unused-vars
    const formatDate = (date) => {
        if (!date) return 'Unknown date';
        return new Date(date).toLocaleString('en-US', {
            month: 'short',
            day: 'numeric',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    };

    return (
        <div className="w-full flex flex-col gap-8 animate-in fade-in slide-in-from-bottom-4 duration-500 ease-out">
            {/* Header Section */}
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900 dark:text-white tracking-tight">Received Files</h1>
                    <p className="text-[14px] text-gray-500 dark:text-zinc-400 mt-1">Manage and preview files shared with you securely.</p>
                </div>

                <div className="relative w-full md:w-[360px] group">
                    <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                        <Search className="h-[18px] w-[18px] text-gray-400 dark:text-zinc-500 group-focus-within:text-[#2e3d8e] dark:group-focus-within:text-blue-400 transition-colors" />
                    </div>
                    <input
                        type="text"
                        placeholder="Search by sender or file name..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="w-full pl-11 pr-4 py-3 bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-800 rounded-2xl text-[14px] text-gray-800 dark:text-zinc-200 outline-none focus:border-[#2e3d8e] dark:focus:border-blue-500 focus:ring-4 focus:ring-[#2e3d8e]/10 dark:focus:ring-blue-500/10 transition-all shadow-sm placeholder:text-gray-400 dark:placeholder:text-zinc-500 font-medium"
                    />
                </div>
            </div>

            {/* Cards Container */}
            <div className="grid grid-cols-1 gap-4">
                {isLoading ? null : receivedFiles.length === 0 ? (
                    <div className="flex flex-col items-center justify-center p-20 bg-white dark:bg-zinc-900 rounded-3xl border border-dashed border-gray-200 dark:border-zinc-800 gap-4 text-center">
                        <div className="w-20 h-20 rounded-full bg-gray-50 dark:bg-zinc-800 flex items-center justify-center">
                            <DownloadCloud className="w-10 h-10 text-gray-300 dark:text-zinc-600" />
                        </div>
                        <div>
                            <h3 className="text-xl font-black text-gray-900 dark:text-white">No received files yet</h3>
                            <p className="text-gray-500 dark:text-zinc-400 font-medium mt-1">Files shared with you will appear here.</p>
                        </div>
                    </div>
                ) : receivedFiles.map((file, idx) => {
                    const isVideoKey = (key) =>
                        typeof key === 'string' && /\.(mp4|mov|avi|wmv|flv|webm|mkv|m4v)$/i.test(key);

                    const videoFiles = file.files?.filter(f => {
                        const key = typeof f === 'string' ? f : (f?.key || f?.objectKey);
                        return key && isVideoKey(key) && !key.includes('TRANSFER_ID');
                    }) || [];

                    const isTranscoding = (file.type === 'Video' || file.uploadType === 'Videos') && 
                        file.status !== 'destroyed' && 
                        file.status !== 'deleted' && 
                        file.status !== 'expired' && (
                        videoFiles.length > 0 && videoFiles.some(f => !f.hlsReady && (!f.qualities?.some(q => q.label === 'HLS_Master')) && f.transcodeProgress !== 100)
                    );

                    const avgProgress = (() => {
                        if (videoFiles.length === 0) return 0;
                        const progressSum = videoFiles.reduce((acc, f) => {
                            const isDone = f.hlsReady || f.qualities?.some(q => q.label === 'HLS_Master') || f.transcodeProgress === 100;
                            return acc + (isDone ? 100 : (f.transcodeProgress || 0));
                        }, 0);
                        return Math.round(progressSum / videoFiles.length);
                    })();

                    return (
                        <div
                            key={file._id || file.id || file.shortId || idx}
                            className={`group bg-white dark:bg-zinc-900/50 border border-gray-100/80 dark:border-zinc-800 rounded-2xl p-2 shadow-sm hover:shadow-md hover:shadow-[#2e3d8e]/5 dark:hover:shadow-blue-900/10 transition-all duration-300 relative flex flex-col md:flex-row items-start md:items-center justify-between gap-4 ${itemToDelete === (file._id || file.id || file.shortId) ? 'z-50' : 'z-10 hover:z-20'}`}
                        >
                            <div className="absolute inset-0 rounded-2xl bg-gradient-to-r from-[#2b3a8c]/[0.02] dark:from-[#2e3d8e]/[0.05] to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none" />

                            <div className="flex items-center gap-4 w-full md:w-auto z-10">
                                <div className="w-7 h-7 rounded-md flex items-center justify-center flex-shrink-0 relative transition-all duration-300 group-hover:rotate-3 border border-sky-200 dark:border-sky-500/20 bg-sky-50 dark:bg-sky-500/10 overflow-hidden">
                                    <FileText className="w-4 h-4 text-sky-600 dark:text-sky-300 transition-transform group-hover:scale-110 relative z-10" strokeWidth={2.15} />
                                </div>

                                <div className="flex flex-col gap-1 flex-1 min-w-0">
                                    <div className="flex items-center gap-2">
                                        <h3 className="text-[14px] sm:text-[15px] font-black text-gray-900 dark:text-white truncate tracking-tight max-w-[200px] sm:max-w-[300px] flex items-center gap-1">
                                            {file.isDownloadAble && (
                                                <RestrictedDownload className="w-[12px] h-[12px] md:w-[14px] md:h-[14px] text-slate-800 dark:text-gray-400 shrink-0" title="Download Restricted" />
                                            )}
                                            <span className="truncate">{file.shortId || file.message || 'Untitled'}</span>
                                        </h3>
                                        {isTranscoding ? (
                                            <div className="flex items-center gap-2">
                                                <span className="text-[9px] uppercase font-black tracking-widest text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-500/10 px-1.5 py-0.5 rounded border border-indigo-100 dark:border-indigo-500/20 hidden sm:inline-block">Transcoding</span>
                                                <div className="relative w-8 h-8 flex items-center justify-center shrink-0 hidden sm:flex" title={avgProgress > 0 ? 'Transcoding' : 'Waiting in Queue'}>
                                                    <svg className="w-full h-full transform -rotate-90" viewBox="0 0 36 36">
                                                        <circle cx="18" cy="18" r="16" fill="none" className="stroke-indigo-100 dark:stroke-zinc-800/50" strokeWidth="3" />
                                                        <circle
                                                            cx="18" cy="18" r="16" fill="none"
                                                            className="stroke-indigo-500 transition-all duration-500 ease-out"
                                                            strokeWidth="3"
                                                            strokeDasharray="100.53"
                                                            strokeDashoffset={100.53 - (Math.max(avgProgress || 0, 5) / 100) * 100.53}
                                                            strokeLinecap="round"
                                                        />
                                                    </svg>
                                                    <div className="absolute inset-0 flex items-center justify-center">
                                                        <span className="text-[9px] font-bold text-indigo-600 dark:text-indigo-400 leading-none">{Math.round(avgProgress || 0)}%</span>
                                                    </div>
                                                </div>
                                            </div>
                                        ) : isNew(file) ? (
                                            <span className="text-[9px] uppercase font-black tracking-widest text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-500/10 px-1.5 py-0.5 rounded border border-blue-100 dark:border-blue-500/20 hidden sm:inline-block">New</span>
                                        ) : file.status === 'destroyed' ? (
                                            <span className="text-[9px] uppercase font-black tracking-widest text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-500/10 px-1.5 py-0.5 rounded border border-red-100 dark:border-red-500/20 hidden sm:inline-block">Destroyed</span>
                                        ) : (
                                            <span className="text-[9px] uppercase font-black tracking-widest text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-500/10 px-1.5 py-0.5 rounded border border-emerald-100 dark:border-emerald-500/20 hidden sm:inline-block">Active</span>
                                        )}
                                        {isTransferPasswordProtected(file) && (
                                            <div className="flex items-center gap-1.5 text-[8px] md:text-[10px] font-black bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 px-1.5 py-0.5 rounded border border-zinc-200 dark:border-zinc-700" title="Password protected">
                                                <Lock className="w-[10px] h-[10px] md:w-3 md:h-3" />
                                                <span className="tracking-wider">Protected</span>
                                            </div>
                                        )}
                                        {file.importedFrom === 'Google Drive' && (
                                            <div
                                                className="flex items-center gap-1 text-[10px] font-black bg-zinc-50 dark:bg-zinc-800/80 text-zinc-700 dark:text-zinc-300 px-1.5 py-0.5 rounded border border-zinc-200 dark:border-zinc-700 transition-all hover:bg-zinc-100 dark:hover:bg-zinc-700"
                                                title="Imported from Google Drive"
                                            >
                                                <img src={googleDrivePng} alt="Drive" className="w-3.5 h-3.5 object-contain" />
                                                <span className="tracking-wider">Drive</span>
                                            </div>
                                        )}
                                        {file.importedFrom && file.importedFrom !== 'Google Drive' && (
                                            <div
                                                className="flex items-center gap-1 text-[10px] font-black bg-zinc-50 dark:bg-zinc-800/80 text-zinc-700 dark:text-zinc-300 px-1.5 py-0.5 rounded border border-zinc-200 dark:border-zinc-700 transition-all hover:bg-zinc-100 dark:hover:bg-zinc-700"
                                                title={`Imported from ${file.importedFrom}`}
                                            >
                                                <CloudUpload className="w-3.5 h-3.5 text-sky-500" />
                                                <span className="tracking-wider">{file.importedFrom}</span>
                                            </div>
                                        )}
                                    </div>
                                    <div className="flex flex-wrap items-center gap-x-2 text-[12px] font-bold text-gray-500 dark:text-zinc-400">
                                        <SbcAvatarRow
                                            size="sm"
                                            name={displayNameFromSender(file.senderName, file.senderEmail)}
                                            email={file.senderEmail}
                                            subtitle="Sent this transfer"
                                            className="max-w-[220px]"
                                        />
                                        <span className="text-gray-300 dark:text-zinc-700 hidden sm:inline">•</span>
                                        <div className="flex items-center gap-1.5 text-gray-600 dark:text-zinc-400">
                                            <HardDrive className="w-3 h-3 text-gray-400" />
                                            <span>{formatBytes(file.totalSize)}</span>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {file.message && file.message !== file.shortId && (
                                <div className="w-full md:absolute md:left-1/2 md:top-1/2 md:-translate-x-1/2 md:-translate-y-1/2 md:w-auto flex justify-center z-10 pointer-events-none">
                                    <div className="inline-flex items-center gap-2 rounded-full border border-gray-100 dark:border-zinc-800 bg-gray-50/90 dark:bg-zinc-900/75 px-3 py-1.5 max-w-[300px] shadow-sm">
                                        <p className="text-[12px] text-gray-700 dark:text-zinc-200 italic font-medium truncate">
                                            {file.message}
                                        </p>
                                    </div>
                                </div>
                            )}

                            <div className="flex flex-col md:flex-row items-center gap-4 w-full md:w-auto z-10 pt-3 md:pt-0 border-t md:border-t-0 border-gray-100 dark:border-zinc-800">

                                <div className="flex flex-wrap items-center gap-2 text-[11px] sm:text-[12px] font-bold w-full md:w-auto justify-between md:justify-end">

                                    <div className="flex items-center gap-1.5 text-gray-700 dark:text-zinc-300 bg-gray-50 dark:bg-zinc-800/50 px-2 py-1 rounded-md border border-gray-100/50 dark:border-zinc-800/50" title="Downloads">
                                        <DownloadCloud className="w-3.5 h-3.5 text-[#2e3d8e] dark:text-blue-400" />
                                        <span>0</span>
                                    </div>

                                    <div className="flex items-center gap-1.5 text-gray-700 dark:text-zinc-300 bg-gray-50 dark:bg-zinc-800/50 px-2 py-1 rounded-md border border-gray-100/50 dark:border-zinc-800/50" title="Expire In">
                                        <Clock className="w-3.5 h-3.5 text-[#2e3d8e] dark:text-blue-400" />
                                        <span>{file.expireIn || '7d'}</span>
                                    </div>

                                    <div className="flex items-center gap-1.5 text-gray-500 dark:text-zinc-400 bg-gray-50 dark:bg-zinc-800/50 px-2 py-1 rounded-md border border-gray-100/50 dark:border-zinc-800/50" title="Received On">
                                        <Calendar className="w-3.5 h-3.5" />
                                        <span>{new Date(file.createdAt).toLocaleDateString()}</span>
                                    </div>
                                </div>

                                <div className="hidden md:block w-px h-6 bg-gray-200 dark:bg-zinc-800"></div>

                                <div className="flex items-center justify-end gap-1.5 w-full md:w-auto">
                                    <button
                                        onClick={() => {
                                            const sid = file.shortId || file.id;
                                            if (isTransferPasswordProtected(file) && !unlockedTransferIds.has(sid)) {
                                                setPendingPreviewFile(file);
                                                setTransferAccessError('');
                                                return;
                                            }
                                            setSelectedFile(file);
                                            setIsPreviewOpen(true);
                                            setPollingInterval(5000);
                                        }}
                                        className="w-8 h-8 flex items-center justify-center text-gray-400 hover:text-[#2e3d8e] dark:text-zinc-500 dark:hover:text-blue-400 hover:bg-blue-50 dark:hover:bg-[var(--sbc-primary-700)]/10 rounded-lg transition-colors"
                                        title="Preview"
                                    >
                                        <Eye className="w-[16px] h-[16px]" />
                                    </button>

                                    {copiedLinkId === file.shortId ? (
                                        <span className="h-11 px-2 flex items-center justify-center text-emerald-600 text-[11px] font-bold uppercase tracking-wide">
                                            Copied
                                        </span>
                                    ) : (
                                        <SbcIconButton
                                            plain
                                            name="copy"
                                            size="sm"
                                            ariaLabel="Copy link"
                                            onClick={() => handleCopyLink(file.shortId, file.message)}
                                        />
                                    )}

                                    <div className="relative z-20">
                                        <button
                                            onClick={() => handleDeleteClick(file._id || file.id || file.shortId)}
                                            className="w-8 h-8 flex items-center justify-center text-gray-400 hover:text-red-600 dark:text-zinc-500 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-500/10 rounded-lg transition-colors"
                                            title="Delete"
                                        >
                                            <Trash2 className="w-[16px] h-[16px]" />
                                        </button>

                                        <AnimatePresence>
                                            {itemToDelete === (file._id || file.id || file.shortId) && (
                                                <motion.div
                                                    initial={{ opacity: 0, y: 5, scale: 0.95 }}
                                                    animate={{ opacity: 1, y: 0, scale: 1 }}
                                                    exit={{ opacity: 0, y: 5, scale: 0.95 }}
                                                    className="absolute bottom-full right-[-8px] mb-3 w-[220px] bg-white dark:bg-zinc-800 rounded-lg shadow-[0_6px_16px_0_rgba(0,0,0,0.08),0_3px_6px_-4px_rgba(0,0,0,0.12),0_9px_28px_8px_rgba(0,0,0,0.05)] p-4 z-[100]"
                                                >
                                                    <div className="absolute -bottom-[5px] right-[18px] w-[10px] h-[10px] bg-white dark:bg-zinc-800 rotate-45 shadow-[3px_3px_7px_rgba(0,0,0,0.03)] z-[-1]" />
                                                    <div className="flex items-start gap-2.5 mb-4">
                                                        <AlertCircle className="w-[18px] h-[18px] text-[#faad14] flex-shrink-0 fill-[#faad14]" stroke="white" strokeWidth={2} />
                                                        <div className="flex flex-col gap-1 pt-[1px]">
                                                            <p className="text-[14px] font-semibold text-gray-900 dark:text-white leading-none">Delete the transfer</p>
                                                            <p className="text-[14px] text-gray-600 dark:text-zinc-400">Are you sure?</p>
                                                        </div>
                                                    </div>
                                                    <div className="flex justify-end gap-2">
                                                        <button
                                                            onClick={(e) => { e.stopPropagation(); setItemToDelete(null); }}
                                                            className="px-3 py-1 bg-white dark:bg-zinc-800 border border-gray-300 dark:border-zinc-600 text-gray-700 dark:text-zinc-300 text-[14px] rounded-md hover:border-blue-500 hover:text-blue-500 transition-colors"
                                                        >
                                                            No
                                                        </button>
                                                        <button
                                                            onClick={(e) => { e.stopPropagation(); handleConfirmDelete(); }}
                                                            disabled={isDeleting}
                                                            className="px-3 py-1 bg-[#ff4d4f] hover:bg-[#ff7875] text-white text-[14px] rounded-md transition-colors flex justify-center items-center disabled:opacity-50"
                                                        >
                                                            {isDeleting ? <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : 'Yes'}
                                                        </button>
                                                    </div>
                                                </motion.div>
                                            )}
                                        </AnimatePresence>
                                    </div>
                                </div>
                            </div>
                        </div>
                    );
                })}
            </div>

            {/* Pagination */}
            {totalFiles > 0 && (
                <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mt-6 p-4 bg-gray-50/50 dark:bg-zinc-900/30 rounded-3xl border border-gray-100 dark:border-zinc-800/50">
                    <div className="flex items-center gap-4">
                        <span className="text-[13px] font-medium text-gray-500 dark:text-zinc-400">
                            Showing <strong className="text-gray-900 dark:text-white">{(page - 1) * limit + 1}-{Math.min(page * limit, totalFiles)}</strong> of <strong className="text-gray-900 dark:text-white">{totalFiles}</strong> transfers
                        </span>
                        <div className="hidden sm:block h-4 w-px bg-gray-200 dark:bg-zinc-800"></div>
                        <div className="flex items-center gap-2">
                            <span className="text-[11px] uppercase tracking-wider font-bold text-gray-400 dark:text-zinc-500">Per page:</span>
                            <select
                                value={limit}
                                onChange={(e) => { setLimit(Number(e.target.value)); setPage(1); }}
                                className="bg-white dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 rounded-lg px-2 py-1 text-[12px] font-bold text-gray-700 dark:text-zinc-300 outline-none focus:ring-2 focus:ring-blue-500/20"
                            >
                                <option value={3}>3</option>
                                <option value={5}>5</option>
                                <option value={10}>10</option>
                                <option value={20}>20</option>
                                <option value={50}>50</option>
                            </select>
                        </div>
                    </div>

                    {totalPages > 1 && (
                        <div className="flex items-center gap-2 bg-white dark:bg-zinc-900 p-1 rounded-2xl shadow-sm border border-gray-100 dark:border-zinc-800">
                            <button
                                onClick={() => setPage(prev => Math.max(prev - 1, 1))}
                                disabled={page === 1}
                                className={`px-4 py-2 text-[13px] font-semibold rounded-xl transition-all ${page === 1 ? 'text-gray-300 dark:text-zinc-700 cursor-not-allowed' : 'text-gray-700 dark:text-zinc-300 hover:bg-gray-50 dark:hover:bg-zinc-800 active:scale-95'}`}
                            >Prev</button>
                            <div className="flex items-center gap-1">
                                {(() => {
                                    const getPageNumbers = (currentPage, totalPages) => {
                                        if (totalPages <= 7) return [...Array(totalPages)].map((_, i) => i + 1);
                                        if (currentPage <= 4) return [1, 2, 3, 4, 5, '...', totalPages];
                                        if (currentPage >= totalPages - 3) return [1, '...', totalPages - 4, totalPages - 3, totalPages - 2, totalPages - 1, totalPages];
                                        return [1, '...', currentPage - 1, currentPage, currentPage + 1, '...', totalPages];
                                    };
                                    return getPageNumbers(page, totalPages).map((p, i) => (
                                        p === '...' ? (
                                            <span key={`dots-${i}`} className="w-9 h-9 flex items-center justify-center text-[13px] font-bold text-gray-400 dark:text-zinc-500">...</span>
                                        ) : (
                                            <button
                                                key={p}
                                                onClick={() => setPage(p)}
                                                className={`w-9 h-9 flex items-center justify-center text-[13px] font-bold rounded-xl transition-all ${page === p ? 'text-white bg-[var(--sbc-primary-600)] dark:bg-[var(--sbc-primary-600)] shadow-md shadow-[#2e3d8e]/20 dark:shadow-blue-900/20' : 'text-gray-700 dark:text-zinc-300 hover:bg-gray-50 dark:hover:bg-zinc-800'}`}
                                            >
                                                {p}
                                            </button>
                                        )
                                    ));
                                })()}
                            </div>
                            <button
                                onClick={() => setPage(prev => Math.min(prev + 1, totalPages))}
                                disabled={page === totalPages}
                                className={`px-4 py-2 text-[13px] font-semibold rounded-xl transition-all ${page === totalPages ? 'text-gray-300 dark:text-zinc-700 cursor-not-allowed' : 'text-gray-700 dark:text-zinc-300 hover:bg-gray-50 dark:hover:bg-zinc-800 active:scale-95'}`}
                            >Next</button>
                        </div>
                    )}
                </div>
            )}

            {pendingPreviewFile && (
                <div className="fixed inset-0 z-[120] flex items-center justify-center bg-black/40 p-4">
                    <PasswordProtectionCard
                        isVerifying={isVerifyingTransferPassword}
                        error={transferAccessError}
                        onVerify={async (pwd) => {
                            try {
                                setTransferAccessError('');
                                const sid = pendingPreviewFile.shortId || pendingPreviewFile.id;
                                await verifyTransferPassword({ id: sid, password: pwd }).unwrap();
                                setUnlockedTransferIds((prev) => new Set(prev).add(sid));
                                setSelectedFile(pendingPreviewFile);
                                setIsPreviewOpen(true);
                                setPendingPreviewFile(null);
                            } catch (err) {
                                setTransferAccessError(err?.data?.msg || 'Invalid password');
                            }
                        }}
                    />
                </div>
            )}

            <PreviewModal
                isOpen={isPreviewOpen}
                onClose={() => {
                    setIsPreviewOpen(false);
                    setSelectedFile(null);
                }}
                files={selectedFile?.files || []}
                transferId={selectedFile?.shortId}
                isDriveTransfer={selectedFile?.importedFrom === 'Google Drive'}
                transferAccessActive={
                    !isTransferPasswordProtected(selectedFile) ||
                    unlockedTransferIds.has(selectedFile?.shortId || selectedFile?.id)
                }
                onTransferAccessLost={() => {
                    const sid = selectedFile?.shortId || selectedFile?.id;
                    if (sid) {
                        setUnlockedTransferIds((prev) => {
                            const next = new Set(prev);
                            next.delete(sid);
                            return next;
                        });
                    }
                    setIsPreviewOpen(false);
                    setSelectedFile(null);
                    if (isTransferPasswordProtected(selectedFile)) {
                        setPendingPreviewFile(selectedFile);
                        setTransferAccessError('This transfer session expired. Please enter the password again.');
                    }
                }}
                isDownloadAble={selectedFile?.isDownloadAble || false}
                status={selectedFile?.status}
                uploadType={selectedFile?.uploadType}
            />

        </div>
    );
};

export default ReceivedFilesTab;