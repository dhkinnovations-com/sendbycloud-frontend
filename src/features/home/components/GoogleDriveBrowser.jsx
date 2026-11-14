import React, { useCallback, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { ChevronRight, Folder, Loader2, X, File, Check } from 'lucide-react';
import { useGetGoogleDriveFilesQuery } from '../../auth/api/auth';
import googleDrivePng from '../../../assets/google-drive.png';

const FOLDER_MIME = 'application/vnd.google-apps.folder';

const formatBytes = (bytes) => {
    const n = Number(bytes);
    if (!n || n <= 0) return '—';
    if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
    if (n < 1024 * 1024 * 1024) return `${(n / (1024 * 1024)).toFixed(1)} MB`;
    return `${(n / (1024 * 1024 * 1024)).toFixed(2)} GB`;
};

const driveLinkForItem = (file) => {
    if (!file?.id) return '';
    if (file.mimeType === FOLDER_MIME) {
        return `https://drive.google.com/drive/folders/${file.id}`;
    }
    return (
        file.webViewLink ||
        `https://drive.google.com/file/d/${file.id}/view`
    );
};

const GoogleDriveBrowser = ({ onClose, onSelect }) => {
    const [folderId, setFolderId] = useState('root');
    const [crumbs, setCrumbs] = useState([{ id: 'root', name: 'My Drive' }]);
    const [selected, setSelected] = useState(() => new Map());

    const { data, isLoading, isFetching, error, refetch } = useGetGoogleDriveFilesQuery(
        { folderId },
        { refetchOnMountOrArgChange: true }
    );

    const files = useMemo(() => data?.files || [], [data]);

    const toggleSelected = useCallback((file) => {
        setSelected((prev) => {
            const next = new Map(prev);
            if (next.has(file.id)) next.delete(file.id);
            else next.set(file.id, file);
            return next;
        });
    }, []);

    const openFolder = useCallback((file) => {
        setFolderId(file.id);
        setCrumbs((c) => [...c, { id: file.id, name: file.name }]);
    }, []);

    const goToCrumb = useCallback((index) => {
        const target = crumbs[index];
        if (!target) return;
        setFolderId(target.id);
        setCrumbs(crumbs.slice(0, index + 1));
    }, [crumbs]);

    const confirmSelection = useCallback(() => {
        const items = Array.from(selected.values());
        if (items.length === 0) return;
        onSelect(
            items.map((file) => ({
                id: file.id,
                name: file.name,
                size: file.size ? parseInt(file.size, 10) : 0,
                mimeType: file.mimeType,
                webViewLink: driveLinkForItem(file),
            }))
        );
        onClose();
    }, [onClose, onSelect, selected]);

    const errorMessage =
        error?.data?.msg ||
        error?.data?.message ||
        (error ? 'Could not load Google Drive files.' : null);

    const content = (
        <div className="fixed inset-0 z-[250] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
            <div
                role="dialog"
                aria-labelledby="gdrive-browser-title"
                className="flex flex-col w-full max-w-lg max-h-[min(85vh,640px)] rounded-2xl border border-gray-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 shadow-2xl overflow-hidden"
            >
                <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-gray-100 dark:border-zinc-800">
                    <div className="flex items-center gap-2 min-w-0">
                        <img src={googleDrivePng} alt="" className="w-8 h-8 object-contain shrink-0" />
                        <h2
                            id="gdrive-browser-title"
                            className="text-sm font-bold text-gray-900 dark:text-white truncate"
                        >
                            Choose from Google Drive
                        </h2>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="p-1.5 rounded-lg text-gray-500 hover:bg-gray-100 dark:hover:bg-zinc-800"
                        aria-label="Close"
                    >
                        <X className="w-5 h-5" />
                    </button>
                </div>

                <nav className="flex flex-wrap items-center gap-1 px-4 py-2 text-xs text-gray-500 dark:text-zinc-400 border-b border-gray-50 dark:border-zinc-800/80">
                    {crumbs.map((c, i) => (
                        <span key={c.id} className="flex items-center gap-1 max-w-full">
                            {i > 0 && <ChevronRight className="w-3 h-3 shrink-0 opacity-50" />}
                            <button
                                type="button"
                                onClick={() => goToCrumb(i)}
                                className={`font-semibold truncate max-w-[140px] hover:text-blue-600 dark:hover:text-blue-400 ${
                                    i === crumbs.length - 1 ? 'text-gray-800 dark:text-white' : ''
                                }`}
                            >
                                {c.name}
                            </button>
                        </span>
                    ))}
                </nav>

                <div className="flex-1 min-h-0 overflow-y-auto">
                    {isLoading || (isFetching && !files.length) ? (
                        <div className="flex flex-col items-center justify-center py-16 text-gray-500 dark:text-zinc-400">
                            <Loader2 className="w-8 h-8 animate-spin text-blue-500 mb-3" />
                            <span className="text-sm font-medium">Loading your files…</span>
                        </div>
                    ) : errorMessage ? (
                        <div className="p-6 text-center space-y-3">
                            <p className="text-sm text-red-600 dark:text-red-400 font-medium">{errorMessage}</p>
                            {errorMessage.toLowerCase().includes('not connected') ? (
                                <a
                                    href="/my-account/settings#gdrive"
                                    className="inline-block text-xs font-bold text-blue-600 hover:underline"
                                >
                                    Connect Google Drive in Settings
                                </a>
                            ) : (
                                <button
                                    type="button"
                                    onClick={() => refetch()}
                                    className="text-xs font-bold text-blue-600 hover:underline"
                                >
                                    Try again
                                </button>
                            )}
                        </div>
                    ) : files.length === 0 ? (
                        <p className="text-center text-sm text-gray-500 dark:text-zinc-400 py-12">This folder is empty.</p>
                    ) : (
                        <ul className="divide-y divide-gray-100 dark:divide-zinc-800">
                            {files.map((file) => {
                                const isFolder = file.mimeType === FOLDER_MIME;
                                const checked = selected.has(file.id);
                                return (
                                    <li
                                        key={file.id}
                                        className={`flex items-center gap-2 px-3 py-2.5 hover:bg-gray-50 dark:hover:bg-zinc-800/60 ${
                                            checked ? 'bg-blue-50/80 dark:bg-blue-950/30' : ''
                                        }`}
                                    >
                                        <button
                                            type="button"
                                            onClick={() => toggleSelected(file)}
                                            className={`shrink-0 w-5 h-5 rounded border flex items-center justify-center transition-colors ${
                                                checked
                                                    ? 'bg-blue-600 border-blue-600 text-white'
                                                    : 'border-gray-300 dark:border-zinc-600'
                                            }`}
                                            aria-label={checked ? 'Deselect' : 'Select'}
                                        >
                                            {checked && <Check className="w-3 h-3" strokeWidth={3} />}
                                        </button>
                                        {isFolder ? (
                                            <Folder className="w-5 h-5 text-blue-500 shrink-0" />
                                        ) : (
                                            <File className="w-5 h-5 text-gray-400 shrink-0" />
                                        )}
                                        <button
                                            type="button"
                                            className="flex-1 min-w-0 text-left"
                                            onClick={() => {
                                                if (isFolder) openFolder(file);
                                                else toggleSelected(file);
                                            }}
                                            onDoubleClick={() => {
                                                if (isFolder) openFolder(file);
                                            }}
                                        >
                                            <div className="text-sm font-semibold text-gray-900 dark:text-white truncate">
                                                {file.name}
                                            </div>
                                            <div className="text-[10px] text-gray-500 dark:text-zinc-500">
                                                {isFolder ? 'Folder' : formatBytes(file.size)}
                                            </div>
                                        </button>
                                        {isFolder && (
                                            <button
                                                type="button"
                                                onClick={() => openFolder(file)}
                                                className="shrink-0 text-[10px] font-bold text-blue-600 dark:text-blue-400 px-2 py-1 rounded-lg hover:bg-blue-50 dark:hover:bg-blue-900/30"
                                            >
                                                Open
                                            </button>
                                        )}
                                    </li>
                                );
                            })}
                        </ul>
                    )}
                </div>

                <div className="flex items-center justify-between gap-3 px-4 py-3 border-t border-gray-100 dark:border-zinc-800 bg-gray-50/80 dark:bg-zinc-950/50">
                    <span className="text-xs text-gray-500 dark:text-zinc-400">
                        {selected.size ? `${selected.size} selected` : 'Select files or folders'}
                    </span>
                    <div className="flex gap-2">
                        <button
                            type="button"
                            onClick={onClose}
                            className="px-4 py-2 text-xs font-bold rounded-xl border border-gray-200 dark:border-zinc-700 text-gray-700 dark:text-zinc-300"
                        >
                            Cancel
                        </button>
                        <button
                            type="button"
                            disabled={selected.size === 0}
                            onClick={confirmSelection}
                            className="px-4 py-2 text-xs font-bold rounded-xl bg-[var(--sbc-primary-600)] text-white disabled:opacity-40 hover:bg-[var(--sbc-primary-700)]"
                        >
                            Add to transfer
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );

    if (typeof document === 'undefined') return null;
    return createPortal(content, document.body);
};

export default GoogleDriveBrowser;