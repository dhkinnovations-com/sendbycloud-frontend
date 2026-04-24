import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { DownloadCloud, Flag, Loader2, ChevronDown, Check, Wind, Trash2, RefreshCw, FileText, Info, MessageSquare, Folder } from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import { formatBytes } from '../../../shared/utils/formatTransfer';
import { BASE_URL, download_url } from '../../../app/constant';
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
    const normalizedUploadType = uploadType ? uploadType.charAt(0).toUpperCase() + uploadType.slice(1).toLowerCase() : 'File';
    const hasFolder = normalizedUploadType === 'Folder';
    const isSingleVideo = normalizedUploadType === 'Video' || (finalFiles.length === 1 && finalFiles[0]?.qualities?.length > 0);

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
        <div className="flex flex-col items-center justify-between h-full bg-[#0a0b10] rounded-[inherit] p-6 sm:p-8 text-center relative overflow-hidden border border-white/5">
            {/* Mesh Gradients for Premium Look */}
            <div className="absolute top-0 right-0 w-64 h-64 bg-blue-600/10 blur-[100px] pointer-events-none" />
            <div className="absolute bottom-0 left-0 w-64 h-64 bg-indigo-600/5 blur-[100px] pointer-events-none" />

            {/* Header Section */}
            <div className="flex flex-col items-center w-full relative z-10">
                <div className="relative mb-8 mt-4 group">
                    <motion.div
                        animate={{
                            y: [0, -8, 0],
                        }}
                        transition={{
                            duration: 4,
                            repeat: Infinity,
                            ease: "easeInOut"
                        }}
                        className="relative"
                    >
                        {/* Custom Premium Cloud Illustration */}
                        <div className="relative w-32 h-24 flex items-center justify-center">
                            <div className="absolute inset-0 bg-blue-500/20 blur-3xl rounded-full scale-150 group-hover:bg-blue-500/30 transition-colors" />
                            <svg width="120" height="90" viewBox="0 0 120 90" fill="none" className="relative drop-shadow-[0_10px_30px_rgba(59,130,246,0.5)]">
                                <path
                                    d="M84.5 75C98.4787 75 110 63.4787 110 49.5C110 36.1951 99.548 25.103 86.48 23.756C83.42 8.65 69.91 0 54 0C40.89 0 29.42 6.75 22.8 16.54C11.1 18.51 2 28.84 2 41.12C2 54.76 13.24 66 26.88 66"
                                    fill="url(#cloudGradient)"
                                    className="transition-all duration-700"
                                />
                                <defs>
                                    <linearGradient id="cloudGradient" x1="54" y1="0" x2="54" y2="75" gradientUnits="userSpaceOnUse">
                                        <stop stopColor="#3b82f6" />
                                        <stop offset="1" stopColor="#1d4ed8" />
                                    </linearGradient>
                                </defs>
                                <motion.path
                                    animate={{
                                        y: [0, 4, 0],
                                        opacity: [0.8, 1, 0.8]
                                    }}
                                    transition={{ duration: 2, repeat: Infinity }}
                                    d="M54 35V75M54 75L40 61M54 75L68 61"
                                    stroke="white"
                                    strokeWidth="6"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                />
                            </svg>
                        </div>
                    </motion.div>
                </div>

                <h2 className="text-[26px] sm:text-[28px] font-black text-white mb-2 leading-tight tracking-tight">
                    Ready to Download
                </h2>
                <div className="flex items-center gap-2 bg-white/5 backdrop-blur-md px-3 py-1 rounded-full border border-white/10 mb-4">
                    <div className="w-1.5 h-1.5 bg-green-500 rounded-full animate-pulse" />
                    <p className="text-[12px] text-zinc-400 font-bold uppercase tracking-wider">Expires in {expireIn}</p>
                </div>

                <div className="mb-4 text-[13px] font-bold text-zinc-400 uppercase tracking-[0.18em]">
                    upload type = <span className="text-blue-400">{normalizedUploadType}</span>
                </div>

                {/* Sender Message Box */}
                {(transferData?.transferDetails.message) && (
                    <motion.div
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="w-full max-w-[320px] bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl p-4 relative group mb-2"
                    >
                        <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-[#0a0b10] px-3 py-1 flex items-center gap-1.5 rounded-full border border-white/5">
                            <MessageSquare className="w-3 h-3 text-blue-500" />
                            <span className="text-[9px] font-black text-blue-500 uppercase tracking-widest">Message</span>
                        </div>
                        <p className="text-[13px] text-zinc-300 font-medium italic leading-relaxed">
                            "{transferData?.transferDetails.message}"
                        </p>
                    </motion.div>
                )}
            </div>

            {/* File Info Box - Refined Glassmorphism */}
            <div className="w-full mb-6 relative z-10 group">
                <div className="absolute inset-0 bg-gradient-to-br from-white/5 to-transparent rounded-[24px] blur-sm -m-px group-hover:from-white/10 transition-colors" />
                <div className="bg-[#141520]/80 backdrop-blur-2xl rounded-[24px] p-5 flex items-center justify-between border border-white/10 shadow-2xl relative">
                    <div className="flex items-center gap-4">
                        <div className="w-12 h-12 bg-blue-500/10 rounded-2xl flex items-center justify-center border border-blue-500/20">
                            <FileText className="w-6 h-6 text-blue-500" />
                        </div>
                        <div className="flex flex-col text-left">
                            <h3 className="text-[16px] font-black text-white leading-tight">
                                {finalFiles.length} {finalFiles.length === 1 ? 'File' : 'Files'}
                            </h3>
                            <span className="text-[13px] text-zinc-500 font-bold">
                                {formatBytes(totalSize)}
                            </span>
                        </div>
                    </div>
                    <button
                        onClick={onPreview}
                        className="h-10 px-4 bg-white/5 hover:bg-white/10 text-[13px] font-black text-white rounded-xl transition-all border border-white/5 flex items-center gap-2 active:scale-95"
                    >
                        Preview
                    </button>
                </div>
            </div>

            {/* Action Bar */}
            <div className="w-full flex items-center gap-4 mt-auto relative z-10">
                <button
                    onClick={() => setIsReportModalOpen(true)}
                    className="w-14 h-14 sm:w-16 sm:h-16 flex items-center justify-center bg-zinc-900/50 hover:bg-red-500/10 rounded-[20px] text-zinc-600 hover:text-red-500 transition-all border border-white/5 active:scale-95 group"
                    title="Report transfer"
                >
                    <Flag className="w-6 h-6 group-hover:rotate-12 transition-transform" />
                </button>

                <div className="flex-1 relative">
                    {singleVideo && !isDownloadAble ? (
                        <div className="relative w-full">
                            <button
                                onClick={() => setShowQualities(!showQualities)}
                                disabled={isPreparing}
                                className="w-full h-14 sm:h-16 bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-500 hover:to-blue-600 text-white rounded-[20px] font-black text-[16px] transition-all flex items-center justify-center gap-3 active:scale-[0.98] disabled:opacity-50 px-6 shadow-[0_10px_30px_rgba(59,130,246,0.3)] border-t border-white/20"
                            >
                                {isPreparing ? <Loader2 className="w-5 h-5 animate-spin" /> : <DownloadCloud className="w-5 h-5" />}
                                Download
                                <ChevronDown className={`w-5 h-5 transition-transform duration-300 ${showQualities ? 'rotate-180' : ''}`} />
                            </button>

                            <AnimatePresence>
                                {showQualities && (
                                    <>
                                        <motion.div
                                            initial={{ opacity: 0 }}
                                            animate={{ opacity: 1 }}
                                            exit={{ opacity: 0 }}
                                            className="fixed inset-0 z-40 bg-black/40 backdrop-blur-sm"
                                            onClick={() => setShowQualities(false)}
                                        />
                                        <motion.div
                                            initial={{ opacity: 0, scale: 0.9, y: 10 }}
                                            animate={{ opacity: 1, scale: 1, y: 0 }}
                                            exit={{ opacity: 0, scale: 0.9, y: 10 }}
                                            className="absolute bottom-full left-0 right-0 mb-4 bg-[#141520] rounded-[24px] shadow-[0_20px_50px_rgba(0,0,0,0.5)] border border-white/10 p-3 z-50 overflow-hidden"
                                        >
                                            <div className="px-5 py-3 border-b border-white/5 mb-2 flex items-center gap-2">
                                                <Info className="w-4 h-4 text-zinc-500" />
                                                <p className="text-[11px] font-black text-zinc-500 uppercase tracking-widest text-left">Select Download Quality</p>
                                            </div>
                                            <div className="max-h-64 overflow-y-auto no-scrollbar space-y-1">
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
                                                            className="w-full text-left px-5 py-4 hover:bg-blue-600 text-white rounded-[16px] text-[15px] font-bold flex items-center justify-between group transition-all"
                                                        >
                                                            <div className="flex flex-col">
                                                                <span>{q.label}</span>
                                                                <span className="text-[11px] opacity-60 group-hover:opacity-100 uppercase tracking-tight">Best for {q.label === 'Original' ? 'Archive' : 'Mobile'}</span>
                                                            </div>
                                                            <DownloadCloud className="w-5 h-5 opacity-40 group-hover:opacity-100 group-hover:translate-y-px transition-all" />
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
                                if (finalFiles.length > 1) {
                                    window.location.href = `${BASE_URL}/api/download/stream-zip/${transferId}`;
                                } else {
                                    onDownload();
                                }
                            }}
                            disabled={isPreparing || isDownloadAble}
                            className="w-full h-14 sm:h-16 bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-500 hover:to-blue-600 text-white rounded-[20px] font-black text-[16px] transition-all flex items-center justify-center gap-3 active:scale-[0.98] disabled:opacity-50 shadow-[0_10px_30px_rgba(59,130,246,0.3)] border-t border-white/20"
                        >
                            {isPreparing ? <Loader2 className="w-5 h-5 animate-spin" /> : <DownloadCloud className="w-6 h-6" />}
                            {isDownloadAble ? 'Restricted Content' : (
                                finalFiles.length > 1 ? 'Download Bundle' : 'Download Now'
                            )}
                        </button>
                    )}
                </div>
            </div>

            {/* Extra Premium Detail: Bottom Bar */}
            <div className="mt-8 flex items-center justify-center gap-6 opacity-40 group hover:opacity-100 transition-opacity">
                <div className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-green-500" />
                    <span className="text-[11px] font-bold text-zinc-500 uppercase tracking-tighter">Virus Scanned</span>
                </div>
                <div className="flex items-center gap-2">
                    <div className="w-1.5 h-1.5 bg-blue-500 rounded-full" />
                    <span className="text-[11px] font-bold text-zinc-500 uppercase tracking-tighter">Encrypted</span>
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
