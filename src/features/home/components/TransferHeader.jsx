/* eslint-disable */
import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { DownloadCloud } from 'lucide-react';
import { useSelector } from 'react-redux';

const TransferHeader = ({
    transferType,
    hasFiles,
    totalSize,
    formatBytes,
    storage,
    isOverLimit,
    storageScope = 'personal',
    canChooseStorageScope = false,
}) => {
    const { token } = useSelector((state) => state.auth);
    const isLoggedIn = !!token;

    const remainingText = isLoggedIn
        ? (storage?.remaining ? formatBytes(storage.remaining) : '15 GB')
        : '7 GB';

    const scopeLabel = storageScope === 'team' ? 'Team' : 'Personal';
    const showScopeLabel = isLoggedIn && canChooseStorageScope && !hasFiles;

    return (
        <div className="px-3 pt-2.5 pb-2 border-b border-gray-100 dark:border-zinc-800 shrink-0">
            <div className="flex items-center justify-between gap-3 w-full">
                <h2 className="text-[13px] font-extrabold text-[#475569] dark:text-blue-400 flex items-center gap-1.5 min-w-0 leading-none">
                    <div className="bg-blue-50 dark:bg-blue-900/30 p-1 rounded-lg text-[#2e3d8e] dark:text-blue-400 shrink-0">
                        <DownloadCloud className="w-3.5 h-3.5" />
                    </div>
                    <span className="truncate">
                        Transfer {transferType === 'video' ? 'videos' : transferType}
                    </span>
                </h2>

                {showScopeLabel && (
                    <span className="text-[12px] font-bold text-[#2e3d8e]/80 dark:text-blue-300/90 leading-none shrink-0">
                        {scopeLabel}
                    </span>
                )}

                <AnimatePresence>
                    {hasFiles && (
                        <motion.div
                            initial={{ opacity: 0, x: 10 }}
                            animate={{ opacity: 1, x: 0 }}
                            exit={{ opacity: 0, x: 10 }}
                            className={`text-[12px] font-semibold px-2 py-0.5 rounded-md border shrink-0 ${
                                isOverLimit
                                    ? 'bg-red-50 dark:bg-red-900/20 text-red-500 border-red-200 dark:border-red-900/50'
                                    : 'bg-gray-50 dark:bg-zinc-800/80 text-gray-500 dark:text-zinc-500 border-gray-100 dark:border-zinc-700/50'
                            }`}
                        >
                            <span className={isOverLimit ? 'text-red-600 dark:text-red-400' : 'text-blue-700 dark:text-blue-400'}>
                                {formatBytes(totalSize)}
                            </span>{' '}
                            / {remainingText}
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>
        </div>
    );
};

export default TransferHeader;
