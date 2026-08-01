import React from 'react';
import { createPortal } from 'react-dom';
import { motion } from 'framer-motion';
import { X, File as FileIcon, Folder, Loader2 } from 'lucide-react';
import { useGetGoogleDriveFilesQuery } from '../../auth/api/auth';

const GoogleDriveBrowser = ({ onClose, onSelect }) => {
    const { data, isLoading, error } = useGetGoogleDriveFilesQuery();

    const handleSelect = (file) => {
        onSelect(file);
    };

    const modalContent = (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
            <motion.div 
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="bg-white dark:bg-zinc-900 rounded-2xl shadow-xl w-full max-w-2xl overflow-hidden flex flex-col"
            >
                <div className="flex items-center justify-between p-4 border-b border-gray-100 dark:border-zinc-800">
                    <h2 className="text-lg font-bold text-gray-800 dark:text-white">Google Drive</h2>
                    <button onClick={onClose} className="p-1 hover:bg-gray-100 dark:hover:bg-zinc-800 rounded-lg transition-colors">
                        <X className="w-5 h-5 text-gray-500" />
                    </button>
                </div>
                
                <div className="p-4 flex-1 overflow-y-auto max-h-[60vh]">
                    {isLoading ? (
                        <div className="flex flex-col items-center justify-center py-12">
                            <Loader2 className="w-8 h-8 text-blue-500 animate-spin mb-2" />
                            <p className="text-sm text-gray-500">Loading files...</p>
                        </div>
                    ) : error ? (
                        <div className="text-center py-12 text-red-500">
                            Failed to load Google Drive files. Please try reconnecting.
                        </div>
                    ) : (
                        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                            {data?.files?.map(file => (
                                <div 
                                    key={file.id}
                                    onClick={() => handleSelect(file)}
                                    className="border border-gray-200 dark:border-zinc-700 rounded-xl p-3 flex flex-col items-center text-center cursor-pointer hover:border-blue-500 hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-colors group"
                                >
                                    <div className="w-12 h-12 flex items-center justify-center mb-2 text-gray-400 group-hover:text-blue-500">
                                        {file.mimeType === 'application/vnd.google-apps.folder' ? (
                                            <Folder className="w-10 h-10 text-blue-400" fill="currentColor" />
                                        ) : file.thumbnailLink ? (
                                            <img src={file.thumbnailLink} alt={file.name} className="w-10 h-10 object-cover rounded shadow-sm" />
                                        ) : (
                                            <FileIcon className="w-8 h-8" />
                                        )}
                                    </div>
                                    <span className="text-[11px] font-medium text-gray-700 dark:text-gray-300 line-clamp-2 w-full">
                                        {file.name}
                                    </span>
                                </div>
                            ))}
                            {(!data?.files || data.files.length === 0) && (
                                <div className="col-span-full text-center py-12 text-gray-500">
                                    No files found in your Google Drive.
                                </div>
                            )}
                        </div>
                    )}
                </div>
            </motion.div>
        </div>
    );

    return createPortal(modalContent, document.body);
};

export default GoogleDriveBrowser;
