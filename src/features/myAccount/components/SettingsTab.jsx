import { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import {
    HardDrive,
    ShieldCheck,
    Clock,
    PlayCircle,
    Layers,
    Archive
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import {
    useSelector,
    useDispatch
} from 'react-redux';
import { selectCurrentUser, updateCurrentUser } from '../../../store/authSlice';
import { useTheme } from '../../../shared/context/ThemeContext';
import {
    useSettingsApiQuery,
    useWhoamiQuery,
    useUpdateUserInfoMutation,
    useUploadChartApiQuery,
    useUserStorageQuery,
    useGetGoogleDriveStatusQuery,
    useLazyGetGoogleDriveUrlQuery,
    useDisconnectGoogleDriveMutation
} from '../../auth/api/auth';
import { useProfileImage } from '../../auth/hooks/useProfileImage';
import { syncProfileImageToClient } from '../../auth/utils/syncProfileImageToClient';
import { formatBytes } from '../../../shared/utils/formatBytes';
import googleDrivePng from '../../../assets/google-drive.png';
import Toast from '../../../shared/components/Toast';

const buildUploadSparkline = (values, width = 200, height = 24) => {
    const series = Array.isArray(values) && values.length === 10 ? values : Array(10).fill(0);
    const max = Math.max(...series, 1);
    const coords = series.map((value, index) => {
        const x = (index / (series.length - 1)) * width;
        const y = height - 4 - (value / max) * (height - 8);
        return { x, y };
    });
    return {
        points: coords.map(({ x, y }) => `${x},${y}`).join(' '),
        endX: coords[coords.length - 1]?.x ?? width,
        endY: coords[coords.length - 1]?.y ?? height / 2,
    };
};

const formatDurationShort = (totalSeconds) => {
    const seconds = Math.max(0, Math.round(Number(totalSeconds) || 0));
    if (seconds === 0) return '—';
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    if (hours > 0) {
        return `${hours}h ${minutes > 0 ? `${minutes}m` : ''}`.trim();
    }
    if (minutes > 0) {
        return secs > 0 ? `${minutes}m ${secs}s` : `${minutes}m`;
    }
    return `${secs}s`;
};

const parseStorageQuotaToBytes = (storageLabel, tier = 'free') => {
    const fallbackGb = tier === 'premium' || tier === 'pro' || tier === 'enterprise' ? 30 : 7;
    if (!storageLabel || typeof storageLabel !== 'string') {
        return fallbackGb * 1024 ** 3;
    }
    const normalized = storageLabel.trim().toLowerCase();
    const num = parseFloat(normalized) || fallbackGb;
    if (normalized.includes('tb')) return num * 1024 ** 4;
    if (normalized.includes('mb')) return num * 1024 ** 2;
    if (normalized.includes('kb')) return num * 1024;
    return num * 1024 ** 3;
};

const pickProfileUrlFromUploadResponse = (res) => {
    if (!res || typeof res !== 'object') return '';
    const nested = res.user || res.data?.user || res.data;
    const raw =
        res.profilePicture ||
        res.profileImage ||
        res.publicUrl ||
        res.url ||
        nested?.profilePicture ||
        nested?.profileImage ||
        nested?.publicUrl ||
        nested?.url ||
        '';
    return typeof raw === 'string' ? raw.trim() : '';
};

const Toggle = ({ checked, onChange, color = '#2b3a8c' }) => (
    <button
        onClick={() => onChange(!checked)}
        className="relative inline-flex items-center w-11 h-6 rounded-full transition-all duration-300 focus:outline-none"
        style={{ background: checked ? color : '#e5e7eb' }}
    >
        <motion.span
            layout
            transition={{ type: 'spring', stiffness: 500, damping: 30 }}
            className="absolute w-4.5 h-4.5 bg-white rounded-full shadow-md"
            style={{ left: checked ? '24px' : '3px', top: '3px', width: '18px', height: '18px' }}
        />
    </button>
);

const Field = ({ label, icon: Icon, type = 'text', placeholder, value, onChange, name, readOnly = false, hint, options }) => (
    <div className="flex flex-col gap-2">
        <label className="text-[13px] font-bold text-gray-700 dark:text-zinc-300 flex items-center gap-1.5 ml-1 tracking-tight">
            {label}
        </label>
        <div className="relative group/input">
            <div className={`absolute inset-0 rounded-2xl transition-all duration-300 ${readOnly ? 'bg-gray-50/80 dark:bg-zinc-800/40 border border-gray-200/50 dark:border-zinc-800/50' : 'bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-700 group-hover/input:border-gray-300 dark:group-hover/input:border-zinc-600 group-focus-within/input:border-[#2e3d8e] dark:group-focus-within/input:border-blue-500 group-focus-within/input:ring-4 group-focus-within/input:ring-[#2e3d8e]/10 dark:group-focus-within/input:ring-blue-500/10'}`} />
            {Icon && (
                <div className="absolute left-4 top-1/2 -translate-y-1/2 z-20 flex items-center justify-center">
                    <Icon className={`w-4 h-4 transition-colors ${readOnly ? 'text-gray-300 dark:text-zinc-600' : 'text-gray-400 dark:text-zinc-500 group-focus-within/input:text-[#2e3d8e] dark:group-focus-within/input:text-blue-400'}`} />
                </div>
            )}
            {options ? (
                <select
                    value={value}
                    onChange={onChange}
                    name={name}
                    className={`relative w-full bg-transparent outline-none text-[14px] font-semibold px-4 py-3.5 z-10 appearance-none cursor-pointer ${Icon ? 'pl-[40px]' : ''} ${readOnly ? 'text-gray-400 dark:text-zinc-500 cursor-not-allowed' : 'text-gray-900 dark:text-white'}`}
                >
                    <option value="" disabled>{placeholder}</option>
                    {options.map((opt, i) => <option key={i} value={opt.value}>{opt.label}</option>)}
                </select>
            ) : (
                <input
                    type={type}
                    value={value}
                    onChange={onChange}
                    name={name}
                    placeholder={placeholder}
                    readOnly={readOnly}
                    className={`relative w-full bg-transparent outline-none text-[14px] font-semibold px-4 py-3.5 z-10 ${Icon ? 'pl-[40px]' : ''} ${readOnly ? 'text-gray-400 dark:text-zinc-500 cursor-not-allowed' : 'text-gray-900 dark:text-white placeholder-gray-400/70 dark:placeholder-zinc-600'}`}
                />
            )}
        </div>
        {hint && (
            <p className="text-[12px] text-gray-500 dark:text-zinc-400 font-medium ml-1 mt-0.5 flex items-start gap-1.5">
                <ShieldCheck className="w-4 h-4 text-emerald-500 shrink-0 border-none" />
                {hint}
            </p>
        )}
    </div>
);

// eslint-disable-next-line no-unused-vars
const StatCard = ({ icon: Icon, label, value, sub, color, progress }) => (
    <motion.div
        whileHover={{ y: -2 }}
        transition={{ type: 'spring', stiffness: 400, damping: 25 }}
        className="bg-white dark:bg-zinc-900 rounded-xl p-3.5 border border-gray-100 dark:border-zinc-800 shadow-sm flex flex-col gap-2.5"
    >
        <div className="flex items-center justify-between">
            <div
                className="w-8 h-8 rounded-lg flex items-center justify-center relative transition-all duration-300"
                style={{ background: `${color}10` }}
            >
                <Icon className="w-4 h-4" style={{ color }} />
            </div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400 dark:text-zinc-500">{label}</span>
        </div>
        <div>
            <p className="text-[18px] font-black text-gray-900 dark:text-white leading-none">{value}</p>
            {sub && <p className="text-[11px] font-medium text-gray-400 dark:text-zinc-400 mt-1">{sub}</p>}
        </div>
        {progress !== undefined && (
            <div className="flex flex-col gap-1 mt-0.5">
                <div className="w-full h-1 bg-gray-100 dark:bg-zinc-800 rounded-full overflow-hidden">
                    <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${progress}%` }}
                        transition={{ duration: 1.2, ease: 'easeOut', delay: 0.3 }}
                        className="h-full rounded-full"
                        style={{ background: color }}
                    />
                </div>
            </div>
        )}
    </motion.div>
);


const SettingsTab = () => {
    const dispatch = useDispatch();
    const location = useLocation();
    const { theme, setTheme } = useTheme();
    const { data: settingsData, isLoading: settingsLoading } = useSettingsApiQuery(undefined, {
        pollingInterval: 2000,
        refetchOnFocus: true,
        refetchOnMountOrArgChange: true
    });
    const { data: storageData } = useUserStorageQuery(undefined, {
        pollingInterval: 2000,
        refetchOnFocus: true,
        refetchOnMountOrArgChange: true
    });
    const { data: uploadChartData } = useUploadChartApiQuery();
    const { data: whoamiData, refetch: refetchWhoami } = useWhoamiQuery();
    const [updateUserInfo, { isLoading: isUpdatingInfo }] = useUpdateUserInfoMutation();
    const { uploadProfileImage, isUploading: isImageUploading } = useProfileImage();

    const [toast, setToast] = useState(null);
    const showToast = (message, type = 'error') => {
        setToast({ message, type });
    };

    // Google Drive Auth
    const { data: gDriveStatusData, refetch: refetchGDriveStatus } = useGetGoogleDriveStatusQuery();
    
    useEffect(() => {
        refetchGDriveStatus();
    }, [refetchGDriveStatus]);
    const [getGDriveUrl, { isLoading: isGDriveUrlLoading }] = useLazyGetGoogleDriveUrlQuery();
    const [disconnectGDrive, { isLoading: isDisconnectingGDrive }] = useDisconnectGoogleDriveMutation();

    useEffect(() => {
        // Handle OAuth callback redirects
        const urlParams = new URLSearchParams(window.location.search);
        const gdriveConnected = urlParams.get('gdrive_connected');
        const gdriveError = urlParams.get('gdrive_error');

        if (gdriveConnected === 'true') {
            showToast('Google Drive connected successfully!', 'success');
            refetchGDriveStatus();
            refetchWhoami();
            // Remove params from URL without refreshing
            const newUrl = window.location.protocol + "//" + window.location.host + window.location.pathname;
            window.history.pushState({path:newUrl},'',newUrl);
        } else if (gdriveError) {
            showToast(`Failed to connect Google Drive: ${gdriveError}`, 'error');
            const newUrl = window.location.protocol + "//" + window.location.host + window.location.pathname;
            window.history.pushState({path:newUrl},'',newUrl);
        }
    }, []);

    useEffect(() => {
        if (location.hash === '#gdrive') {
            const el = document.getElementById('gdrive-section');
            if (el) {
                setTimeout(() => {
                    el.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }, 100);
            }
        }
    }, [location.hash]);

    const handleConnectGoogleDrive = async () => {
        try {
            const res = await getGDriveUrl().unwrap();
            if (res?.url) {
                const { resolveOAuthRedirectUrl } = await import('../../../shared/utils/safeUrlPolicy');
                const oauthUrl = resolveOAuthRedirectUrl(res.url);
                if (!oauthUrl) {
                    showToast('Could not start Google Drive connection (invalid redirect)', 'error');
                    return;
                }
                window.location.href = oauthUrl;
            } else {
                showToast("Could not retrieve connection URL", "error");
            }
        } catch (err) {
            showToast(err?.data?.msg || "Failed to initiate Google Drive connection", "error");
        }
    };

    const handleDisconnectGoogleDrive = async () => {
        try {
            await disconnectGDrive().unwrap();
            showToast("Google Drive disconnected", "success");
            refetchGDriveStatus();
        } catch (err) {
            showToast(err?.data?.msg || "Failed to disconnect Google Drive", "error");
        }
    };

    const user = whoamiData?.user;
    const [formData, setFormData] = useState({
        firstName: '',
        lastName: '',
        company: '',
        VATNo: '',
        streetAddress: '',
        PostalCode: '',
        City: '',
        Country: ''
    });

    useEffect(() => {
        if (user) {
            syncProfileImageToClient(user, { dispatch, updateCurrentUser });
        }
    }, [user, dispatch]);

    useEffect(() => {
        if (user) {
            const nameParts = (user.name || '').split(' ');
            setFormData({
                firstName: nameParts[0] || '',
                lastName: nameParts.slice(1).join(' ') || '',
                company: user.company || '',
                VATNo: user.VATNo || '',
                streetAddress: user.AdressInformation?.streetAddress || '',
                PostalCode: user.AdressInformation?.PostalCode || '',
                City: user.AdressInformation?.City || '',
                Country: user.AdressInformation?.Country || ''
            });
        }
    }, [user]);

    const handleInputChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handleSaveChanges = async () => {
        try {
            const payload = {
                name: `${formData.firstName} ${formData.lastName}`.trim(),
                company: formData.company,
                VATNo: formData.VATNo,
                AdressInformation: {
                    streetAddress: formData.streetAddress,
                    PostalCode: formData.PostalCode,
                    City: formData.City,
                    Country: formData.Country
                }
            };
            await updateUserInfo(payload).unwrap();
            const newName = `${formData.firstName} ${formData.lastName}`.trim();
            if (newName && typeof window !== 'undefined') {
                window.localStorage.setItem('name', newName);
            }
            dispatch(updateCurrentUser({ name: newName }));
            showToast("Your preferences have been saved successfully! ✨", "success");
        } catch (err) {
            showToast(err?.data?.msg || "Oops! Failed to save preferences.", "error");
        }
    };

    const currentUser = useSelector(selectCurrentUser);
    const nameFromStorage = localStorage.getItem('name');
    const emailFromStorage = localStorage.getItem('senderEmail');

    const displayName = nameFromStorage || user?.name || currentUser?.name || 'User';
    const displayEmail = user?.email || currentUser?.email || emailFromStorage || 'Not Available';

    const profileImageFromUser =
        currentUser?.profilePicture ||
        currentUser?.profileImage ||
        currentUser?.user?.profilePicture ||
        currentUser?.user?.profileImage ||
        user?.profilePicture ||
        user?.profileImage ||
        currentUser?.photoURL ||
        currentUser?.picture ||
        currentUser?.avatar ||
        currentUser?.imageUrl ||
        currentUser?.image ||
        '';
    const profileImageFromStorage =
        typeof window !== 'undefined'
            ? String(localStorage.getItem('profileImage') || localStorage.getItem('profilePicture') || '').trim()
            : '';
    const displayProfileImage = String(profileImageFromUser || profileImageFromStorage || '').trim();

    const [avatarLoadFailed, setAvatarLoadFailed] = useState(false);
    useEffect(() => {
        setAvatarLoadFailed(false);
    }, [displayProfileImage]);

    const settings = settingsData?.settings || {};
    const tier = settings.tier || 'free';
    const transferUsageBytes = Number(settings.transferStorage) || 0;
    const previewUsageBytes = Number(settings.previewStorage) || 0;
    const storageUsed = Math.max(
        transferUsageBytes + previewUsageBytes,
        Number(settings.storageUsed) || 0,
        Number(storageData?.storage) || 0,
    );
    const totalTransfers = settings.totalTransfers || 0;
    const activeTransfers = settings.activeTransfers || 0;
    const totalVideos = settings.totalVideos || 0;
    const transcodedMinutes = settings.transcodedMinutes || 0;
    const transcodedQualities = settings.transcodedQualities || 0;
    const transcodedStorage = settings.transcodedStorage || 0;
    const transcodedResolutions = settings.transcodedResolutions || {
        "4K": 0,
        "2K": 0,
        "1080p": 0,
        "720p": 0,
        "480p": 0,
        "360p": 0
    };

    const storageString = storageData?.userStorage || settings.storage || (tier === 'premium' ? '30 GB' : '7 GB');
    const storageLimitBytes = parseStorageQuotaToBytes(storageString, tier);
    const cappedStorageUsed = Math.min(storageUsed, storageLimitBytes);
    const storageProgress = Math.min((cappedStorageUsed / Math.max(storageLimitBytes, 1)) * 100, 100);

    const chartTrend = uploadChartData?.trend || '+0 this week';
    const bytesTransferredThisWeek = Number(uploadChartData?.bytesThisWeek) || 0;
    const avgTransferSeconds = Number(settings.avgTransferSeconds) || 0;
    const uploadSparkline = buildUploadSparkline(uploadChartData?.uploadChart);

    const handleFileChange = async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;

        try {
            const response = await uploadProfileImage(file);
            let profileUrl = pickProfileUrlFromUploadResponse(response);
            if (!profileUrl) {
                try {
                    const refreshed = await refetchWhoami();
                    const u = refreshed.data?.user;
                    profileUrl = pickProfileUrlFromUploadResponse({
                        profilePicture: u?.profilePicture,
                        profileImage: u?.profileImage,
                    });
                } catch {
                    /* noop */
                }
            }
            if (profileUrl) {
                syncProfileImageToClient(
                    { profilePicture: profileUrl, profileImage: profileUrl },
                    { dispatch, updateCurrentUser },
                );
            }
            showToast('Profile picture updated successfully!', 'success');
        } catch (err) {
            showToast(err.message || 'Failed to update profile picture', 'error');
        } finally {
            e.target.value = ''; // Reset input
        }
    };


    if (settingsLoading || !user) {
        return (
            <div className="w-full flex flex-col items-center justify-center py-20 gap-4">
                <div className="w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full animate-spin" />
                <p className="text-gray-500 dark:text-zinc-400 font-bold">Loading account settings...</p>
            </div>
        );
    }

    return (
        <div className="w-full flex flex-col gap-10 font-sans text-slate-900 dark:text-white pb-10">

            {/* PROFILE BAR */}
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 sm:gap-0 pb-6 border-b border-slate-200 dark:border-white/[.06]">
                <div className="flex items-center gap-4">
                    <div className="relative group shrink-0">
                        <label className="cursor-pointer block relative">
                            <div className="w-16 h-16 rounded-full bg-gradient-to-br from-[#2C50CC] to-[#4F70FF] flex items-center justify-center text-xl font-bold text-white overflow-hidden group-hover:ring-4 ring-[#2C50CC]/50 transition-all">
                                {displayProfileImage && !avatarLoadFailed ? (
                                    <img
                                        src={displayProfileImage}
                                        alt={displayName}
                                        referrerPolicy="no-referrer"
                                        className="w-full h-full object-cover"
                                        onError={() => setAvatarLoadFailed(true)}
                                    />
                                ) : (
                                    <span>{displayName?.charAt(0) || 'U'}</span>
                                )}
                            </div>
                            <input type="file" className="hidden" accept="image/*" onChange={handleFileChange} disabled={isImageUploading} />
                            {isImageUploading && (
                                <div className="absolute inset-0 bg-black/40 flex items-center justify-center rounded-full backdrop-blur-[2px]">
                                    <div className="w-4 h-4 border-[3px] border-white border-t-transparent rounded-full animate-spin" />
                                </div>
                            )}
                        </label>
                    </div>
                    <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                            <p className="text-xl font-bold text-slate-900 dark:text-white leading-tight tracking-tight break-all sm:break-normal">{displayName}</p>
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-[#22C55E]/10 text-[#16A34A] dark:text-[#22C55E] capitalize border border-[#22C55E]/20">{tier}</span>
                        </div>
                        <p className="text-sm text-slate-500 dark:text-white/40 mt-1 font-medium break-all sm:break-normal">{displayEmail}</p>
                    </div>
                </div>
                <div className="flex items-center gap-6 text-left sm:text-right w-full sm:w-auto sm:ml-auto">
                    <div>
                        <p className="text-sm font-semibold text-slate-600 dark:text-white/60">
                            {new Date(user.createdAt || Date.now()).toLocaleDateString('en-US', { day: 'numeric', month: 'long', year: 'numeric' })}
                        </p>
                        <p className="text-xs text-slate-400 dark:text-white/30 mt-1 uppercase tracking-wider font-bold">Member since</p>
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">

                {/* TRANSFERS CARD */}
                <div className="bg-white dark:bg-[#13151C] border border-slate-200 dark:border-white/[.06] rounded-xl p-4 flex flex-col gap-3 shadow-sm dark:shadow-none min-w-0">
                    <div className="flex items-center justify-between gap-2">
                        <p className="text-[11px] font-black text-slate-900 dark:text-white">Transfers</p>
                        <span className="text-[9px] font-bold px-2 py-0.5 rounded-md bg-[var(--sbc-primary-600)]/10 dark:bg-[var(--sbc-primary-600)]/20 text-[#2e3d8e] dark:text-[#7C9EFF] whitespace-nowrap shrink-0">{chartTrend}</span>
                    </div>
                    <div className="flex items-end gap-6 mt-1">
                        <div>
                            <p className="text-[28px] font-black text-slate-900 dark:text-white tracking-tight leading-none">{totalTransfers}</p>
                            <p className="text-[10px] font-bold text-slate-500 dark:text-white/40 mt-1.5">All Transfers</p>
                        </div>
                        <div className="border-l border-slate-200 dark:border-white/10 pl-5">
                            <p className="text-[28px] font-black text-slate-900 dark:text-white tracking-tight leading-none">{activeTransfers}</p>
                            <p className="text-[10px] font-bold text-slate-500 dark:text-white/40 mt-1.5">Active Transfers</p>
                        </div>
                    </div>
                    <div className="mt-auto flex flex-col gap-3">
                        <svg width="100%" height="24" viewBox="0 0 200 24" preserveAspectRatio="none">
                            <defs>
                                <linearGradient id="chartGrad" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="0%" stopColor="#2e3d8e" stopOpacity="0.3" />
                                    <stop offset="100%" stopColor="#2e3d8e" stopOpacity="0" />
                                </linearGradient>
                            </defs>
                            <polyline
                                points={uploadSparkline.points}
                                fill="none" stroke="rgba(46,61,142,.45)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"
                            />
                            <circle cx={uploadSparkline.endX} cy={uploadSparkline.endY} r="2" fill="#2e3d8e" />
                        </svg>

                        <div className="grid grid-cols-2 gap-2 mt-1">
                             {/* Transferred this week */}
                             <div className="bg-slate-50 dark:bg-white/[.02] border border-slate-100 dark:border-white/[.04] rounded-lg p-2.5 flex items-center gap-2.5">
                                 <div className="w-7 h-7 rounded-md bg-blue-500/10 flex items-center justify-center shrink-0">
                                     <Archive className="w-3.5 h-3.5 text-blue-500" />
                                 </div>
                                 <div className="flex flex-col">
                                     <p className="text-[12px] font-black text-slate-900 dark:text-white leading-tight">{formatBytes(bytesTransferredThisWeek)}</p>
                                     <p className="text-[9px] font-bold text-slate-500 dark:text-white/40 mt-0.5 line-clamp-1">Transferred This Week</p>
                                 </div>
                             </div>

                             {/* Avg Transfer Time */}
                             <div className="bg-slate-50 dark:bg-white/[.02] border border-slate-100 dark:border-white/[.04] rounded-lg p-2.5 flex items-center gap-2.5">
                                 <div className="w-7 h-7 rounded-md bg-blue-500/10 flex items-center justify-center shrink-0">
                                     <Clock className="w-3.5 h-3.5 text-blue-500" />
                                 </div>
                                 <div className="flex flex-col">
                                     <p className="text-[12px] font-black text-slate-900 dark:text-white leading-tight">{formatDurationShort(avgTransferSeconds)}</p>
                                     <p className="text-[9px] font-bold text-slate-500 dark:text-white/40 mt-0.5 line-clamp-1">Avg. Transfer Time</p>
                                 </div>
                             </div>
                        </div>
                    </div>
                </div>

                {/* VIDEOS CARD */}
                <div className="bg-white dark:bg-[#13151C] border border-slate-200 dark:border-white/[.06] rounded-xl p-4 flex flex-col gap-3 shadow-sm dark:shadow-none min-w-0">
                    <div className="flex items-center justify-between gap-2">
                        <p className="text-[11px] font-black text-slate-900 dark:text-white">Videos</p>
                        <span className="text-[9px] font-bold px-2 py-0.5 rounded-md bg-[#22C55E]/10 text-[#16A34A] dark:text-[#22C55E] whitespace-nowrap shrink-0">Transcoded</span>
                    </div>

                    <div className="grid grid-cols-4 gap-2 flex-1 mt-1">
                        {/* Box 1 */}
                        <div className="bg-slate-50 dark:bg-white/[.02] border border-slate-100 dark:border-white/[.04] rounded-xl py-2.5 px-1 flex flex-col items-center justify-center text-center gap-2">
                            <div className="w-7 h-7 rounded-lg bg-blue-500/10 flex items-center justify-center shrink-0">
                                <PlayCircle className="w-3.5 h-3.5 text-blue-500" />
                            </div>
                            <div>
                                <p className="text-[14px] font-black text-slate-900 dark:text-white leading-tight">{totalVideos}</p>
                                <p className="text-[9px] font-bold text-slate-500 dark:text-white/40 mt-1">Total Videos</p>
                            </div>
                        </div>

                        {/* Box 2 */}
                        <div className="bg-slate-50 dark:bg-white/[.02] border border-slate-100 dark:border-white/[.04] rounded-xl py-2.5 px-1 flex flex-col items-center justify-center text-center gap-2">
                            <div className="w-7 h-7 rounded-lg bg-purple-500/10 flex items-center justify-center shrink-0">
                                <Clock className="w-3.5 h-3.5 text-purple-500" />
                            </div>
                            <div>
                                <p className="text-[14px] font-black text-slate-900 dark:text-white leading-tight">
                                    {transcodedMinutes >= 60
                                        ? `${Math.floor(transcodedMinutes / 60)}h ${transcodedMinutes % 60 > 0 ? `${transcodedMinutes % 60}m` : ''}`.trim()
                                        : `${transcodedMinutes || 0}m`}
                                </p>
                                <p className="text-[9px] font-bold text-slate-500 dark:text-white/40 mt-1">Transcoded Time</p>
                            </div>
                        </div>

                        {/* Box 3 */}
                        <div className="bg-slate-50 dark:bg-white/[.02] border border-slate-100 dark:border-white/[.04] rounded-xl py-2.5 px-1 flex flex-col items-center justify-center text-center gap-2">
                            <div className="w-7 h-7 rounded-lg bg-slate-500/10 flex items-center justify-center shrink-0">
                                <HardDrive className="w-3.5 h-3.5 text-slate-400" />
                            </div>
                            <div>
                                <p className="text-[14px] font-black text-slate-900 dark:text-white leading-tight">{formatBytes(transcodedStorage)}</p>
                                <p className="text-[9px] font-bold text-slate-500 dark:text-white/40 mt-1">Total Storage<br/>Used</p>
                            </div>
                        </div>

                        {/* Box 4 */}
                        <div className="bg-slate-50 dark:bg-white/[.02] border border-slate-100 dark:border-white/[.04] rounded-xl py-2.5 px-1 flex flex-col items-center justify-center text-center gap-2">
                            <div className="w-7 h-7 rounded-lg bg-orange-500/10 flex items-center justify-center shrink-0">
                                <Layers className="w-3.5 h-3.5 text-orange-500" />
                            </div>
                            <div>
                                <p className="text-[14px] font-black text-slate-900 dark:text-white leading-tight">{transcodedQualities}</p>
                                <p className="text-[9px] font-bold text-slate-500 dark:text-white/40 mt-1">Qualities</p>
                            </div>
                        </div>
                    </div>

                    <div className="mt-3">
                        <p className="text-[9px] font-bold text-slate-500 dark:text-white/50 mb-1.5">Resolution Breakdown</p>
                        <div className="flex items-center justify-between px-1">
                            {Object.entries(transcodedResolutions).map(([res, count]) => (
                                <div key={res} className="flex flex-col items-center gap-1.5">
                                    <span className="text-[10px] font-bold text-slate-400 dark:text-white/40">{res}</span>
                                    <span className="text-[13px] font-black text-slate-900 dark:text-white leading-none">{count}</span>
                                    <div className="w-5 h-[3px] bg-blue-600 rounded-full mt-0.5"></div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>

                {/* STORAGE CARD */}
                <div className="bg-white dark:bg-[#13151C] border border-slate-200 dark:border-white/[.06] rounded-xl p-4 flex flex-col gap-3 shadow-sm dark:shadow-none min-w-0">
                    <div className="flex items-center justify-between gap-2">
                        <p className="text-[11px] font-black text-slate-900 dark:text-white">Storage</p>
                        <span className="text-[9px] font-bold px-2 py-0.5 rounded-md bg-[#FBBF24]/10 text-[#F59E0B] dark:text-[#FBBF24] whitespace-nowrap shrink-0">{Math.round(storageProgress)}% used</span>
                    </div>

                    <div className="flex items-center gap-6 mt-1 flex-1">
                        {/* Donut */}
                        <div className="shrink-0 relative w-[76px] h-[76px]">
                            <svg width="76" height="76" viewBox="0 0 76 76">
                                <circle cx="38" cy="38" r="32" fill="none" stroke="rgba(148,163,184,0.15)" strokeWidth="6" />
                                <circle
                                    cx="38" cy="38" r="32"
                                    fill="none"
                                    stroke="#2e3d8e"
                                    strokeWidth="6"
                                    strokeLinecap="round"
                                    strokeDasharray={`${2 * Math.PI * 32}`}
                                    strokeDashoffset={`${2 * Math.PI * 32 * (1 - storageProgress / 100)}`}
                                    transform="rotate(-90 38 38)"
                                />
                            </svg>
                            <div className="absolute inset-0 flex items-center justify-center">
                                <span className="text-[13px] font-black text-slate-900 dark:text-white">{Math.round(storageProgress)}%</span>
                            </div>
                        </div>

                        {/* Details */}
                        <div className="flex-1 flex flex-col justify-center gap-4">
                            <div>
                                <p className="text-[18px] font-black text-slate-900 dark:text-white leading-tight">{formatBytes(cappedStorageUsed)}</p>
                                <p className="text-[10px] font-bold text-slate-500 dark:text-white/40 mt-1">Used</p>
                            </div>
                            
                            <div className="flex gap-6">
                                <div className="flex flex-col">
                                    <p className="text-[12px] font-black text-slate-900 dark:text-white leading-tight">{formatBytes(transferUsageBytes)}</p>
                                    <p className="text-[9px] font-bold text-slate-500 dark:text-white/40 mt-1">Transfer Usage</p>
                                </div>
                                <div className="flex flex-col">
                                    <p className="text-[12px] font-black text-slate-900 dark:text-white leading-tight">{formatBytes(previewUsageBytes)}</p>
                                    <p className="text-[9px] font-bold text-slate-500 dark:text-white/40 mt-1">Preview Storage</p>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="mt-auto pt-4 border-t border-slate-100 dark:border-white/[.04]">
                        <div className="h-1 bg-slate-100 dark:bg-white/[.06] rounded-full overflow-hidden mb-2.5">
                            <div className="h-full bg-[var(--sbc-primary-600)] rounded-full" style={{ width: `${storageProgress}%` }} />
                        </div>
                        <div className="text-center">
                            <p className="text-[14px] font-black text-slate-900 dark:text-white leading-tight">{storageString}</p>
                            <p className="text-[9px] font-bold text-slate-500 dark:text-white/40 mt-1">Total Quota</p>
                        </div>
                    </div>
                </div>

            </div>

            {/* FORM */}
            <div className="bg-white dark:bg-white/[.02] border border-slate-200 dark:border-white/[.06] rounded-2xl overflow-hidden mt-4 shadow-sm dark:shadow-none">
                <div className="px-6 py-5 border-b border-slate-100 dark:border-white/5 bg-slate-50/50 dark:bg-white/[.01] flex items-center justify-between">
                    <div>
                        <p className="text-lg font-bold text-slate-900 dark:text-white/90">Account settings</p>
                        <p className="text-sm text-slate-500 dark:text-white/40 mt-1 font-medium">Update your profile, address and preferences</p>
                    </div>
                    {user.cloudflareId && (
                        <div className="text-right">
                            <p className="text-sm font-semibold text-slate-600 dark:text-white/60">
                                {user.cloudflareId}
                            </p>
                            <p className="text-xs text-slate-400 dark:text-white/30 mt-1 uppercase tracking-wider font-bold">Account ID</p>
                        </div>
                    )}
                </div>
                <div className="p-6 md:p-8 flex flex-col gap-8">

                    <div className="flex flex-col gap-4">
                        <p className="text-xs font-bold tracking-widest uppercase text-slate-400 dark:text-white/30 flex items-center gap-3 after:content-[''] after:flex-1 after:h-[1px] after:bg-slate-100 dark:after:bg-white/5">Personal</p>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                            <div className="flex flex-col gap-1.5">
                                <label className="text-[10px] font-bold tracking-wider uppercase text-slate-500 dark:text-white/40">First name</label>
                                <input name="firstName" value={formData.firstName} onChange={handleInputChange} className="bg-slate-50 dark:bg-[#0C0E13] border border-slate-200 dark:border-white/[.07] rounded-lg px-4 py-3 font-sans text-sm text-slate-900 dark:text-white/90 font-medium outline-none placeholder:text-slate-400 dark:placeholder:text-white/20 focus:border-[#2C50CC]/50 w-full transition-colors" />
                            </div>
                            <div className="flex flex-col gap-1.5">
                                <label className="text-[10px] font-bold tracking-wider uppercase text-slate-500 dark:text-white/40">Last name</label>
                                <input name="lastName" value={formData.lastName} onChange={handleInputChange} className="bg-slate-50 dark:bg-[#0C0E13] border border-slate-200 dark:border-white/[.07] rounded-lg px-4 py-3 font-sans text-sm text-slate-900 dark:text-white/90 font-medium outline-none placeholder:text-slate-400 dark:placeholder:text-white/20 focus:border-[#2C50CC]/50 w-full transition-colors" />
                            </div>
                            <div className="flex flex-col gap-1.5">
                                <label className="text-[10px] font-bold tracking-wider uppercase text-slate-500 dark:text-white/40">Phone</label>
                                <input placeholder="+1 000 000 0000" className="bg-slate-50 dark:bg-[#0C0E13] border border-slate-200 dark:border-white/[.07] rounded-lg px-4 py-3 font-sans text-sm text-slate-900 dark:text-white/90 font-medium outline-none placeholder:text-slate-400 dark:placeholder:text-white/20 focus:border-[#2C50CC]/50 w-full transition-colors" />
                            </div>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                            <div className="flex flex-col gap-1.5">
                                <label className="text-[10px] font-bold tracking-wider uppercase text-slate-500 dark:text-white/40">Email</label>
                                <div className="bg-slate-50 dark:bg-[#0C0E13] border border-slate-200 dark:border-white/[.04] rounded-lg px-4 py-3 text-sm text-slate-500 dark:text-white/30 font-medium flex items-center justify-between cursor-not-allowed">
                                    {displayEmail}
                                    <span className="text-[10px] font-bold tracking-wide text-emerald-600 dark:text-[#22C55E]/70 uppercase">Locked</span>
                                </div>
                            </div>
                            <div className="flex flex-col gap-1.5">
                                <label className="text-[10px] font-bold tracking-wider uppercase text-slate-500 dark:text-white/40">Company</label>
                                <input name="company" value={formData.company} onChange={handleInputChange} placeholder="Company name" className="bg-slate-50 dark:bg-[#0C0E13] border border-slate-200 dark:border-white/[.07] rounded-lg px-4 py-3 font-sans text-sm text-slate-900 dark:text-white/90 font-medium outline-none placeholder:text-slate-400 dark:placeholder:text-white/20 focus:border-[#2C50CC]/50 w-full transition-colors" />
                            </div>
                        </div>
                    </div>

                    <div className="flex flex-col gap-4">
                        <p className="text-xs font-bold tracking-widest uppercase text-slate-400 dark:text-white/30 flex items-center gap-3 after:content-[''] after:flex-1 after:h-[1px] after:bg-slate-100 dark:after:bg-white/5">Address</p>
                        <div className="flex flex-col gap-1.5">
                            <label className="text-[10px] font-bold tracking-wider uppercase text-slate-500 dark:text-white/40">Street address</label>
                            <input name="streetAddress" value={formData.streetAddress} onChange={handleInputChange} placeholder="123 Street Name" className="bg-slate-50 dark:bg-[#0C0E13] border border-slate-200 dark:border-white/[.07] rounded-lg px-4 py-3 font-sans text-sm text-slate-900 dark:text-white/90 font-medium outline-none placeholder:text-slate-400 dark:placeholder:text-white/20 focus:border-[#2C50CC]/50 w-full transition-colors" />
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                            <div className="flex flex-col gap-1.5">
                                <label className="text-[10px] font-bold tracking-wider uppercase text-slate-500 dark:text-white/40">City</label>
                                <input name="City" value={formData.City} onChange={handleInputChange} placeholder="Enter city" className="bg-slate-50 dark:bg-[#0C0E13] border border-slate-200 dark:border-white/[.07] rounded-lg px-4 py-3 font-sans text-sm text-slate-900 dark:text-white/90 font-medium outline-none placeholder:text-slate-400 dark:placeholder:text-white/20 focus:border-[#2C50CC]/50 w-full transition-colors" />
                            </div>
                            <div className="flex flex-col gap-1.5">
                                <label className="text-[10px] font-bold tracking-wider uppercase text-slate-500 dark:text-white/40">Postal code</label>
                                <input name="PostalCode" value={formData.PostalCode} onChange={handleInputChange} placeholder="00000" className="bg-slate-50 dark:bg-[#0C0E13] border border-slate-200 dark:border-white/[.07] rounded-lg px-4 py-3 font-sans text-sm text-slate-900 dark:text-white/90 font-medium outline-none placeholder:text-slate-400 dark:placeholder:text-white/20 focus:border-[#2C50CC]/50 w-full transition-colors" />
                            </div>
                            <div className="flex flex-col gap-1.5">
                                <label className="text-[10px] font-bold tracking-wider uppercase text-slate-500 dark:text-white/40">Country</label>
                                <select name="Country" value={formData.Country} onChange={handleInputChange} className="bg-slate-50 dark:bg-[#0C0E13] border border-slate-200 dark:border-white/[.07] rounded-lg px-4 py-3 font-sans text-sm text-slate-700 dark:text-white/60 font-medium outline-none w-full appearance-none focus:border-[#2C50CC]/50 transition-colors">
                                    <option value="">Select country</option>
                                    <option value="US">United States</option>
                                    <option value="UK">United Kingdom</option>
                                    <option value="CA">Canada</option>
                                    <option value="PK">Pakistan</option>
                                    <option value="AE">UAE</option>
                                    <option value="DE">Germany</option>
                                    <option value="FR">France</option>
                                </select>
                            </div>
                        </div>
                    </div>

                    <div className="flex flex-col gap-4">
                        <p className="text-xs font-bold tracking-widest uppercase text-slate-400 dark:text-white/30 flex items-center gap-3 after:content-[''] after:flex-1 after:h-[1px] after:bg-slate-100 dark:after:bg-white/5">Billing</p>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                            <div className="flex flex-col gap-1.5">
                                <label className="text-[10px] font-bold tracking-wider uppercase text-slate-500 dark:text-white/40">VAT number</label>
                                <input name="VATNo" value={formData.VATNo} onChange={handleInputChange} placeholder="VAT number" className="bg-slate-50 dark:bg-[#0C0E13] border border-slate-200 dark:border-white/[.07] rounded-lg px-4 py-3 font-sans text-sm text-slate-900 dark:text-white/90 font-medium outline-none placeholder:text-slate-400 dark:placeholder:text-white/20 focus:border-[#2C50CC]/50 w-full transition-colors" />
                            </div>
                            <div className="flex flex-col gap-1.5">
                                <label className="text-[10px] font-bold tracking-wider uppercase text-slate-500 dark:text-white/40">Billing email</label>
                                <input placeholder="billing@company.com" className="bg-slate-50 dark:bg-[#0C0E13] border border-slate-200 dark:border-white/[.07] rounded-lg px-4 py-3 font-sans text-sm text-slate-900 dark:text-white/90 font-medium outline-none placeholder:text-slate-400 dark:placeholder:text-white/20 focus:border-[#2C50CC]/50 w-full transition-colors" />
                            </div>
                        </div>
                    </div>

                    <div className="flex flex-col gap-4">
                        <p className="text-xs font-bold tracking-widest uppercase text-slate-400 dark:text-white/30 flex items-center gap-3 after:content-[''] after:flex-1 after:h-[1px] after:bg-slate-100 dark:after:bg-white/5">Appearance</p>
                        <div className="flex gap-2.5">
                            {['light', 'dark', 'system'].map(t => (
                                <button
                                    key={t}
                                    onClick={() => setTheme(t)}
                                    className={`px-5 py-2.5 rounded-lg text-xs font-bold border border-slate-200 dark:border-white/[.06] bg-transparent capitalize transition-colors ${theme === t ? 'bg-[#2C50CC]/10 dark:bg-[#2C50CC]/15 border-[#2C50CC]/30 text-[#2C50CC] dark:text-[#7C9EFF]' : 'text-slate-500 dark:text-white/40 hover:text-slate-700 dark:hover:text-white/60 hover:border-slate-300 dark:hover:border-white/[.12] cursor-pointer'}`}
                                >
                                    {t}
                                </button>
                            ))}
                        </div>
                    </div>



                    <div className="flex flex-col gap-4" id="gdrive-section">
                        <p className="text-xs font-bold tracking-widest uppercase text-slate-400 dark:text-white/30 flex items-center gap-3 after:content-[''] after:flex-1 after:h-[1px] after:bg-slate-100 dark:after:bg-white/5">Connected Accounts</p>
                        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between p-4 border border-slate-200 dark:border-white/[.07] rounded-xl bg-slate-50 dark:bg-[#0C0E13] gap-4 sm:gap-0">
                            <div className="flex items-start sm:items-center gap-3 min-w-0 w-full sm:w-auto">
                                <div className="w-12 h-12 rounded-full bg-black flex items-center justify-center shrink-0 shadow-sm overflow-hidden">
                                    <img src={googleDrivePng} alt="Google Drive" className="w-8 h-8 object-contain" />
                                </div>
                                <div className="min-w-0 flex-1">
                                    <p className="text-[14px] font-bold text-slate-900 dark:text-white/90 flex items-center flex-wrap gap-2">
                                        Google Drive
                                        {gDriveStatusData?.connected && (
                                            <span className="px-2 py-0.5 rounded text-[10px] uppercase font-bold tracking-wider bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-400">Connected</span>
                                        )}
                                    </p>
                                    {gDriveStatusData?.connected && gDriveStatusData?.email ? (
                                        <p className="text-xs text-slate-500 dark:text-white/40 mt-1 font-medium break-words">
                                            {gDriveStatusData.email} <span className="hidden sm:inline">{gDriveStatusData.displayName ? `(Connected to: ${gDriveStatusData.displayName})` : (user?.username ? `(Connected to: ${user.username})` : (user?.name ? `(Connected to: ${user.name})` : ''))}</span>
                                        </p>
                                    ) : (
                                        <p className="text-xs text-slate-500 dark:text-white/40 mt-1 font-medium break-words">Bypass 30GB limits by connecting your own account</p>
                                    )}
                                </div>
                            </div>
                            <div className="shrink-0 w-full sm:w-auto flex justify-end">
                                {gDriveStatusData?.connected ? (
                                    <button 
                                        disabled={isDisconnectingGDrive}
                                        onClick={handleDisconnectGoogleDrive}
                                        className="px-4 py-2 rounded-lg text-xs font-bold border border-red-200 text-red-600 hover:bg-red-50 dark:border-red-900 dark:text-red-400 dark:hover:bg-red-900/20 transition-colors disabled:opacity-50"
                                    >
                                        Disconnect
                                    </button>
                                ) : (
                                    <button 
                                        disabled={isGDriveUrlLoading}
                                        onClick={handleConnectGoogleDrive}
                                        className="px-4 py-2 rounded-lg text-xs font-bold border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-white dark:hover:bg-zinc-700 transition-colors shadow-sm disabled:opacity-50"
                                    >
                                        {isGDriveUrlLoading ? "Connecting..." : "Connect"}
                                    </button>
                                )}
                            </div>
                        </div>
                    </div>

                </div>

                <div className="px-6 py-4 border-t border-slate-100 dark:border-white/5 bg-slate-50/50 dark:bg-white/[.01] flex items-center justify-between">
                    <span className="text-xs text-slate-500 dark:text-white/30 font-medium">Last updated today</span>
                    <button
                        disabled={isUpdatingInfo}
                        onClick={handleSaveChanges}
                        className="px-6 py-3 bg-[#2C50CC] text-white border-none rounded-lg font-sans text-sm font-bold cursor-pointer hover:bg-[var(--sbc-primary-700)] transition-colors disabled:opacity-50 shadow-sm"
                    >
                        {isUpdatingInfo ? "Saving..." : "Save changes"}
                    </button>
                </div>
            </div>

            <AnimatePresence>
                {toast && (
                    <Toast
                        message={toast.message}
                        type={toast.type}
                        onClose={() => setToast(null)}
                    />
                )}
            </AnimatePresence>

        </div>
    );
};

export default SettingsTab;