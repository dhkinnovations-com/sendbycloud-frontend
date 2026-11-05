/* eslint-disable */
import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Flag, Loader2, RefreshCw, X, Eye, DownloadCloud, Layers } from 'lucide-react';
import { SbcIconButton } from '../../../shared/components/sbc';
import { useNavigate, useParams } from 'react-router-dom';
import { formatBytes } from '../../../shared/utils/formatTransfer';
import { displayNameFromSender } from '../../../shared/utils/getInitials';
import { SbcButton } from '../../../shared/components/sbc';
import ReportModal from './ReportModal';


const brandAccentText = 'text-[var(--sbc-primary-600)] dark:text-white';
const brandAccentBorder = 'border-[var(--sbc-primary-600)]/40 dark:border-white/30';
const brandHeroIcon = 'text-[var(--sbc-primary-600)] dark:text-[#4F70FF]';
const subtleIcon = 'text-[var(--sbc-primary-600)] dark:text-white';

const resolveTransferView = (transferData) => {
    if (!transferData) {
        return { finalFiles: [], totalSize: 0, transferDetails: {}, message: '' };
    }
    const transferDetails = transferData.transferDetails || {};
    const topFiles = Array.isArray(transferData.files) ? transferData.files : [];
    const nestedFiles = Array.isArray(transferDetails.files) ? transferDetails.files : [];
    const finalFiles = topFiles.length > 0 ? topFiles : nestedFiles;
    const totalSize =
        Number(transferData.totalSize) ||
        Number(transferDetails.totalSize) ||
        finalFiles.reduce((sum, file) => sum + (Number(file?.size) || 0), 0);
    const message = String(transferDetails.message || transferData.message || '').trim();
    return { finalFiles, totalSize, transferDetails, message };
};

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

    if (isFetchingTransfer) {
        return (
            <div className="flex flex-col items-center justify-center p-12 space-y-4 h-full bg-white dark:bg-[#0a0b10] rounded-[inherit] relative overflow-hidden">
                <Loader2 className="w-9 h-9 text-[var(--sbc-primary-600)] animate-spin relative z-10" />
                <p className="text-sm font-medium text-slate-400 dark:text-zinc-500 relative z-10">Retrieving secure transfer...</p>
            </div>
        );
    }

    const { finalFiles, totalSize, transferDetails, message } = resolveTransferView(transferData);
    const senderEmail = transferDetails?.senderEmail || transferData?.senderEmail;
    const senderName = transferDetails?.senderName || transferData?.senderName;
    const senderDisplayName = displayNameFromSender(senderName, senderEmail);
    const showSenderIdentity = Boolean(senderEmail || senderName);

    const isDestroyed =
        transferDetails?.status === 'destroyed' ||
        transferError?.status === 410;

    if (isDestroyed) {
        return (
            <div className="flex flex-col h-full w-full bg-white dark:bg-zinc-900 rounded-[inherit] relative overflow-hidden flex-1 items-center justify-center font-['Inter',sans-serif] px-6 py-10">
                <SbcIconButton
                    dismiss
                    className="absolute top-4 right-4 z-20"
                    ariaLabel="Close"
                    onClick={() => navigate('/')}
                />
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

    const transferLoadFailed =
        Boolean(transferError) ||
        !transferData ||
        transferData.status === false ||
        finalFiles.length === 0;

    if (transferLoadFailed) {
        const errMsg =
            transferError?.data?.msg ||
            transferData?.msg ||
            'We could not load this transfer. Check the link or try again in a moment.';
        return (
            <div className="flex flex-col h-full w-full bg-white dark:bg-zinc-900 rounded-[inherit] relative overflow-hidden flex-1 items-center justify-center font-['Inter',sans-serif] px-6 py-10">
                <SbcIconButton
                    dismiss
                    className="absolute top-4 right-4 z-20"
                    ariaLabel="Close"
                    onClick={() => navigate('/')}
                />
                <div className="flex flex-col items-center gap-4 w-full max-w-[280px]">
                    <div className="w-[68px] h-[68px] bg-slate-100 dark:bg-white/5 rounded-full border border-slate-200 dark:border-white/10 flex items-center justify-center">
                        <DownloadCloud className={`w-8 h-8 ${brandHeroIcon}`} strokeWidth={1.75} />
                    </div>
                    <div className="space-y-2">
                        <p className="text-[20px] font-bold text-slate-900 dark:text-white tracking-tight text-center m-0">
                            Transfer unavailable
                        </p>
                        <p className="text-[12px] text-slate-500 dark:text-zinc-400 text-center leading-relaxed m-0">
                            {errMsg}
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={() => window.location.reload()}
                        className="w-full h-[42px] mt-2 bg-[#F8FAFC] dark:bg-zinc-800 hover:bg-[#F1F5F9] dark:hover:bg-zinc-700 text-[#0F172A] dark:text-white border-[1.5px] border-[#E2E8F0] dark:border-zinc-700 rounded-full text-[13px] font-bold cursor-pointer flex items-center justify-center gap-[7px] transition-colors"
                    >
                        <RefreshCw className="w-[15px] h-[15px]" strokeWidth={2.5} />
                        Retry
                    </button>
                </div>
            </div>
        );
    }

    const isSingleItem = finalFiles.length === 1;
    const singleItemKey = isSingleItem ? pickSingleItemDownloadKey(finalFiles[0]) : null;
    const fileCountLabel = `${finalFiles.length} ${finalFiles.length === 1 ? 'file' : 'files'}`;
    const headline = finalFiles.length === 1 ? 'Your file is ready' : 'Your files are ready';

    return (
        <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, ease: 'easeOut' }}
            className="flex flex-col h-full bg-white dark:bg-[#15171e] rounded-[inherit] relative overflow-hidden flex-1 text-center pb-6"
        >
            <SbcIconButton
                dismiss
                className="absolute top-4 right-4 z-20"
                ariaLabel="Close"
                onClick={() => navigate('/')}
            />

            <div className="flex flex-col items-center pt-10 pb-2 px-6">
                <DownloadCloud
                    className={`w-10 h-10 mb-5 ${brandHeroIcon}`}
                    strokeWidth={1.75}
                />

                <h2 className="text-[22px] font-bold text-slate-900 dark:text-white tracking-tight leading-tight">
                    {headline}
                </h2>
                <p className={`mt-2 text-[15px] font-semibold leading-snug max-w-[280px] ${brandAccentText}`}>
                    {finalFiles.length === 1
                        ? 'Download now before it expires.'
                        : 'Download now before they expire.'}
                </p>
            </div>

            <div className="flex flex-col flex-1 px-6 gap-4 mt-2">
                {showSenderIdentity && (
                    <div className="flex justify-center">
                        <span className={`inline-flex items-center rounded-full border px-4 py-1.5 text-[13px] font-bold ${brandAccentBorder} ${brandAccentText}`}>
                            From {senderDisplayName}
                        </span>
                    </div>
                )}

                {message && (
                    <div className="w-full rounded-2xl border border-slate-100 dark:border-white/[0.06] bg-slate-50/80 dark:bg-white/[0.03] px-4 py-3.5 text-left">
                        <p className={`text-[13px] font-medium leading-relaxed whitespace-pre-wrap break-words ${brandAccentText}`}>
                            {message}
                        </p>
                    </div>
                )}

                <div className="w-full flex items-stretch rounded-2xl border border-slate-200/90 dark:border-white/[0.08] bg-white dark:bg-transparent overflow-hidden min-h-[52px]">
                    <div className="flex items-center justify-center px-4 border-r border-slate-200/90 dark:border-white/[0.08] shrink-0">
                        <Layers className={`w-5 h-5 ${subtleIcon}`} strokeWidth={2} />
                    </div>
                    <div className="flex flex-1 items-center justify-center border-r border-slate-200/90 dark:border-white/[0.08] px-3">
                        <span className="text-[15px] font-bold text-slate-900 dark:text-white tabular-nums">
                            {fileCountLabel}
                        </span>
                    </div>
                    <div className="flex flex-1 items-center justify-center px-3">
                        <span className="text-[15px] font-bold text-slate-900 dark:text-white tabular-nums">
                            {formatBytes(totalSize)}
                        </span>
                    </div>
                </div>

                <div className="mt-auto flex flex-col gap-3 pt-1">
                    <SbcButton
                        type="button"
                        size="lg"
                        fullWidth
                        className="!h-[54px] !text-[16px] !rounded-[var(--sbc-radius-btn)]"
                        onClick={() => {
                            if (isSingleItem && singleItemKey) onDownload(singleItemKey);
                            else onDownload();
                        }}
                        disabled={isPreparing || isDownloadAble || isDestroyed}
                        loading={isPreparing}
                    >
                        {isDestroyed ? 'Destroyed' : isDownloadAble ? 'Restricted Content' : 'Download'}
                    </SbcButton>

                    <div className="w-full flex items-center gap-3">
                        <button
                            type="button"
                            onClick={onPreview}
                            className={`flex-1 h-[54px] bg-white dark:bg-[#18181b] hover:bg-gray-50 dark:hover:bg-zinc-800 rounded-[14px] font-bold text-[14px] transition-colors flex items-center justify-center gap-2 border border-[#e5e7eb] dark:border-white/5 ${brandAccentText}`}
                        >
                            <Eye className={`w-5 h-5 ${subtleIcon}`} strokeWidth={2} />
                            Preview
                        </button>

                        <button
                            type="button"
                            onClick={() => setIsReportModalOpen(true)}
                            className="w-[54px] h-[54px] flex items-center justify-center bg-white dark:bg-[#18181b] hover:bg-gray-50 dark:hover:bg-zinc-800 rounded-[14px] text-gray-500 hover:text-gray-700 dark:text-white transition-colors border border-[#e5e7eb] dark:border-white/5 shrink-0"
                            title="Report transfer"
                        >
                            <Flag className={`w-[18px] h-[18px] ${subtleIcon}`} strokeWidth={2} />
                        </button>
                    </div>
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
