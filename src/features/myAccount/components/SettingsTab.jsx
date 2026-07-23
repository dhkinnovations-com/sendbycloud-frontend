import { useState, useEffect } from 'react';
import {
    User,
    DownloadCloud,
    HardDrive,
    ShieldCheck,
    Trash2,
    Camera,
    Zap,
    Sun,
    Moon,
    Monitor,
    Mail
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
import { formatBytes } from '../../../shared/utils/formatBytes';
import Toast from '../../../shared/components/Toast';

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
    const { theme, setTheme } = useTheme();
    const { data: settingsData, isLoading: settingsLoading, refetch: refetchSettings } = useSettingsApiQuery(undefined, {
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
    const { uploadProfileImage, isUploading: isImageUploading, error: imageError, setError: setImageError } = useProfileImage();

    const [toast, setToast] = useState(null);
    const showToast = (message, type = 'error') => {
        setToast({ message, type });
    };

    // Google Drive Auth
    const { data: gDriveStatusData, refetch: refetchGDriveStatus } = useGetGoogleDriveStatusQuery();
    const [getGDriveUrl, { isLoading: isGDriveUrlLoading }] = useLazyGetGoogleDriveUrlQuery();
    const [disconnectGDrive, { isLoading: isDisconnectingGDrive }] = useDisconnectGoogleDriveMutation();

    useEffect(() => {
        // Handle OAuth callback redirects
        const urlParams = new URLSearchParams(window.location.search);
        const gdriveConnected = urlParams.get('gdrive_connected');
        const gdriveError = urlParams.get('gdrive_error');

        if (gdriveConnected === 'true') {
            showToast('Google Drive connected successfully!', 'success');
            // Remove params from URL without refreshing
            const newUrl = window.location.protocol + "//" + window.location.host + window.location.pathname + "?tab=settings";
            window.history.pushState({path:newUrl},'',newUrl);
        } else if (gdriveError) {
            showToast(`Failed to connect Google Drive: ${gdriveError}`, 'error');
            const newUrl = window.location.protocol + "//" + window.location.host + window.location.pathname + "?tab=settings";
            window.history.pushState({path:newUrl},'',newUrl);
        }
    }, []);

    const handleConnectGoogleDrive = async () => {
        try {
            const res = await getGDriveUrl().unwrap();
            if (res?.url) {
                window.location.href = res.url;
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

    const user = whoamiData?.user || {};
    const [dontAskDownload, setDontAskDownload] = useState(() => localStorage.getItem('sbc_dont_ask_download') !== 'false');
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

    const displayName = nameFromStorage || currentUser?.name || 'User';
    const displayEmail = currentUser?.email || emailFromStorage || 'Not Available';

    const profileImageFromUser =
        currentUser?.profileImage ||
        currentUser?.photoURL ||
        currentUser?.picture ||
        currentUser?.avatar ||
        currentUser?.imageUrl ||
        currentUser?.image ||
        '';
    const profileImageFromStorage =
        typeof window !== 'undefined' ? String(localStorage.getItem('profileImage') || '').trim() : '';
    const displayProfileImage = String(profileImageFromUser || profileImageFromStorage || '').trim();

    const [avatarLoadFailed, setAvatarLoadFailed] = useState(false);
    useEffect(() => {
        setAvatarLoadFailed(false);
    }, [displayProfileImage]);

    const settings = settingsData?.settings || {};
    const tier = settings.tier || 'free';
    const storageUsed = Math.max(storageData?.storage || settings.storageUsed || 0, 0);
    const totalTransfers = settings.totalTransfers || 0;
    const activeTransfers = settings.activeTransfers || 0;
    const totalDestroyedTransfers = settings.totalDestroyedTransfers || 0;
    const totalVideos = settings.totalVideos || 0;
    const transcodedMinutes = settings.transcodedMinutes || 0;
    const transcodedQualities = settings.transcodedQualities || 0;
    const transcodedResolutions = settings.transcodedResolutions || {
        "4K": 0,
        "2K": 0,
        "1080p": 0,
        "720p": 0,
        "480p": 0,
        "360p": 0
    };

    const storageString = storageData?.userStorage || settings.storage || (tier === 'premium' ? '30 GB' : '7 GB');
    let storageLimitBytes = 7 * 1024 ** 3;
    if (storageString) {
        const num = parseFloat(storageString) || (tier === 'premium' ? 30 : 7);
        if (storageString.toLowerCase().includes('gb')) {
            storageLimitBytes = num * 1024 ** 3;
        } else if (storageString.toLowerCase().includes('mb')) {
            storageLimitBytes = num * 1024 ** 2;
        } else if (storageString.toLowerCase().includes('tb')) {
            storageLimitBytes = num * 1024 ** 4;
        } else {
            storageLimitBytes = num * 1024 ** 3;
        }
    }
    const cappedStorageUsed = Math.min(storageUsed, storageLimitBytes);
    const storageProgress = Math.min((cappedStorageUsed / Math.max(storageLimitBytes, 1)) * 100, 100);

    const chartArray = uploadChartData?.uploadChart || [0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
    const chartTrend = uploadChartData?.trend || '+0 this week';
    const maxChartValue = Math.max(...chartArray, 1);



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
            if (profileUrl && typeof window !== 'undefined') {
                window.localStorage.setItem('profileImage', profileUrl);
            }
            if (profileUrl) {
                dispatch(updateCurrentUser({
                    profileImage: profileUrl,
                    profilePicture: profileUrl,
                }));
            }
            showToast('Profile picture updated successfully!', 'success');
        } catch (err) {
            showToast(err.message || 'Failed to update profile picture', 'error');
        } finally {
            e.target.value = ''; // Reset input
        }
    };


    if (settingsLoading) {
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
            <div className="flex items-center justify-between pb-6 border-b border-slate-200 dark:border-white/[.06]">
                <div className="flex items-center gap-4">
                    <div className="relative group shrink-0">
                        <label className="cursor-pointer block relative">
                            <div className="w-16 h-16 rounded-full bg-gradient-to-br from-[#2C50CC] to-[#4F70FF] flex items-center justify-center text-xl font-bold text-white overflow-hidden group-hover:ring-4 ring-[#2C50CC]/50 transition-all">
                                {displayProfileImage && !avatarLoadFailed ? (
                                    <img
                                        src={displayProfileImage}
                                        alt={displayName}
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
                    <div>
                        <p className="text-xl font-bold text-slate-900 dark:text-white leading-tight tracking-tight">{displayName}</p>
                        <p className="text-sm text-slate-500 dark:text-white/40 mt-1 font-medium">{displayEmail}</p>
                    </div>
                    {/* <div className="flex items-center gap-1.5 text-xs font-bold text-[#22C55E] bg-[#22C55E]/10 border border-[#22C55E]/10 rounded-lg px-2.5 py-1 ml-2">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#22C55E]"></span>
                        Active
                    </div> */}
                </div>
                <div className="flex items-center gap-6 text-right">
                    <div>
                        <p className="text-sm font-semibold text-slate-600 dark:text-white/60">
                            {new Date(user.createdAt || Date.now()).toLocaleDateString('en-US', { day: 'numeric', month: 'long', year: 'numeric' })}
                        </p>
                        <p className="text-xs text-slate-400 dark:text-white/30 mt-1 uppercase tracking-wider font-bold">Member since</p>
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
                <div className="bg-white dark:bg-white/[.025] border border-slate-200 dark:border-white/[.06] rounded-xl p-5 flex flex-col gap-4 shadow-sm dark:shadow-none min-w-0">
                    <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-bold tracking-wider uppercase text-slate-500 dark:text-white/40 truncate">Transfers</p>
                        <span className="text-[10px] sm:text-xs font-bold px-2 py-1 rounded-md bg-[#2e3d8e]/10 dark:bg-[#2e3d8e]/20 text-[#2e3d8e] dark:text-[#7C9EFF] whitespace-nowrap shrink-0">{chartTrend}</span>
                    </div>
                    <div className="flex items-end justify-between gap-4 mt-2">
                        <div className="flex gap-6 sm:gap-8">
                            <div>
                                <p className="text-4xl font-black text-slate-900 dark:text-white tracking-tight leading-none">{totalTransfers}</p>
                                <p className="text-[11px] font-bold text-slate-500 dark:text-white/40 mt-2 uppercase tracking-wider truncate">All Transfers</p>
                            </div>
                            <div className="border-l border-slate-200 dark:border-white/10 pl-6 sm:pl-8">
                                <p className="text-4xl font-black text-slate-900 dark:text-white tracking-tight leading-none">{activeTransfers}</p>
                                <p className="text-[11px] font-bold text-slate-500 dark:text-white/40 mt-2 uppercase tracking-wider truncate">Active Transfers</p>
                            </div>
                        </div>
                        <div className="flex items-end gap-1.5 h-[50px] shrink-0">
                            {chartArray.map((val, idx) => {
                                const isToday = idx === chartArray.length - 1;
                                const isMax = val > 0 && val === maxChartValue;
                                const heightPercent = Math.max((val / maxChartValue) * 100, 10);
                                return (
                                    <div 
                                        key={idx} 
                                        className={`w-2.5 rounded-t-sm ${isToday || isMax ? 'bg-[#2e3d8e]' : 'bg-[#2e3d8e]/20'}`} 
                                        style={{ height: `${heightPercent}%` }}
                                        title={`${val} transfers`}
                                    ></div>
                                );
                            })}
                        </div>
                    </div>
                    <div className="mt-2">
                        <svg width="100%" height="24" viewBox="0 0 200 24" preserveAspectRatio="none">
                            <polyline points="0,20 20,14 40,18 60,8 80,12 100,6 120,10 140,4 160,8 180,2 200,6"
                                fill="none" stroke="rgba(46,61,142,.4)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                            <circle cx="200" cy="6" r="3" fill="#2e3d8e"/>
                        </svg>
                    </div>
                </div>

                <div className="bg-white dark:bg-white/[.025] border border-slate-200 dark:border-white/[.06] rounded-xl p-5 flex flex-col gap-4 shadow-sm dark:shadow-none min-w-0">
                    <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-bold tracking-wider uppercase text-slate-500 dark:text-white/40 truncate">Videos</p>
                        <span className="text-[10px] sm:text-xs font-bold px-2 py-1 rounded-md bg-[#22C55E]/10 text-[#16A34A] dark:text-[#22C55E] whitespace-nowrap shrink-0">Transcoded</span>
                    </div>
                    <div className="grid grid-cols-2 gap-4 mt-2 flex-1">
                        <div className="flex flex-col justify-center gap-3.5">
                            <div className="flex items-center justify-between gap-2">
                                <span className="text-xs text-slate-500 dark:text-white/40 font-medium truncate">Total Videos</span>
                                <span className="text-sm sm:text-base font-black text-slate-900 dark:text-white shrink-0">{totalVideos}</span>
                            </div>
                            <div className="h-px bg-slate-100 dark:bg-white/5 w-full shrink-0" />
                            <div className="flex items-center justify-between gap-2">
                                <span className="text-xs text-slate-500 dark:text-white/40 font-medium truncate">Transcoded Minutes</span>
                                <span className="text-sm sm:text-base font-black text-slate-900 dark:text-white shrink-0">{transcodedMinutes} mins</span>
                            </div>
                            <div className="h-px bg-slate-100 dark:bg-white/5 w-full shrink-0" />
                            <div className="flex items-center justify-between gap-2">
                                <span className="text-xs text-slate-500 dark:text-white/40 font-medium truncate">Transcoded Qualities</span>
                                <span className="text-sm sm:text-base font-black text-slate-900 dark:text-white shrink-0">{transcodedQualities}</span>
                            </div>
                        </div>
                        
                        <div className="border-l border-slate-200 dark:border-white/10 pl-4 flex flex-col justify-center">
                            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-white/40 mb-2">Resolution Breakdown</p>
                            <div className="grid grid-cols-3 gap-1.5">
                                {Object.entries(transcodedResolutions).map(([res, count]) => (
                                    <div key={res} className="bg-slate-50 dark:bg-white/[0.02] border border-slate-200/60 dark:border-white/[0.04] rounded-lg py-1.5 px-1 flex flex-col items-center justify-center min-w-0">
                                        <span className="text-[9px] font-bold text-slate-500 dark:text-white/40 truncate w-full text-center">{res}</span>
                                        <span className="text-xs sm:text-sm font-black text-slate-900 dark:text-white mt-0.5">{count}</span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>

                <div className="bg-white dark:bg-white/[.025] border border-slate-200 dark:border-white/[.06] rounded-xl p-5 flex flex-col gap-4 shadow-sm dark:shadow-none min-w-0">
                    <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-bold tracking-wider uppercase text-slate-500 dark:text-white/40 truncate">Storage</p>
                        <span className="text-[10px] sm:text-xs font-bold px-2 py-1 rounded-md bg-[#FBBF24]/10 text-[#F59E0B] dark:text-[#FBBF24] whitespace-nowrap shrink-0">{Math.round(storageProgress)}% used</span>
                    </div>
                    <div className="flex items-center gap-4 mt-2">
                        <div 
                            className="w-[60px] h-[60px] rounded-full flex items-center justify-center shrink-0 shadow-inner"
                            style={{ background: `conic-gradient(#2e3d8e 0deg ${storageProgress * 3.6}deg, rgba(148,163,184,.2) ${storageProgress * 3.6}deg)` }}
                        >
                            <div className="w-[46px] h-[46px] rounded-full bg-white dark:bg-[#0F1117] flex items-center justify-center">
                                <span className="text-[10px] font-black text-slate-900 dark:text-white">{Math.round(storageProgress)}%</span>
                            </div>
                        </div>
                        <div className="flex-1 flex flex-col justify-center min-w-0">
                            <div className="flex items-center justify-between mb-1.5 gap-2">
                                <span className="text-xs text-slate-500 dark:text-white/40 font-medium truncate">Used</span>
                                <span className="text-[11px] sm:text-xs font-bold text-slate-700 dark:text-white/60 shrink-0 whitespace-nowrap">{formatBytes(cappedStorageUsed)}</span>
                            </div>
                            <div className="h-1.5 bg-slate-100 dark:bg-white/5 rounded-full overflow-hidden mb-1.5 shrink-0">
                                <div className="h-full bg-[#2e3d8e] rounded-full" style={{ width: `${storageProgress}%` }}></div>
                            </div>
                            <div className="flex items-center justify-between gap-2">
                                <span className="text-xs text-slate-500 dark:text-white/40 font-medium truncate">Quota</span>
                                <span className="text-[11px] sm:text-xs font-bold text-slate-700 dark:text-white/60 shrink-0 whitespace-nowrap">{storageString}</span>
                            </div>
                        </div>
                    </div>
                </div>

                <div className="bg-white dark:bg-white/[.025] border border-slate-200 dark:border-white/[.06] rounded-xl p-5 flex flex-col gap-4 shadow-sm dark:shadow-none min-w-0">
                    <div className="flex items-center justify-between">
                        <p className="text-xs font-bold tracking-wider uppercase text-slate-500 dark:text-white/40">Plan</p>
                        <span className="text-xs font-bold px-2 py-1 rounded-md bg-[#22C55E]/10 text-[#16A34A] dark:text-[#22C55E]">Active</span>
                    </div>
                    <div className="mt-2">
                        <p className="text-2xl font-black text-slate-900 dark:text-white leading-none capitalize">{tier}</p>
                        <p className="text-xs text-slate-500 dark:text-white/40 mt-2 font-medium">Upgrade for more quota & transfers</p>
                    </div>
                    {/* <button className="text-sm font-bold text-[#2C50CC] dark:text-[#7C9EFF] cursor-pointer text-left mt-auto hover:text-[#1E3BA8] dark:hover:text-[#4F70FF] transition-colors inline-block w-fit">
                            Upgrade →
                        </button> */}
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



                    <div className="flex flex-col gap-4">
                        <p className="text-xs font-bold tracking-widest uppercase text-slate-400 dark:text-white/30 flex items-center gap-3 after:content-[''] after:flex-1 after:h-[1px] after:bg-slate-100 dark:after:bg-white/5">Connected Accounts</p>
                        <div className="flex items-center justify-between p-4 border border-slate-200 dark:border-white/[.07] rounded-xl bg-slate-50 dark:bg-[#0C0E13]">
                            <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-full bg-white flex items-center justify-center shrink-0 shadow-sm">
                                    <svg viewBox="0 0 48 48" className="w-6 h-6">
                                        <path fill="#FFC107" d="M17 5.865l-7.369 12.763L23.99 33.15l7.359-12.748z" />
                                        <path fill="#1976D2" d="M38.358 18.628H23.633L10.32 41.68h14.735z" />
                                        <path fill="#4CAF50" d="M38.358 18.628L23.633 18.628 30.993 5.865 45.717 31.393z" />
                                    </svg>
                                </div>
                                <div>
                                    <p className="text-[14px] font-bold text-slate-900 dark:text-white/90 flex items-center gap-2">
                                        Google Drive
                                        {gDriveStatusData?.connected && (
                                            <span className="px-2 py-0.5 rounded text-[10px] uppercase font-bold tracking-wider bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-400">Connected</span>
                                        )}
                                    </p>
                                    <p className="text-xs text-slate-500 dark:text-white/40 mt-1 font-medium">Bypass 30GB limits by connecting your own account</p>
                                </div>
                            </div>
                            <div>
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
                        className="px-6 py-3 bg-[#2C50CC] text-white border-none rounded-lg font-sans text-sm font-bold cursor-pointer hover:bg-[#1E3BA8] transition-colors disabled:opacity-50 shadow-sm"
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