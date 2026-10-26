/* eslint-disable */
import { motion, AnimatePresence } from 'framer-motion';
import { DownloadCloud, User, Users } from 'lucide-react';
import { useSelector } from 'react-redux';

const SCOPE_OPTIONS = [
    { id: 'personal', label: 'Personal', Icon: User },
    { id: 'team', label: 'Teams', Icon: Users },
];

const TransferHeader = ({
    transferType,
    hasFiles,
    totalSize,
    formatBytes,
    storage,
    isOverLimit,
    storageScope = 'personal',
    setStorageScope,
    canChooseStorageScope = false,
}) => {
    const { token } = useSelector((state) => state.auth);
    const isLoggedIn = !!token;
    const remainingText = isLoggedIn
        ? (storage?.remaining ? formatBytes(storage.remaining) : '30 GB')
        : '7 GB';

    return (
        <div className="px-3 pt-2.5 pb-1.5 border-b border-gray-100 dark:border-zinc-800 shrink-0 space-y-2">
            <div className="flex items-center justify-between gap-2">
                <h2 className="text-[12px] font-extrabold text-[#475569] dark:text-blue-400 flex items-center gap-1 min-w-0">
                    <div className="bg-blue-50 dark:bg-blue-900/30 p-1 rounded-lg text-[#2e3d8e] dark:text-blue-400 shrink-0">
                        <DownloadCloud className="w-3 h-3" />
                    </div>
                    <span className="truncate">
                        Transfer {transferType === 'video' ? 'videos' : transferType}
                    </span>
                </h2>
                <AnimatePresence>
                    {hasFiles && (
                        <motion.div
                            initial={{ opacity: 0, x: 10 }}
                            animate={{ opacity: 1, x: 0 }}
                            exit={{ opacity: 0, x: 10 }}
                            className={`text-[11px] font-semibold px-2 py-0.5 rounded-md border shrink-0 ${isOverLimit ? 'bg-red-50 dark:bg-red-900/20 text-red-500 border-red-200 dark:border-red-900/50' : 'bg-gray-50 dark:bg-zinc-800/80 text-gray-500 dark:text-zinc-500 border-gray-100 dark:border-zinc-700/50'}`}
                        >
                            <span className={isOverLimit ? 'text-red-600 dark:text-red-400' : 'text-blue-700 dark:text-blue-400'}>{formatBytes(totalSize)}</span> / {remainingText}
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>

            {canChooseStorageScope && typeof setStorageScope === 'function' && (
                <div className="flex gap-1 p-0.5 bg-gray-100/70 dark:bg-zinc-800/80 rounded-lg border border-gray-100/60 dark:border-zinc-700/50">
                    {SCOPE_OPTIONS.map(({ id, label, Icon }) => {
                        const active = storageScope === id;
                        return (
                            <button
                                key={id}
                                type="button"
                                onClick={() => setStorageScope(id)}
                                className={`relative flex-1 flex items-center justify-center gap-1 py-1 rounded-md text-[10px] font-bold uppercase tracking-wide transition-colors ${
                                    active
                                        ? 'text-blue-700 dark:text-blue-400'
                                        : 'text-gray-500 dark:text-zinc-400 hover:text-gray-700 dark:hover:text-zinc-200'
                                }`}
                            >
                                {active && (
                                    <motion.div
                                        layoutId="storageScopeTab"
                                        className="absolute inset-0 bg-white dark:bg-zinc-700 rounded-md shadow-sm border border-gray-100 dark:border-zinc-600"
                                        transition={{ type: 'spring', bounce: 0.2, duration: 0.45 }}
                                    />
                                )}
                                <span className="relative z-10 flex items-center gap-1">
                                    <Icon className="w-3 h-3" strokeWidth={2.25} />
                                    {label}
                                </span>
                            </button>
                        );
                    })}
                </div>
            )}
        </div>
    );
};

export default TransferHeader;
