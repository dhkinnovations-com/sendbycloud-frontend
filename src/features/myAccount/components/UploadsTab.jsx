import {
    useState,
    useEffect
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
    AlertCircle
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import PreviewModal from '../../../shared/components/PreviewModal';
import LinkCopiedModal from '../../../shared/components/LinkCopiedModal';
import { motion, AnimatePresence } from 'framer-motion';
import {
    useAllUploadsQuery,
    useDeleteUploadMutation
} from '../api/myUploads';
import {
    useUserStorageQuery,
    useSettingsApiQuery
} from '../../auth/api/auth';
import { useCancelImportJobMutation } from '../../home/api/homeApi';
import { formatBytes } from '../../../shared/utils/formatBytes';

const UploadsTab = () => {
    const navigate = useNavigate();
    const [selectedUpload, setSelectedUpload] = useState(null);
    const [isPreviewOpen, setIsPreviewOpen] = useState(false);
    const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
    const [itemToDelete, setItemToDelete] = useState(null);
    const [optimisticallyDeletedIds, setOptimisticallyDeletedIds] = useState(new Set());
    const [isCopyModalOpen, setIsCopyModalOpen] = useState(false);
    const [copiedLink, setCopiedLink] = useState('');
    const [searchQuery, setSearchQuery] = useState('');
    const [activeSubTab, setActiveSubTab] = useState('all');
    const [appliedSearch, setAppliedSearch] = useState('');
    const [page, setPage] = useState(1);
    const [limit, setLimit] = useState(10);
    const [copiedPasswordId, setCopiedPasswordId] = useState(null);
    const [isPolling, setIsPolling] = useState(false);
    const { data: uploadsData, isLoading, isError } = useAllUploadsQuery({
        search: appliedSearch,
        page,
        limit
    }, {
        pollingInterval: isPolling ? 3000 : 0
    });
    const { data: storageData } = useUserStorageQuery();
    const { data: globalSettings } = useSettingsApiQuery();
    const [deleteUpload, { isLoading: isDeleting }] = useDeleteUploadMutation();
    const [cancelImportJob] = useCancelImportJobMutation();
    const [cancelingJobIds, setCancelingJobIds] = useState(new Set());

    useEffect(() => {
        const hasActiveImports = uploadsData?.activeImports?.length > 0;
        const hasActiveTranscodes = uploadsData?.data?.some(upload =>
            upload.uploadType === 'Videos' && upload.files?.some(f => f.transcoding)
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

    const dummyPaidLinks = [
        // {
        //     _id: 'dummy-paid-1',
        //     shortId: 'react-course',
        //     message: 'React Mastery Course Bundle',
        //     status: 'active',
        //     price: 25.00,
        //     isLocked: true,
        //     totalSize: 1024 * 1024 * 150, 
        //     downloadCount: 24,
        //     createdAt: '2024-03-20T10:00:00.000Z'
        // },
        // {
        //     _id: 'dummy-paid-2',
        //     shortId: 'ui-kit-v2',
        //     message: 'SendByCloud Full UI Kit',
        //     status: 'active',
        //     price: 15.00,
        //     isLocked: true,
        //     totalSize: 1024 * 1024 * 45,
        //     downloadCount: 12,
        //     createdAt: '2024-03-18T14:30:00.000Z'
        // }
    ];

    const baseData = [...(uploadsData?.data || []), ...dummyPaidLinks];

    const uploads = baseData.filter(upload => {
        if (optimisticallyDeletedIds.has(upload._id)) return false;
        if (activeSubTab === 'paid') return upload.price > 0 || upload.isLocked;
        return true;
    });

    const getExpireInLabel = (upload) => {
        const value = upload?.expireIn || upload?.expiresIn || upload?.expire || '7d';
        return String(value);
    };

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
        ? (uploadsData?.pagination?.total || uploadsData?.totalFiles || 0) + dummyPaidLinks.length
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

    const handleCopyLink = (shortId) => {
        if (!shortId) return;
        const link = `${window.location.origin}/${shortId}`;
        navigator.clipboard.writeText(link)
            .then(() => {
                setCopiedLink(link);
                setIsCopyModalOpen(true);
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

    const settings = globalSettings?.settings || {};
    const storageUsed = Math.max(storageData?.storage || settings.storageUsed || 0, 0);

    const tier = settings.tier || 'free';
    const storageString = storageData?.userStorage || settings.storage || (tier === 'premium' ? '30 GB' : '7 GB');
    const storageLimitBytes = parseStorageString(storageString);
    // Cap usage display
    const cappedStorageUsed = Math.min(storageUsed, storageLimitBytes);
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
                    <div className="flex flex-row justify-between items-center xl:flex-row xl:items-center gap-4 xl:gap-6">
                        <h1 className="text-2xl sm:text-3xl md:text-4xl font-extrabold text-gray-900 dark:text-white tracking-tight">My Uploads</h1>
                        
                        {/* Desktop Storage Box */}
                        <div className="hidden md:inline-flex flex-col sm:flex-row items-start sm:items-center gap-4 bg-white dark:bg-zinc-900 border border-gray-100 dark:border-zinc-800 rounded-3xl sm:rounded-full px-5 py-3 sm:px-6 shadow-sm shrink-0 group/storage">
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

                        {/* Mobile Storage Info */}
                        <div className="flex md:hidden flex-col items-end gap-1.5 shrink-0">
                            <div className="text-[13px] font-bold">
                                <span className="text-[#2e3d8e] dark:text-blue-400">{formatBytes(cappedStorageUsed)}</span>
                                <span className="text-gray-500 dark:text-zinc-500 font-medium"> / {storageString}</span>
                            </div>
                            <div className="w-32 h-1.5 bg-gray-200 dark:bg-zinc-800 rounded-full overflow-hidden">
                                <div
                                    className={`bg-gradient-to-r ${gradientFrom} ${gradientTo} h-full rounded-full transition-all duration-1000`}
                                    style={{ width: `${usagePercent}%` }}
                                />
                            </div>
                        </div>
                    </div>
                    <p className="hidden md:block text-[15px] text-gray-500 dark:text-zinc-400 font-medium tracking-wide">Manage files you have sent safely and securely.</p>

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
                                        Importing from {job.sourceType === 'gdrive' ? 'Google Drive' : job.sourceType === 'dropbox' ? 'Dropbox' : 'Cloud'}...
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
                    const isTranscoding = upload.uploadType === 'Videos' && upload.files?.some(f => f.transcoding);
                    const transcodingFiles = upload.files?.filter(f => f.transcoding) || [];
                    const avgProgress = transcodingFiles.length > 0
                        ? transcodingFiles.reduce((acc, f) => acc + (f.transcodeProgress || 0), 0) / transcodingFiles.length
                        : 0;

                    return (
                        <div
                            key={upload._id || idx}
                            className={`group bg-white dark:bg-zinc-900/50 border border-gray-100/80 dark:border-zinc-800 rounded-2xl p-2 shadow-sm hover:shadow-md hover:shadow-[#2e3d8e]/5 dark:hover:shadow-blue-900/10 transition-all duration-300 relative flex flex-col md:flex-row items-start md:items-center justify-between gap-4 ${itemToDelete === upload._id ? 'z-50' : 'z-10 hover:z-20'}`}
                        >
                            <div className="absolute inset-0 rounded-2xl bg-gradient-to-r from-[#2b3a8c]/[0.02] dark:from-[#2e3d8e]/[0.05] to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none" />

                            <div className="flex items-start md:items-center gap-4 w-full md:w-auto z-10">
                                <div className={`w-12 h-12 md:w-7 md:h-7 rounded-[14px] md:rounded-md flex items-center justify-center flex-shrink-0 relative transition-all duration-300 group-hover:rotate-3 border overflow-hidden ${getUploadIconMeta(upload).ring}`}>
                                    {(() => {
                                        const iconMeta = getUploadIconMeta(upload);
                                        const UploadIcon = iconMeta.icon;
                                        return (
                                            <UploadIcon
                                                className={`w-6 h-6 md:w-4 md:h-4 ${iconMeta.tone} transition-transform group-hover:scale-110 relative z-10`}
                                                strokeWidth={2.15}
                                            />
                                        );
                                    })()}
                                </div>

                                <div className="flex flex-col gap-1 flex-1 min-w-0">
                                    <div className="flex items-center gap-2">
                                        <h3 className="text-[14px] sm:text-[15px] font-black text-gray-900 dark:text-white truncate tracking-tight max-w-[200px] sm:max-w-[300px]">
                                            {upload.shortId || upload.message || upload.fileName || upload.name || 'Untitled'}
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
                                        ) : upload.status === 'destroyed' ? (
                                            <span className="text-[9px] uppercase font-black tracking-widest text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-500/10 px-1.5 py-0.5 rounded border border-red-100 dark:border-red-500/20 inline-block">Destroyed</span>
                                        ) : (
                                            <span className="text-[9px] uppercase font-black tracking-widest text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-500/10 px-1.5 py-0.5 rounded border border-emerald-100 dark:border-emerald-500/20 inline-block">ACTIVE</span>
                                        )}
                                        {upload.importedFrom === 'Google Drive' && (
                                            <div
                                                className="flex items-center gap-1 text-[10px] font-black bg-zinc-50 dark:bg-zinc-800/80 text-zinc-700 dark:text-zinc-300 px-1.5 py-0.5 rounded border border-zinc-200 dark:border-zinc-700 transition-all hover:bg-zinc-100 dark:hover:bg-zinc-700"
                                                title="Imported from Google Drive"
                                            >
                                                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" className="w-3.5 h-3.5">
                                                    <path fill="#FFC107" d="M17 6l-6 10.5 15.5 26.5h12L23 16.5z" />
                                                    <path fill="#1976D2" d="M38.5 43l-15.5-26.5-6 10.5L32.5 43z" />
                                                    <path fill="#4CAF50" d="M17 6h24l-6 10.5H11z" />
                                                </svg>
                                                <span className="tracking-wider">Drive</span>
                                            </div>
                                        )}
                                        {upload.importedFrom === 'Dropbox' && (
                                            <div
                                                className="flex items-center gap-1 text-[10px] font-black bg-zinc-50 dark:bg-zinc-800/80 text-zinc-700 dark:text-zinc-300 px-1.5 py-0.5 rounded border border-zinc-200 dark:border-zinc-700 transition-all hover:bg-zinc-100 dark:hover:bg-zinc-700"
                                                title="Imported from Dropbox"
                                            >
                                                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" className="w-3.5 h-3.5" fill="#0061FF">
                                                    <path d="M12 0L3.6 5.5l5.4 4.3L17.4 5.5 12 0zm0 11.2L3.6 16.7l5.4 4.3 8.4-6.5-5.4-3.3zm0-1.4l8.4-5.5-5.4-4.3L6.6 4.3 12 9.8zm0 1.4l5.4 3.3-8.4 6.5-5.4-4.3L12 9.8zm0 11.5l5.4-4.3H6.6l5.4 4.3z" />
                                                </svg>
                                                <span className="tracking-wider">Dropbox</span>
                                            </div>
                                        )}
                                        {upload.importedFrom && upload.importedFrom !== 'Google Drive' && upload.importedFrom !== 'Dropbox' && (
                                            <div
                                                className="flex items-center gap-1 text-[10px] font-black bg-zinc-50 dark:bg-zinc-800/80 text-zinc-700 dark:text-zinc-300 px-1.5 py-0.5 rounded border border-zinc-200 dark:border-zinc-700 transition-all hover:bg-zinc-100 dark:hover:bg-zinc-700"
                                                title={`Imported from ${upload.importedFrom}`}
                                            >
                                                <CloudUpload className="w-3.5 h-3.5 text-sky-500" />
                                                <span className="tracking-wider">{upload.importedFrom}</span>
                                            </div>
                                        )}
                                        {upload.password && (
                                            <div
                                                className="flex items-center gap-1.5 text-[10px] font-black bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 px-1.5 py-0.5 rounded border border-zinc-200 dark:border-zinc-700 cursor-pointer transition-all hover:bg-zinc-200 dark:hover:bg-zinc-700"
                                                onClick={(e) => handleCopyPassword(e, upload._id, upload.password)}
                                                title="Click to copy password"
                                            >
                                                <Lock className="w-3 h-3" />
                                                {copiedPasswordId === upload._id ? (
                                                    <>
                                                        <span className="tracking-wider text-emerald-500">{upload.password}</span>
                                                        <Check className="w-3 h-3 ml-0.5 text-emerald-500" />
                                                    </>
                                                ) : (
                                                    <>
                                                        <span className="tracking-widest">••••••••</span>
                                                        <Copy className="w-3 h-3 ml-0.5 opacity-50" />
                                                    </>
                                                )}
                                            </div>
                                        )}
                                    </div>
                                    <div className="flex flex-wrap items-center gap-x-2 text-[13px] md:text-[12px] font-bold text-gray-500 dark:text-zinc-400">
                                        <div className={`${upload.recevierEmails?.length > 0 ? 'text-blue-600 dark:text-blue-400 max-w-[180px] truncate' : 'text-gray-400 dark:text-zinc-500 italic'}`}>
                                            {upload.recevierEmails?.length > 0 ? upload.recevierEmails.join(', ') : 'Link Transfer'}
                                        </div>
                                        <span className="text-gray-300 dark:text-zinc-700 hidden md:inline">•</span>
                                        <div className="flex items-center gap-1.5 text-gray-600 dark:text-zinc-400">
                                            <HardDrive className="hidden md:block w-3 h-3 text-gray-400" />
                                            <span>{formatBytes(upload.totalSize)}</span>
                                        </div>
                                    </div>
                                    {upload.message && (
                                        <p className="md:hidden text-[13px] text-gray-400 dark:text-zinc-500 italic font-medium truncate max-w-[250px] mt-0.5">
                                            "{upload.message}"
                                        </p>
                                    )}
                                </div>
                            </div>

                            {upload.message && (
                                <div className="hidden md:flex w-full absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-auto justify-center z-10 pointer-events-none">
                                    <div className="inline-flex items-center gap-2 rounded-full border border-gray-100 dark:border-zinc-800 bg-gray-50/90 dark:bg-zinc-900/75 px-3 py-1.5 max-w-[300px] shadow-sm">
                                        <p className="text-[12px] text-gray-700 dark:text-zinc-200 italic font-medium truncate">
                                            {upload.message}
                                        </p>
                                    </div>
                                </div>
                            )}

                            <div className="flex flex-col md:flex-row items-start md:items-center gap-4 w-full md:w-auto z-10 pt-3 md:pt-0 border-t md:border-t-0 border-gray-100 dark:border-zinc-800">

                                <div className="flex flex-wrap items-center gap-4 md:gap-2 text-[13px] md:text-[12px] font-bold w-full md:w-auto justify-start md:justify-end">

                                    <div className="flex items-center gap-1 md:gap-1.5 text-gray-600 md:text-gray-700 dark:text-zinc-400 dark:md:text-zinc-300 md:bg-gray-50 dark:md:bg-zinc-800/50 md:px-2 md:py-1 md:rounded-md md:border md:border-gray-100/50 dark:md:border-zinc-800/50" title="Downloads">
                                        <DownloadCloud className="w-3.5 h-3.5 text-[#2e3d8e] dark:text-blue-400" />
                                        <span>{upload.downloadCount || 0}</span>
                                    </div>

                                    <div className="flex items-center gap-1 md:gap-1.5 text-gray-600 md:text-gray-700 dark:text-zinc-400 dark:md:text-zinc-300 md:bg-gray-50 dark:md:bg-zinc-800/50 md:px-2 md:py-1 md:rounded-md md:border md:border-gray-100/50 dark:md:border-zinc-800/50" title="Expire In">
                                        <Clock className="hidden md:block w-3.5 h-3.5 text-[#2e3d8e] dark:text-blue-400" />
                                        <span>{getExpireInLabel(upload)}</span>
                                    </div>

                                    {(upload.price > 0 || upload.isLocked) && (
                                        <>
                                            <div className="flex items-center gap-1 md:gap-1.5 text-emerald-600 dark:text-emerald-400 md:bg-emerald-50 dark:md:bg-emerald-500/10 md:px-2 md:py-1 md:rounded-md md:border md:border-emerald-100/50 dark:md:border-emerald-500/20" title="Price">
                                                <DollarSign className="hidden md:block w-3.5 h-3.5" />
                                                <span>{upload.price?.toFixed(2) || '0.00'}</span>
                                            </div>
                                            <div className="flex items-center gap-1 md:gap-1.5 text-[#2e3d8e] dark:text-blue-400 md:bg-blue-50 dark:md:bg-blue-500/10 md:px-2 md:py-1 md:rounded-md md:border md:border-blue-100/50 dark:md:border-blue-500/20" title="Earned">
                                                <span>${((upload.downloadCount || 0) * (upload.price || 0)).toFixed(2)}</span>
                                            </div>
                                        </>
                                    )}

                                    <div className="flex items-center gap-1 md:gap-1.5 text-gray-600 md:text-gray-500 dark:text-zinc-400 dark:md:text-zinc-400 md:bg-gray-50 dark:md:bg-zinc-800/50 md:px-2 md:py-1 md:rounded-md md:border md:border-gray-100/50 dark:md:border-zinc-800/50" title="Sent On">
                                        <Calendar className="hidden md:block w-3.5 h-3.5" />
                                        <span className="hidden md:inline">{new Date(upload.createdAt).toLocaleDateString()}</span>
                                        <span className="md:hidden">{new Date(upload.createdAt).getDate()}/{new Date(upload.createdAt).getMonth() + 1}</span>
                                    </div>
                                </div>

                                <div className="hidden md:block w-px h-6 bg-gray-200 dark:bg-zinc-800"></div>

                                <div className="hidden md:flex items-center justify-end gap-1.5 w-full md:w-auto">
                                    <button
                                        onClick={() => {
                                            setSelectedUpload(upload);
                                            setIsPreviewOpen(true);
                                        }}
                                        className="w-8 h-8 flex items-center justify-center text-gray-400 hover:text-[#2e3d8e] dark:text-zinc-500 dark:hover:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-500/10 rounded-lg transition-colors"
                                        title="Preview"
                                    >
                                        <Eye className="w-[16px] h-[16px]" />
                                    </button>

                                    {(upload.price > 0 || upload.isLocked) && (
                                        <>
                                            <button
                                                onClick={() => navigate(`/my-account/stats/${upload.shortId}`)}
                                                className="w-8 h-8 flex items-center justify-center text-gray-400 hover:text-indigo-600 dark:text-zinc-500 dark:hover:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-500/10 rounded-lg transition-colors"
                                                title="Stats"
                                            >
                                                <BarChart2 className="w-[16px] h-[16px]" />
                                            </button>

                                            <button
                                                onClick={() => alert('Edit implementation pending')}
                                                className="w-8 h-8 flex items-center justify-center text-gray-400 hover:text-emerald-600 dark:text-zinc-500 dark:hover:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-500/10 rounded-lg transition-colors"
                                                title="Edit"
                                            >
                                                <Edit2 className="w-[16px] h-[16px]" />
                                            </button>
                                        </>
                                    )}

                                    <button
                                        onClick={() => handleCopyLink(upload.shortId)}
                                        className="w-8 h-8 flex items-center justify-center text-gray-400 hover:text-cyan-600 dark:text-zinc-500 dark:hover:text-cyan-400 hover:bg-cyan-50 dark:hover:bg-cyan-500/10 rounded-lg transition-colors"
                                        title="Copy Link"
                                    >
                                        <Copy className="w-[16px] h-[16px]" />
                                    </button>

                                    <div className="relative md:static z-20 md:z-auto">
                                        <button
                                            onClick={() => handleDeleteClick(upload._id)}
                                            className="w-8 h-8 flex items-center justify-center text-gray-400 hover:text-red-600 dark:text-zinc-500 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-500/10 rounded-lg transition-colors"
                                            title="Delete Transfer"
                                        >
                                            <Trash2 className="w-[16px] h-[16px]" />
                                        </button>

                                        <AnimatePresence>
                                            {itemToDelete === upload._id && (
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

            {totalFiles > 0 && (
                <div className="flex flex-col md:flex-row items-center justify-between gap-4 mt-6 md:p-4 md:bg-gray-50/50 dark:md:bg-zinc-900/30 md:rounded-3xl md:border md:border-gray-100 dark:md:border-zinc-800/50 w-full">
                    <div className="flex flex-row items-center justify-between md:justify-start gap-4 w-full md:w-auto">
                        <span className="text-[13px] font-medium text-slate-500 dark:text-zinc-400">
                            Showing <strong className="text-gray-900 dark:text-white">{(page - 1) * limit + 1}–{Math.min(page * limit, totalFiles)}</strong> <span className="font-medium text-slate-500">of</span> <strong className="text-gray-900 dark:text-white">{totalFiles}</strong> <span className="hidden md:inline">transfers</span>
                        </span>
                        <div className="hidden sm:block h-4 w-px bg-gray-200 dark:bg-zinc-800"></div>
                        <div className="flex items-center gap-2">
                            <span className="text-[11px] uppercase tracking-wider font-extrabold text-slate-400 dark:text-zinc-500">PER PAGE</span>
                            <select
                                value={limit}
                                onChange={(e) => {
                                    setLimit(Number(e.target.value));
                                    setPage(1);
                                }}
                                className="bg-white dark:bg-zinc-800 border-none md:border md:border-solid border-gray-200 dark:border-zinc-700 rounded-lg md:rounded-lg shadow-sm md:shadow-none px-3 py-1.5 md:px-2 md:py-1 text-[13px] md:text-[12px] font-bold text-gray-900 md:text-gray-700 dark:text-zinc-300 outline-none focus:ring-2 focus:ring-blue-500/20"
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
                            >
                                Prev
                            </button>
                            <div className="flex items-center gap-1">
                                {[...Array(totalPages)].map((_, i) => (
                                    <button
                                        key={i + 1}
                                        onClick={() => setPage(i + 1)}
                                        className={`w-9 h-9 flex items-center justify-center text-[13px] font-bold rounded-xl transition-all ${page === i + 1 ? 'text-white bg-[#2e3d8e] dark:bg-[#2e3d8e] shadow-md shadow-[#2e3d8e]/20 dark:shadow-blue-900/20' : 'text-gray-700 dark:text-zinc-300 hover:bg-gray-50 dark:hover:bg-zinc-800'}`}
                                    >
                                        {i + 1}
                                    </button>
                                ))}
                            </div>
                            <button
                                onClick={() => setPage(prev => Math.min(prev + 1, totalPages))}
                                disabled={page === totalPages}
                                className={`px-4 py-2 text-[13px] font-semibold rounded-xl transition-all ${page === totalPages ? 'text-gray-300 dark:text-zinc-700 cursor-not-allowed' : 'text-gray-700 dark:text-zinc-300 hover:bg-gray-50 dark:hover:bg-zinc-800 active:scale-95'}`}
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
                files={selectedUpload?.files || []}
                transferId={selectedUpload?.shortId}
                password={selectedUpload?.password}
            />

            <LinkCopiedModal
                isOpen={isCopyModalOpen}
                onClose={() => setIsCopyModalOpen(false)}
                link={copiedLink}
            />
        </div>
    );
};

export default UploadsTab;
