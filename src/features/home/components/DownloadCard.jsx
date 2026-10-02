/* eslint-disable */
import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { DownloadCloud, Flag, Loader2, Check, Wind, Trash2, RefreshCw, FileText, MessageSquare, ArrowDown, X, Eye, Download } from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import { formatBytes } from '../../../shared/utils/formatTransfer';
import ReportModal from './ReportModal';
import {
    pickSingleItemDownloadKey,
    isSingleFileTransfer,
    resolveSingleFileDownloadKey,
} from '../../../shared/utils/transferDownload';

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
        transferError?.status === 410;

    if (isDestroyed) {
        return (
            <div className="flex flex-col h-full w-full bg-white dark:bg-zinc-900 rounded-[inherit] relative overflow-hidden flex-1 items-center justify-center font-['Inter',sans-serif] px-6 py-10">
                <button
                    onClick={() => navigate('/')}
                    className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 transition-colors z-20"
                    aria-label="Close"
                >
                    <X className="w-5 h-5" strokeWidth={2.5} />
                </button>
                <div className="flex flex-col items-center gap-4 w-full">
                    <div className="w-[68px] h-[68px] bg-[#FEF2F2] dark:bg-red-500/10 rounded-full border border-[#FECACA] dark:border-red-500/20 flex items-center justify-center">
                        <X className="w-[34px] h-[34px] text-[#EF4444] dark:text-red-400" strokeWidth={2.5} />
                    </div>
                    <div className="space-y-1 mt-2">
                        <p className="text-[20px] font-bold text-[#EF4444] dark:text-red-400 tracking-[-0.02em] text-center m-0">Transfer expired</p>
                        <p className="text-[12px] text-[#64748B] dark:text-zinc-400 text-center leading-[1.65] m-0 max-w-[220px] mx-auto">This transfer has expired, or the link is incorrect.</p>
                    </div>
                    <button
                        onClick={() => navigate('/')}
                        className="w-full h-[42px] mt-4 bg-[#F8FAFC] dark:bg-zinc-800 hover:bg-[#F1F5F9] dark:hover:bg-zinc-700 text-[#0F172A] dark:text-white border-[1.5px] border-[#E2E8F0] dark:border-zinc-700 rounded-full text-[13px] font-bold cursor-pointer flex items-center justify-center gap-[7px] transition-colors"
                    >
                        <RefreshCw className="w-[15px] h-[15px]" strokeWidth={2.5} />
                        New Transfer
                    </button>
                </div>
            </div>
        );
    }

    const singleVideo = isSingleVideo ? finalFiles[0] : null;
    const isSingleItem = finalFiles.length === 1;
    const singleItemKey = isSingleItem ? pickSingleItemDownloadKey(finalFiles[0]) : null;

    return (
        <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, ease: "easeOut" }}
            className="flex flex-col h-full bg-white dark:bg-[#15171e] rounded-[inherit] relative overflow-hidden flex-1 text-center shadow-sm pb-6 border-transparent dark:border-white/5"
        >

            <button
                onClick={() => navigate('/')}
                className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 transition-colors z-20"
            >
                <X className="w-5 h-5" />
            </button>

            <div className="flex flex-col items-center justify-center pt-8 pb-3 px-6">
                <div className="w-[72px] h-[72px] bg-[#f8fafc] dark:bg-[#131927] rounded-full flex items-center justify-center mb-5">
                    <svg className="w-[36px] h-[36px] text-[#38bdf8]" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 14.899A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 2.5 8.242M12 12v9m0 0l-4-4m4 4l4-4" />
                    </svg>
                </div>

                <div className="space-y-2">
                    <h2 className="text-[22px] font-bold text-gray-900 dark:text-white tracking-tight">
                        Ready to Download
                    </h2>
                    <p className="text-[14.5px] text-[#6b7280] dark:text-[#9ca3af] font-medium leading-[1.4] w-full max-w-[220px] mx-auto">
                        Your file is ready. Download now<br />before it expires.
                    </p>
                </div>
            </div>

            <div className="flex flex-col flex-1 px-5 mt-3">
                <div className="w-full flex items-center bg-white dark:bg-[#18181b] rounded-[16px] border border-[#f1f4f9] dark:border-white/5 p-3.5 mb-4 shadow-sm">
                    <div className="flex flex-col text-left flex-1 border-r border-[#f1f4f9] dark:border-white/5 pr-4 pl-2 items-center justify-center">
                        <span className="text-[11px] font-bold text-[#9ca3af] uppercase tracking-wider mb-1">Items</span>
                        <span className="text-[15px] font-bold text-gray-900 dark:text-white">
                            {finalFiles.length} {finalFiles.length === 1 ? 'file' : 'files'}
                        </span>
                    </div>
                    <div className="flex flex-col text-left flex-1 pl-5 items-center justify-center">
                        <span className="text-[11px] font-bold text-[#9ca3af] uppercase tracking-wider mb-1">Size</span>
                        <span className="text-[15px] font-bold text-gray-900 dark:text-white">
                            {formatBytes(totalSize)}
                        </span>
                    </div>
                </div>

                {transferData?.transferDetails.message && (
                    <div className="w-full mb-3 rounded-[12px] border border-[#f1f4f9] dark:border-white/5 bg-[#fcfdfe] dark:bg-zinc-800/50 px-3.5 py-2 text-left max-h-[52px] overflow-y-auto custom-scrollbar">
                        <span className="text-[12px] text-[#6b7280] dark:text-zinc-400 break-all block whitespace-pre-wrap leading-[1.4]">
                            {transferData?.transferDetails.message}
                        </span>
                    </div>
                )}

                <button
                    onClick={() => {
                        if (isSingleFileTransfer(transferData)) {
                            const key =
                                singleItemKey ||
                                resolveSingleFileDownloadKey(transferData);
                            if (key) {
                                onDownload(key);
                                return;
                            }
                        }
                        onDownload();
                    }}
                    disabled={isPreparing || isDownloadAble || isDestroyed}
                    className="w-full h-[54px] bg-[#2b44c6] hover:bg-[#203494] text-white rounded-[16px] font-bold text-[16px] transition-colors flex items-center justify-center gap-2 disabled:opacity-50 mb-3 shadow-md"
                >
                    {isPreparing ? <Loader2 className="w-5 h-5 animate-spin" /> : null}
                    {isDestroyed ? 'Destroyed' : isDownloadAble ? 'Restricted Content' : 'Download'}
                </button>

                <div className="w-full flex items-center gap-3">
                    <button
                        onClick={() => setIsReportModalOpen(true)}
                        className="w-[54px] h-[54px] flex items-center justify-center bg-white dark:bg-[#18181b] hover:bg-gray-50 dark:hover:bg-zinc-800 rounded-[14px] text-gray-500 hover:text-gray-700 transition-colors border border-[#e5e7eb] dark:border-white/5 shrink-0 shadow-sm"
                        title="Report transfer"
                    >
                        <Flag className="w-[18px] h-[18px]" strokeWidth={2} />
                    </button>

                    <button
                        onClick={onPreview}
                        className="flex-1 h-[54px] bg-white dark:bg-[#18181b] hover:bg-gray-50 dark:hover:bg-zinc-800 text-[#374151] dark:text-zinc-200 rounded-[14px] font-bold text-[14px] transition-colors flex items-center justify-center gap-2 border border-[#e5e7eb] dark:border-white/5 shadow-sm"
                    >
                        <Eye className="w-5 h-5 text-gray-400" />
                        Preview
                    </button>
                </div>
            </div>

            <ReportModal
                isOpen={isReportModalOpen}
                onClose={() => setIsReportModalOpen(false)}
                transferId={transferId}
            />
        </motion.div>
    );
};

export default DownloadCard;
