import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { DownloadCloud, Flag, Loader2, ChevronDown, Check, Wind, Trash2, RefreshCw, FileText, Info, MessageSquare, Folder } from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import { formatBytes } from '../../../shared/utils/formatTransfer';
import ReportModal from './ReportModal';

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
    const [showQualities, setShowQualities] = useState(false);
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
            <div className="flex flex-col items-center justify-center p-12 space-y-4 h-full bg-[#0a0b10] rounded-[inherit] relative overflow-hidden">
                <div className="absolute inset-0 bg-blue-600/5 blur-[80px]" />
                <Loader2 className="w-10 h-10 text-blue-500 animate-spin relative z-10" />
                <p className="text-sm font-semibold text-zinc-400 animate-pulse relative z-10">Retrieving secure transfer...</p>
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
                className="flex flex-col items-center justify-center h-full bg-[#0a0b10] rounded-[inherit] p-8 text-center relative overflow-hidden"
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
                    <div className="relative bg-zinc-900/40 w-24 h-24 rounded-3xl flex items-center justify-center border border-white/5 backdrop-blur-xl shadow-2xl">
                        <Wind className="w-12 h-12 text-zinc-700" />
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
                    <h2 className="text-3xl font-black text-white tracking-tight">Gone Forever</h2>
                    <p className="text-zinc-400 text-[15px] font-medium leading-relaxed">
                        This transfer has either expired or was deleted after its first download. Privacy first! <span className="text-xl">✨</span>
                    </p>
                </div>

                <button
                    onClick={() => navigate('/')}
                    className="mt-12 w-full h-14 bg-white/5 hover:bg-white/10 text-white rounded-2xl font-bold text-sm transition-all flex items-center justify-center gap-3 border border-white/10 active:scale-95 group relative z-10"
                >
                    <RefreshCw className="w-4 h-4 group-hover:rotate-180 transition-transform duration-500" />
                    New Transfer
                </button>
            </motion.div>
        );
    }

    const singleVideo = isSingleVideo ? finalFiles[0] : null;

    return (
        <div className="flex flex-col h-full bg-white/40 dark:bg-zinc-900/40 rounded-[inherit] relative overflow-hidden flex-1 px-4 py-5 text-center">
            
            <div className="flex flex-col items-center flex-1 justify-center space-y-6 relative z-10">
                <div className="w-16 h-16 bg-blue-50 dark:bg-blue-500/10 rounded-full flex items-center justify-center mb-2">
                    <DownloadCloud className="w-8 h-8 text-blue-600 dark:text-blue-400" />
                </div>
                
                <div className="space-y-1">
                    <h2 className="text-[22px] font-bold text-gray-900 dark:text-white tracking-tight">
                        Ready to Download
                    </h2>
                    <p className="text-[13px] text-gray-500 dark:text-zinc-400 font-medium">
                        Expires in {expireIn}
                    </p>
                </div>

                {transferData?.transferDetails.message && (
                    <div className="inline-flex w-fit max-w-[240px] items-center justify-center gap-1.5 rounded-lg border border-gray-200 dark:border-zinc-700/50 bg-white/50 dark:bg-zinc-800/50 px-3 py-2 text-gray-600 dark:text-zinc-300">
                        <MessageSquare className="w-3.5 h-3.5 shrink-0 text-gray-400" />
                        <span className="text-[12px] font-medium truncate">
                            {transferData?.transferDetails.message}
                        </span>
                    </div>
                )}

                <div className="w-full bg-white/60 dark:bg-zinc-800/60 rounded-2xl p-4 flex items-center justify-between border border-gray-100 dark:border-zinc-700/50 shadow-sm">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-blue-50 dark:bg-blue-500/10 rounded-xl flex items-center justify-center">
                            <FileText className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                        </div>
                        <div className="flex flex-col text-left">
                            <h3 className="text-[14px] font-bold text-gray-900 dark:text-white">
                                {finalFiles.length} {finalFiles.length === 1 ? 'File' : 'Items'}
                            </h3>
                            <span className="text-[12px] text-gray-500 dark:text-zinc-400 font-medium">
                                {formatBytes(totalSize)}
                            </span>
                        </div>
                    </div>
                    <button
                        onClick={onPreview}
                        className="px-3 py-1.5 bg-gray-100 dark:bg-zinc-700 hover:bg-gray-200 dark:hover:bg-zinc-600 text-gray-700 dark:text-zinc-200 text-[12px] font-bold rounded-lg transition-colors"
                    >
                        Preview
                    </button>
                </div>
            </div>

            <div className="w-full flex items-center gap-3 mt-auto relative z-10 pt-4">
                <button
                    onClick={() => setIsReportModalOpen(true)}
                    className="w-12 h-12 flex items-center justify-center bg-white/60 dark:bg-zinc-800/60 hover:bg-red-50 dark:hover:bg-red-500/10 rounded-xl text-gray-400 hover:text-red-500 transition-colors border border-gray-100 dark:border-zinc-700/50 shrink-0"
                    title="Report transfer"
                >
                    <Flag className="w-5 h-5" />
                </button>

                <div className="flex-1 relative">
                    {singleVideo && !isDownloadAble ? (
                        <div className="relative w-full">
                            <button
                                onClick={() => setShowQualities(!showQualities)}
                                disabled={isPreparing}
                                className="w-full h-12 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold text-[15px] transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
                            >
                                {isPreparing ? <Loader2 className="w-4 h-4 animate-spin" /> : <DownloadCloud className="w-4 h-4" />}
                                Download
                                <ChevronDown className={`w-4 h-4 transition-transform duration-200 ${showQualities ? 'rotate-180' : ''}`} />
                            </button>

                            <AnimatePresence>
                                {showQualities && (
                                    <>
                                        <motion.div
                                            initial={{ opacity: 0 }}
                                            animate={{ opacity: 1 }}
                                            exit={{ opacity: 0 }}
                                            className="fixed inset-0 z-40"
                                            onClick={() => setShowQualities(false)}
                                        />
                                        <motion.div
                                            initial={{ opacity: 0, y: 5 }}
                                            animate={{ opacity: 1, y: 0 }}
                                            exit={{ opacity: 0, y: 5 }}
                                            className="absolute bottom-full left-0 right-0 mb-2 bg-white dark:bg-zinc-800 rounded-xl shadow-lg border border-gray-100 dark:border-zinc-700 p-2 z-50"
                                        >
                                            <div className="max-h-48 overflow-y-auto space-y-1">
                                                {[...singleVideo.qualities]
                                                    .filter(q => q.label !== 'HLS_Master')
                                                    .sort((a, b) => b.isOriginal ? 1 : -1)
                                                    .map((q, idx) => (
                                                        <button
                                                            key={idx}
                                                            onClick={() => {
                                                                setShowQualities(false);
                                                                onDownload(q.key);
                                                            }}
                                                            className="w-full text-left px-3 py-2 hover:bg-gray-50 dark:hover:bg-zinc-700 text-gray-900 dark:text-white rounded-lg text-[13px] font-medium flex items-center justify-between"
                                                        >
                                                            <span>{q.label}</span>
                                                            <span className="text-[10px] text-gray-400">
                                                                {q.label === 'Original' ? 'Archive' : 'Mobile'}
                                                            </span>
                                                        </button>
                                                    ))}
                                            </div>
                                        </motion.div>
                                    </>
                                )}
                            </AnimatePresence>
                        </div>
                    ) : (
                        <button
                            onClick={() => {
                                onDownload();
                            }}
                            disabled={isPreparing || isDownloadAble}
                            className="w-full h-12 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold text-[15px] transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
                        >
                            {isPreparing ? <Loader2 className="w-4 h-4 animate-spin" /> : <DownloadCloud className="w-4 h-4" />}
                            {isDownloadAble ? 'Restricted Content' : 'Download'}
                        </button>
                    )}
                </div>
            </div>

            <div className="mt-4 flex items-center justify-center gap-4">
                <div className="flex items-center gap-1.5">
                    <Check className="w-3.5 h-3.5 text-green-500" />
                    <span className="text-[10px] font-bold text-gray-500 dark:text-zinc-500 uppercase">Scanned</span>
                </div>
                <div className="flex items-center gap-1.5">
                    <div className="w-1.5 h-1.5 bg-blue-500 rounded-full" />
                    <span className="text-[10px] font-bold text-gray-500 dark:text-zinc-500 uppercase">Encrypted</span>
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
