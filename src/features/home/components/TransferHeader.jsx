import { motion, AnimatePresence } from 'framer-motion';
import { DownloadCloud } from 'lucide-react';
import { useSelector } from 'react-redux';
import { useState, useEffect } from 'react';

const useIsMobile = () => {
    const [isMobile, setIsMobile] = useState(() => window.innerWidth < 1024);
    useEffect(() => {
        const mq = window.matchMedia('(max-width: 1023px)');
        const handler = (e) => setIsMobile(e.matches);
        mq.addEventListener('change', handler);
        return () => mq.removeEventListener('change', handler);
    }, []);
    return isMobile;
};

const transferTypeTitle = (type) => {
    if (type === 'folders') return 'Folders';
    if (type === 'video') return 'Video';
    return 'Files';
};

const TransferHeader = ({ transferType, hasFiles, totalSize, formatBytes, storage, isOverLimit }) => {
    const isMobile = useIsMobile();
    const { token } = useSelector((state) => state.auth);
    const isLoggedIn = !!token;
    const remainingText = isLoggedIn
        ? (storage?.remaining ? formatBytes(storage.remaining) : '30 GB')
        : '7 GB';

    return (
        <div className="px-3 pt-2.5 pb-1.5 flex items-center justify-between border-b border-gray-100 dark:border-zinc-800 shrink-0">
            <h2 className="text-xs sm:text-sm font-semibold text-[#475569] dark:text-blue-400 flex items-center gap-1" style={isMobile ? { fontSize: '20px', fontWeight: 700, lineHeight: '24px' } : undefined}>
                <div className="bg-blue-50 dark:bg-blue-900/30 p-1 rounded-lg text-[#2e3d8e] dark:text-blue-400">
                    <DownloadCloud className="w-3 h-3" />
                </div>
                Transfer {transferTypeTitle(transferType)}
            </h2>
            <AnimatePresence>
                {hasFiles && (
                    <motion.div
                        initial={{ opacity: 0, x: 10 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: 10 }}
                        className={`text-[11px] font-semibold px-2 py-0.5 rounded-md border ${isOverLimit ? 'bg-red-50 dark:bg-red-900/20 text-red-500 border-red-200 dark:border-red-900/50' : 'bg-gray-50 dark:bg-zinc-800/80 text-gray-500 dark:text-zinc-500 border-gray-100 dark:border-zinc-700/50'}`}
                    >
                        <span className={isOverLimit ? 'text-red-600 dark:text-red-400' : 'text-blue-700 dark:text-blue-400'}>{formatBytes(totalSize)}</span> / {remainingText}
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
};

export default TransferHeader;
