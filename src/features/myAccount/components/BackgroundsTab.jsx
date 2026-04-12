import React, { useState } from 'react';
import { Image as ImageIcon, Plus, UploadCloud, Link as LinkIcon, Clock, Trash2, Eye, PlayCircle, Crown, Search, Settings2 } from 'lucide-react';

import ConfirmationModal from '../../../shared/components/ConfirmationModal';
import { useAllBgQuery, useCreateBgMutation, useDeleteBgMutation, useGenerateBgUploadUrlMutation } from '../api/myBg';

const BackgroundsTab = () => {
    const [isAdding, setIsAdding] = useState(false);
    const [newBgFile, setNewBgFile] = useState(null);
    const [newBgLink, setNewBgLink] = useState('');
    const [newBgName, setNewBgName] = useState('');
    const [isUploading, setIsUploading] = useState(false);
    const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
    const [itemToDelete, setItemToDelete] = useState(null);

    const { data: bgsData, isLoading, refetch } = useAllBgQuery({ page: 1, limit: 50 });
    const backgrounds = bgsData?.data || [];

    const [generateUploadUrl] = useGenerateBgUploadUrlMutation();
    const [createBg, { isLoading: isCreating }] = useCreateBgMutation();
    const [deleteBg, { isLoading: isDeleting }] = useDeleteBgMutation();

    const handleCreate = async () => {
        if (!newBgFile) {
            alert('Please select a media file to upload.');
            return;
        }
        
        try {
            setIsUploading(true);
            let finalUrl = '';
            let finalType = 'image';

            const fileType = newBgFile.type || (newBgFile.name.match(/\.(mp4|mov|webm)$/i) ? 'video/mp4' : 'image/jpeg');

            // Step 1: Request Presigned URL
            const urlConfig = await generateUploadUrl({
                fileName: newBgFile.name,
                fileType: fileType
            }).unwrap();

            if (!urlConfig.status) {
                throw new Error("Failed to generate upload URL");
            }

            // Step 2: Upload to Cloudflare R2
            const response = await fetch(urlConfig.uploadUrl, {
                method: 'PUT',
                body: newBgFile,
                headers: { 'Content-Type': fileType }
            });

            if (!response.ok) throw new Error("Cloudflare R2 File Upload Failed");
            finalUrl = urlConfig.publicUrl;
            finalType = fileType.includes('video') ? 'video' : 'image';

            // Step 3: Save to Database
            const payload = {
                name: newBgName || newBgFile.name.split('.')[0],
                url: finalUrl,
                type: finalType,
                isActive: true,
                link: newBgLink
            };
            
            await createBg(payload).unwrap();
            
            setIsAdding(false);
            setNewBgFile(null);
            setNewBgLink('');
            setNewBgName('');
            refetch(); // Ensure list is updated
        } catch (error) {
            console.error('Failed to create background', error);
            alert("Failed to create background. " + (error.message || ""));
        } finally {
            setIsUploading(false);
        }
    };

    const handleDeleteClick = (id) => {
        setItemToDelete(id);
        setIsDeleteModalOpen(true);
    };

    const handleConfirmDelete = async () => {
        if (!itemToDelete) return;
        try {
            await deleteBg(itemToDelete).unwrap();
            setIsDeleteModalOpen(false);
            setItemToDelete(null);
            refetch();
        } catch (error) {
            console.error('Failed to delete background', error);
        }
    };

    const handlePreview = (url) => {
        window.open(url, '_blank');
    };

    const activeBg = backgrounds.find(bg => bg.isActive);
    const inactiveBackgrounds = backgrounds.filter(bg => !bg.isActive);

    return (
        <div className="w-full flex flex-col gap-8 animate-in fade-in slide-in-from-bottom-4 duration-700 ease-out">

            {/* Ultra-Premium Header & Trial Banner */}
            <div className="relative w-full overflow-hidden rounded-[24px] bg-gradient-to-br from-[#1e2a6a] via-[#2b3a8c] to-[#4a55a2] dark:from-blue-900/80 dark:via-blue-800/80 dark:to-indigo-900/80 p-6 sm:p-8 md:p-12 shadow-xl shadow-[#2b3a8c]/20 dark:shadow-none border border-transparent dark:border-white/10">
                {/* Abstract shapes for premium feel */}
                <div className="absolute top-0 right-0 w-[400px] h-[400px] bg-white opacity-5 rounded-full blur-3xl -translate-y-1/2 translate-x-1/3 pointer-events-none"></div>
                <div className="absolute bottom-0 left-0 w-[300px] h-[300px] bg-blue-400 opacity-10 rounded-full blur-2xl translate-y-1/3 -translate-x-1/4 pointer-events-none"></div>

                <div className="relative z-10 flex flex-col gap-6">
                    <div className="flex flex-col gap-2">
                        <div className="flex flex-wrap items-center gap-2 mb-2">
                            <span className="px-3 py-1 bg-white/20 text-white text-[11px] font-bold uppercase tracking-wider rounded-full backdrop-blur-md border border-white/10 flex items-center gap-1.5 whitespace-nowrap">
                                <Crown className="w-3.5 h-3.5 text-yellow-300" /> Premium Trial
                            </span>
                            <span className="text-white/80 text-[12px] font-medium flex items-center gap-1.5 whitespace-nowrap">
                                <Clock className="w-3.5 h-3.5" /> 24 Days Left
                            </span>
                        </div>
                        <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black text-white tracking-tight">Custom Backgrounds</h1>
                        <p className="text-white/70 text-[14px] sm:text-[15px] font-medium max-w-2xl leading-relaxed">
                            Transform your transfer pages into immersive brand experiences. Create a lasting impression with stunning full-screen images and high-definition video loops.
                        </p>
                    </div>

                    {!isAdding && (
                        <button
                            onClick={() => setIsAdding(true)}
                            className="flex items-center justify-center gap-2 px-6 py-3.5 bg-white dark:bg-zinc-800 text-[#2b3a8c] dark:text-white hover:bg-gray-50 dark:hover:bg-zinc-700 text-[14px] font-bold rounded-xl transition-all shadow-lg hover:shadow-xl hover:-translate-y-1 whitespace-nowrap group self-start"
                        >
                            <Plus className="w-5 h-5 group-hover:rotate-90 transition-transform duration-300" />
                            Create New Background
                        </button>
                    )}
                </div>
            </div>

            {/* Smart Add Background Form Layout */}
            {isAdding && (
                <div className="w-full bg-white dark:bg-zinc-900 border border-gray-100 dark:border-zinc-800 rounded-[24px] p-6 sm:p-8 shadow-sm flex flex-col gap-6 sm:gap-8 animate-in fade-in slide-in-from-top-4 duration-500 relative overflow-hidden">
                    <div className="flex items-center justify-between border-b border-gray-100 dark:border-zinc-800 pb-6">
                        <h2 className="text-[20px] font-bold text-gray-900 dark:text-white flex items-center gap-3">
                            <span className="flex items-center justify-center w-10 h-10 bg-blue-50 dark:bg-blue-900/20 text-[#2b3a8c] dark:text-blue-400 rounded-xl">
                                <ImageIcon className="w-5 h-5" />
                            </span>
                            Setup Brand Background
                        </h2>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-5 gap-10">
                        {/* Drag Area - Takes up 3 columns */}
                        <div className="lg:col-span-3 flex flex-col gap-3">
                            <label className="text-[13px] font-bold text-gray-500 dark:text-zinc-400 uppercase tracking-widest pl-1">Media File</label>
                            <div className="relative w-full h-full min-h-[280px] border-2 border-dashed border-gray-200 dark:border-zinc-700 hover:border-[#2b3a8c] dark:hover:border-blue-500 bg-gray-50/50 dark:bg-zinc-800/30 hover:bg-[#2b3a8c]/[0.02] dark:hover:bg-blue-500/5 rounded-[20px] flex flex-col items-center justify-center gap-4 transition-all duration-300 cursor-pointer group overflow-hidden">
                                
                                {newBgFile ? (
                                    newBgFile.type.includes('image') ? (
                                        <div className="w-full h-full absolute inset-0 z-10">
                                            <img 
                                                src={URL.createObjectURL(newBgFile)} 
                                                alt="Preview" 
                                                className="w-full h-full object-cover"
                                            />
                                            <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center gap-2">
                                                <UploadCloud className="w-8 h-8 text-white" />
                                                <span className="text-white font-bold text-sm">Replace Image</span>
                                            </div>
                                        </div>
                                    ) : (
                                        <div className="text-center px-6 relative z-10">
                                            <div className="w-16 h-16 bg-[#2b3a8c]/10 dark:bg-blue-500/10 rounded-2xl flex items-center justify-center text-[#2b3a8c] dark:text-blue-400 shadow-sm mx-auto mb-4 group-hover:scale-110 transition-transform">
                                                <PlayCircle className="w-8 h-8" />
                                            </div>
                                            <h4 className="text-[16px] font-bold text-gray-800 dark:text-white mb-1 truncate max-w-[200px] mx-auto">
                                                {newBgFile.name}
                                            </h4>
                                            <p className="text-[14px] text-[#2b3a8c] dark:text-blue-400 font-bold group-hover:underline">Click to replace video</p>
                                        </div>
                                    )
                                ) : (
                                    <>
                                        <div className="w-16 h-16 bg-white dark:bg-zinc-800 shadow-sm rounded-2xl flex items-center justify-center text-gray-400 dark:text-zinc-500 group-hover:text-[#2b3a8c] dark:group-hover:text-blue-400 group-hover:scale-110 transition-all duration-300 relative z-10">
                                            <UploadCloud className="w-8 h-8" />
                                        </div>
                                        <div className="text-center px-6 relative z-10">
                                            <h4 className="text-[16px] font-bold text-gray-800 dark:text-white mb-1">
                                                Drag & drop your breathtaking media
                                            </h4>
                                            <p className="text-[14px] text-gray-400 dark:text-zinc-500 font-medium">JPEG, PNG, or MP4 up to 20MB</p>
                                        </div>
                                    </>
                                )}

                                <input 
                                    type="file" 
                                    accept="image/*,video/*"
                                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-20"
                                    onChange={(e) => {
                                        if (e.target.files && e.target.files[0]) {
                                            setNewBgFile(e.target.files[0]);
                                        }
                                    }}
                                />
                            </div>
                        </div>

                        {/* Settings - Takes up 2 columns */}
                        <div className="lg:col-span-2 flex flex-col gap-6">
                            <div className="flex flex-col gap-3">
                                <label className="text-[13px] font-bold text-gray-500 dark:text-zinc-400 uppercase tracking-widest pl-1">Background Name <span className="text-gray-400 dark:text-zinc-500 font-normal lowercase">(Optional)</span></label>
                                <div className="relative group">
                                    <ImageIcon className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 dark:text-zinc-500 group-focus-within:text-[#2b3a8c] dark:group-focus-within:text-blue-400 transition-colors" />
                                    <input
                                        type="text"
                                        value={newBgName}
                                        onChange={(e) => setNewBgName(e.target.value)}
                                        placeholder="E.g. Spring Campaign 2026"
                                        className="w-full pl-11 pr-4 py-3.5 bg-gray-50 dark:bg-zinc-900 border border-gray-200 dark:border-zinc-700 rounded-xl text-[14px] text-gray-800 dark:text-zinc-200 outline-none focus:bg-white dark:focus:bg-zinc-800 focus:border-[#2b3a8c] dark:focus:border-blue-500 focus:ring-4 focus:ring-[#2b3a8c]/10 dark:focus:ring-blue-500/10 transition-all font-medium"
                                    />
                                </div>
                                <p className="text-[12px] text-gray-400 dark:text-zinc-500 mt-1 pl-1">Name to identify this background later.</p>
                            </div>

                            <div className="flex flex-col gap-3">
                                <label className="text-[13px] font-bold text-gray-500 dark:text-zinc-400 uppercase tracking-widest pl-1">Website Link</label>
                                <div className="relative group">
                                    <LinkIcon className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 dark:text-zinc-500 group-focus-within:text-[#2b3a8c] dark:group-focus-within:text-blue-400 transition-colors" />
                                    <input
                                        type="url"
                                        value={newBgLink}
                                        onChange={(e) => setNewBgLink(e.target.value)}
                                        placeholder="https://yourwebsite.com"
                                        className="w-full pl-11 pr-4 py-3.5 bg-gray-50 dark:bg-zinc-900 border border-gray-200 dark:border-zinc-700 rounded-xl text-[14px] text-gray-800 dark:text-zinc-200 outline-none focus:bg-white dark:focus:bg-zinc-800 focus:border-[#2b3a8c] dark:focus:border-blue-500 focus:ring-4 focus:ring-[#2b3a8c]/10 dark:focus:ring-blue-500/10 transition-all font-medium"
                                    />
                                </div>
                                <p className="text-[12px] text-gray-400 dark:text-zinc-500 mt-1 pl-1">Optional link users can click on your background.</p>
                            </div>

                            <div className="flex flex-col gap-3">
                                <label className="text-[13px] font-bold text-gray-500 dark:text-zinc-400 uppercase tracking-widest pl-1">Display Duration</label>
                                <div className="relative group">
                                    <Clock className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 dark:text-zinc-500 group-focus-within:text-[#2b3a8c] dark:group-focus-within:text-blue-400 transition-colors" />
                                    <input
                                        type="number"
                                        placeholder="e.g. 15 (seconds)"
                                        className="w-full pl-11 pr-4 py-3.5 bg-gray-50 dark:bg-zinc-900 border border-gray-200 dark:border-zinc-700 rounded-xl text-[14px] text-gray-800 dark:text-zinc-200 outline-none focus:bg-white dark:focus:bg-zinc-800 focus:border-[#2b3a8c] dark:focus:border-blue-500 focus:ring-4 focus:ring-[#2b3a8c]/10 dark:focus:ring-blue-500/10 transition-all font-medium"
                                    />
                                </div>
                                <p className="text-[12px] text-gray-400 dark:text-zinc-500 mt-1 pl-1">Leave empty to loop infinitely or use default.</p>
                            </div>

                            <div className="mt-auto flex items-center justify-end gap-3 pt-6">
                                <button
                                    onClick={() => { setIsAdding(false); setNewBgFile(null); setNewBgUrl(''); setNewBgName(''); }}
                                    className="px-6 py-3 bg-gray-100 dark:bg-zinc-800 hover:bg-gray-200 dark:hover:bg-zinc-700 text-gray-600 dark:text-zinc-300 text-[14px] font-bold rounded-xl transition-colors"
                                >
                                    Cancel
                                </button>
                                <button
                                    onClick={handleCreate}
                                    disabled={isCreating || isUploading}
                                    className="px-8 py-3 bg-[#2b3a8c] dark:bg-blue-600 hover:bg-[#1e2a6a] dark:hover:bg-blue-700 disabled:opacity-50 text-white text-[14px] font-bold rounded-xl transition-all shadow-md shadow-[#2b3a8c]/20 dark:shadow-blue-900/20"
                                >
                                    {isCreating || isUploading ? 'Saving...' : 'Upload & Save'}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* List / Empty State */}
            {!isAdding && (
                <div className="flex flex-col gap-6">
                    {/* Controls Row */}
                    {backgrounds.length > 0 && (
                        <div className="flex items-center justify-between">
                            <h3 className="text-[16px] font-bold text-gray-800 dark:text-white">Your Active Media</h3>
                            <div className="flex items-center gap-2">
                                <button className="p-2 text-gray-400 dark:text-zinc-400 hover:text-[#2b3a8c] dark:hover:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded-lg transition-colors"><Settings2 className="w-5 h-5" /></button>
                            </div>
                        </div>
                    )}

                    {isLoading ? (
                        <div className="w-full border-2 border-dashed border-gray-200 dark:border-zinc-700 bg-gray-50/50 dark:bg-zinc-900 rounded-[24px] flex flex-col items-center justify-center p-20 animate-in fade-in duration-500">
                            <div className="w-12 h-12 border-4 border-[#2b3a8c] dark:border-blue-500 border-t-transparent rounded-full animate-spin mb-4" />
                            <h2 className="text-[18px] font-bold text-gray-800 dark:text-white">Loading your backgrounds...</h2>
                        </div>
                    ) : backgrounds.length === 0 ? (
                        <div className="w-full border-2 border-dashed border-gray-200 dark:border-zinc-700 bg-gray-50/50 dark:bg-zinc-900 rounded-[24px] flex flex-col items-center justify-center p-20 animate-in fade-in duration-500">
                            <div className="w-24 h-24 bg-white dark:bg-zinc-800 shadow-sm rounded-full flex items-center justify-center mb-6">
                                <ImageIcon className="w-10 h-10 text-gray-300 dark:text-zinc-600" strokeWidth={1.5} />
                            </div>
                            <h2 className="text-[20px] font-bold text-gray-800 dark:text-white mb-2">No aesthetic additions yet</h2>
                            <p className="text-gray-500 dark:text-zinc-400 text-[15px] font-medium max-w-sm text-center">
                                Upload beautiful images or videos to make your file transfers an extension of your brand identity.
                            </p>
                            <button
                                onClick={() => setIsAdding(true)}
                                className="mt-8 px-6 py-3 bg-white dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 hover:border-[#2b3a8c]/30 dark:hover:border-blue-500 hover:bg-blue-50/50 dark:hover:bg-blue-900/20 text-[#2b3a8c] dark:text-white text-[14px] font-bold rounded-xl transition-all shadow-sm flex items-center gap-2"
                            >
                                <UploadCloud className="w-4 h-4" /> Start Uploading
                            </button>
                        </div>
                    ) : (
                        <div className="flex flex-col gap-12">
                            {/* Active Hero Background */}
                            {activeBg && (
                                <div className="flex flex-col gap-4 relative animate-in fade-in zoom-in-95 duration-500">
                                    <h3 className="text-[13px] font-black text-gray-500 dark:text-zinc-400 uppercase tracking-widest flex items-center gap-2 border-b border-gray-100 dark:border-zinc-800 pb-3">
                                        <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 dark:bg-emerald-400 animate-pulse shadow-[0_0_10px_rgba(16,185,129,0.5)]"></span>
                                        Livestreaming on your transfer page
                                    </h3>
                                    <div className="group flex flex-col items-start gap-0 bg-white dark:bg-zinc-900 border-2 border-[#2b3a8c]/10 dark:border-blue-500/20 rounded-[32px] shadow-[0_20px_50px_rgba(43,58,140,0.05)] dark:shadow-blue-900/10 transition-all duration-300 relative overflow-hidden">
                                        <div className="relative w-full h-[280px] lg:h-[360px] bg-gray-100 dark:bg-zinc-800 overflow-hidden">
                                            {activeBg.type === 'video' ? (
                                                <video src={activeBg.url} className="w-full h-full object-cover" autoPlay muted loop playsInline />
                                            ) : (
                                                <img src={activeBg.url} className="w-full h-full object-cover" alt={activeBg.name} />
                                            )}
                                        </div>
                                        <div className="flex flex-col sm:flex-row sm:items-center justify-between w-full p-6 sm:px-8 sm:py-6 gap-6 relative bg-white dark:bg-zinc-900">
                                            <div className="flex flex-col gap-1.5">
                                                <h2 className="text-[20px] sm:text-[24px] font-black text-gray-900 dark:text-white capitalize tracking-tight">{activeBg.name || activeBg._id}</h2>
                                                <div className="flex items-center gap-3 text-[13px]">
                                                    <span className="flex items-center gap-1.5 text-gray-500 dark:text-zinc-400 font-bold"><LinkIcon className="w-4 h-4"/>{activeBg.link || 'No attached link'}</span>
                                                </div>
                                            </div>
                                            <div className="flex items-center gap-3 w-full sm:w-auto mt-2 sm:mt-0">
                                                <button onClick={() => handlePreview(activeBg.url)} className="flex-1 sm:flex-none flex items-center justify-center gap-2 px-6 py-3 bg-[#2b3a8c] dark:bg-blue-600 text-white hover:bg-[#1e2a6a] dark:hover:bg-blue-700 text-[14px] font-bold rounded-xl transition-all shadow-md hover:shadow-lg shadow-[#2b3a8c]/20 hover:-translate-y-0.5">
                                                    <Eye className="w-4 h-4" /> Live Preview
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            )}

                            {/* Inactive Backgrounds Library */}
                            {inactiveBackgrounds.length > 0 && (
                                <div className="flex flex-col gap-6">
                                    <h3 className="text-[14px] font-bold text-gray-800 dark:text-white uppercase tracking-widest pl-1">
                                        Media Library <span className="text-gray-400 font-medium lowercase ml-1">({inactiveBackgrounds.length} past uploads)</span>
                                    </h3>
                                    <div className="grid grid-cols-1 gap-5">
                                        {inactiveBackgrounds.map((bg, idx) => (
                                            <div key={idx} className="group flex flex-col md:flex-row items-center gap-6 p-4 pr-6 bg-white dark:bg-zinc-900/50 border border-gray-100 dark:border-zinc-800 rounded-[24px] shadow-sm hover:shadow-xl hover:shadow-[#2b3a8c]/5 dark:hover:shadow-blue-900/10 transition-all duration-300 relative overflow-hidden">
                                                {/* Thumbnail */}
                                                <div className="relative w-full md:w-[240px] h-[140px] md:h-[120px] rounded-[16px] bg-gray-100 dark:bg-zinc-800 overflow-hidden flex-shrink-0 group-hover:shadow-md transition-shadow flex items-center justify-center">
                                                    {bg.type === 'video' ? (
                                                        <video src={bg.url} className="w-full h-full object-cover" muted playsInline onError={(e) => { e.target.style.display = 'none'; e.target.parentElement.classList.add('bg-zinc-100'); }} />
                                                    ) : (
                                                        <img src={bg.url} className="w-full h-full object-cover" alt={bg.name} onError={(e) => { e.target.src = 'https://via.placeholder.com/240x120?text=Invalid+Media+URL'; e.target.classList.add('opacity-50'); }} />
                                                    )}
                                                    <div className="absolute inset-0 flex items-center justify-center bg-gray-800/5 dark:bg-gray-800/10 group-hover:bg-gray-800/30 transition-colors">
                                                        {bg.type === 'video' && <PlayCircle className="w-10 h-10 text-white shadow-sm opacity-80" />}
                                                    </div>
                                                </div>

                                                {/* Data Area */}
                                                <div className="flex flex-col gap-3 flex-1 w-full min-w-0">
                                                    <h3 className="text-[18px] font-bold text-gray-900 dark:text-white truncate pr-4">{bg.name || bg._id}</h3>
                                                    <div className="flex flex-wrap items-center gap-2 sm:gap-4 text-[13px]">
                                                        <div className="flex items-center gap-1.5 px-3 py-1.5 bg-gray-50 dark:bg-zinc-800/50 text-gray-600 dark:text-zinc-300 font-medium rounded-lg border border-transparent dark:border-zinc-700/50">
                                                            <LinkIcon className="w-3.5 h-3.5 text-gray-400 dark:text-zinc-400" />
                                                            <span className="truncate max-w-[120px] sm:max-w-[200px]">{bg.link ? bg.link : 'No Website Link'}</span>
                                                        </div>
                                                        <div className="flex items-center gap-1.5 px-3 py-1.5 bg-gray-50 dark:bg-zinc-800/50 text-gray-600 dark:text-zinc-300 font-medium rounded-lg border border-transparent dark:border-zinc-700/50">
                                                            <ImageIcon className="w-3.5 h-3.5 text-gray-400 dark:text-zinc-400" />
                                                            <span className="capitalize">{bg.type}</span>
                                                        </div>
                                                        <div className="flex items-center gap-1.5 text-gray-400 dark:text-zinc-500 font-medium ml-2">
                                                            <span>{new Date(bg.createdAt).toLocaleDateString()}</span>
                                                        </div>
                                                    </div>
                                                </div>

                                                {/* Action Buttons */}
                                                <div className="flex items-center gap-3 w-full md:w-auto pt-4 md:pt-0 border-t md:border-t-0 border-gray-100 dark:border-zinc-800 mt-2 md:mt-0">
                                                    <button onClick={() => handlePreview(bg.url)} className="flex-1 md:flex-none flex items-center justify-center gap-2 px-6 py-2.5 bg-white dark:bg-zinc-800 hover:bg-[#2b3a8c]/5 text-[#2b3a8c] dark:text-blue-400 border border-gray-200 dark:border-zinc-700 text-[14px] font-bold rounded-xl transition-all shadow-sm">
                                                        <Eye className="w-4 h-4" /> Preview
                                                    </button>
                                                    <button onClick={() => handleDeleteClick(bg._id)} disabled={isDeleting} className="p-2.5 bg-gray-50 dark:bg-zinc-800/50 text-gray-400 dark:text-zinc-500 hover:text-red-500 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-500/10 border border-transparent hover:border-red-100 dark:hover:border-red-500/20 rounded-xl transition-all disabled:opacity-50">
                                                        <Trash2 className="w-5 h-5" />
                                                    </button>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>
                    )}
                </div>
            )}
            <ConfirmationModal 
                isOpen={isDeleteModalOpen}
                onClose={() => setIsDeleteModalOpen(false)}
                onConfirm={handleConfirmDelete}
                isLoading={isDeleting}
                title="Delete Background"
                message="Are you sure you want to delete this custom background? This action cannot be undone."
            />
        </div>
    );
};

export default BackgroundsTab;
