import React, { useEffect, useState, useRef } from 'react';
import {
    Image as ImageIcon,
    Plus,
    UploadCloud,
    Link as LinkIcon,
    Clock,
    Trash2,
    PlayCircle,
    Crown,
    Settings2,
    AlertCircle,
    Type,
    Video,
    Pencil,
    HardDrive, Play, X, RotateCcw
} from 'lucide-react';
import ConfirmationModal from '../../../shared/components/ConfirmationModal';
import {
    useAllBgQuery,
    useCreateBgMutation,
    useDeleteBgMutation,
    useGenerateBgUploadUrlMutation,
    useUpdateBgDurationMutation,
    useUpdateStatusBgMutation,
    useResetToOriginalBgMutation,
} from '../api/myBg';
import {
    useGetUserDefaultDurationQuery,
    useUpdateUserDefaultDurationMutation,
} from '../../auth/api/auth';

const BackgroundsTab = () => {
    const [isAdding, setIsAdding] = useState(false);
    const [newBgFile, setNewBgFile] = useState(null);
    const [newBgLink, setNewBgLink] = useState('');
    const [newBgName, setNewBgName] = useState('');
    const [isUploading, setIsUploading] = useState(false);
    const [isTrimmingVideo, setIsTrimmingVideo] = useState(false);
    const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
    const [itemToDelete, setItemToDelete] = useState(null);
    const [fileError, setFileError] = useState('');
    const [uploadProgress, setUploadProgress] = useState(0);
    const [videoDuration, setVideoDuration] = useState(null);
    const [newBgDuration, setNewBgDuration] = useState('');
    const [newBgCtaNewTab, setNewBgCtaNewTab] = useState(true);
    const [newBgLinkError, setNewBgLinkError] = useState('');
    const [previewUrl, setPreviewUrl] = useState(null);
    const [previewType, setPreviewType] = useState(null);
    const [defaultBgDuration, setDefaultBgDuration] = useState('30');
    const [defaultDurationMessage, setDefaultDurationMessage] = useState('');
    const [editingDurationId, setEditingDurationId] = useState(null);
    const [durationDrafts, setDurationDrafts] = useState({});
    const [updatingBgId, setUpdatingBgId] = useState(null);
    const [orignalDuration, setOrignalDuration] = useState(null);
    const [orignalSize, setOrignalSize] = useState(null);

    const { data: bgsData, isLoading, refetch } = useAllBgQuery({ page: 1, limit: 50 });
    const backgrounds = bgsData?.data || [];
    const { data: userDefaultDurationData, isLoading: isDefaultDurationLoading, refetch: refetchDefaultDuration } = useGetUserDefaultDurationQuery();

    const [generateUploadUrl] = useGenerateBgUploadUrlMutation();
    const [createBg, { isLoading: isCreating }] = useCreateBgMutation();
    const [deleteBg, { isLoading: isDeleting }] = useDeleteBgMutation();
    const [updateStatusBg] = useUpdateStatusBgMutation();
    const [updateBgDuration] = useUpdateBgDurationMutation();
    const [resetToOriginalBg] = useResetToOriginalBgMutation();
    const [
        updateUserDefaultDuration,
        { isLoading: isUpdatingDefaultDuration }
    ] = useUpdateUserDefaultDurationMutation();

    useEffect(() => {
        const resolvedDuration = Number(
            userDefaultDurationData?.duration ??
            userDefaultDurationData?.defaultDuration ??
            userDefaultDurationData?.data?.duration ??
            userDefaultDurationData?.data?.defaultDuration
        );

        if (Number.isFinite(resolvedDuration) && resolvedDuration > 0) {
            setDefaultBgDuration(String(resolvedDuration));
        }
    }, [userDefaultDurationData]);

    const normalizeBackgroundUrl = (value) => {
        const trimmed = String(value || '').trim();
        if (!trimmed) return '';

        if (/^[a-z][a-z\d+\-.]*:\/\//i.test(trimmed)) {
            return trimmed;
        }

        const looksLikeDomain = /^[\w-]+(\.[\w-]+)+(\/[^\s]*)?$/i.test(trimmed);
        if (looksLikeDomain) {
            return `https://${trimmed}`;
        }

        return trimmed;
    };

    const isValidBackgroundUrl = (value) => {
        if (!value) return true;
        try {
            const parsed = new URL(value);
            return parsed.protocol === 'http:' || parsed.protocol === 'https:';
        } catch {
            return false;
        }
    };

    const getDisplayDuration = (bg) => {
        if (bg.type !== 'video') return null;
        const bgId = bg._id || bg.id;
        const draftValue = bgId ? durationDrafts[bgId] : undefined;
        const rawDuration = draftValue ?? bg.duration;
        const parsed = Number(rawDuration);
        return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
    };

    const getSelectedDuration = () => {
        const parsed = Number(newBgDuration || defaultBgDuration || 30);
        return Number.isFinite(parsed) && parsed > 0 ? parsed : Number(defaultBgDuration || 30) || 30;
    };

    const createTrimmedVideoFile = async (file, trimSeconds) => {
        const targetSeconds = Number(trimSeconds);
        if (!Number.isFinite(targetSeconds) || targetSeconds <= 0 || typeof document === 'undefined') {
            return { file, duration: null };
        }

        const sourceUrl = URL.createObjectURL(file);
        try {
            const video = document.createElement('video');
            video.src = sourceUrl;
            video.preload = 'auto';
            video.muted = true;
            video.playsInline = true;

            await new Promise((resolve, reject) => {
                video.onloadedmetadata = () => resolve();
                video.onerror = () => reject(new Error('Failed to read video metadata'));
            });

            const actualDuration = Number(video.duration);
            const clipDuration = Math.min(targetSeconds, Number.isFinite(actualDuration) ? actualDuration : targetSeconds);

            if (!Number.isFinite(clipDuration) || clipDuration <= 0 || clipDuration >= actualDuration - 0.1) {
                return { file, duration: actualDuration || clipDuration || null };
            }

            if (typeof MediaRecorder === 'undefined' || typeof video.captureStream !== 'function') {
                return { file, duration: clipDuration };
            }

            const stream = video.captureStream();
            const preferredMimeTypes = [
                'video/webm;codecs=vp9,opus',
                'video/webm;codecs=vp8,opus',
                'video/webm'
            ];
            const mimeType = preferredMimeTypes.find((type) => MediaRecorder.isTypeSupported(type)) || '';
            const recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
            const chunks = [];

            recorder.ondataavailable = (event) => {
                if (event.data && event.data.size > 0) {
                    chunks.push(event.data);
                }
            };

            const recordingFinished = new Promise((resolve, reject) => {
                recorder.onstop = () => resolve();
                recorder.onerror = () => reject(new Error('Failed to trim video'));
            });

            recorder.start(250);
            await video.play();
            await new Promise((resolve) => setTimeout(resolve, Math.ceil(clipDuration * 1000)));
            recorder.stop();
            video.pause();
            await recordingFinished;

            const blob = new Blob(chunks, { type: mimeType || file.type || 'video/webm' });
            const extension = (blob.type || mimeType || '').includes('mp4') ? 'mp4' : 'webm';
            const baseName = file.name.replace(/\.[^.]+$/, '');
            const trimmedName = `${baseName}-${Math.round(clipDuration)}s.${extension}`;
            const trimmedFile = new File([blob], trimmedName, {
                type: blob.type || mimeType || 'video/webm',
                lastModified: Date.now(),
            });

            return { file: trimmedFile, duration: clipDuration };
        } finally {
            URL.revokeObjectURL(sourceUrl);
        }
    };

    const handleFileChange = async (e) => {
        setFileError('');
        setVideoDuration(null);
        setUploadProgress(0);
        setIsTrimmingVideo(false);

        const file = e.target.files && e.target.files[0];
        if (!file) return;

        // Validation rule: Reject file size > 50 MB
        if (file.size > 50 * 1024 * 1024) {
            setFileError('File size exceeds 50 MB limit.');
            return;
        }

        if (file.type.startsWith('video/')) {
            setOrignalSize(file.size);
            const video = document.createElement('video');
            video.src = URL.createObjectURL(file);
            video.onloadedmetadata = () => {
                const dur = video.duration;
                if (Number.isFinite(dur)) {
                    setOrignalDuration(dur);
                }
                URL.revokeObjectURL(video.src);
            };
            setVideoDuration(getSelectedDuration());
            setNewBgFile(file);
        } else if (file.type.startsWith('image/')) {
            setOrignalSize(file.size);
            setOrignalDuration(null);
            setNewBgFile(file);
        } else {
            setFileError('Invalid file type. Only JPG, PNG, and MP4 are supported.');
        }
    };

    const handleCreate = async () => {
        if (!newBgFile) {
            alert('Please select a media file to upload.');
            return;
        }

        const normalizedBgLink = normalizeBackgroundUrl(newBgLink);
        if (normalizedBgLink && !isValidBackgroundUrl(normalizedBgLink)) {
            setNewBgLinkError('Please enter a valid URL.');
            return;
        }

        try {
            setIsUploading(true);
            setIsTrimmingVideo(newBgFile.type?.startsWith('video/'));
            setUploadProgress(0);
            setNewBgLink(normalizedBgLink);
            let finalUrl = '';
            let finalType = 'image';
            let uploadFile = newBgFile;
            let finalDuration = null;

            if (newBgFile.type?.startsWith('video/')) {
                const targetDuration = getSelectedDuration();
                const trimmedResult = await createTrimmedVideoFile(newBgFile, targetDuration);
                uploadFile = trimmedResult.file;
                finalDuration = trimmedResult.duration || targetDuration;
                setVideoDuration(finalDuration);
            } else if (newBgFile.type?.startsWith('image/')) {
                uploadFile = newBgFile;
            }

            const fileType = uploadFile.type || (uploadFile.name.match(/\.(mp4|mov|webm)$/i) ? 'video/mp4' : 'image/jpeg');

            const urlConfig = await generateUploadUrl({
                fileName: uploadFile.name,
                fileType: fileType
            }).unwrap();

            if (!urlConfig.status) {
                throw new Error("Failed to generate upload URL");
            }

            await new Promise((resolve, reject) => {
                const xhr = new XMLHttpRequest();
                xhr.upload.onprogress = (event) => {
                    if (event.lengthComputable) {
                        setUploadProgress(Math.round((event.loaded / event.total) * 100));
                    }
                };
                xhr.onload = () => {
                    if (xhr.status >= 200 && xhr.status < 300) resolve();
                    else reject(new Error("Cloudflare R2 File Upload Failed"));
                };
                xhr.onerror = () => reject(new Error("Upload failed"));
                xhr.open('PUT', urlConfig.uploadUrl);
                xhr.setRequestHeader('Content-Type', fileType);
                xhr.send(uploadFile);
            });

            finalUrl = urlConfig.publicUrl;
            finalType = fileType.includes('video') ? 'video' : 'image';
            if (finalType === 'video' && !finalDuration) {
                finalDuration = videoDuration || getSelectedDuration();
            }

            // Step 3: Save to Database
            const payload = {
                name: newBgName || newBgFile.name.split('.')[0],
                url: finalUrl,
                type: finalType,
                isActive: true,
                ctaLink: normalizedBgLink,
                link: normalizedBgLink,
                duration: finalType === 'video' ? finalDuration : undefined,
                size: uploadFile.size,
                orignalDuration: orignalDuration || undefined,
                orignalSize: orignalSize || undefined
            };

            await createBg(payload).unwrap();

            setIsAdding(false);
            setNewBgFile(null);
            setNewBgLink('');
            setNewBgLinkError('');
            setNewBgName('');
            setNewBgDuration('');
            setNewBgCtaNewTab(true);
            setVideoDuration(null);
            setOrignalDuration(null);
            setOrignalSize(null);
            setUploadProgress(0);
            refetch(); // Ensure list is updated
        } catch (error) {
            console.error('Failed to create background', error);
            alert("Failed to create background. " + (error.message || ""));
        } finally {
            setIsUploading(false);
            setIsTrimmingVideo(false);
            setUploadProgress(0);
        }
    };

    const handleBgLinkChange = (value) => {
        setNewBgLink(value);
        if (newBgLinkError) setNewBgLinkError('');
    };

    const handleBgLinkBlur = () => {
        const normalized = normalizeBackgroundUrl(newBgLink);
        setNewBgLink(normalized);
        if (normalized && !isValidBackgroundUrl(normalized)) {
            setNewBgLinkError('Please enter a valid URL.');
        } else {
            setNewBgLinkError('');
        }
    };

    const handleDeleteClick = (id) => {
        setItemToDelete(id);
        setIsDeleteModalOpen(true);
    };

    const handleConfirmDelete = async () => {
        if (!itemToDelete) return;
        try {
            setIsDeleteModalOpen(false);
            const deletingId = itemToDelete;
            setItemToDelete(null);
            await deleteBg(deletingId).unwrap();
        } catch (error) {
            console.error('Failed to delete background', error);
        }
    };

    const handlePreview = (url, type) => {
        setPreviewUrl(url);
        setPreviewType(type);
    };

    const handleToggleBackground = async (bg) => {
        const bgId = bg._id || bg.id;
        if (!bgId) return;

        try {
            setUpdatingBgId(bgId);
            await updateStatusBg({
                id: bgId,
                isActive: !bg.isActive,
            }).unwrap();
            refetch();
        } catch (error) {
            console.error('Failed to update background status', error);
        } finally {
            setUpdatingBgId(null);
        }
    };

    const handleSaveDuration = async (bg) => {
        const bgId = bg._id || bg.id;
        if (!bgId || bg.type !== 'video') return;

        const rawDuration = durationDrafts[bgId] ?? getDisplayDuration(bg) ?? defaultBgDuration;
        const durationValue = Number(rawDuration);
        if (!Number.isFinite(durationValue) || durationValue <= 0) return;

        try {
            setUpdatingBgId(bgId);
            await updateBgDuration({
                id: bgId,
                duration: durationValue,
            }).unwrap();
            setEditingDurationId(null);
            setDurationDrafts((prev) => {
                const next = { ...prev };
                delete next[bgId];
                return next;
            });
            refetch();
        } catch (error) {
            console.error('Failed to update background duration', error);
        } finally {
            setUpdatingBgId(null);
        }
    };

    const handleReset = async (bg) => {
        const bgId = bg._id || bg.id;
        if (!bgId) return;

        try {
            setUpdatingBgId(bgId);
            await resetToOriginalBg(bgId).unwrap();
            refetch();
        } catch (error) {
            console.error('Failed to reset background', error);
        } finally {
            setUpdatingBgId(null);
        }
    };

    const handleSaveDefaultDuration = async () => {
        try {
            setDefaultDurationMessage('');

            const durationValue = Number(defaultBgDuration || 30);
            if (!Number.isFinite(durationValue) || durationValue <= 0) {
                setDefaultDurationMessage('Please enter a valid duration.');
                return;
            }

            const response = await updateUserDefaultDuration({
                duration: durationValue,
            }).unwrap();

            const responseDuration = Number(
                response?.duration ??
                response?.defaultDuration ??
                response?.data?.duration ??
                response?.data?.defaultDuration ??
                durationValue
            );

            if (Number.isFinite(responseDuration) && responseDuration > 0) {
                setDefaultBgDuration(String(responseDuration));
            }

            setDefaultDurationMessage('Default duration saved.');
            refetchDefaultDuration();
        } catch (error) {
            console.error('Failed to update default duration', error);
            setDefaultDurationMessage(error?.data?.msg || error?.message || 'Failed to update default duration.');
        }
    };

    return (
        <div className="w-full flex flex-col gap-8 animate-in fade-in slide-in-from-bottom-4 duration-700 ease-out">

            {/* Ultra-Premium Header & Trial Banner */}
            <div className="relative w-full overflow-hidden rounded-[24px] bg-gradient-to-br from-[#1e2a6a] via-[#2b3a8c] to-[#4a55a2] dark:from-blue-900/80 dark:via-blue-800/80 dark:to-indigo-900/80 p-6 sm:p-8 md:p-12 shadow-xl shadow-[#2e3d8e]/20 dark:shadow-none border border-transparent dark:border-white/10">
                {/* Abstract shapes for premium feel */}
                <div className="absolute top-0 right-0 w-[400px] h-[400px] bg-white opacity-5 rounded-full blur-3xl -translate-y-1/2 translate-x-1/3 pointer-events-none"></div>
                <div className="absolute bottom-0 left-0 w-[300px] h-[300px] bg-blue-400 opacity-10 rounded-full blur-2xl translate-y-1/3 -translate-x-1/4 pointer-events-none"></div>

                <div className="relative z-10 flex flex-col gap-6 lg:pr-[320px]">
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

                    <div className="flex flex-col sm:flex-row sm:items-center sm:gap-4 gap-3">
                        {!isAdding && (
                            <button
                                onClick={() => {
                                    setIsAdding(true);
                                    setNewBgLinkError('');
                                }}
                                className="flex items-center justify-center gap-2 px-6 py-3.5 bg-white dark:bg-zinc-800 text-[#2e3d8e] dark:text-white hover:bg-gray-50 dark:hover:bg-zinc-700 text-[14px] font-bold rounded-xl transition-all shadow-lg hover:shadow-xl hover:-translate-y-1 whitespace-nowrap group self-start"
                            >
                                <Plus className="w-5 h-5 group-hover:rotate-90 transition-transform duration-300" />
                                Create New Background
                            </button>
                        )}
                    </div>

                    <div className="lg:absolute lg:top-8 lg:right-8 lg:w-[280px] w-full bg-white/10 dark:bg-black/20 backdrop-blur-md border border-white/10 rounded-[20px] p-4 sm:p-5 shadow-2xl shadow-black/10">
                        <div className="flex items-start justify-between gap-3 mb-3">
                            <div>
                                <p className="text-white/70 text-[11px] font-bold uppercase tracking-[0.18em] mb-1">Default Duration</p>
                                <h3 className="text-white text-[22px] sm:text-[24px] font-black tracking-tight leading-none">
                                    {defaultBgDuration}
                                    <span className="text-white/80 text-[13px] font-bold ml-1">seconds</span>
                                </h3>
                            </div>
                            <div className="w-11 h-11 rounded-2xl bg-white/10 border border-white/10 flex items-center justify-center text-white">
                                <Clock className="w-5 h-5" />
                            </div>
                        </div>
                        <label className="block text-white/70 text-[12px] font-semibold mb-2">
                            Apply this to every new video background
                        </label>
                        <div className="flex items-center gap-2">
                            <input
                                type="text"
                                inputMode="numeric"
                                min="1"
                                step="1"
                                value={defaultBgDuration}
                                onChange={(e) => {
                                    const nextValue = e.target.value.replace(/[^\d]/g, '');
                                    setDefaultBgDuration(nextValue);
                                }}
                                className="w-full px-4 py-3 rounded-xl bg-white/10 text-white placeholder:text-white/40 border border-white/10 outline-none focus:ring-2 focus:ring-white/20 text-[14px] font-bold"
                            />
                            <button
                                type="button"
                                onClick={handleSaveDefaultDuration}
                                disabled={isDefaultDurationLoading || isUpdatingDefaultDuration}
                                className="px-4 py-3 rounded-xl bg-white text-[#2e3d8e] font-black text-[13px] hover:bg-blue-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                {isUpdatingDefaultDuration ? 'Saving' : 'Save'}
                            </button>
                        </div>
                        {defaultDurationMessage && (
                            <p className={`mt-2 text-[12px] font-semibold ${defaultDurationMessage.includes('saved') ? 'text-emerald-200' : 'text-red-200'}`}>
                                {defaultDurationMessage}
                            </p>
                        )}
                    </div>
                </div>
            </div>

            {/* Smart Add Background Form Layout */}
            {isAdding && (
                <div className="w-full bg-white dark:bg-zinc-900 border border-gray-100 dark:border-zinc-800 rounded-[24px] p-6 sm:p-8 shadow-sm flex flex-col gap-6 sm:gap-8 animate-in fade-in slide-in-from-top-4 duration-500 relative overflow-hidden">
                    <div className="flex items-center justify-between border-b border-gray-100 dark:border-zinc-800 pb-6">
                        <h2 className="text-[20px] font-bold text-gray-900 dark:text-white flex items-center gap-3">
                            <span className="flex items-center justify-center w-10 h-10 bg-blue-50 dark:bg-blue-900/20 text-[#2e3d8e] dark:text-blue-400 rounded-xl">
                                <ImageIcon className="w-5 h-5" />
                            </span>
                            Setup Brand Background
                        </h2>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-5 gap-10">
                        {/* Drag Area - Takes up 3 columns */}
                        <div className="lg:col-span-3 flex flex-col gap-3">
                            <label className="text-[13px] font-bold text-gray-500 dark:text-zinc-400 uppercase tracking-widest pl-1">Media File</label>

                            {fileError && (
                                <div className="flex items-start gap-2 p-3 bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/20 text-red-600 dark:text-red-400 text-[13px] font-medium rounded-xl">
                                    <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                                    <span>{fileError}</span>
                                </div>
                            )}

                            <div className="relative w-full h-full min-h-[280px] border-2 border-dashed border-gray-200 dark:border-zinc-700 hover:border-[#2e3d8e] dark:hover:border-blue-500 bg-gray-50/50 dark:bg-zinc-800/30 hover:bg-[#2e3d8e]/[0.02] dark:hover:bg-blue-500/5 rounded-[20px] flex flex-col items-center justify-center gap-4 transition-all duration-300 cursor-pointer group overflow-hidden">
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
                                        <div className="text-center px-6 relative z-10 flex flex-col items-center">
                                            <div className="w-16 h-16 bg-[#2e3d8e]/10 dark:bg-blue-500/10 rounded-2xl flex items-center justify-center text-[#2e3d8e] dark:text-blue-400 shadow-sm mx-auto mb-4 group-hover:scale-110 transition-transform">
                                                <PlayCircle className="w-8 h-8" />
                                            </div>
                                            <h4 className="text-[16px] font-bold text-gray-800 dark:text-white mb-1 truncate max-w-[200px]">
                                                {newBgFile.name}
                                            </h4>
                                            {videoDuration && (
                                                <span className="inline-block px-2 py-1 bg-gray-100 dark:bg-zinc-800 text-gray-600 dark:text-zinc-300 text-[11px] font-bold rounded mb-2">
                                                    Duration: {Math.round(videoDuration)}s
                                                </span>
                                            )}
                                            <p className="text-[14px] text-[#2e3d8e] dark:text-blue-400 font-bold group-hover:underline mt-1">Click to replace video</p>

                                            <div className="mt-6 p-3 bg-blue-50 dark:bg-blue-900/20 border border-blue-100 dark:border-blue-900/30 rounded-xl text-left max-w-[250px]">
                                                <p className="text-[11px] font-medium text-blue-800 dark:text-blue-300 leading-relaxed">
                                                    <strong>💡 Suggestion:</strong> For best performance, convert your video to 1080p or 720p resolution and keep file size under 50MB.
                                                </p>
                                            </div>
                                        </div>
                                    )
                                ) : (
                                    <>
                                        <div className="w-16 h-16 bg-white dark:bg-zinc-800 shadow-sm rounded-2xl flex items-center justify-center text-gray-400 dark:text-zinc-500 group-hover:text-[#2e3d8e] dark:group-hover:text-blue-400 group-hover:scale-110 transition-all duration-300 relative z-10">
                                            <UploadCloud className="w-8 h-8" />
                                        </div>
                                        <div className="text-center px-6 relative z-10">
                                            <h4 className="text-[16px] font-bold text-gray-800 dark:text-white mb-1">
                                                Drag & drop your breathtaking media
                                            </h4>
                                            <p className="text-[14px] text-gray-400 dark:text-zinc-500 font-medium">JPEG, PNG, or MP4 up to 50MB. Video duration is detected automatically.</p>
                                        </div>
                                    </>
                                )}

                                <input
                                    type="file"
                                    accept="image/*,video/*"
                                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-20"
                                    onChange={handleFileChange}
                                    title="Choose a media file"
                                />

                                {/* Progress Bar Overlay */}
                                {(isUploading || isTrimmingVideo) && (
                                    <div className="absolute inset-0 bg-white/90 dark:bg-zinc-900/90 z-30 flex flex-col items-center justify-center p-8 backdrop-blur-sm">
                                        <div className="w-full max-w-[200px] flex flex-col gap-3">
                                            <div className="flex justify-between text-[13px] font-bold text-gray-800 dark:text-white">
                                                <span>{isTrimmingVideo ? 'Preparing video...' : 'Uploading...'}</span>
                                                <span>{isUploading ? `${uploadProgress}%` : '...'}</span>
                                            </div>
                                            <div className="w-full h-3 bg-gray-100 dark:bg-zinc-800 rounded-full overflow-hidden">
                                                <div
                                                    className="h-full bg-[#2e3d8e] dark:bg-blue-500 transition-all duration-300"
                                                    style={{ width: `${uploadProgress}%` }}
                                                />
                                            </div>
                                            <p className="text-center text-[11px] text-gray-500 dark:text-zinc-400 font-medium">Please do not close this tab</p>
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Settings - Takes up 2 columns */}
                        <div className="lg:col-span-2 flex flex-col gap-6">
                            <div className="mt-2 p-4 bg-blue-50 dark:bg-blue-900/20 border border-blue-100 dark:border-blue-900/30 rounded-2xl">
                                <p className="text-[12px] font-medium text-blue-800 dark:text-blue-300 leading-relaxed">
                                    <strong>💡 Media Guidelines:</strong> Videos of any length are supported (max 50MB). We extract the actual video duration automatically for each upload.
                                </p>
                            </div>
                            <div className="flex flex-col gap-3">
                                <label className="text-[13px] font-bold text-gray-500 dark:text-zinc-400 uppercase tracking-widest pl-1">Background Name <span className="text-gray-400 dark:text-zinc-500 font-normal lowercase">(Optional)</span></label>
                                <div className="relative group">
                                    <ImageIcon className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 dark:text-zinc-500 group-focus-within:text-[#2e3d8e] dark:group-focus-within:text-blue-400 transition-colors" />
                                    <input
                                        type="text"
                                        value={newBgName}
                                        onChange={(e) => setNewBgName(e.target.value)}
                                        placeholder="E.g. Spring Campaign 2026"
                                        className="w-full pl-11 pr-4 py-3 bg-gray-50 dark:bg-zinc-900 border border-gray-200 dark:border-zinc-700 rounded-xl text-[14px] text-gray-800 dark:text-zinc-200 outline-none focus:bg-white dark:focus:bg-zinc-800 focus:border-[#2e3d8e] dark:focus:border-blue-500 focus:ring-4 focus:ring-[#2e3d8e]/10 dark:focus:ring-blue-500/10 transition-all font-medium"
                                    />
                                </div>
                            </div>

                            <div className="flex flex-col gap-3">
                                <label className="text-[13px] font-bold text-gray-500 dark:text-zinc-400 uppercase tracking-widest pl-1">
                                    Duration <span className="text-gray-400 dark:text-zinc-500 font-normal lowercase">(sec)</span>
                                </label>
                                <div className="relative group">
                                    <Clock className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 dark:text-zinc-500 group-focus-within:text-[#2e3d8e] dark:group-focus-within:text-blue-400 transition-colors" />
                                    <input
                                        type="number"
                                        min="1"
                                        step="1"
                                        value={newBgDuration}
                                        onChange={(e) => {
                                            const nextValue = e.target.value.replace(/[^\d]/g, '');
                                            setNewBgDuration(nextValue);
                                            if (newBgFile?.type?.startsWith('video/')) {
                                                setVideoDuration(Number(nextValue || defaultBgDuration || 30));
                                            }
                                        }}
                                        placeholder={`E.g. ${defaultBgDuration || 10}`}
                                        className="w-full pl-11 pr-4 py-3 bg-gray-50 dark:bg-zinc-900 border border-gray-200 dark:border-zinc-700 rounded-xl text-[14px] text-gray-800 dark:text-zinc-200 outline-none focus:bg-white dark:focus:bg-zinc-800 focus:border-[#2e3d8e] dark:focus:border-blue-500 focus:ring-4 focus:ring-[#2e3d8e]/10 dark:focus:ring-blue-500/10 transition-all font-medium"
                                    />
                                </div>
                                <p className="text-[12px] text-gray-400 dark:text-zinc-500 pl-1">
                                    Leave blank to use the default duration.
                                </p>
                            </div>

                            <div className="flex flex-col gap-3">
                                <label className="text-[13px] font-bold text-gray-500 dark:text-zinc-400 uppercase tracking-widest pl-1">CTA URL Link</label>
                                <div className="relative group">
                                    <LinkIcon className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 dark:text-zinc-500 group-focus-within:text-[#2e3d8e] dark:group-focus-within:text-blue-400 transition-colors" />
                                    <input
                                        type="text"
                                        inputMode="url"
                                        value={newBgLink}
                                        onChange={(e) => handleBgLinkChange(e.target.value)}
                                        onBlur={handleBgLinkBlur}
                                        placeholder="https://yourwebsite.com"
                                        className={`w-full pl-11 pr-4 py-3 bg-gray-50 dark:bg-zinc-900 border rounded-xl text-[14px] text-gray-800 dark:text-zinc-200 outline-none focus:bg-white dark:focus:bg-zinc-800 focus:ring-4 transition-all font-medium ${newBgLinkError
                                                ? 'border-red-300 dark:border-red-500 focus:border-red-500 focus:ring-red-500/10'
                                                : 'border-gray-200 dark:border-zinc-700 focus:border-[#2e3d8e] dark:focus:border-blue-500 focus:ring-[#2e3d8e]/10 dark:focus:ring-blue-500/10'
                                            }`}
                                    />
                                </div>
                                {newBgLinkError && (
                                    <p className="text-[12px] text-red-500 dark:text-red-400 pl-1 font-medium">{newBgLinkError}</p>
                                )}
        
                            </div>

                            <div className="mt-auto flex items-center justify-end gap-3 pt-6">
                                <button
                                    onClick={() => { setIsAdding(false); setNewBgFile(null); setNewBgDuration(''); setNewBgLink(''); setNewBgLinkError(''); setNewBgName(''); }}
                                    className="px-6 py-3 bg-gray-100 dark:bg-zinc-800 hover:bg-gray-200 dark:hover:bg-zinc-700 text-gray-600 dark:text-zinc-300 text-[14px] font-bold rounded-xl transition-colors"
                                >
                                    Cancel
                                </button>
                                <button
                                    onClick={handleCreate}
                                    disabled={isCreating || isUploading || isTrimmingVideo || !!fileError || !!newBgLinkError}
                                    className="px-8 py-3 bg-[#2e3d8e] dark:bg-[#2e3d8e] hover:bg-[#1f295e] dark:hover:bg-[#1f295e] disabled:opacity-50 text-white text-[14px] font-bold rounded-xl transition-all shadow-md shadow-[#2e3d8e]/20 dark:shadow-blue-900/20"
                                >
                                    {isCreating || isUploading || isTrimmingVideo ? 'Uploading...' : 'Upload & Save'}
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
                                <button className="p-2 text-gray-400 dark:text-zinc-400 hover:text-[#2e3d8e] dark:hover:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded-lg transition-colors"><Settings2 className="w-5 h-5" /></button>
                            </div>
                        </div>
                    )}

                    {isLoading ? (
                        <div className="w-full border-2 border-dashed border-gray-200 dark:border-zinc-700 bg-gray-50/50 dark:bg-zinc-900 rounded-[24px] flex flex-col items-center justify-center p-20 animate-in fade-in duration-500">
                            <div className="w-12 h-12 border-4 border-[#2e3d8e] dark:border-blue-500 border-t-transparent rounded-full animate-spin mb-4" />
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
                                onClick={() => {
                                    setIsAdding(true);
                                    setNewBgLinkError('');
                                }}
                                className="mt-8 px-6 py-3 bg-white dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 hover:border-[#2e3d8e]/30 dark:hover:border-blue-500 hover:bg-blue-50/50 dark:hover:bg-blue-900/20 text-[#2e3d8e] dark:text-white text-[14px] font-bold rounded-xl transition-all shadow-sm flex items-center gap-2"
                            >
                                <UploadCloud className="w-4 h-4" /> Start Uploading
                            </button>
                        </div>
                    ) : (
                        <div className="flex flex-col gap-4">
                            {backgrounds.map((bg, idx) => (
                                <div
                                    key={idx}
                                    className="group bg-white dark:bg-zinc-900 border border-gray-100/80 dark:border-zinc-800 rounded-3xl p-5 md:p-6 shadow-sm hover:shadow-xl hover:shadow-[#2e3d8e]/5 dark:hover:shadow-blue-900/10 transition-all duration-300 relative overflow-hidden flex flex-col md:flex-row items-start md:items-center justify-between gap-6"
                                >
                                    <div className="absolute inset-0 bg-gradient-to-r from-[#2b3a8c]/[0.02] dark:from-blue-400/[0.05] to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none" />

                                    <div className="flex items-start gap-5 w-full md:w-auto z-10">
                                        {/* Thumbnail Icon wrapper */}
                                        <div className="w-14 h-14 rounded-2xl overflow-hidden bg-[#1e2333] dark:bg-zinc-800 flex items-center justify-center flex-shrink-0 shadow-inner dark:shadow-none">
                                            {bg.type === 'video' ? (
                                                <Video className="w-6 h-6 text-blue-400" strokeWidth={2} />
                                            ) : (
                                                <ImageIcon className="w-6 h-6 text-blue-400" strokeWidth={2} />
                                            )}
                                        </div>

                                        <div className="flex flex-col gap-1.5 flex-1 min-w-0">
                                            <div className="flex items-center gap-3">
                                                <h3 className="text-[16px] font-bold text-gray-900 dark:text-white truncate">{bg.name || bg._id}</h3>
                                                {bg.isActive && (
                                                    <span className="text-[10px] uppercase font-bold tracking-wider text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-900/30 px-2 py-0.5 rounded-md border border-emerald-100 dark:border-emerald-800/50 hidden md:inline-block">Active</span>
                                                )}
                                            </div>
                                            <div className="flex items-center gap-2 text-[13px] font-medium text-gray-500 dark:text-zinc-400 flex-wrap">
                                                <span className="text-gray-700 dark:text-zinc-300 bg-gray-100/50 dark:bg-zinc-800/50 block truncate max-w-[150px] px-2 py-0.5 rounded-md">{bg.type === 'video' ? 'MP4 File' : 'Image File'}</span>
                                                {bg.size && (
                                                    <>
                                                        <span>•</span>
                                                        <span className="flex items-center gap-1"><HardDrive className="w-3.5 h-3.5" /> {(bg.size / (1024 * 1024)).toFixed(2)} MB</span>
                                                    </>
                                                )}
                                                {bg.type === 'video' && bg.duration && (
                                                    <>
                                                        <span>•</span>
                                                        <span className="flex items-center gap-1"><Clock className="w-3.5 h-3.5" /> {Math.round(bg.duration)}s</span>
                                                    </>
                                                )}
                                                {(bg.ctaLink || bg.link) && (
                                                    <>
                                                        <span>•</span>
                                                        <span className="flex items-center gap-1"><LinkIcon className="w-3.5 h-3.5" /> {bg.ctaLink || bg.link}</span>
                                                    </>
                                                )}
                                                {bg.CTAText && (
                                                    <>
                                                        <span>•</span>
                                                        <span className="flex items-center gap-1 bg-blue-50 dark:bg-blue-900/30 text-[#2e3d8e] dark:text-blue-400 px-2 py-0.5 rounded text-[11px] font-bold uppercase tracking-wider">
                                                            <Type className="w-3 h-3" /> {bg.CTAText}
                                                        </span>
                                                    </>
                                                )}
                                            </div>
                                        </div>
                                    </div>

                                    <div className="flex flex-col items-start md:items-end gap-3 w-full md:w-auto md:min-w-[260px] mt-2 md:mt-0 z-10">
                                        {bg.type === 'video' && (
                                            <div className="w-full flex items-center justify-between md:justify-end gap-2">
                                                <span className="text-[11px] font-bold uppercase tracking-widest text-gray-400 dark:text-zinc-500">
                                                    Duration
                                                </span>
                                                <div className="flex items-center gap-2">
                                                    {editingDurationId === (bg._id || bg.id) ? (
                                                        <>
                                                            <input
                                                                type="number"
                                                                min="1"
                                                                step="1"
                                                                value={durationDrafts[bg._id || bg.id] ?? getDisplayDuration(bg) ?? defaultBgDuration}
                                                                onChange={(e) => {
                                                                    const nextValue = Number(e.target.value);
                                                                    setDurationDrafts((prev) => ({
                                                                        ...prev,
                                                                        [bg._id || bg.id]: Number.isFinite(nextValue) && nextValue > 0 ? nextValue : 1
                                                                    }));
                                                                }}
                                                                className="w-24 px-3 py-2 rounded-xl bg-gray-50 dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 text-gray-900 dark:text-white text-[13px] font-bold outline-none focus:ring-2 focus:ring-[#2e3d8e]/20 dark:focus:ring-blue-500/20"
                                                            />
                                                            <span className="text-[13px] font-semibold text-gray-500 dark:text-zinc-400">sec</span>
                                                            <button
                                                                type="button"
                                                                onClick={() => handleSaveDuration(bg)}
                                                                disabled={updatingBgId === (bg._id || bg.id)}
                                                                className="px-3 py-2 rounded-xl bg-gray-100 dark:bg-zinc-800 text-gray-600 dark:text-zinc-300 text-[12px] font-bold hover:bg-gray-200 dark:hover:bg-zinc-700 transition-colors disabled:opacity-50"
                                                            >
                                                                {updatingBgId === (bg._id || bg.id) ? 'Saving' : 'Save'}
                                                            </button>
                                                            <button
                                                                type="button"
                                                                onClick={() => {
                                                                    const bgId = bg._id || bg.id;
                                                                    setEditingDurationId(null);
                                                                    setDurationDrafts((prev) => {
                                                                        const next = { ...prev };
                                                                        delete next[bgId];
                                                                        return next;
                                                                    });
                                                                }}
                                                                className="px-3 py-2 rounded-xl bg-transparent border border-gray-200 dark:border-zinc-700 text-gray-500 dark:text-zinc-400 text-[12px] font-bold hover:bg-gray-50 dark:hover:bg-zinc-800 transition-colors"
                                                            >
                                                                Cancel
                                                            </button>
                                                        </>
                                                    ) : (
                                                        <>
                                                            <span className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-gray-50 dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 text-gray-700 dark:text-zinc-200 text-[13px] font-bold">
                                                                <Clock className="w-3.5 h-3.5 text-[#2e3d8e] dark:text-blue-400" />
                                                                {(getDisplayDuration(bg) ?? defaultBgDuration)}s
                                                            </span>
                                                            <button
                                                                type="button"
                                                                onClick={() => setEditingDurationId(bg._id || bg.id)}
                                                                disabled={updatingBgId === (bg._id || bg.id)}
                                                                className="w-9 h-9 inline-flex items-center justify-center rounded-xl bg-gray-50 dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 text-gray-500 dark:text-zinc-400 hover:text-[#2e3d8e] dark:hover:text-blue-400 hover:bg-gray-100 dark:hover:bg-zinc-700 transition-colors disabled:opacity-50"
                                                                title="Edit duration"
                                                            >
                                                                <Pencil className="w-4 h-4" />
                                                            </button>
                                                        </>
                                                    )}
                                                </div>
                                            </div>
                                        )}

                                        <div className="flex items-center justify-end gap-3 w-full md:w-auto mt-1 md:mt-0">
                                            <button
                                                type="button"
                                                onClick={() => handleToggleBackground(bg)}
                                                disabled={updatingBgId === (bg._id || bg.id)}
                                                className={`inline-flex items-center gap-2 px-3 py-2 rounded-xl border text-[13px] font-bold transition-all disabled:opacity-50 ${bg.isActive
                                                        ? 'bg-emerald-50 dark:bg-emerald-900/20 border-emerald-200 dark:border-emerald-800/40 text-emerald-700 dark:text-emerald-300'
                                                        : 'bg-gray-50 dark:bg-zinc-800 border-gray-200 dark:border-zinc-700 text-gray-500 dark:text-zinc-300'
                                                    }`}
                                                title={bg.isActive ? 'Deactivate background' : 'Activate background'}
                                            >
                                                <span className={`relative inline-flex h-5 w-9 items-center rounded-full border transition-colors ${bg.isActive
                                                        ? 'border-emerald-500 bg-emerald-500'
                                                        : 'border-gray-300 dark:border-zinc-600 bg-white dark:bg-zinc-900'
                                                    }`}>
                                                    <span
                                                        className={`h-4 w-4 rounded-full bg-white shadow-sm transition-transform ${bg.isActive ? 'translate-x-4' : 'translate-x-0.5'
                                                            }`}
                                                    />
                                                </span>
                                                {bg.isActive ? 'Active' : 'Inactive'}
                                            </button>

                                            <button onClick={() => handlePreview(bg.url, bg.type)} className="flex items-center justify-center gap-2 px-4 py-2 bg-blue-50 dark:bg-blue-900/20 text-[#2e3d8e] dark:text-blue-400 border border-blue-100 dark:border-blue-800/30 font-bold text-[13px] hover:bg-blue-100 dark:hover:bg-blue-900/40 rounded-xl transition-all shadow-sm">
                                                <Play className="w-4 h-4 fill-current" /> Preview
                                            </button>
                                            <button 
                                                onClick={() => handleReset(bg)} 
                                                disabled={updatingBgId === (bg._id || bg.id)} 
                                                className="flex items-center justify-center gap-2 px-4 py-2 bg-amber-50 dark:bg-amber-900/20 text-amber-600 dark:text-amber-400 border border-amber-100 dark:border-amber-800/30 font-bold text-[13px] hover:bg-amber-100 dark:hover:bg-amber-900/40 rounded-xl transition-all shadow-sm disabled:opacity-50"
                                                title="Reset to original duration & size"
                                            >
                                                <RotateCcw className={`w-4 h-4 ${updatingBgId === (bg._id || bg.id) ? 'animate-spin' : ''}`} /> Reset
                                            </button>
                                            <button onClick={() => handleDeleteClick(bg._id)} disabled={isDeleting} className="p-2 border border-blue-100 dark:border-blue-800/30 bg-transparent text-gray-400 dark:text-zinc-500 hover:text-red-500 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-xl transition-all disabled:opacity-50">
                                                <Trash2 className="w-4 h-4" />
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            ))}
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

            {/* Quick Preview Modal */}
            {previewUrl && (
                <div
                    className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6 md:p-8 bg-black/90 backdrop-blur-sm animate-in fade-in duration-300"
                    onClick={() => setPreviewUrl(null)}
                >
                    <div className="relative w-full max-w-5xl h-full flex flex-col items-center justify-center pointer-events-none">
                        <button
                            onClick={() => setPreviewUrl(null)}
                            className="absolute top-0 right-0 sm:top-2 sm:right-2 md:top-6 md:right-6 w-10 h-10 bg-white/10 hover:bg-white/20 border border-white/20 text-white rounded-full flex items-center justify-center transition-colors pointer-events-auto z-10"
                        >
                            <X className="w-5 h-5" />
                        </button>

                        <div
                            className="w-full max-w-5xl max-h-[85vh] rounded-2xl overflow-hidden bg-black/50 pointer-events-auto flex items-center justify-center ring-1 ring-white/10 shadow-2xl relative"
                            onClick={(e) => e.stopPropagation()}
                        >
                            {previewType === 'video' ? (
                                <video
                                    src={previewUrl}
                                    className="max-w-full max-h-[85vh] object-contain rounded-2xl"
                                    autoPlay
                                    controls
                                />
                            ) : (
                                <img
                                    src={previewUrl}
                                    className="max-w-full max-h-[85vh] object-contain rounded-2xl select-none"
                                    alt="Preview window"
                                />
                            )}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default BackgroundsTab;
