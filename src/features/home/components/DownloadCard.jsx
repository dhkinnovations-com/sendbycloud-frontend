import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { DownloadCloud, Flag, Loader2, Check, Wind, Trash2, RefreshCw, FileText, MessageSquare, ArrowDown, X, Eye, Download } from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import { formatBytes } from '../../../shared/utils/formatTransfer';
import ReportModal from './ReportModal';

const pickSingleItemDownloadKey = (file) => {
    if (!file) return null;
    if (Array.isArray(file.qualities) && file.qualities.length > 0) {
        const original =
            file.qualities.find(q => q?.isOriginal) ||
            file.qualities.find(q => (q?.label || '').toLowerCase() === 'original');
        if (original?.key) return original.key;
    }
    return file.key || file.objectKey || null;
};

const DownloadCard = ({
    transferData,
    isFetchingTransfer,
    onPreview,
    onDownload,
    isDownloadAble,
    isPreparing = false,
    transferError
}) => {
    const navigate = useNavigate();
    const { id: transferId } = useParams();
    const [isReportModalOpen, setIsReportModalOpen] = useState(false);
    console.log("transfer data", transferData);
    const [zipStatus, setZipStatus] = useState(transferData?.zipStatus || transferData?.transferDetails?.zipStatus || null);
    const [zipUrl, setZipUrl] = useState(transferData?.zipUrl || transferData?.transferDetails?.zipUrl || null);

    useEffect(() => {
        const currentUrl = transferData?.zipUrl || transferData?.transferDetails?.zipUrl;
        if (currentUrl) setZipUrl(currentUrl);
    }, [transferData]);

    if (isFetchingTransfer) {
        return (
            <div className="flex flex-col items-center justify-center p-12 space-y-4 h-full bg-white dark:bg-[#0a0b10] rounded-[inherit] relative overflow-hidden">
                <div className="absolute inset-0 bg-[#2e3d8e]/5 blur-[80px]" />
                <Loader2 className="w-10 h-10 text-blue-500 animate-spin relative z-10" />
                <p className="text-sm font-semibold text-gray-400 dark:text-zinc-400 animate-pulse relative z-10">Retrieving secure transfer...</p>
            </div>
        );
    }

    const { files = [], transferDetails = {} } = transferData || {};
    const finalFiles = files.length > 0 ? files : (transferDetails.files || []);
    const totalSize = transferData?.totalSize || transferDetails?.totalSize || 0;
    const expireIn = transferDetails?.expireIn || transferData?.expireIn || '7d';
    const message = transferDetails?.message || transferData?.message || '';
    const uploadType = (
        transferDetails?.uploadType ||
        transferData?.uploadType ||
        ''
    ).toString();
    const normalizedUploadType = uploadType.toLowerCase();
    const downloadLabel = normalizedUploadType === 'videos'
        ? 'videos'
        : normalizedUploadType === 'folder'
            ? 'folder'
            : 'file';
    const hasFolder = normalizedUploadType === 'folder';
    const isSingleVideo = normalizedUploadType === 'videos' || (finalFiles.length === 1 && finalFiles[0]?.qualities?.length > 0);

    const isDestroyed =
        transferDetails?.status === 'destroyed' ||
        (transferError?.status === 410 || transferError?.status === 404);

    if (isDestroyed) {
        return (
            <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="flex flex-col items-center justify-center h-full bg-white dark:bg-[#0a0b10] rounded-[inherit] p-8 text-center relative overflow-hidden shadow-2xl border border-gray-100 dark:border-none"
            >
                <div className="absolute inset-0 bg-red-600/5 blur-[100px]" />

                <div className="relative mb-8">
                    <motion.div
                        animate={{
                            scale: [1, 1.2, 1],
                            opacity: [0.1, 0.2, 0.1]
                        }}
                        transition={{ duration: 4, repeat: Infinity }}
                        className="absolute inset-x-[-40px] inset-y-[-40px] bg-red-600 rounded-full blur-[50px]"
                    />
                    <div className="relative bg-zinc-50 dark:bg-zinc-900/40 w-24 h-24 rounded-3xl flex items-center justify-center border border-gray-100 dark:border-white/5 backdrop-blur-xl shadow-2xl">
                        <Wind className="w-12 h-12 text-zinc-300 dark:text-zinc-700" />
                        <motion.div
                            initial={{ opacity: 0, scale: 0 }}
                            animate={{ opacity: 1, scale: 1 }}
                            transition={{ delay: 0.3, type: "spring" }}
                            className="absolute -top-3 -right-3 bg-red-500 rounded-full p-2.5 shadow-lg shadow-red-500/20"
                        >
                            <Trash2 className="w-5 h-5 text-white" />
                        </motion.div>
                    </div>
                </div>

                <div className="flex flex-col items-center space-y-4 max-w-[320px] relative z-10">
                    <h2 className="text-3xl font-black text-gray-900 dark:text-white tracking-tight">Gone Forever</h2>
                    <p className="text-zinc-500 dark:text-zinc-400 text-[15px] font-medium leading-relaxed">
                        This transfer has either expired or was deleted after its first download. Privacy first! <span className="text-xl">✨</span>
                    </p>
                </div>

                <button
                    onClick={() => navigate('/')}
                    className="mt-12 w-full h-14 bg-gray-100 hover:bg-gray-200 dark:bg-white/5 dark:hover:bg-white/10 text-gray-900 dark:text-white rounded-2xl font-bold text-sm transition-all flex items-center justify-center gap-3 border border-gray-200 dark:border-white/10 active:scale-95 group relative z-10"
                >
                    <RefreshCw className="w-4 h-4 group-hover:rotate-180 transition-transform duration-500" />
                    New Transfer
                </button>
            </motion.div>
        );
    }

    const singleVideo = isSingleVideo ? finalFiles[0] : null;
    const isSingleItem = finalFiles.length === 1;
    const singleItemKey = isSingleItem ? pickSingleItemDownloadKey(finalFiles[0]) : null;

    return (
        <div className="flex flex-col h-full bg-white dark:bg-zinc-900 rounded-[inherit] relative overflow-hidden flex-1 text-center shadow-sm pb-6">
            
            <button 
                onClick={() => navigate('/')} 
                className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 transition-colors z-20"
            >
                <X className="w-5 h-5" />
            </button>

            <div className="flex flex-col items-center justify-center pt-8 pb-5 px-5">
                <div className="w-[68px] h-[68px] bg-[#edf3fc] dark:bg-blue-500/10 rounded-full flex items-center justify-center mb-4">
                    <div className="w-8 h-8 rounded-full border-[2.5px] border-[#294ee6] dark:border-blue-400 flex items-center justify-center">
                        <ArrowDown className="w-4 h-4 text-[#294ee6] dark:text-blue-400 stroke-[3]" />
                    </div>
                </div>
                
                <div className="space-y-1.5">
                    <h2 className="text-[20px] font-bold text-gray-900 dark:text-white tracking-tight">
                        Ready to Download
                    </h2>
                    <p className="text-[13px] text-[#9ca3af] dark:text-zinc-500 font-medium">
                        Expires in {expireIn}
                    </p>
                </div>
            </div>

            {/* Horizontal Divider */}
            <div className="w-full h-px bg-[#f1f4f9] dark:bg-zinc-800 mb-5"></div>

            <div className="flex flex-col flex-1 px-5">
                <div className="w-full flex items-center bg-white dark:bg-zinc-800 rounded-[16px] border border-[#f1f4f9] dark:border-zinc-700/50 p-3.5 mb-3">
                    <div className="flex flex-col text-left flex-1 border-r border-[#f1f4f9] dark:border-zinc-700/50 pr-4 pl-2">
                        <span className="text-[10px] font-bold text-[#9ca3af] uppercase tracking-wider mb-1">Items</span>
                        <span className="text-[14px] font-bold text-gray-900 dark:text-white">
                            {finalFiles.length} {finalFiles.length === 1 ? 'file' : 'files'}
                        </span>
                    </div>
                    <div className="flex flex-col text-left flex-1 pl-5">
                        <span className="text-[10px] font-bold text-[#9ca3af] uppercase tracking-wider mb-1">Size</span>
                        <span className="text-[14px] font-bold text-gray-900 dark:text-white">
                            {formatBytes(totalSize)}
                        </span>
                    </div>
                </div>

                {transferData?.transferDetails.message && (
                    <div className="w-full mb-4 rounded-[12px] border border-[#f1f4f9] dark:border-zinc-700/50 bg-[#fcfdfe] dark:bg-zinc-800/50 px-4 py-3.5 text-left">
                        <span className="text-[13px] text-[#6b7280] dark:text-zinc-400 line-clamp-4 break-words block">
                            {transferData?.transferDetails.message}
                        </span>
                    </div>
                )}

                <button
                    onClick={() => {
                        if (isSingleItem && singleItemKey) onDownload(singleItemKey);
                        else onDownload();
                    }}
                    disabled={isPreparing || isDownloadAble}
                    className="w-full h-[54px] bg-[#2b44c6] hover:bg-[#203494] text-white rounded-full font-bold text-[15px] transition-colors flex items-center justify-center gap-2 disabled:opacity-50 mb-3"
                >
                    {isPreparing ? <Loader2 className="w-5 h-5 animate-spin" /> : <Download className="w-5 h-5" />}
                    {isDownloadAble ? 'Restricted Content' : 'Download'}
                </button>

                <div className="w-full flex items-center gap-3">
                    <button
                        onClick={() => setIsReportModalOpen(true)}
                        className="w-[54px] h-[54px] flex items-center justify-center bg-white dark:bg-zinc-800 hover:bg-gray-50 dark:hover:bg-zinc-700 rounded-[14px] text-gray-500 hover:text-gray-700 transition-colors border border-[#e5e7eb] dark:border-zinc-700/50 shrink-0"
                        title="Report transfer"
                    >
                        <Flag className="w-[18px] h-[18px]" strokeWidth={2} />
                    </button>

                    <button
                        onClick={onPreview}
                        className="flex-1 h-[54px] bg-white dark:bg-zinc-800 hover:bg-gray-50 dark:hover:bg-zinc-700 text-[#374151] dark:text-zinc-200 rounded-[14px] font-bold text-[14px] transition-colors flex items-center justify-center gap-2 border border-[#e5e7eb] dark:border-zinc-700/50"
                    >
                        <Eye className="w-5 h-5 text-gray-500" />
                        Preview
                    </button>
                </div>
            </div>

            <ReportModal
                isOpen={isReportModalOpen}
                onClose={() => setIsReportModalOpen(false)}
                transferId={transferId}
            />
        </div>
    );
};

export default DownloadCard;
