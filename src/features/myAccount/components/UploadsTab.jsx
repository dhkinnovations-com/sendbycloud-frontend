import {
    useState,
    useEffect,
    useMemo
} from 'react';
import {
    Search,
    Trash2,
    HardDrive,
    Calendar,
    Clock,
    DownloadCloud,
    Eye,
    Lock,
    DollarSign,
    Edit2,
    BarChart2,
    Copy,
    FileText,
    Folder,
    Film,
    CloudUpload,
    X,
    Check,
    AlertCircle,
    KeyRound,
    User,
    Users,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import PreviewModal from '../../../shared/components/PreviewModal';
import { RestrictedDownload } from '../../../shared/components/icons/RestrictedDownload';
import LinkCopiedModal from '../../../shared/components/LinkCopiedModal';
import ChangeTransferPasswordModal from '../../../shared/components/ChangeTransferPasswordModal';
import { SbcIconButton } from '../../../shared/components/sbc';
// eslint-disable-next-line no-unused-vars
import { motion, AnimatePresence } from 'framer-motion';
import {
    useAllUploadsQuery,
    useDeleteUploadMutation,
    useSpecificUploadQuery
} from '../api/myUploads';
import {
    useUserStorageQuery,
    useSettingsApiQuery
} from '../../auth/api/auth';
import { useCancelImportJobMutation } from '../../home/api/homeApi';
import { BASE_URL } from '../../../app/constant';
import { formatBytes } from '../../../shared/utils/formatBytes';
import { formatTransferExpireInLabel } from '../../../shared/utils/formatTransferExpireIn';
import googleDrivePng from '../../../assets/google-drive.png';
import { useUpload } from '../../../shared/context/UploadContext';
import PaidProductModal from '../../paidLinks/components/PaidProductModal';
import { useListPaidProductsQuery } from '../../paidLinks/api/paidLinksApi';

const UploadsTab = () => {
    const navigate = useNavigate();
    const [selectedUpload, setSelectedUpload] = useState(null);
    const [isPreviewOpen, setIsPreviewOpen] = useState(false);
    // eslint-disable-next-line no-unused-vars
    const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
    const [itemToDelete, setItemToDelete] = useState(null);
    const [optimisticallyDeletedIds, setOptimisticallyDeletedIds] = useState(new Set());
    const [isCopyModalOpen, setIsCopyModalOpen] = useState(false);
    // eslint-disable-next-line no-unused-vars
    const [copiedLink, setCopiedLink] = useState('');
    const [copiedLinkId, setCopiedLinkId] = useState(null);
    const [searchQuery, setSearchQuery] = useState('');
    // eslint-disable-next-line no-unused-vars
    const [activeSubTab, setActiveSubTab] = useState('all');
    const [appliedSearch, setAppliedSearch] = useState('');
    const [page, setPage] = useState(1);
    const [limit, setLimit] = useState(10);
    const [copiedPasswordId, setCopiedPasswordId] = useState(null);
    const [isChangePasswordModalOpen, setIsChangePasswordModalOpen] = useState(false);
    const [selectedUploadForPassword, setSelectedUploadForPassword] = useState(null);
    const [isPolling, setIsPolling] = useState(false);
    const uploadCtx = useUpload();
    const { data: storageData } = useUserStorageQuery();
    const canChooseStorageScope = Boolean(storageData?.canChooseStorageScope);
    const listScope =
        canChooseStorageScope && uploadCtx?.storageScope === 'team' ? 'team' : 'personal';
    const setStorageScope = uploadCtx?.setStorageScope;

    const { data: uploadsData, isLoading, isError } = useAllUploadsQuery(
        {
            search: appliedSearch,
            page,
            limit,
            scope: listScope,
        },
        {
            pollingInterval: isPolling ? 3000 : 0,
        }
    );
    const { data: globalSettings } = useSettingsApiQuery();
    const [deleteUpload, { isLoading: isDeleting }] = useDeleteUploadMutation();
    const [cancelImportJob] = useCancelImportJobMutation();
    const [cancelingJobIds, setCancelingJobIds] = useState(new Set());
    const [paidModalOpen, setPaidModalOpen] = useState(false);
    const [paidModalUpload, setPaidModalUpload] = useState(null);
    const [paidModalProduct, setPaidModalProduct] = useState(null);
    const { data: paidProductsData } = useListPaidProductsQuery({ limit: 100 });

    const { data: specificUploadData } = useSpecificUploadQuery(selectedUpload?._id, {
        skip: !selectedUpload || !isPreviewOpen,
    });

    useEffect(() => {
        const hasActiveImports = uploadsData?.activeImports?.length > 0;
        const hasActiveTranscodes = uploadsData?.data?.some(upload =>
            (upload.uploadType === 'Videos' || upload.type === 'Video') && (
                !upload.files || upload.files.length === 0 || upload.files.some(f => !f.hlsReady && (!f.qualities?.some(q => q.label === 'HLS_Master')) && f.transcodeProgress !== 100)
            )
        );

        if (hasActiveImports || hasActiveTranscodes) {
            setIsPolling(true);
        } else {
            setIsPolling(false);
        }
    }, [uploadsData?.activeImports?.length, uploadsData?.data]);

    // Debounce search
    useEffect(() => {
        const timer = setTimeout(() => {
            setAppliedSearch(searchQuery);
            setPage(1);
        }, 500);
        return () => clearTimeout(timer);
    }, [searchQuery]);

    useEffect(() => {
        setPage(1);
    }, [listScope]);

    const paidProductByTransfer = useMemo(() => {
        const map = new Map();
        (paidProductsData?.data || []).forEach((p) => {
            map.set(String(p.transferId), p);
        });
        return map;
    }, [paidProductsData?.data]);

    const baseData = uploadsData?.data || [];

    const localSearch = searchQuery.toLowerCase();
    const uploads = baseData.filter(upload => {
        if (optimisticallyDeletedIds.has(upload._id)) return false;
        if (activeSubTab === 'paid' && !(upload.price > 0 || upload.isLocked)) return false;
        if (!localSearch) return true;

        const shortId = String(upload.shortId || '').toLowerCase();
        const msg = String(upload.message || '').toLowerCase();
        const receiver = (upload.recevierEmails || []).join(' ').toLowerCase();
        const hasFileName = upload.files?.some(f => {
            const name = typeof f === 'string' ? f : (f?.name || f?.key || f?.objectKey || '');
            return String(name).toLowerCase().includes(localSearch);
        });

        return shortId.includes(localSearch) || msg.includes(localSearch) || receiver.includes(localSearch) || hasFileName;
    });

    const getExpireInLabel = (upload) => formatTransferExpireInLabel(upload);

    const getUploadKind = (upload) => {
        const rawKind = String(upload?.uploadType || upload?.transferType || upload?.type || upload?.upload_type || '').toLowerCase();
        if (rawKind.includes('folder')) return 'folder';
        if (rawKind.includes('video') || rawKind.includes('videos')) return 'video';
        if (rawKind.includes('file')) return 'file';
        return 'file';
    };

    const getUploadIconMeta = (upload) => {
        const kind = getUploadKind(upload);
        if (kind === 'folder') {
            return {
                icon: Folder,
                ring: 'border-emerald-200 dark:border-emerald-500/20 bg-emerald-50 dark:bg-emerald-500/10',
                tone: 'text-emerald-600 dark:text-emerald-300',
            };
        }
        if (kind === 'video') {
            return {
                icon: Film,
                ring: 'border-violet-200 dark:border-violet-500/20 bg-violet-50 dark:bg-violet-500/10',
                tone: 'text-violet-600 dark:text-violet-300',
            };
        }
        return {
            icon: FileText,
            ring: 'border-sky-200 dark:border-sky-500/20 bg-sky-50 dark:bg-sky-500/10',
            tone: 'text-sky-600 dark:text-sky-300',
        };
    };

    const totalFiles = activeSubTab === 'all'
        ? (uploadsData?.pagination?.total || uploadsData?.totalFiles || 0)
        : uploads.length;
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

        deleteUpload(idToDelete).unwrap().catch(err => {
            console.error('Failed to delete upload:', err);
            setOptimisticallyDeletedIds(prev => {
                const next = new Set(prev);
                next.delete(idToDelete);
                return next;
            });
        });
    };

    const handleCancelImport = async (jobId) => {
        setCancelingJobIds(prev => new Set(prev).add(jobId));
        try {
            await cancelImportJob(jobId).unwrap();
        } catch (err) {
            console.error('Failed to cancel import:', err);
        } finally {
            setCancelingJobIds(prev => {
                const next = new Set(prev);
                next.delete(jobId);
                return next;
            });
        }
    };

    // eslint-disable-next-line no-unused-vars
    const handleCopyLink = (shortId, message) => {
        if (!shortId) return;
        const link = `${window.location.origin}/${shortId}`;
        navigator.clipboard.writeText(link)
            .then(() => {
                setCopiedLinkId(shortId);
                setTimeout(() => setCopiedLinkId(null), 3000);
            })
            .catch(err => console.error('Failed to copy:', err));
    };

    const handleCopyPassword = (e, id, password) => {
        e.stopPropagation();
        navigator.clipboard.writeText(password)
            .then(() => {
                setCopiedPasswordId(id);
                setTimeout(() => setCopiedPasswordId(null), 10000);
            })
            .catch(err => console.error('Failed to copy password:', err));
    };

    const parseStorageString = (str) => {
        if (!str) return 0;
        const num = parseFloat(str);
        if (str.toUpperCase().includes('GB')) return num * 1024 * 1024 * 1024;
        if (str.toUpperCase().includes('MB')) return num * 1024 * 1024;
        if (str.toUpperCase().includes('TB')) return num * 1024 * 1024 * 1024 * 1024;
        return num;
    };

    const isTeamList = listScope === 'team';
    const personalLimitBytes = storageData?.personalQuotaBytes ?? parseStorageString(storageData?.userStorage || '15 GB');
    const teamLimitBytes = storageData?.teamQuotaBytes ?? parseStorageString(storageData?.userStorage || '15 GB');
    const personalUsed = storageData?.personalStorageUsed ?? 0;
    const teamUsed = storageData?.teamPoolUsedBytes ?? 0;

    const storageLimitBytes = isTeamList ? teamLimitBytes : personalLimitBytes;
    const storageUsedRaw = isTeamList ? teamUsed : personalUsed;
    const cappedStorageUsed = Math.min(storageUsedRaw, storageLimitBytes || storageUsedRaw);
    const storageString =
        storageLimitBytes > 0
            ? formatBytes(storageLimitBytes)
            : storageData?.userStorage || '15 GB';
    const usagePercent = storageLimitBytes > 0 ? (cappedStorageUsed / storageLimitBytes) * 100 : 0;

    let gradientFrom = "from-[#2b3a8c] dark:from-blue-600";
    let gradientTo = "to-blue-400 dark:to-blue-400";
    let shadowColor = "shadow-[0_0_12px_rgba(43,58,140,0.6)] dark:shadow-[0_0_12px_rgba(96,165,250,0.6)]";

    if (usagePercent >= 85) {
        gradientFrom = "from-red-700 dark:from-red-600";
        gradientTo = "to-red-400 dark:to-red-400";
        shadowColor = "shadow-[0_0_12px_rgba(220,38,38,0.6)] dark:shadow-[0_0_12px_rgba(248,113,113,0.6)]";
    } else if (usagePercent >= 75) {
        gradientFrom = "from-orange-700 dark:from-orange-600";
        gradientTo = "to-orange-400 dark:to-orange-400";
        shadowColor = "shadow-[0_0_12px_rgba(234,88,12,0.6)] dark:shadow-[0_0_12px_rgba(251,146,60,0.6)]";
    }

    return (
        <div className="w-full flex flex-col gap-8 animate-in fade-in slide-in-from-bottom-4 duration-500 ease-out">
            {/* Header Section */}
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                <div className="flex flex-col gap-4 w-full">
                    {canChooseStorageScope && typeof setStorageScope === 'function' && (
                        <div className="flex gap-1 p-0.5 bg-gray-100/70 dark:bg-zinc-800/80 rounded-lg border border-gray-100/60 dark:border-zinc-700/50 w-fit">
                            <button
                                type="button"
                                onClick={() => setStorageScope('personal')}
                                className={`relative flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-md text-[12px] font-semibold transition-colors ${
                                    listScope === 'personal'
                                        ? 'text-blue-700 dark:text-blue-400'
                                        : 'text-gray-500 dark:text-zinc-400 hover:text-gray-700 dark:hover:text-zinc-200'
                                }`}
                            >
                                {listScope === 'personal' && (
                                    <motion.div
                                        layoutId="uploadsStorageScopeTab"
                                        className="absolute inset-0 bg-white dark:bg-zinc-700 rounded-md shadow-sm border border-gray-100 dark:border-zinc-600"
                                        transition={{ type: 'spring', bounce: 0.2, duration: 0.45 }}
                                    />
                                )}
                                <span className="relative z-10 flex items-center gap-1.5">
                                    <User className="w-3.5 h-3.5" strokeWidth={2.25} />
                                    Personal
                                </span>
                            </button>
                            <button
                                type="button"
                                onClick={() => setStorageScope('team')}
                                className={`relative flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-md text-[12px] font-semibold transition-colors ${
                                    listScope === 'team'
                                        ? 'text-blue-700 dark:text-blue-400'
                                        : 'text-gray-500 dark:text-zinc-400 hover:text-gray-700 dark:hover:text-zinc-200'
                                }`}
                            >
                                {listScope === 'team' && (
                                    <motion.div
                                        layoutId="uploadsStorageScopeTab"
                                        className="absolute inset-0 bg-white dark:bg-zinc-700 rounded-md shadow-sm border border-gray-100 dark:border-zinc-600"
                                        transition={{ type: 'spring', bounce: 0.2, duration: 0.45 }}
                                    />
                                )}
                                <span className="relative z-10 flex items-center gap-1.5">
                                    <Users className="w-3.5 h-3.5" strokeWidth={2.25} />
                                    Team
                                </span>
                            </button>
                        </div>
                    )}

                    <div className="flex flex-col xl:flex-row xl:items-center gap-4 xl:gap-6">
                        <h1 className="text-2xl sm:text-3xl md:text-4xl font-extrabold text-gray-900 dark:text-white tracking-tight">My Uploads</h1>
                        <div className="inline-flex flex-col sm:flex-row items-start sm:items-center gap-4 bg-white dark:bg-zinc-900 border border-gray-100 dark:border-zinc-800 rounded-3xl sm:rounded-full px-5 py-3 sm:px-6 shadow-sm shrink-0 group/storage">
                            <div className="flex items-center gap-2.5 text-[14px] md:text-[16px]">
                                <div className="w-9 h-9 rounded-xl bg-blue-50/50 dark:bg-blue-900/20 flex items-center justify-center transition-all group-hover/storage:rotate-3 border border-transparent group-hover/storage:border-blue-500/10">
                                    <HardDrive className="w-5 h-5 text-[#2e3d8e] dark:text-blue-400 group-hover/storage:scale-110 transition-transform" />
                                </div>
                                <span className="font-extrabold text-[#2e3d8e] dark:text-white tracking-tight">
                                    {formatBytes(cappedStorageUsed)}
                                </span>
                                <span className="text-gray-400 dark:text-zinc-500 font-bold">/ {storageString}</span>
                            </div>
                            <div className="w-full sm:w-32 md:w-40 h-2 sm:h-3 bg-gray-100 dark:bg-zinc-800 rounded-full overflow-hidden shadow-inner border border-gray-200/50 dark:border-zinc-700/50">
                                <div
                                    className={`bg-gradient-to-r ${gradientFrom} ${gradientTo} h-full rounded-full ${shadowColor} transition-all duration-1000`}
                                    style={{ width: `${usagePercent}%` }}
                                />
                            </div>
                        </div>
                    </div>
                    <p className="text-[15px] text-gray-500 dark:text-zinc-400 font-medium tracking-wide">
                        Manage files you have sent safely and securely.
                    </p>

                    {/* <div className="flex bg-gray-50/80 dark:bg-zinc-800/80 p-1 rounded-xl w-fit border border-gray-100 dark:border-zinc-800/50 mt-2">
                        {[
                            { id: 'all', label: 'All Links' },
                            { id: 'paid', label: 'Paid Links' }
                        ].map((tab) => (
                            <button
                                key={tab.id}
                                onClick={() => setActiveSubTab(tab.id)}
                                className={`px-4 py-1.5 rounded-lg text-[12px] font-bold transition-all ${activeSubTab === tab.id ? 'bg-white dark:bg-zinc-700 text-gray-900 dark:text-white shadow-sm' : 'text-gray-500 dark:text-zinc-400 hover:text-gray-700 dark:hover:text-zinc-300'}`}
                            >
                                {tab.label}
                            </button>
                        ))}
                    </div> */}
                </div>


                <div className="relative w-full md:w-[360px] group">
                    <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                        <Search className="h-[18px] w-[18px] text-gray-400 dark:text-zinc-500 group-focus-within:text-[#2e3d8e] dark:group-focus-within:text-blue-400 transition-colors" />
                    </div>
                    <input
                        type="text"
                        placeholder="Search transfers or emails..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="w-full pl-11 pr-4 py-3 bg-white dark:bg-zinc-900 border border-gray-100 dark:border-zinc-800 rounded-2xl text-[14px] text-gray-800 dark:text-zinc-200 outline-none focus:border-[#2e3d8e] dark:focus:border-blue-500 focus:ring-4 focus:ring-[#2e3d8e]/10 dark:focus:ring-blue-500/10 transition-all shadow-sm placeholder:text-gray-400 dark:placeholder:text-zinc-500 font-medium"
                    />
                </div>
            </div>

            {/* Cards Container */}
            <div className="grid grid-cols-1 gap-4">
                {/* Active Cloud Imports */}
                {uploadsData?.activeImports?.length > 0 && uploadsData.activeImports.map((job) => (
                    <div
                        key={job._id}
                        className="group bg-blue-50/30 dark:bg-blue-900/10 border border-blue-100 dark:border-blue-900/30 rounded-2xl p-4 shadow-sm relative flex flex-col md:flex-row items-start md:items-center justify-between gap-4"
                    >
                        <div className="flex items-center gap-4 w-full md:w-auto z-10">
                            <div className="w-10 h-10 rounded-xl bg-white dark:bg-zinc-800 flex items-center justify-center flex-shrink-0 border border-blue-100 dark:border-zinc-700 shadow-sm relative">
                                <CloudUpload className="w-5 h-5 text-blue-500" />
                                <div className="absolute inset-0 rounded-xl border border-blue-400 animate-ping opacity-20"></div>
                            </div>
                            <div className="flex flex-col gap-1 flex-1 min-w-0">
                                <div className="flex items-center gap-2">
                                    <h3 className="text-[14px] sm:text-[15px] font-black text-gray-900 dark:text-white truncate">
                                        Importing from {job.sourceType === 'gdrive' ? 'Google Drive' : 'Cloud'}...
                                    </h3>
                                    <span className="text-[9px] uppercase font-black tracking-widest text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-500/10 px-1.5 py-0.5 rounded border border-blue-100 dark:border-blue-500/20 hidden sm:inline-block">Processing</span>
                                </div>
                                <div className="flex flex-wrap items-center gap-x-2 text-[12px] font-bold text-gray-500 dark:text-zinc-400">
                                    <div className={`${job.recevierEmails?.length > 0 ? 'text-indigo-600 dark:text-blue-400 max-w-[180px] truncate' : 'text-gray-400 dark:text-zinc-500 italic'}`}>
                                        {job.recevierEmails?.length > 0 ? job.recevierEmails.join(', ') : 'Link Transfer'}
                                    </div>
                                    {job.totalBytes > 0 && (
                                        <>
                                            <span className="text-gray-300 dark:text-zinc-700 hidden sm:inline">•</span>
                                            <div className="flex items-center gap-1.5 text-gray-600 dark:text-zinc-400">
                                                <HardDrive className="w-3 h-3 text-gray-400" />
                                                <span>{formatBytes(job.totalBytes)}</span>
                                            </div>
                                        </>
                                    )}
                                </div>
                            </div>
                        </div>

                        <div className="flex flex-col md:flex-row items-center gap-4 w-full md:w-auto z-10 pt-3 md:pt-0 border-t md:border-t-0 border-blue-100/50 dark:border-blue-900/30">
                            <div className="w-full md:w-48 mb-2 md:mb-0 md:mr-2">
                                <div className="flex items-center justify-between mb-1">
                                    <span className="text-[10px] font-bold text-blue-600 dark:text-blue-400 uppercase tracking-wider">{job.status === 'pending' ? 'Starting up' : 'Processing'}</span>
                                    <span className="text-[10px] font-bold text-blue-600 dark:text-blue-400">{job.progress || 0}%</span>
                                </div>
                                <div className="h-1.5 w-full bg-blue-100 dark:bg-zinc-800 rounded-full overflow-hidden">
                                    <div
                                        className="h-full bg-gradient-to-r from-blue-400 to-blue-600 rounded-full transition-all duration-500 ease-out relative"
                                        style={{ width: `${Math.max(job.progress || 0, 5)}%` }}
                                    >
                                        <div className="absolute inset-0 bg-white/20 animate-[shimmer_2s_infinite]"></div>
                                    </div>
                                </div>
                            </div>

                            <div className="flex flex-wrap items-center gap-2 text-[11px] sm:text-[12px] font-bold w-full md:w-auto justify-between md:justify-end">
                                <div className="flex items-center gap-1.5 text-blue-700 dark:text-blue-300 bg-blue-50/80 dark:bg-blue-900/20 px-2 py-1 rounded-md border border-blue-100/50 dark:border-blue-800/30" title="Expire In">
                                    <Clock className="w-3.5 h-3.5 text-blue-500 dark:text-blue-400" />
                                    <span>{getExpireInLabel(job)}</span>
                                </div>

                                <div className="flex items-center gap-1.5 text-blue-500 dark:text-blue-400 bg-blue-50/80 dark:bg-blue-900/20 px-2 py-1 rounded-md border border-blue-100/50 dark:border-blue-800/30" title="Started On">
                                    <Calendar className="w-3.5 h-3.5" />
                                    <span>{new Date(job.createdAt).toLocaleDateString()}</span>
                                </div>
                                <button
                                    onClick={() => handleCancelImport(job._id)}
                                    disabled={cancelingJobIds.has(job._id)}
                                    className="flex items-center justify-center w-7 h-7 text-red-500 hover:text-white bg-red-50 hover:bg-red-500 dark:bg-red-500/10 dark:hover:bg-red-600 rounded-md transition-colors border border-red-100 dark:border-red-500/20"
                                    title="Cancel Import"
                                >
                                    {cancelingJobIds.has(job._id) ? <span className="w-3.5 h-3.5 border-[1.5px] border-red-500 border-t-transparent rounded-full animate-spin" /> : <X className="w-3.5 h-3.5" />}
                                </button>
                            </div>
                        </div>
                    </div>
                ))}



                {isLoading ? (
                    <div className="flex flex-col items-center justify-center p-20 bg-white dark:bg-zinc-900 rounded-3xl border border-dashed border-gray-200 dark:border-zinc-800 gap-4">
                        <div className="w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full animate-spin" />
                        <p className="text-gray-500 dark:text-zinc-400 font-bold">Loading your transfers...</p>
                    </div>
                ) : uploads.length === 0 ? (
                    <div className="flex flex-col items-center justify-center p-20 bg-white dark:bg-zinc-900 rounded-3xl border border-dashed border-gray-200 dark:border-zinc-800 gap-4 text-center">
                        <div className="w-20 h-20 rounded-full bg-gray-50 dark:bg-zinc-800 flex items-center justify-center">
                            <CloudUpload className="w-10 h-10 text-gray-300 dark:text-zinc-600" />
                        </div>
                        <div>
                            <h3 className="text-xl font-black text-gray-900 dark:text-white">No uploads found</h3>
                            <p className="text-gray-500 dark:text-zinc-400 font-medium mt-1">Start by sending your first file transfer!</p>
                        </div>
                    </div>
                ) : uploads.map((upload, idx) => {
                    const isVideoKey = (key) =>
                        typeof key === 'string' && /\.(mp4|mov|avi|wmv|flv|webm|mkv|m4v)$/i.test(key);

                    const videoFiles = upload.files?.filter(f => {
                        const key = typeof f === 'string' ? f : (f?.key || f?.objectKey);
                        return key && isVideoKey(key) && !key.includes('TRANSFER_ID');
                    }) || [];

                    const isTranscoding = (upload.uploadType === 'Videos' || upload.type === 'Video') &&
                        upload.status !== 'destroyed' &&
                        upload.status !== 'deleted' &&
                        upload.status !== 'expired' && (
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
                            key={upload._id || idx}
                            className={`group bg-white dark:bg-zinc-900/50 border border-[#E8ECF2] dark:border-zinc-800 rounded-[12px] p-[11px] md:p-2 shadow-sm hover:shadow-md hover:shadow-[#2e3d8e]/5 dark:hover:shadow-blue-900/10 transition-all duration-300 relative flex flex-col md:flex-row md:items-center justify-between gap-0 md:gap-4 mb-2 ${itemToDelete === upload._id ? 'z-50' : 'z-10 hover:z-20'}`}
                        >
                            <div className="absolute inset-0 rounded-[12px] bg-gradient-to-r from-[#2b3a8c]/[0.02] dark:from-[#2e3d8e]/[0.05] to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none" />

                            <div className="flex flex-col md:flex-row md:items-center w-full md:w-auto z-10">
                                <div className="flex items-start md:items-center gap-2.5 md:gap-4 w-full">
                                    <div className={`w-[34px] h-[34px] md:w-7 md:h-7 rounded-[9px] md:rounded-md flex items-center justify-center flex-shrink-0 relative transition-all duration-300 group-hover:rotate-3 border overflow-hidden ${getUploadIconMeta(upload).ring}`}>
                                        {(() => {
                                            const iconMeta = getUploadIconMeta(upload);
                                            const UploadIcon = iconMeta.icon;
                                            return (
                                                <UploadIcon
                                                    className={`w-[16px] h-[16px] md:w-4 md:h-4 ${iconMeta.tone} transition-transform group-hover:scale-110 relative z-10`}
                                                    strokeWidth={2.15}
                                                />
                                            );
                                        })()}
                                    </div>

                                    <div className="flex flex-col flex-1 min-w-0">
                                        <div className="flex items-center gap-1.5 md:gap-2">
                                            <h3 className="text-[14px] sm:text-[15px] font-bold md:font-black text-[#0F172A] dark:text-white truncate tracking-tight max-w-[150px] sm:max-w-[300px] flex items-center gap-1">
                                                {upload.isDownloadAble && (
                                                    <RestrictedDownload className="w-[12px] h-[12px] md:w-[14px] md:h-[14px] text-slate-800 dark:text-gray-400 shrink-0" title="Download Restricted" />
                                                )}
                                                <span className="truncate">{upload.shortId || upload.message || upload.fileName || upload.name || 'Untitled'}</span>
                                            </h3>
                                            {isTranscoding ? (
                                                <div className="flex items-center gap-2">
                                                    <span className="text-[8px] md:text-[9px] uppercase font-bold md:font-black tracking-widest text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-500/10 px-1.5 py-0.5 rounded border border-indigo-100 dark:border-indigo-500/20">Transcoding</span>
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
                                            ) : upload.status === 'destroyed' ? (
                                                <span className="text-[8px] md:text-[9px] uppercase font-bold tracking-[0.05em] text-[#DC2626] md:text-red-600 dark:text-red-400 bg-[rgba(239,68,68,0.08)] md:bg-red-50 dark:bg-red-500/10 px-1.5 py-0.5 rounded md:border md:border-red-100 dark:border-red-500/20">Destroyed</span>
                                            ) : (
                                                <span className="text-[8px] md:text-[9px] uppercase font-bold tracking-[0.05em] text-[#16A34A] md:text-emerald-600 dark:text-emerald-400 bg-[rgba(34,197,94,0.1)] md:bg-emerald-50 dark:bg-emerald-500/10 px-1.5 py-0.5 rounded md:border md:border-emerald-100 dark:border-emerald-500/20">Active</span>
                                            )}
                                            {upload.scope === 'team' && (
                                                <span className="text-[8px] md:text-[9px] font-semibold text-[#2e3d8e] dark:text-blue-400 bg-blue-50 dark:bg-blue-500/10 px-1.5 py-0.5 rounded border border-blue-100 dark:border-blue-500/20">
                                                    Team
                                                </span>
                                            )}
                                            {upload.importedFrom === 'Google Drive' && (
                                                <div className="flex items-center gap-1 text-[8px] md:text-[10px] font-black bg-zinc-50 dark:bg-zinc-800/80 text-zinc-700 dark:text-zinc-300 px-1.5 py-0.5 rounded border border-zinc-200 dark:border-zinc-700 transition-all hover:bg-zinc-100 dark:hover:bg-zinc-700" title="Imported from Google Drive">
                                                    <img src={googleDrivePng} alt="Drive" className="w-[10px] h-[10px] md:w-3.5 md:h-3.5 object-contain" />
                                                    <span className="tracking-wider">Drive</span>
                                                </div>
                                            )}
                                            {upload.importedFrom && upload.importedFrom !== 'Google Drive' && (
                                                <div className="flex items-center gap-1 text-[8px] md:text-[10px] font-black bg-zinc-50 dark:bg-zinc-800/80 text-zinc-700 dark:text-zinc-300 px-1.5 py-0.5 rounded border border-zinc-200 dark:border-zinc-700 transition-all hover:bg-zinc-100 dark:hover:bg-zinc-700" title={`Imported from ${upload.importedFrom}`}>
                                                    <CloudUpload className="w-[10px] h-[10px] md:w-3.5 md:h-3.5 text-sky-500" />
                                                    <span className="tracking-wider">{upload.importedFrom}</span>
                                                </div>
                                            )}
                                            {upload.password && (
                                                <div className="flex items-center gap-1.5 text-[8px] md:text-[10px] font-black bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 px-1.5 py-0.5 rounded border border-zinc-200 dark:border-zinc-700 cursor-pointer transition-all hover:bg-zinc-200 dark:hover:bg-zinc-700" onClick={(e) => handleCopyPassword(e, upload._id, upload.password)} title="Click to copy password">
                                                    <Lock className="w-[10px] h-[10px] md:w-3 md:h-3" />
                                                    {copiedPasswordId === upload._id ? (
                                                        <>
                                                            <span className="tracking-wider text-emerald-500">{upload.password}</span>
                                                            <Check className="w-[10px] h-[10px] md:w-3 md:h-3 ml-0.5 text-emerald-500" />
                                                        </>
                                                    ) : (
                                                        <>
                                                            <span className="tracking-wider">********</span>
                                                            <Copy className="w-[10px] h-[10px] md:w-3 md:h-3 ml-0.5 opacity-50" />
                                                        </>
                                                    )}
                                                </div>
                                            )}
                                        </div>
                                        <div className="flex items-center gap-1.5 mt-[2px] md:mt-0 text-[11.5px] md:text-[12px] font-semibold text-[#475569] dark:text-zinc-400">
                                            <div className={`${upload.recevierEmails?.length > 0 ? 'text-[#2C50CC] dark:text-blue-400 font-semibold' : 'text-[#94A3B8] dark:text-zinc-500 italic font-medium'} truncate max-w-[150px] md:max-w-[180px]`}>
                                                {upload.recevierEmails?.length > 0 ? upload.recevierEmails.join(', ') : 'Link Transfer'}
                                            </div>
                                            <div className="flex items-center gap-[4px] font-semibold text-[#475569] dark:text-zinc-400 ml-auto md:ml-0 md:before:content-['•'] md:before:text-gray-300 md:before:mr-1">
                                                <HardDrive className="hidden md:block w-3 h-3 text-gray-400" />
                                                <HardDrive className="md:hidden w-[12px] h-[12px] text-[#A3AAB8] dark:text-zinc-500" />
                                                <span>{formatBytes(upload.totalSize)}</span>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {upload.message && upload.message !== upload.shortId && (
                                <div className="w-full md:absolute md:left-1/2 md:top-1/2 md:-translate-x-1/2 md:-translate-y-1/2 md:w-auto flex justify-center z-10 pointer-events-none mt-[5px] md:mt-0">
                                    <div className="inline-flex items-center gap-2 rounded-full border border-gray-100 dark:border-zinc-800 bg-gray-50/90 dark:bg-zinc-900/75 px-3 py-1.5 max-w-[300px] shadow-sm pointer-events-auto">
                                        <p className="text-[12px] text-gray-700 dark:text-zinc-200 italic font-medium truncate">
                                            "{upload.message}"
                                        </p>
                                    </div>
                                </div>
                            )}

                            <div className="flex items-center justify-between md:justify-end gap-3 md:gap-4 w-full md:w-auto z-10 mt-[9px] md:mt-0 pt-[9px] md:pt-0 border-t border-[#F0F2F6] md:border-t-0 dark:border-zinc-800">

                                <div className="flex items-center gap-[12px] md:gap-1.5 text-[11px] md:text-[12px] font-semibold md:font-medium text-[#64748B] md:text-gray-500 dark:text-zinc-400">
                                    <div className="flex items-center gap-[4px] md:gap-1.5" title="Downloads">
                                        <DownloadCloud className="w-[13px] h-[13px] md:w-3.5 md:h-3.5 text-[#2C50CC] md:text-current dark:text-blue-400" />
                                        <span>{upload.downloadCount || 0}</span>
                                    </div>

                                    <div className="flex items-center gap-[4px] md:gap-1.5" title="Expire In">
                                        <Clock className="w-[13px] h-[13px] md:w-3.5 md:h-3.5 text-[#2C50CC] md:text-current dark:text-blue-400" />
                                        <span>{getExpireInLabel(upload)}</span>
                                    </div>

                                    {(upload.price > 0 || upload.isLocked) && (
                                        <>
                                            <div className="flex items-center gap-[4px] md:gap-1.5 text-emerald-600 dark:text-emerald-400" title="Price">
                                                <DollarSign className="w-[13px] h-[13px] md:w-3.5 md:h-3.5" />
                                                <span>{upload.price?.toFixed(2) || '0.00'}</span>
                                            </div>
                                            <div className="flex items-center gap-[4px] md:gap-1.5 text-[#2C50CC] md:text-[#2e3d8e] dark:text-blue-400" title="Total revenue">
                                                <span>${Number(upload.revenue ?? 0).toFixed(2)}</span>
                                                {(upload.paidSales ?? 0) > 0 ? (
                                                    <span className="text-[10px] text-zinc-500 hidden md:inline">({upload.paidSales} sale{upload.paidSales === 1 ? '' : 's'})</span>
                                                ) : null}
                                            </div>
                                        </>
                                    )}

                                    <div className="flex items-center gap-[4px] md:gap-1.5 text-[#94A3B8] md:text-gray-500 dark:text-zinc-400" title="Sent On">
                                        <Calendar className="w-[13px] h-[13px] md:w-3.5 md:h-3.5 text-[#A3AAB8] md:text-current" />
                                        <span className="hidden md:inline">{new Date(upload.createdAt).toLocaleDateString()}</span>
                                        <span className="md:hidden">{new Date(upload.createdAt).getDate()}/{new Date(upload.createdAt).getMonth() + 1}</span>
                                    </div>
                                </div>

                                <div className="flex items-center justify-end gap-[12px] md:gap-1.5">
                                    <button
                                        onClick={() => {
                                            setSelectedUpload(upload);
                                            setIsPreviewOpen(true);
                                        }}
                                        className="w-[15px] h-[15px] md:w-8 md:h-8 flex items-center justify-center text-[#A3AAB8] md:text-gray-400 hover:text-[#475569] md:hover:text-[#2e3d8e] dark:text-zinc-500 dark:hover:text-blue-400 md:hover:bg-blue-50 md:dark:hover:bg-[var(--sbc-primary-700)]/10 md:rounded-lg transition-colors"
                                        title="Preview"
                                    >
                                        <Eye className="w-full h-full md:w-[16px] md:h-[16px]" />
                                    </button>

                                    {upload.password && (
                                        <button
                                            onClick={() => {
                                                setSelectedUploadForPassword(upload);
                                                setIsChangePasswordModalOpen(true);
                                            }}
                                            className="w-[15px] h-[15px] md:w-8 md:h-8 flex items-center justify-center text-[#A3AAB8] md:text-gray-400 hover:text-[#475569] md:hover:text-emerald-600 dark:text-zinc-500 dark:hover:text-emerald-400 md:hover:bg-emerald-50 md:dark:hover:bg-emerald-500/10 md:rounded-lg transition-colors"
                                            title="Change Password"
                                        >
                                            <KeyRound className="w-full h-full md:w-[16px] md:h-[16px]" />
                                        </button>
                                    )}

                                    {(upload.price > 0 || upload.isLocked) && (
                                        <>
                                            <button
                                                onClick={() => navigate(`/my-account/stats/${upload.shortId}`)}
                                                className="w-[15px] h-[15px] md:w-8 md:h-8 flex items-center justify-center text-[#A3AAB8] md:text-gray-400 hover:text-[#475569] md:hover:text-indigo-600 dark:text-zinc-500 dark:hover:text-indigo-400 md:hover:bg-indigo-50 md:dark:hover:bg-indigo-500/10 md:rounded-lg transition-colors"
                                                title="Stats"
                                            >
                                                <BarChart2 className="w-full h-full md:w-[16px] md:h-[16px]" />
                                            </button>

                                            <button
                                                onClick={() => {
                                                    setPaidModalUpload(upload);
                                                    setPaidModalProduct(paidProductByTransfer.get(String(upload._id)) || null);
                                                    setPaidModalOpen(true);
                                                }}
                                                className="w-[15px] h-[15px] md:w-8 md:h-8 flex items-center justify-center text-[#A3AAB8] md:text-gray-400 hover:text-[#475569] md:hover:text-emerald-600 dark:text-zinc-500 dark:hover:text-emerald-400 md:hover:bg-emerald-50 md:dark:hover:bg-emerald-500/10 md:rounded-lg transition-colors"
                                                title="Edit paid link"
                                            >
                                                <Edit2 className="w-full h-full md:w-[16px] md:h-[16px]" />
                                            </button>
                                        </>
                                    )}

                                    {!upload.price && !upload.isLocked && !upload._id?.startsWith?.('dummy') && (
                                        <button
                                            onClick={() => {
                                                setPaidModalUpload(upload);
                                                setPaidModalProduct(null);
                                                setPaidModalOpen(true);
                                            }}
                                            className="hidden md:flex items-center gap-1 px-2 py-1 text-[10px] font-bold uppercase tracking-wide text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-500/10 rounded-lg"
                                            title="Create paid link"
                                        >
                                            <DollarSign className="w-3 h-3" /> Sell
                                        </button>
                                    )}

                                    {copiedLinkId === upload.shortId ? (
                                        <span className="h-11 px-2 flex items-center justify-center text-emerald-600 text-[11px] font-bold uppercase tracking-wide">
                                            Copied
                                        </span>
                                    ) : (
                                        <SbcIconButton
                                            plain
                                            name="copy"
                                            size="sm"
                                            ariaLabel="Copy link"
                                            onClick={() => handleCopyLink(upload.shortId, upload.message)}
                                        />
                                    )}

                                    <div className="relative z-20 md:z-auto">
                                        <button
                                            onClick={() => handleDeleteClick(upload._id)}
                                            className="w-[15px] h-[15px] md:w-8 md:h-8 flex items-center justify-center text-[#A3AAB8] md:text-gray-400 hover:text-[#EF4444] md:hover:text-red-600 dark:text-zinc-500 dark:hover:text-red-400 md:hover:bg-red-50 md:dark:hover:bg-red-500/10 md:rounded-lg transition-colors"
                                            title="Delete Transfer"
                                        >
                                            <Trash2 className="w-full h-full md:w-[16px] md:h-[16px]" />
                                        </button>

                                        <AnimatePresence>
                                            {itemToDelete === upload._id && (
                                                <motion.div
                                                    initial={{ opacity: 0, y: 5, scale: 0.95 }}
                                                    animate={{ opacity: 1, y: 0, scale: 1 }}
                                                    exit={{ opacity: 0, y: 5, scale: 0.95 }}
                                                    className="absolute bottom-full right-[-8px] md:right-0 mb-3 w-[220px] bg-white dark:bg-zinc-800 rounded-lg shadow-[0_6px_16px_0_rgba(0,0,0,0.08),0_3px_6px_-4px_rgba(0,0,0,0.12),0_9px_28px_8px_rgba(0,0,0,0.05)] p-4 z-[100]"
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
                                onChange={(e) => {
                                    setLimit(Number(e.target.value));
                                    setPage(1);
                                }}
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
                        <div className="flex items-center gap-1 sm:gap-2 bg-white dark:bg-zinc-900 p-1 rounded-2xl shadow-sm border border-gray-100 dark:border-zinc-800 max-w-full overflow-x-auto no-scrollbar">
                            <button
                                onClick={() => setPage(prev => Math.max(prev - 1, 1))}
                                disabled={page === 1}
                                className={`shrink-0 px-3 sm:px-4 py-1.5 sm:py-2 text-[12px] sm:text-[13px] font-semibold rounded-xl transition-all ${page === 1 ? 'text-gray-300 dark:text-zinc-700 cursor-not-allowed' : 'text-gray-700 dark:text-zinc-300 hover:bg-gray-50 dark:hover:bg-zinc-800 active:scale-95'}`}
                            >
                                Prev
                            </button>
                            <div className="flex items-center gap-1 shrink-0">
                                {(() => {
                                    const getPageNumbers = (currentPage, totalPages) => {
                                        if (totalPages <= 7) return [...Array(totalPages)].map((_, i) => i + 1);
                                        if (currentPage <= 4) return [1, 2, 3, 4, 5, '...', totalPages];
                                        if (currentPage >= totalPages - 3) return [1, '...', totalPages - 4, totalPages - 3, totalPages - 2, totalPages - 1, totalPages];
                                        return [1, '...', currentPage - 1, currentPage, currentPage + 1, '...', totalPages];
                                    };
                                    return getPageNumbers(page, totalPages).map((p, i) => (
                                        p === '...' ? (
                                            <span key={`dots-${i}`} className="shrink-0 w-7 h-7 sm:w-9 sm:h-9 flex items-center justify-center text-[12px] sm:text-[13px] font-bold text-gray-400 dark:text-zinc-500">...</span>
                                        ) : (
                                            <button
                                                key={p}
                                                onClick={() => setPage(p)}
                                                className={`shrink-0 w-7 h-7 sm:w-9 sm:h-9 flex items-center justify-center text-[12px] sm:text-[13px] font-bold rounded-xl transition-all ${page === p ? 'text-white bg-[var(--sbc-primary-600)] dark:bg-[var(--sbc-primary-600)] shadow-md shadow-[#2e3d8e]/20 dark:shadow-blue-900/20' : 'text-gray-700 dark:text-zinc-300 hover:bg-gray-50 dark:hover:bg-zinc-800'}`}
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
                                className={`shrink-0 px-3 sm:px-4 py-1.5 sm:py-2 text-[12px] sm:text-[13px] font-semibold rounded-xl transition-all ${page === totalPages ? 'text-gray-300 dark:text-zinc-700 cursor-not-allowed' : 'text-gray-700 dark:text-zinc-300 hover:bg-gray-50 dark:hover:bg-zinc-800 active:scale-95'}`}
                            >
                                Next
                            </button>
                        </div>
                    )}
                </div>
            )}
            <PreviewModal
                isOpen={isPreviewOpen}
                onClose={() => setIsPreviewOpen(false)}
                files={specificUploadData?.data?.files || selectedUpload?.files || []}
                transferId={selectedUpload?.shortId}
                password={selectedUpload?.password}
                isDriveTransfer={selectedUpload?.importedFrom === 'Google Drive'}
                status={selectedUpload?.status}
            />

            <LinkCopiedModal
                isOpen={isCopyModalOpen}
                onClose={() => setIsCopyModalOpen(false)}
                link={copiedLink}
            />

            <ChangeTransferPasswordModal
                isOpen={isChangePasswordModalOpen}
                onClose={() => {
                    setIsChangePasswordModalOpen(false);
                    setSelectedUploadForPassword(null);
                }}
                transferId={selectedUploadForPassword?.shortId}
            />

            <PaidProductModal
                open={paidModalOpen}
                upload={paidModalUpload}
                existingProduct={paidModalProduct}
                onClose={() => setPaidModalOpen(false)}
            />
        </div>
    );
};

export default UploadsTab;
