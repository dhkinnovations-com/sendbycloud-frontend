import { useState, useEffect } from 'react';
import {
    Search,
    Trash2,
    HardDrive,
    Calendar,
    CloudUpload,
    Share2,
    DownloadCloud,
    Eye,
    DollarSign,
    Edit2,
    BarChart2,
    Copy
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import PreviewModal from '../../../shared/components/PreviewModal';
import ConfirmationModal from '../../../shared/components/ConfirmationModal';
import LinkCopiedModal from '../../../shared/components/LinkCopiedModal';
import {
    useAllUploadsQuery,
    useDeleteUploadMutation
} from '../api/myUploads';
import { useUserStorageQuery, useSettingsApiQuery } from '../../auth/api/auth';
import { formatBytes } from '../../../shared/utils/formatBytes';

const UploadsTab = () => {
    const navigate = useNavigate();
    const [selectedUpload, setSelectedUpload] = useState(null);
    const [isPreviewOpen, setIsPreviewOpen] = useState(false);
    const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
    const [itemToDelete, setItemToDelete] = useState(null);

    const [isCopyModalOpen, setIsCopyModalOpen] = useState(false);
    const [copiedLink, setCopiedLink] = useState('');

    const [searchQuery, setSearchQuery] = useState('');
    const [activeSubTab, setActiveSubTab] = useState('all');
    const [appliedSearch, setAppliedSearch] = useState('');
    const [page, setPage] = useState(1);
    const [limit, setLimit] = useState(3);
    const { data: uploadsData, isLoading, isError } = useAllUploadsQuery({
        search: appliedSearch,
        page,
        limit
    });

     const { data: storageData } = useUserStorageQuery();
     const { data: globalSettings } = useSettingsApiQuery();
    const [deleteUpload, { isLoading: isDeleting }] = useDeleteUploadMutation();

    // Debounce search
    useEffect(() => {
        const timer = setTimeout(() => {
            setAppliedSearch(searchQuery);
            setPage(1);
        }, 500);
        return () => clearTimeout(timer);
    }, [searchQuery]);

    const dummyPaidLinks = [
        {
            _id: 'dummy-paid-1',
            shortId: 'react-course',
            message: 'React Mastery Course Bundle',
            status: 'active',
            price: 25.00,
            isLocked: true,
            totalSize: 1024 * 1024 * 150, 
            downloadCount: 24,
            createdAt: '2024-03-20T10:00:00.000Z'
        },
        {
            _id: 'dummy-paid-2',
            shortId: 'ui-kit-v2',
            message: 'SendByCloud Full UI Kit',
            status: 'active',
            price: 15.00,
            isLocked: true,
            totalSize: 1024 * 1024 * 45,
            downloadCount: 12,
            createdAt: '2024-03-18T14:30:00.000Z'
        }
    ];

    const baseData = [...(uploadsData?.data || []), ...dummyPaidLinks];

    const uploads = baseData.filter(upload => {
        if (activeSubTab === 'paid') return upload.price > 0 || upload.isLocked;
        return true;
    });

    const totalFiles = activeSubTab === 'all'
        ? (uploadsData?.pagination?.total || uploadsData?.totalFiles || 0) + dummyPaidLinks.length
        : uploads.length;
    const totalPages = Math.ceil(totalFiles / limit) || 1;

    const handleDeleteClick = (id) => {
        setItemToDelete(id);
        setIsDeleteModalOpen(true);
    };

    const handleConfirmDelete = async () => {
        if (!itemToDelete) return;
        try {
            await deleteUpload(itemToDelete).unwrap();
            setIsDeleteModalOpen(false);
            setItemToDelete(null);
        } catch (err) {
            console.error('Failed to delete upload:', err);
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

    const parseStorageString = (str) => {
        if (!str) return 0;
        const num = parseFloat(str);
        if (str.toUpperCase().includes('GB')) return num * 1024 * 1024 * 1024;
        if (str.toUpperCase().includes('MB')) return num * 1024 * 1024;
        if (str.toUpperCase().includes('TB')) return num * 1024 * 1024 * 1024 * 1024;
        return num;
    };

     const storageUsed = Math.max(storageData?.storage || 0, 0);
     
     // Priority: user-specific storage > global settings > authenticated default (30GB)
     const defaultStorageLimit = globalSettings?.userStorage || '30GB';
     const storageLimitBytes = parseStorageString(storageData?.userStorage || defaultStorageLimit);
    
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
                    <div className="flex flex-col xl:flex-row xl:items-center gap-4 xl:gap-6">
                        <h1 className="text-2xl sm:text-3xl md:text-4xl font-extrabold text-gray-900 dark:text-white tracking-tight">My Uploads</h1>
                        <div className="inline-flex flex-col sm:flex-row items-start sm:items-center gap-4 bg-white dark:bg-zinc-900 border border-gray-100 dark:border-zinc-800 rounded-3xl sm:rounded-full px-5 py-3 sm:px-6 shadow-sm shrink-0 group/storage">
                            <div className="flex items-center gap-2.5 text-[14px] md:text-[16px]">
                                <div className="w-9 h-9 rounded-xl bg-blue-50/50 dark:bg-blue-900/20 flex items-center justify-center transition-all group-hover/storage:rotate-3 border border-transparent group-hover/storage:border-blue-500/10">
                                    <HardDrive className="w-5 h-5 text-[#2b3a8c] dark:text-blue-400 group-hover/storage:scale-110 transition-transform" />
                                </div>
                                <span className="font-extrabold text-[#2b3a8c] dark:text-white tracking-tight">
                                    {formatBytes(cappedStorageUsed)}
                                </span>
                                <span className="text-gray-400 dark:text-zinc-500 font-bold">/ {(storageLimitBytes / (1024 * 1024 * 1024)).toFixed(1)} GB</span>
                            </div>
                            <div className="w-full sm:w-32 md:w-40 h-2 sm:h-3 bg-gray-100 dark:bg-zinc-800 rounded-full overflow-hidden shadow-inner border border-gray-200/50 dark:border-zinc-700/50">
                                <div
                                    className={`bg-gradient-to-r ${gradientFrom} ${gradientTo} h-full rounded-full ${shadowColor} transition-all duration-1000`}
                                    style={{ width: `${usagePercent}%` }}
                                />
                            </div>
                        </div>
                    </div>
                    <p className="text-[15px] text-gray-500 dark:text-zinc-400 font-medium tracking-wide">Manage files you have sent safely and securely.</p>

                    <div className="flex bg-gray-50/80 dark:bg-zinc-800/80 p-1.5 rounded-[22px] w-fit border border-gray-100 dark:border-zinc-700 mt-2">
                        {[
                            { id: 'all', label: 'All Links' },
                            { id: 'paid', label: 'Paid Links' }
                        ].map((tab) => (
                            <button
                                key={tab.id}
                                onClick={() => setActiveSubTab(tab.id)}
                                className={`px-6 py-2 rounded-2xl text-[13px] font-black transition-all ${activeSubTab === tab.id ? 'bg-white dark:bg-zinc-700 text-[#2b3a8c] dark:text-white shadow-xl shadow-blue-500/10' : 'text-gray-400 hover:text-gray-500'}`}
                            >
                                {tab.label}
                            </button>
                        ))}
                    </div>
                </div>


                <div className="relative w-full md:w-[360px] group">
                    <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                        <Search className="h-[18px] w-[18px] text-gray-400 dark:text-zinc-500 group-focus-within:text-[#2b3a8c] dark:group-focus-within:text-blue-400 transition-colors" />
                    </div>
                    <input
                        type="text"
                        placeholder="Search transfers or emails..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="w-full pl-11 pr-4 py-3 bg-white dark:bg-zinc-900 border border-gray-100 dark:border-zinc-800 rounded-2xl text-[14px] text-gray-800 dark:text-zinc-200 outline-none focus:border-[#2b3a8c] dark:focus:border-blue-500 focus:ring-4 focus:ring-[#2b3a8c]/10 dark:focus:ring-blue-500/10 transition-all shadow-sm placeholder:text-gray-400 dark:placeholder:text-zinc-500 font-medium"
                    />
                </div>
            </div>

            {/* Cards Container */}
            <div className="grid grid-cols-1 gap-4">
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
                ) : uploads.map((upload, idx) => (
                    <div
                        key={upload._id || idx}
                        className="group bg-white dark:bg-zinc-900/50 border border-gray-100/80 dark:border-zinc-800 rounded-3xl p-5 md:p-6 shadow-sm hover:shadow-xl hover:shadow-[#2b3a8c]/5 dark:hover:shadow-blue-900/10 transition-all duration-300 relative overflow-hidden flex flex-col md:flex-row items-start md:items-center justify-between gap-6"
                    >
                        <div className="absolute inset-0 bg-gradient-to-r from-[#2b3a8c]/[0.02] dark:from-blue-500/[0.05] to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none" />

                        <div className="flex items-start gap-5 w-full md:w-auto z-10">
                            <div className="w-14 h-14 rounded-2xl flex items-center justify-center flex-shrink-0 relative transition-all duration-300 group-hover:rotate-6 shadow-sm border border-transparent group-hover:border-blue-500/10 overflow-hidden"
                                style={{ background: 'linear-gradient(135deg, rgba(43, 58, 140, 0.08), rgba(43, 58, 140, 0.04))' }}
                            >
                                <div className="absolute inset-x-0 top-0 h-px bg-white/20 dark:bg-white/5 rounded-t-2xl pointer-events-none z-20" />
                                <CloudUpload className="w-7 h-7 text-[#2b3a8c] dark:text-blue-400 drop-shadow-sm transition-transform group-hover:scale-110 relative z-10" strokeWidth={2.5} />
                            </div>

                            <div className="flex flex-col gap-2 flex-1 min-w-0">
                                <div className="flex items-center gap-3">
                                    <h3 className="text-base sm:text-lg font-black text-gray-900 dark:text-white truncate tracking-tight">
                                        {upload.message || upload.shortId}
                                    </h3>
                                    {upload.status === 'destroyed' ? (
                                        <span className="text-[10px] uppercase font-black tracking-widest text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-500/10 px-2 py-0.5 rounded-md border border-red-100 dark:border-red-500/20 hidden sm:inline-block">Destroyed</span>
                                    ) : (
                                        <span className="text-[10px] uppercase font-black tracking-widest text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-500/10 px-2 py-0.5 rounded-md border border-emerald-100 dark:border-emerald-500/20 hidden sm:inline-block">Active</span>
                                    )}
                                </div>
                                <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-[13px] font-bold text-gray-500 dark:text-zinc-400">
                                    <div className={`px-2.5 py-1 rounded-lg ${upload.recevierEmails?.length > 0 ? 'text-indigo-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/20 max-w-[220px] truncate' : 'text-gray-400 dark:text-zinc-500 italic bg-gray-50 dark:bg-zinc-800/50'}`}>
                                        {upload.recevierEmails?.length > 0 ? upload.recevierEmails.join(', ') : 'Link Transfer'}
                                    </div>
                                    <span className="text-gray-300 dark:text-zinc-700 hidden sm:inline">•</span>
                                    <div className="flex items-center gap-1.5 px-2.5 py-1 bg-gray-50 dark:bg-zinc-800/50 rounded-lg text-gray-700 dark:text-zinc-300">
                                        <HardDrive className="w-3.5 h-3.5 text-gray-400" />
                                        <span>{formatBytes(upload.totalSize)}</span>
                                    </div>
                                </div>
                                {upload.message && (
                                    <div className="flex items-center gap-2">
                                        <span className="text-[10px] font-bold text-gray-400 dark:text-white uppercase tracking-tighter shrink-0">Message:</span>
                                        <p className="text-[12px] text-gray-400 dark:text-zinc-500 italic font-medium line-clamp-1 max-w-[400px]">
                                            "{upload.message}"
                                        </p>
                                    </div>
                                )}
                            </div>
                        </div>

                        <div className="flex flex-col md:flex-row items-center gap-6 w-full md:w-auto border-t md:border-t-0 border-gray-100 dark:border-zinc-800 pt-4 md:pt-0 z-10">
                            <div className="flex items-center gap-6 text-[13px] font-medium w-full md:w-auto justify-between md:justify-end">
                                <div className="flex flex-col gap-1 items-start md:items-end">
                                    <span className="text-gray-400 dark:text-zinc-500 text-[11px] uppercase tracking-wider font-bold">Downloads</span>
                                    <div className="flex items-center gap-1.5 text-gray-900 dark:text-white font-black bg-white dark:bg-zinc-800 px-2.5 py-1 rounded-lg border border-gray-100 dark:border-zinc-800 shadow-sm transition-transform group-hover:scale-105">
                                        <DownloadCloud className="w-4 h-4 text-[#2b3a8c] dark:text-blue-400" />
                                        <span>{upload.downloadCount || 0}</span>
                                    </div>
                                </div>

                                {(upload.price > 0 || upload.isLocked) && (
                                    <>
                                        <div className="flex flex-col gap-1 items-start md:items-end">
                                            <span className="text-gray-400 dark:text-zinc-500 text-[11px] uppercase tracking-wider font-bold">Price</span>
                                            <div className="flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400 font-black bg-white dark:bg-zinc-800 px-2.5 py-1 rounded-lg border border-gray-100 dark:border-zinc-800 shadow-sm transition-transform group-hover:scale-105">
                                                <DollarSign className="w-4 h-4" />
                                                <span>{upload.price?.toFixed(2) || '0.00'}</span>
                                            </div>
                                        </div>
                                        <div className="flex flex-col gap-1 items-start md:items-end">
                                            <span className="text-gray-400 dark:text-zinc-500 text-[11px] uppercase tracking-wider font-bold">Earned</span>
                                            <div className="flex items-center gap-1.5 text-blue-600 dark:text-blue-400 font-black bg-white dark:bg-zinc-900 px-2.5 py-1 rounded-lg border border-gray-100 dark:border-zinc-800 shadow-sm transition-transform group-hover:scale-105">
                                                <span>${((upload.downloadCount || 0) * (upload.price || 0)).toFixed(2)}</span>
                                            </div>
                                        </div>
                                    </>
                                )}

                                <div className="flex flex-col gap-1 items-start md:items-end">
                                    <span className="text-gray-400 dark:text-zinc-500 text-[11px] uppercase tracking-wider font-bold">Sent On</span>
                                    <div className="flex items-center gap-1.5 text-gray-500 dark:text-zinc-400">
                                        <Calendar className="w-3.5 h-3.5" />
                                        <span>{new Date(upload.createdAt).toLocaleDateString()}</span>
                                    </div>
                                </div>
                            </div>

                            <div className="hidden md:block w-px h-10 bg-gray-100 dark:bg-zinc-800"></div>

                            <div className="flex items-center justify-end gap-1.5 w-full md:w-auto">
                                <button
                                    onClick={() => {
                                        setSelectedUpload(upload);
                                        setIsPreviewOpen(true);
                                    }}
                                    className="w-9 h-9 flex items-center justify-center text-gray-500 hover:text-blue-600 dark:text-zinc-400 dark:hover:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-500/10 rounded-xl transition-colors tooltip-trigger"
                                    title="Preview"
                                >
                                    <Eye className="w-[18px] h-[18px]" />
                                </button>

                                {(upload.price > 0 || upload.isLocked) && (
                                    <>
                                        <button
                                            onClick={() => navigate(`/my-account/stats/${upload.shortId}`)}
                                            className="w-9 h-9 flex items-center justify-center text-gray-500 hover:text-indigo-600 dark:text-zinc-400 dark:hover:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-500/10 rounded-xl transition-colors tooltip-trigger"
                                            title="Stats"
                                        >
                                            <BarChart2 className="w-[18px] h-[18px]" />
                                        </button>

                                        <button
                                            onClick={() => alert('Edit implementation pending')}
                                            className="w-9 h-9 flex items-center justify-center text-gray-500 hover:text-emerald-600 dark:text-zinc-400 dark:hover:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-500/10 rounded-xl transition-colors tooltip-trigger"
                                            title="Edit"
                                        >
                                            <Edit2 className="w-[18px] h-[18px]" />
                                        </button>
                                    </>
                                )}

                                <button
                                    onClick={() => handleCopyLink(upload.shortId)}
                                    className="w-9 h-9 flex items-center justify-center text-gray-500 hover:text-cyan-600 dark:text-zinc-400 dark:hover:text-cyan-400 hover:bg-cyan-50 dark:hover:bg-cyan-500/10 rounded-xl transition-colors tooltip-trigger"
                                    title="Copy Link"
                                >
                                    <Copy className="w-[18px] h-[18px]" />
                                </button>

                                <button
                                    onClick={() => handleDeleteClick(upload._id)}
                                    className="w-9 h-9 flex items-center justify-center text-gray-500 hover:text-red-600 dark:text-zinc-400 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-500/10 rounded-xl transition-colors tooltip-trigger"
                                    title="Delete Transfer"
                                >
                                    <Trash2 className="w-[18px] h-[18px]" />
                                </button>
                            </div>
                        </div>
                    </div>
                ))}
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
                                        className={`w-9 h-9 flex items-center justify-center text-[13px] font-bold rounded-xl transition-all ${page === i + 1 ? 'text-white bg-[#2b3a8c] dark:bg-blue-600 shadow-md shadow-[#2b3a8c]/20 dark:shadow-blue-900/20' : 'text-gray-700 dark:text-zinc-300 hover:bg-gray-50 dark:hover:bg-zinc-800'}`}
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
            />
            <ConfirmationModal
                isOpen={isDeleteModalOpen}
                onClose={() => setIsDeleteModalOpen(false)}
                onConfirm={handleConfirmDelete}
                isLoading={isDeleting}
                title="Delete Transfer"
                message="Are you sure you want to delete this transfer? This action cannot be undone."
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
