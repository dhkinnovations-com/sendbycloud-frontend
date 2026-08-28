/* eslint-disable */
import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { motion } from 'framer-motion';
import { X, File as FileIcon, Folder, Loader2, ChevronRight, ArrowLeft, LayoutGrid, List as ListIcon, Check } from 'lucide-react';
import { useGetGoogleDriveFilesQuery } from '../../auth/api/auth';

const GoogleDriveBrowser = ({ onClose, onSelect }) => {
    const [history, setHistory] = useState([{ id: 'root', name: 'My Drive' }]);
    const [viewMode, setViewMode] = useState('grid');
    const [selectedFiles, setSelectedFiles] = useState([]);
    const [isAdding, setIsAdding] = useState(false);
    
    const formatBytes = (bytes) => {
        if (!bytes) return '-';
        const b = Number(bytes);
        if (b < 1024) return b + ' B';
        if (b < 1048576) return (b / 1024).toFixed(1) + ' KB';
        if (b < 1073741824) return (b / 1048576).toFixed(1) + ' MB';
        return (b / 1073741824).toFixed(1) + ' GB';
    };
    const currentFolder = history[history.length - 1];

    const { data, isLoading, error, isFetching } = useGetGoogleDriveFilesQuery(currentFolder.id);

    const handleSelect = (file) => {
        setSelectedFiles(prev => {
            const exists = prev.find(f => f.id === file.id);
            if (exists) return prev.filter(f => f.id !== file.id);
            return [...prev, file];
        });
    };

    const handleAddSelected = async () => {
        if (selectedFiles.length > 0) {
            setIsAdding(true);
            try {
                await onSelect(selectedFiles);
            } finally {
                setIsAdding(false);
            }
        }
    };

    const handleOpenFolder = (e, file) => {
        if (e) e.stopPropagation();
        setHistory([...history, { id: file.id, name: file.name }]);
    };

    const handleBack = () => {
        if (history.length > 1) {
            setHistory(history.slice(0, -1));
        }
    };

    const modalContent = (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
            <motion.div 
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="bg-white dark:bg-zinc-900 rounded-[22px] shadow-[0_50px_100px_-40px_rgba(0,0,0,.85)] w-full sm:w-[70vw] h-[80vh] overflow-hidden flex flex-col"
            >
                <div className="flex items-center justify-between p-4 border-b border-gray-100 dark:border-zinc-800">
                    <div className="flex items-center gap-2 overflow-hidden">
                        {history.length > 1 && (
                            <button 
                                onClick={handleBack}
                                className="p-1 hover:bg-gray-100 dark:hover:bg-zinc-800 rounded transition-colors mr-1"
                                title="Go Back"
                            >
                                <ArrowLeft className="w-5 h-5 text-gray-600 dark:text-gray-300" />
                            </button>
                        )}
                        <h2 className="text-lg font-bold text-gray-800 dark:text-white flex items-center gap-1 overflow-hidden whitespace-nowrap">
                            {history.length === 1 ? (
                                <span>Google Drive</span>
                            ) : (
                                <>
                                    <span className="text-gray-400 font-normal hidden sm:inline">Google Drive</span>
                                    <ChevronRight className="w-4 h-4 text-gray-400 hidden sm:inline flex-shrink-0" />
                                    <span className="truncate" title={currentFolder.name}>{currentFolder.name}</span>
                                </>
                            )}
                        </h2>
                    </div>
                    <div className="flex items-center gap-3">
                        <div className="flex items-center bg-gray-100 dark:bg-zinc-800 rounded-lg p-0.5">
                            <button
                                onClick={() => setViewMode('list')}
                                className={`p-1.5 rounded-md transition-colors ${viewMode === 'list' ? 'bg-white dark:bg-zinc-700 shadow-sm text-gray-900 dark:text-white' : 'text-gray-500 hover:text-gray-700 dark:hover:text-gray-300'}`}
                                title="List View"
                            >
                                <ListIcon className="w-4 h-4" />
                            </button>
                            <button
                                onClick={() => setViewMode('grid')}
                                className={`p-1.5 rounded-md transition-colors ${viewMode === 'grid' ? 'bg-white dark:bg-zinc-700 shadow-sm text-gray-900 dark:text-white' : 'text-gray-500 hover:text-gray-700 dark:hover:text-gray-300'}`}
                                title="Grid View"
                            >
                                <LayoutGrid className="w-4 h-4" />
                            </button>
                        </div>
                        <button onClick={onClose} className="p-1 hover:bg-gray-100 dark:hover:bg-zinc-800 rounded-lg transition-colors flex-shrink-0">
                            <X className="w-5 h-5 text-gray-500" />
                        </button>
                    </div>
                </div>
                
                <div className="p-4 flex-1 overflow-y-auto">
                    {isLoading || isFetching ? (
                        <div className="flex flex-col items-center justify-center py-12">
                            <Loader2 className="w-8 h-8 text-blue-500 animate-spin mb-2" />
                            <p className="text-sm text-gray-500">Loading files...</p>
                        </div>
                    ) : error ? (
                        <div className="text-center py-12 text-red-500">
                            Failed to load Google Drive files. Please try reconnecting.
                        </div>
                    ) : (
                        <div className="w-full">
                            {viewMode === 'list' && data?.files?.length > 0 && (
                                <div className="grid grid-cols-[1fr_80px_100px] sm:grid-cols-[1fr_100px_120px] gap-4 px-4 py-2 text-[11px] font-semibold text-gray-500 uppercase tracking-wider border-b border-gray-100 dark:border-zinc-800 mb-2">
                                    <div>Name</div>
                                    <div className="text-right">Size</div>
                                    <div className="text-right hidden sm:block">Modified</div>
                                </div>
                            )}
                            <div className={viewMode === 'grid' ? "grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4" : "flex flex-col gap-1"}>
                                {data?.files?.map(file => {
                                    const isSelected = selectedFiles.some(f => f.id === file.id);
                                    return viewMode === 'grid' ? (
                                        <div 
                                            key={file.id}
                                            onClick={() => {
                                                if (file.mimeType === 'application/vnd.google-apps.folder') {
                                                    handleOpenFolder(null, file);
                                                } else {
                                                    handleSelect(file);
                                                }
                                            }}
                                            className={`relative border rounded-xl p-3 flex flex-col items-center text-center cursor-pointer hover:border-blue-500 hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-colors group h-full min-h-[120px] ${
                                                isSelected ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20' : 'border-gray-200 dark:border-zinc-700'
                                            }`}
                                        >
                                            <div 
                                                onClick={(e) => { e.stopPropagation(); handleSelect(file); }}
                                                className={`absolute top-2.5 left-2.5 w-[14px] h-[14px] border-[1.5px] border-blue-500 rounded-[3px] transition-opacity z-10 flex items-center justify-center cursor-pointer ${isSelected ? 'opacity-100' : 'opacity-80 group-hover:opacity-100'}`}
                                            >
                                                {isSelected && <Check className="w-3 h-3 text-blue-500" strokeWidth={3} />}
                                            </div>
                                            <div className="w-12 h-12 flex items-center justify-center mb-2 text-gray-400 group-hover:text-blue-500">
                                                {file.mimeType === 'application/vnd.google-apps.folder' ? (
                                                    <Folder className="w-10 h-10 text-blue-400" fill="currentColor" />
                                                ) : file.thumbnailLink ? (
                                                    <img src={file.thumbnailLink} alt={file.name} className="w-10 h-10 object-cover rounded shadow-sm" />
                                                ) : (
                                                    <FileIcon className="w-8 h-8" />
                                                )}
                                            </div>
                                            <span className="text-[11px] font-medium text-gray-700 dark:text-gray-300 line-clamp-2 w-full mb-2">
                                                {file.name}
                                            </span>
                                        </div>
                                    ) : (
                                        <div
                                            key={file.id}
                                            onClick={() => {
                                                if (file.mimeType === 'application/vnd.google-apps.folder') {
                                                    handleOpenFolder(null, file);
                                                } else {
                                                    handleSelect(file);
                                                }
                                            }}
                                            className={`grid grid-cols-[1fr_80px_100px] sm:grid-cols-[1fr_100px_120px] items-center gap-4 px-3 py-2.5 rounded-lg cursor-pointer transition-colors group relative ${
                                                isSelected ? 'bg-blue-50 dark:bg-blue-900/20' : 'hover:bg-gray-50 dark:hover:bg-zinc-800/50'
                                            }`}
                                        >
                                            <div className="flex items-center gap-3 overflow-hidden">
                                                <div 
                                                    onClick={(e) => { e.stopPropagation(); handleSelect(file); }}
                                                    className={`flex-shrink-0 w-[14px] h-[14px] border-[1.5px] border-blue-500 rounded-[3px] transition-opacity flex items-center justify-center cursor-pointer ${isSelected ? 'opacity-100' : 'opacity-80 group-hover:opacity-100'}`}
                                                >
                                                    {isSelected && <Check className="w-3 h-3 text-blue-500" strokeWidth={3} />}
                                                </div>
                                                <div className="flex-shrink-0 w-6 h-6 flex items-center justify-center">
                                                    {file.mimeType === 'application/vnd.google-apps.folder' ? (
                                                        <Folder className="w-5 h-5 text-blue-400" fill="currentColor" />
                                                    ) : file.thumbnailLink ? (
                                                        <img src={file.thumbnailLink} alt={file.name} className="w-5 h-5 object-cover rounded" />
                                                    ) : (
                                                        <FileIcon className="w-5 h-5 text-gray-400 group-hover:text-blue-500" />
                                                    )}
                                                </div>
                                                <span className="text-[13px] font-medium text-gray-700 dark:text-gray-300 truncate">
                                                    {file.name}
                                                </span>
                                            </div>
                                            <div className="text-right text-[12px] text-gray-500 truncate">
                                                {file.size ? formatBytes(file.size) : '--'}
                                            </div>
                                            <div className="text-right text-[12px] text-gray-500 hidden sm:block truncate">
                                                {file.modifiedTime ? new Date(file.modifiedTime).toLocaleDateString() : '--'}
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                            {(!data?.files || data.files.length === 0) && (
                                <div className="col-span-full text-center py-12 text-gray-500">
                                    No files found in your Google Drive.
                                </div>
                            )}
                        </div>
                    )}
                </div>
                {selectedFiles.length > 0 && (
                    <div className="p-4 border-t border-gray-100 dark:border-zinc-800 bg-gray-50 dark:bg-zinc-800/50 flex items-center justify-between shrink-0">
                        <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                            {selectedFiles.length} {selectedFiles.length === 1 ? 'file' : 'files'} selected
                        </span>
                        <button
                            className={`px-4 py-2 rounded-lg font-medium text-sm flex items-center gap-2 transition-colors ${selectedFiles.length > 0 && !isAdding ? 'bg-[#2A5BD7] hover:bg-blue-700 text-white shadow-sm' : 'bg-gray-200 dark:bg-zinc-800 text-gray-500 cursor-not-allowed'}`}
                            disabled={selectedFiles.length === 0 || isAdding}
                            onClick={handleAddSelected}
                        >
                            {isAdding ? (
                                <>
                                    <Loader2 className="w-4 h-4 animate-spin" />
                                    Adding...
                                </>
                            ) : (
                                `Add ${selectedFiles.length > 1 ? 'Files' : 'File'}`
                            )}
                        </button>
                    </div>
                )}
            </motion.div>
        </div>
    );

    return createPortal(modalContent, document.body);
};

export default GoogleDriveBrowser;
