/* eslint-disable */
import { HardDrive } from 'lucide-react';

const Shimmer = ({ className = '' }) => (
    <div
        className={`relative overflow-hidden rounded-md bg-slate-200/70 dark:bg-zinc-800/90 ${className}`}
        aria-hidden="true"
    >
        <div className="absolute inset-0 -translate-x-full animate-sbc-skeleton-shimmer bg-gradient-to-r from-transparent via-white/55 dark:via-white/[0.08] to-transparent" />
    </div>
);

const UploadRowSkeleton = () => (
    <div className="bg-white dark:bg-zinc-900/50 border border-[#E8ECF2] dark:border-zinc-800 rounded-[12px] p-[11px] md:p-2 flex flex-col md:flex-row md:items-center justify-between gap-3 md:gap-4">
        <div className="flex items-start md:items-center gap-2.5 md:gap-4 w-full md:w-auto min-w-0">
            <Shimmer className="w-[34px] h-[34px] md:w-7 md:h-7 rounded-[9px] md:rounded-md shrink-0" />
            <div className="flex flex-col flex-1 min-w-0 gap-2">
                <div className="flex items-center gap-2">
                    <Shimmer className="h-4 w-40 max-w-[55vw] sm:max-w-[240px]" />
                    <Shimmer className="h-4 w-14 rounded-full shrink-0 hidden sm:block" />
                </div>
                <div className="flex items-center gap-2">
                    <Shimmer className="h-3 w-32 max-w-[45vw]" />
                    <Shimmer className="h-3 w-16 ml-auto md:ml-0" />
                </div>
            </div>
        </div>
        <div className="flex items-center justify-between md:justify-end gap-3 w-full md:w-auto pt-2 md:pt-0 border-t border-[#F0F2F6] md:border-t-0 dark:border-zinc-800">
            <div className="flex items-center gap-3">
                <Shimmer className="h-3 w-10" />
                <Shimmer className="h-3 w-14" />
                <Shimmer className="h-3 w-16 hidden sm:block" />
            </div>
            <div className="flex items-center gap-2">
                <Shimmer className="w-8 h-8 rounded-lg" />
                <Shimmer className="w-8 h-8 rounded-lg" />
                <Shimmer className="w-8 h-8 rounded-lg hidden sm:block" />
            </div>
        </div>
    </div>
);

const UploadsTabSkeleton = ({ rows = 7 }) => (
    <div className="grid grid-cols-1 gap-2" aria-busy="true" aria-label="Loading uploads">
        {Array.from({ length: rows }, (_, i) => (
            <UploadRowSkeleton key={i} />
        ))}
    </div>
);

/** Matches the storage pill in UploadsTab header while quota API is in flight. */
export const StorageQuotaSkeleton = () => (
    <div
        className="inline-flex flex-col sm:flex-row items-start sm:items-center gap-4 bg-white dark:bg-zinc-900 border border-gray-100 dark:border-zinc-800 rounded-3xl sm:rounded-full px-5 py-3 sm:px-6 shadow-sm shrink-0"
        aria-busy="true"
        aria-label="Loading storage"
    >
        <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-blue-50/50 dark:bg-blue-900/20 flex items-center justify-center border border-transparent">
                <HardDrive className="w-5 h-5 text-[#2e3d8e] dark:text-blue-400" />
            </div>
            <Shimmer className="h-5 w-[72px] rounded-md" />
            <Shimmer className="h-5 w-[52px] rounded-md" />
        </div>
        <Shimmer className="w-full sm:w-32 md:w-40 h-2 sm:h-3 rounded-full" />
    </div>
);

export default UploadsTabSkeleton;
