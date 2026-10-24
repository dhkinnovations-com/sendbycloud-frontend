import {
    useEffect,
    useMemo,
    useState
} from 'react';
import { Link } from 'react-router-dom';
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
import { useGetSubscriptionQuery } from '../../pricing/api/paymentApi';
import {
    canAddBackground,
    backgroundUsageLabel,
    getBackgroundPlanLimits,
} from '../../../shared/utils/backgroundPlanAccess';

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
    const [newBgLinkError, setNewBgLinkError] = useState('');
    const [previewUrl, setPreviewUrl] = useState(null);
    const [previewType, setPreviewType] = useState(null);
    const [defaultBgDuration, setDefaultBgDuration] = useState('30');
    const [editingDurationId, setEditingDurationId] = useState(null);
    const [durationDrafts, setDurationDrafts] = useState({});
    const [updatingBgId, setUpdatingBgId] = useState(null);
    const [orignalDuration, setOrignalDuration] = useState(null);
    const [orignalSize, setOrignalSize] = useState(null);

    const { data: bgsData, isLoading, refetch } = useAllBgQuery({ page: 1, limit: 50 });
    const backgrounds = bgsData?.data || [];
    const { data: userDefaultDurationData } = useGetUserDefaultDurationQuery();
    const { data: subData } = useGetSubscriptionQuery();
    const subscription = subData?.subscription;

    const planLimits = useMemo(() => getBackgroundPlanLimits(subscription), [subscription]);
    const canCreateBackground = useMemo(
        () => canAddBackground(subscription, backgrounds.length),
        [subscription, backgrounds.length]
    );
    const usageLabel = useMemo(
        () => backgroundUsageLabel(subscription, backgrounds.length),
        [subscription, backgrounds.length]
    );

    const openAddFlow = () => {
        if (!canCreateBackground) return;
        setIsAdding(true);
        setNewBgLinkError('');
    };

    const [generateUploadUrl] = useGenerateBgUploadUrlMutation();
    const [createBg, { isLoading: isCreating }] = useCreateBgMutation();
    const [deleteBg, { isLoading: isDeleting }] = useDeleteBgMutation();
    const [updateStatusBg] = useUpdateStatusBgMutation();
    const [updateBgDuration] = useUpdateBgDurationMutation();
    // eslint-disable-next-line no-unused-vars
    const [resetToOriginalBg] = useResetToOriginalBgMutation();
    const [
        // eslint-disable-next-line no-unused-vars
        updateUserDefaultDuration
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
        const duration = Number.isFinite(parsed) && parsed > 0 ? parsed : Number(defaultBgDuration || 30) || 30;
        return Math.min(duration, 30); // Hard cap at 30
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

        if (['image/jpeg', 'image/jpg', 'image/png'].includes(file.type)) {
            setOrignalSize(file.size);
            setOrignalDuration(null);
            setNewBgFile(file);
        } else if (file.type === 'video/mp4') {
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
        } else {
            setFileError('Invalid file type. Only JPG, PNG, and MP4 are supported.');
        }
    };

    const handleCreate = async () => {
        if (!canCreateBackground) {
            alert(
                planLimits.hasBackgroundFeature
                    ? `Your plan allows up to ${planLimits.maxBackgrounds} background(s). Delete one or upgrade to add more.`
                    : 'Custom backgrounds require an active Plus plan or higher. View pricing to upgrade.'
            );
            return;
        }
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
            setIsTrimmingVideo(false);
            setUploadProgress(0);
            setNewBgLink(normalizedBgLink);
            let finalUrl = '';
            let finalType = 'image';
            let uploadFile = newBgFile;
            let finalDuration = null;

            if (newBgFile.type?.startsWith('video/')) {
                const targetDuration = getSelectedDuration();
                uploadFile = newBgFile;
                finalDuration = targetDuration;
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
            setVideoDuration(null);
            setOrignalDuration(null);
            setOrignalSize(null);
            setUploadProgress(0);
            refetch(); // Ensure list is updated
        } catch (error) {
            console.error('Failed to create background', error);
            const apiMsg = error?.data?.msg || error?.message || '';
            alert(apiMsg ? `Failed to create background. ${apiMsg}` : 'Failed to create background.');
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

    return (
        <div className="w-full flex flex-col gap-8 animate-in fade-in slide-in-from-bottom-4 duration-700 ease-out">

            {/* Ultra-Premium Minimal Header & Trial Banner */}
            <div className="relative w-full overflow-hidden rounded-[24px] bg-gradient-to-br from-[#0c0f1d] via-[#121833] to-[#1a2347] border border-white/5 p-6 sm:p-8 md:p-10 shadow-2xl shadow-black/40">
                {/* Subtle ambient light source */}
                <div className="absolute top-0 right-0 w-[450px] h-[450px] bg-blue-500/10 rounded-full blur-[120px] -translate-y-1/2 translate-x-1/3 pointer-events-none" />
                <div className="absolute bottom-0 left-0 w-[300px] h-[300px] bg-indigo-500/10 rounded-full blur-[80px] translate-y-1/3 -translate-x-1/4 pointer-events-none" />

                <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
                    <div className="flex flex-col gap-4 max-w-2xl">
                        <div>
                            <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight leading-tight">Custom Backgrounds</h1>
                            <p className="text-white/60 text-[13px] sm:text-[14px] font-medium mt-2 leading-relaxed">
                                Transform your transfer pages into immersive brand experiences. Create a lasting impression with stunning full-screen images and high-definition video loops.
                            </p>
                            <p className="text-white/45 text-[11px] font-semibold mt-2">{usageLabel.text}</p>
                        </div>

                        {!isAdding && canCreateBackground && (
                            <button
                                type="button"
                                onClick={openAddFlow}
                                className="flex items-center justify-center gap-2 px-6 h-12 bg-white hover:bg-gray-100 text-zinc-950 text-[13px] font-bold rounded-xl transition-all shadow-[0_4px_20px_rgba(255,255,255,0.15)] hover:scale-[1.03] active:scale-95 self-start"
                            >
                                <Plus className="w-4 h-4 group-hover:rotate-90 transition-transform duration-300" />
                                Create New Background
                            </button>
                        )}
                        {!isAdding && !planLimits.hasBackgroundFeature && (
                            <Link
                                to="/pricing"
                                className="flex items-center justify-center gap-2 px-6 h-12 bg-[var(--sbc-secondary-600)] hover:bg-[var(--sbc-secondary-700)] text-white text-[13px] font-bold rounded-xl transition-all self-start"
                            >
                                <Crown className="w-4 h-4" />
                                Upgrade for backgrounds
                            </Link>
                        )}
                    </div>

                    {/* Default Duration Glassmorphic Card */}
                    <div className="lg:w-[300px] w-full bg-white/[0.03] backdrop-blur-md border border-white/10 rounded-2xl p-5 shadow-2xl relative overflow-hidden">
                        <div className="flex items-start justify-between gap-3 mb-3">
                            <div>
                                <p className="text-white/40 text-[9px] font-black uppercase tracking-widest mb-1">Default Duration</p>
                                <h3 className="text-white text-[22px] font-black tracking-tight leading-none flex items-baseline gap-1">
                                    {defaultBgDuration}
                                    <span className="text-white/60 text-[11px] font-bold uppercase tracking-widest">seconds</span>
                                </h3>
                            </div>
                            <div className="w-9 h-9 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center text-white/80">
                                <Clock className="w-4 h-4" />
                            </div>
                        </div>
                        {/* 
                        <label className="block text-white/50 text-[11px] font-semibold mb-2">
                            Apply this to every new video background
                        </label>
                        <div className="flex items-center gap-2">
                            <input
                                type="text"
                                inputMode="numeric"
                                min="1"
                                max="30"
                                step="1"
                                value={defaultBgDuration}
                                onChange={(e) => {
                                    let nextValue = e.target.value.replace(/[^\d]/g, '');
                                    if (Number(nextValue) > 30) nextValue = '30';
                                    setDefaultBgDuration(nextValue);
                                }}
                                className="w-full px-3 py-2 bg-white/5 text-white placeholder:text-white/30 border border-white/10 rounded-xl outline-none focus:ring-1 focus:ring-white/20 text-[13px] font-bold text-center"
                            />
                            <button
                                type="button"
                                onClick={handleSaveDefaultDuration}
                                disabled={isDefaultDurationLoading || isUpdatingDefaultDuration}
                                className="px-4 py-2 rounded-xl bg-white text-zinc-950 font-bold text-[12px] hover:bg-gray-100 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                {isUpdatingDefaultDuration ? 'Saving' : 'Save'}
                            </button>
                        </div>
                        {defaultDurationMessage && (
                            <p className={`mt-2 text-[11px] font-bold ${defaultDurationMessage.includes('saved') ? 'text-emerald-400' : 'text-red-400'}`}>
                                {defaultDurationMessage}
                            </p>
                        )} 
                        */}
                    </div>
                </div>
            </div>

            {/* Redesigned Setup Form */}
            {isAdding && (
                <div className="w-full bg-white dark:bg-[#121217] border border-gray-100 dark:border-white/5 rounded-[24px] p-6 sm:p-8 shadow-[0_12px_40px_rgba(0,0,0,0.03)] dark:shadow-none flex flex-col gap-6 sm:gap-8 animate-in fade-in slide-in-from-top-4 duration-500">
                    <div className="flex items-center justify-between border-b border-gray-50 dark:border-white/5 pb-5">
                        <h2 className="text-[18px] font-bold text-gray-900 dark:text-white flex items-center gap-3">
                            <div className="p-2 bg-[var(--sbc-primary-600)] rounded-xl text-white shadow-lg shadow-blue-500/20">
                                <Plus className="w-4 h-4" />
                            </div>
                            Setup Brand Background
                        </h2>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-5 gap-8">
                        {/* Dropzone Area */}
                        <div className="lg:col-span-3 flex flex-col gap-3">
                            <label className="text-[11px] font-bold text-gray-400 dark:text-zinc-500 uppercase tracking-widest pl-1">Media File</label>

                            {fileError && (
                                <div className="flex items-start gap-2 p-3 bg-red-500/5 border border-red-500/10 text-red-500 text-[12px] font-medium rounded-xl">
                                    <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                                    <span>{fileError}</span>
                                </div>
                            )}

                            <div className="relative w-full h-full min-h-[260px] border border-dashed border-gray-200 dark:border-white/10 hover:border-[#2e3d8e] dark:hover:border-blue-500 bg-gray-50/50 dark:bg-white/[0.01] hover:bg-[var(--sbc-primary-600)]/[0.01] dark:hover:bg-[var(--sbc-primary-700)]/[0.02] rounded-[20px] flex flex-col items-center justify-center gap-4 transition-all duration-300 cursor-pointer group overflow-hidden">
                                {newBgFile ? (
                                    newBgFile.type.includes('image') ? (
                                        <div className="w-full h-full absolute inset-0 z-10">
                                            <img
                                                src={URL.createObjectURL(newBgFile)}
                                                alt="Preview"
                                                className="w-full h-full object-cover"
                                            />
                                            <div className="absolute inset-0 bg-black/55 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center gap-2">
                                                <UploadCloud className="w-7 h-7 text-white" />
                                                <span className="text-white font-bold text-xs">Replace Image</span>
                                            </div>
                                        </div>
                                    ) : (
                                        <div className="text-center px-6 relative z-10 flex flex-col items-center">
                                            <div className="w-14 h-14 bg-blue-500/10 rounded-2xl flex items-center justify-center text-blue-500 shadow-sm mx-auto mb-4 group-hover:scale-105 transition-transform">
                                                <PlayCircle className="w-7 h-7" />
                                            </div>
                                            <h4 className="text-[15px] font-bold text-gray-800 dark:text-white mb-1 truncate max-w-[220px]">
                                                {newBgFile.name}
                                            </h4>
                                            {videoDuration && (
                                                <span className="inline-block px-2.5 py-0.5 bg-gray-100 dark:bg-zinc-800 text-gray-600 dark:text-zinc-300 text-[10px] font-bold uppercase tracking-wider rounded mb-2">
                                                    Duration: {Math.round(videoDuration)}s
                                                </span>
                                            )}
                                            <p className="text-[13px] text-[#2e3d8e] dark:text-blue-400 font-bold group-hover:underline mt-1">Click to replace video</p>
                                        </div>
                                    )
                                ) : (
                                    <>
                                        <div className="w-14 h-14 bg-white dark:bg-[#1a1a24] shadow-sm border border-gray-100 dark:border-white/5 rounded-2xl flex items-center justify-center text-gray-400 dark:text-zinc-500 group-hover:text-blue-500 group-hover:scale-105 transition-all duration-300">
                                            <UploadCloud className="w-7 h-7" />
                                        </div>
                                        <div className="text-center px-6">
                                            <h4 className="text-[15px] font-bold text-gray-800 dark:text-white mb-1">
                                                Drag & drop your custom background
                                            </h4>
                                            <p className="text-[12px] text-gray-400 dark:text-zinc-500 font-medium">JPEG, PNG, or MP4 up to 50MB</p>
                                        </div>
                                    </>
                                )}

                                <input
                                    type="file"
                                    accept=".jpg,.jpeg,.png,.mp4,image/jpeg,image/png,video/mp4"
                                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-20"
                                    onChange={handleFileChange}
                                    title="Choose a media file"
                                />

                                {/* Upload Progress Overlay */}
                                {(isUploading || isTrimmingVideo) && (
                                    <div className="absolute inset-0 bg-white/95 dark:bg-[#121217]/95 z-30 flex flex-col items-center justify-center p-8 backdrop-blur-sm">
                                        <div className="w-full max-w-[200px] flex flex-col gap-3">
                                            <div className="flex justify-between text-[12px] font-bold text-gray-800 dark:text-white">
                                                <span>{isTrimmingVideo ? 'Preparing video...' : 'Uploading...'}</span>
                                                <span>{isUploading ? `${uploadProgress}%` : '...'}</span>
                                            </div>
                                            <div className="w-full h-2 bg-gray-100 dark:bg-zinc-800 rounded-full overflow-hidden">
                                                <div
                                                    className="h-full bg-blue-600 transition-all duration-300"
                                                    style={{ width: `${uploadProgress}%` }}
                                                />
                                            </div>
                                            <p className="text-center text-[10px] text-gray-400 dark:text-zinc-500 font-medium">Please wait, saving your background...</p>
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Settings inputs */}
                        <div className="lg:col-span-2 flex flex-col gap-5">
                            <div className="flex flex-col gap-2.5">
                                <label className="text-[11px] font-bold text-gray-400 dark:text-zinc-500 uppercase tracking-widest pl-1">Background Name <span className="text-gray-400 dark:text-zinc-600 font-normal lowercase">(Optional)</span></label>
                                <div className="relative group">
                                    <ImageIcon className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 dark:text-zinc-500 group-focus-within:text-blue-500 transition-colors" />
                                    <input
                                        type="text"
                                        value={newBgName}
                                        onChange={(e) => setNewBgName(e.target.value)}
                                        placeholder="E.g. Brand Campaign Loop"
                                        className="w-full pl-11 pr-4 py-3 bg-gray-50/50 dark:bg-white/[0.01] border border-gray-200/60 dark:border-white/5 rounded-xl text-[13px] text-gray-800 dark:text-zinc-200 outline-none focus:bg-white dark:focus:bg-[#1a1a24] focus:border-[#2e3d8e] dark:focus:border-blue-500 transition-all font-semibold"
                                    />
                                </div>
                            </div>

                            <div className="flex flex-col gap-2.5">
                                <label className="text-[11px] font-bold text-gray-400 dark:text-zinc-500 uppercase tracking-widest pl-1">
                                    Duration <span className="text-gray-400 dark:text-zinc-600 font-normal lowercase">(sec)</span>
                                </label>
                                <div className="relative group">
                                    <Clock className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 dark:text-zinc-500 group-focus-within:text-blue-500 transition-colors" />
                                    <input
                                        type="text"
                                        inputMode="numeric"
                                        min="1"
                                        max="30"
                                        step="1"
                                        value={newBgDuration}
                                        onChange={(e) => {
                                            let nextValue = e.target.value.replace(/[^\d]/g, '');
                                            if (Number(nextValue) > 30) nextValue = '30';
                                            setNewBgDuration(nextValue);
                                            if (newBgFile?.type?.startsWith('video/')) {
                                                setVideoDuration(Number(nextValue || defaultBgDuration || 30));
                                            }
                                        }}
                                        placeholder={`E.g. ${defaultBgDuration || 30} (Max 30s)`}
                                        className="w-full pl-11 pr-4 py-3 bg-gray-50/50 dark:bg-white/[0.01] border border-gray-200/60 dark:border-white/5 rounded-xl text-[13px] text-gray-800 dark:text-zinc-200 outline-none focus:bg-white dark:focus:bg-[#1a1a24] focus:border-[#2e3d8e] dark:focus:border-blue-500 transition-all font-semibold"
                                    />
                                </div>
                            </div>

                            <div className="flex flex-col gap-2.5">
                                <label className="text-[11px] font-bold text-gray-400 dark:text-zinc-500 uppercase tracking-widest pl-1">CTA URL Link</label>
                                <div className="relative group">
                                    <LinkIcon className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 dark:text-zinc-500 group-focus-within:text-blue-500 transition-colors" />
                                    <input
                                        type="text"
                                        inputMode="url"
                                        value={newBgLink}
                                        onChange={(e) => handleBgLinkChange(e.target.value)}
                                        onBlur={handleBgLinkBlur}
                                        placeholder="https://yourwebsite.com"
                                        className={`w-full pl-11 pr-4 py-3 bg-gray-50/50 dark:bg-white/[0.01] border rounded-xl text-[13px] text-gray-800 dark:text-zinc-200 outline-none focus:bg-white dark:focus:bg-[#1a1a24] transition-all font-semibold ${newBgLinkError
                                            ? 'border-red-500 focus:border-red-500'
                                            : 'border-gray-200/60 dark:border-white/5 focus:border-blue-500'
                                            }`}
                                    />
                                </div>
                                {newBgLinkError && (
                                    <p className="text-[11px] text-red-500 pl-1 font-bold">{newBgLinkError}</p>
                                )}
                            </div>

                            <div className="mt-auto flex items-center justify-end gap-3 pt-6 border-t border-gray-50 dark:border-white/5">
                                <button
                                    onClick={() => { setIsAdding(false); setNewBgFile(null); setNewBgDuration(''); setNewBgLink(''); setNewBgLinkError(''); setNewBgName(''); }}
                                    className="px-5 h-11 bg-gray-100 dark:bg-zinc-800 hover:bg-gray-200 dark:hover:bg-zinc-700 text-gray-600 dark:text-zinc-300 text-[13px] font-bold rounded-xl transition-colors"
                                >
                                    Cancel
                                </button>
                                <button
                                    onClick={handleCreate}
                                    disabled={isCreating || isUploading || isTrimmingVideo || !!fileError || !!newBgLinkError}
                                    className="px-6 h-11 bg-[var(--sbc-primary-600)] hover:bg-[var(--sbc-primary-700)] disabled:opacity-50 text-white text-[13px] font-bold rounded-xl transition-all shadow-md shadow-blue-500/10"
                                >
                                    {isCreating || isUploading || isTrimmingVideo ? 'Saving...' : 'Upload & Save'}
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
                        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 dark:border-white/5 pb-4">
                            <div>
                                <h3 className="text-[15px] font-bold text-gray-800 dark:text-white uppercase tracking-wider pl-1">
                                    Your Active Media
                                </h3>
                                <p className="text-[11px] text-gray-500 dark:text-zinc-500 pl-1 mt-1">{usageLabel.text}</p>
                            </div>
                            <div className="flex items-center gap-2">
                                {canCreateBackground && (
                                    <button
                                        type="button"
                                        onClick={openAddFlow}
                                        className="px-4 h-9 bg-[var(--sbc-primary-600)] hover:bg-[var(--sbc-primary-700)] text-white text-[12px] font-bold rounded-full transition-colors flex items-center gap-1.5"
                                    >
                                        <Plus className="w-3.5 h-3.5" />
                                        Add background
                                    </button>
                                )}
                                {usageLabel.showUpgrade && (
                                    <Link
                                        to="/pricing"
                                        className="px-4 h-9 border border-[var(--sbc-card-border)] text-[12px] font-bold rounded-full text-gray-700 dark:text-zinc-300 hover:bg-gray-50 dark:hover:bg-zinc-800 flex items-center"
                                    >
                                        Upgrade
                                    </Link>
                                )}
                            </div>
                        </div>
                    )}

                    {isLoading ? (
                        <div className="w-full border border-gray-100 dark:border-white/5 bg-gray-50/50 dark:bg-[#121217] rounded-[24px] flex flex-col items-center justify-center p-20 animate-in fade-in duration-500">
                            <div className="w-9 h-9 border-2 border-blue-600 border-t-transparent rounded-full animate-spin mb-4" />
                            <h2 className="text-[15px] font-bold text-gray-800 dark:text-white">Loading your backgrounds...</h2>
                        </div>
                    ) : backgrounds.length === 0 ? (
                        <div className="w-full border border-dashed border-gray-200 dark:border-white/10 bg-gray-50/50 dark:bg-white/[0.01] rounded-[24px] flex flex-col items-center justify-center p-16 animate-in fade-in duration-500">
                            <div className="w-16 h-16 bg-white dark:bg-[#1a1a24] border border-gray-100 dark:border-white/5 shadow-sm rounded-full flex items-center justify-center mb-5">
                                <ImageIcon className="w-7 h-7 text-gray-300 dark:text-zinc-600" strokeWidth={1.5} />
                            </div>
                            <h2 className="text-[16px] font-bold text-gray-850 dark:text-white mb-1">No custom backgrounds yet</h2>
                            <p className="text-gray-455 dark:text-zinc-400 text-[13px] font-medium max-w-sm text-center leading-relaxed">
                                {planLimits.hasBackgroundFeature
                                    ? 'Upload beautiful images or videos to make your file transfers an extension of your brand identity.'
                                    : 'Custom backgrounds are included on Plus, Pro, and higher plans. The active background is applied automatically to new transfers.'}
                            </p>
                            {canCreateBackground ? (
                                <button
                                    type="button"
                                    onClick={openAddFlow}
                                    className="mt-6 px-5 h-11 bg-white dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 hover:bg-gray-50 dark:hover:bg-zinc-750 text-gray-850 dark:text-white text-[13px] font-bold rounded-xl transition-all shadow-sm flex items-center gap-2"
                                >
                                    <UploadCloud className="w-4 h-4 text-blue-500" /> Start Uploading
                                </button>
                            ) : (
                                <Link
                                    to="/pricing"
                                    className="mt-6 px-5 h-11 bg-[var(--sbc-primary-600)] hover:bg-[var(--sbc-primary-700)] text-white text-[13px] font-bold rounded-xl transition-all shadow-sm flex items-center gap-2"
                                >
                                    <Crown className="w-4 h-4" /> View plans
                                </Link>
                            )}
                        </div>
                    ) : (
                        <div className="flex flex-col gap-4">
                            {backgrounds.map((bg, idx) => (
                                <div
                                    key={idx}
                                    className="group bg-white/60 dark:bg-zinc-950/20 backdrop-blur-sm border border-gray-100 dark:border-white/5 rounded-2xl p-4 sm:p-5 shadow-sm hover:shadow-[0_8px_30px_rgba(0,0,0,0.02)] transition-all duration-300 flex flex-col md:flex-row items-start md:items-center justify-between gap-5 relative overflow-hidden"
                                >
                                    <div className="flex items-center gap-4 w-full md:w-auto z-10">
                                        {/* Dynamic Thumbnail */}
                                        <div className="w-14 h-14 rounded-xl overflow-hidden bg-zinc-100 dark:bg-[#1a1a24] border border-gray-100 dark:border-white/5 flex items-center justify-center flex-shrink-0 shadow-inner">
                                            {bg.type === 'video' ? (
                                                <div className="relative w-full h-full flex items-center justify-center">
                                                    <div className="absolute inset-0 bg-gradient-to-tr from-blue-950 to-indigo-900 opacity-90" />
                                                    <Video className="w-5 h-5 text-blue-400 relative z-10" strokeWidth={2} />
                                                </div>
                                            ) : (
                                                <img src={bg.url} alt="" className="w-full h-full object-cover select-none" />
                                            )}
                                        </div>

                                        <div className="flex flex-col gap-1 flex-1 min-w-0">
                                            <div className="flex items-center gap-2">
                                                <h3 className="text-[15px] font-bold text-gray-900 dark:text-white truncate">{bg.name || bg._id}</h3>
                                                {bg.isActive && (
                                                    <span className="text-[9px] uppercase font-bold tracking-wider text-emerald-500 bg-emerald-500/10 px-1.5 py-0.5 rounded border border-emerald-500/20">Active</span>
                                                )}
                                            </div>
                                            <div className="flex items-center gap-2 text-[12px] font-semibold text-gray-400 dark:text-zinc-500 flex-wrap">
                                                <span className="text-gray-500 dark:text-zinc-400 bg-gray-100/60 dark:bg-zinc-800/40 px-1.5 py-0.5 rounded uppercase tracking-wider text-[9px] font-black">{bg.type === 'video' ? 'Video' : 'Image'}</span>
                                                {bg.size && (
                                                    <>
                                                        <span>•</span>
                                                        <span>{(bg.size / (1024 * 1024)).toFixed(2)} MB</span>
                                                    </>
                                                )}
                                                {bg.type === 'video' && bg.duration && (
                                                    <>
                                                        <span>•</span>
                                                        <span>{Math.round(bg.duration)}s</span>
                                                    </>
                                                )}
                                                {(bg.ctaLink || bg.link) && (
                                                    <>
                                                        <span>•</span>
                                                        <span className="truncate max-w-[120px] hover:text-blue-500 transition-colors flex items-center gap-1">
                                                            <LinkIcon className="w-3 h-3" />
                                                            {bg.ctaLink || bg.link}
                                                        </span>
                                                    </>
                                                )}
                                            </div>
                                        </div>
                                    </div>

                                    {/* Action items right-aligned */}
                                    <div className="flex items-center gap-4 w-full md:w-auto self-stretch justify-between md:justify-end border-t md:border-t-0 border-gray-50 dark:border-white/5 pt-3 md:pt-0">
                                        {/* Duration Control (only for videos) */}
                                        {bg.type === 'video' && (
                                            <div className="flex items-center gap-2">
                                                {editingDurationId === (bg._id || bg.id) ? (
                                                    <div className="flex items-center gap-1 bg-gray-50 dark:bg-zinc-900 border border-gray-250 dark:border-white/10 rounded-xl p-1 pr-2">
                                                        <input
                                                            type="text"
                                                            inputMode="numeric"
                                                            min="1"
                                                            max="30"
                                                            step="1"
                                                            value={durationDrafts[bg._id || bg.id] ?? getDisplayDuration(bg) ?? defaultBgDuration}
                                                            onChange={(e) => {
                                                                let nextValue = e.target.value.replace(/[^\d]/g, '');
                                                                if (Number(nextValue) > 30) nextValue = '30';
                                                                setDurationDrafts((prev) => ({
                                                                    ...prev,
                                                                    [bg._id || bg.id]: nextValue
                                                                }));
                                                            }}
                                                            className="w-12 px-1 bg-transparent text-gray-900 dark:text-white text-[12px] font-black outline-none border-none text-center"
                                                        />
                                                        <span className="text-[10px] font-black text-gray-400 dark:text-zinc-500 uppercase">s</span>
                                                        <button
                                                            type="button"
                                                            onClick={() => handleSaveDuration(bg)}
                                                            disabled={
                                                                updatingBgId === (bg._id || bg.id) ||
                                                                (durationDrafts[bg._id || bg.id] !== undefined && (durationDrafts[bg._id || bg.id] === '' || Number(durationDrafts[bg._id || bg.id]) <= 0))
                                                            }
                                                            className="px-2.5 py-1 rounded-lg bg-blue-600 hover:bg-[var(--sbc-primary-700)] text-white text-[11px] font-bold transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                                                        >
                                                            Save
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() => setEditingDurationId(null)}
                                                            className="p-1 text-gray-400 hover:text-gray-600 dark:hover:text-white"
                                                        >
                                                            <X className="w-3.5 h-3.5" />
                                                        </button>
                                                    </div>
                                                ) : (
                                                    <button
                                                        onClick={() => setEditingDurationId(bg._id || bg.id)}
                                                        className="group/dur flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gray-50/50 dark:bg-zinc-900/50 border border-gray-100 dark:border-white/5 text-gray-600 dark:text-zinc-400 text-[12px] font-bold hover:bg-gray-100 dark:hover:bg-zinc-800 transition-all"
                                                    >
                                                        <Clock className="w-3.5 h-3.5 text-gray-400 group-hover/dur:text-blue-500 transition-colors" />
                                                        {(getDisplayDuration(bg) ?? defaultBgDuration)}s
                                                        <Pencil className="w-3 h-3 opacity-0 group-hover/dur:opacity-100 transition-opacity ml-0.5" />
                                                    </button>
                                                )}
                                            </div>
                                        )}

                                        {/* Switch & Action Buttons */}
                                        <div className="flex items-center gap-3">
                                            {/* Active Switch Toggle */}
                                            <button
                                                onClick={() => handleToggleBackground(bg)}
                                                disabled={updatingBgId === (bg._id || bg.id)}
                                                className={`flex items-center gap-2 h-8 rounded-xl border text-[11px] font-bold px-2.5 transition-all ${bg.isActive
                                                    ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-500'
                                                    : 'bg-gray-50 dark:bg-zinc-900 border-gray-100 dark:border-white/5 text-gray-400'
                                                    }`}
                                            >
                                                <div className={`relative w-6 h-3.5 rounded-full transition-colors ${bg.isActive ? 'bg-emerald-500' : 'bg-gray-200 dark:bg-zinc-800'}`}>
                                                    <div className={`absolute top-0.5 left-0.5 w-2.5 h-2.5 rounded-full bg-white shadow-sm transition-transform ${bg.isActive ? 'translate-x-2.5' : 'translate-x-0'}`} />
                                                </div>
                                                <span>{bg.isActive ? 'Active' : 'Inactive'}</span>
                                            </button>

                                            {/* Preview Button */}
                                            <button
                                                onClick={() => handlePreview(bg.url, bg.type)}
                                                className="flex items-center justify-center w-8 h-8 rounded-xl bg-blue-500/10 border border-blue-500/20 text-blue-500 hover:bg-[var(--sbc-primary-700)] hover:text-white transition-all active:scale-95 shadow-sm"
                                                title="Preview Background"
                                            >
                                                <Play className="w-3 h-3 fill-current ml-0.5" />
                                            </button>

                                            {/* Delete Button */}
                                            <button
                                                onClick={() => handleDeleteClick(bg._id)}
                                                disabled={isDeleting}
                                                className="flex items-center justify-center w-8 h-8 rounded-xl border border-red-500/10 bg-red-500/[0.03] text-red-400 hover:bg-red-500 hover:text-white transition-all active:scale-95 disabled:opacity-50"
                                                title="Delete Background"
                                            >
                                                <Trash2 className="w-3.5 h-3.5" />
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
                    className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6 bg-black/90 backdrop-blur-md animate-in fade-in duration-350"
                    onClick={() => setPreviewUrl(null)}
                >
                    <div className="relative w-full max-w-4xl h-full flex flex-col items-center justify-center pointer-events-none">
                        <button
                            onClick={() => setPreviewUrl(null)}
                            className="absolute top-20 right-6 w-10 h-10 bg-white/10 hover:bg-white/20 border border-white/20 text-white rounded-full flex items-center justify-center transition-colors pointer-events-auto z-10"
                        >
                            <X className="w-5 h-5" />
                        </button>

                        <div
                            className="w-full max-w-4xl max-h-[75vh] rounded-2xl overflow-hidden bg-black/50 pointer-events-auto flex items-center justify-center ring-1 ring-white/10 shadow-2xl relative"
                            onClick={(e) => e.stopPropagation()}
                        >
                            {previewType === 'video' ? (
                                <video
                                    src={previewUrl}
                                    className="max-w-full max-h-[75vh] object-contain rounded-2xl"
                                    autoPlay
                                    controls
                                />
                            ) : (
                                <img
                                    src={previewUrl}
                                    className="max-w-full max-h-[75vh] object-contain rounded-2xl select-none"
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
