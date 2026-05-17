import { useState, useEffect } from 'react';
import {
    User,
    DownloadCloud,
    HardDrive,
    ShieldCheck,
    Trash2,
    Camera,
    ChevronRight,
    Zap,
    Save,
    Sun,
    Moon,
    Monitor,
    Mail
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useSelector, useDispatch } from 'react-redux';
import { selectCurrentUser, updateCurrentUser } from '../../../store/authSlice';
import { useTheme } from '../../../shared/context/ThemeContext';
import {
    useSettingsApiQuery,
    useWhoamiQuery,
    useUpdateUserInfoMutation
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
    const { data: settingsData, isLoading: settingsLoading } = useSettingsApiQuery();
    const { data: whoamiData, refetch: refetchWhoami } = useWhoamiQuery();
    const [updateUserInfo, { isLoading: isUpdatingInfo }] = useUpdateUserInfoMutation();
    const { uploadProfileImage, isUploading: isImageUploading, error: imageError, setError: setImageError } = useProfileImage();

    const [toast, setToast] = useState(null);
    const showToast = (message, type = 'error') => {
        setToast({ message, type });
    };

    const user = whoamiData?.user || {};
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
            showToast("Profile updated successfully", "success");
        } catch (err) {
            showToast(err?.data?.msg || "Failed to update profile", "error");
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
    const storageUsed = settings.storageUsed || 0;
    const totalTransfers = settings.totalTransfers || 0;
    const totalDestroyedTransfers = settings.totalDestroyedTransfers || 0;

    const storageString = settings.storage || (tier === 'premium' ? '30 GB' : '7 GB');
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
    const storageProgress = Math.min((storageUsed / Math.max(storageLimitBytes, 1)) * 100, 100);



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
        <div className="max-w-5xl mx-auto w-full flex flex-col gap-6 pb-8">

            {/* Page Header */}
            <div className="flex flex-col gap-1 mb-2">
                <h1 className="text-[24px] font-black text-[#1e2a6a] dark:text-blue-400 tracking-tight">Settings</h1>
                <p className="text-[13px] text-gray-400 dark:text-zinc-500 font-medium">Update your account profile and preferences</p>
            </div>

            {/* Stats Row */}
            <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.1 }}
                className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-6"
            >
                <StatCard icon={Zap} label="Plan" value={tier.charAt(0).toUpperCase() + tier.slice(1)} sub="Upgrade available" color="#3b82f6" />
                <StatCard icon={Trash2} label="Destroyed" value={totalDestroyedTransfers.toString()} sub="Auto-deleted files" color="#ef4444" />
                <StatCard icon={DownloadCloud} label="Transfers" value={totalTransfers.toString()} sub="Total transfers" color="#8b5cf6" />
                <StatCard icon={HardDrive} label="Storage" value={formatBytes(storageUsed)} sub={`of ${storageString} used`} color="#f59e0b" progress={storageProgress} />
            </motion.div>


            {/* Profile Image Bar */}
            <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.15 }}
                className="bg-white dark:bg-zinc-900 rounded-[24px] border border-gray-100 dark:border-zinc-800 shadow-sm p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-6"
            >
                <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5 w-full md:w-auto">
                    <div className="relative group shrink-0">
                        <div 
                            className="w-24 h-24 rounded-full bg-gray-50 dark:bg-zinc-800 border-4 border-white dark:border-zinc-900 shadow-xl flex items-center justify-center overflow-hidden transition-transform duration-500 group-hover:scale-[1.02]"
                            style={{ 
                                backgroundColor: !displayProfileImage ? (() => {
                                    const colors = ['#4285F4', '#34A853', '#FBBC05', '#EA4335', '#7B1FA2', '#C2185B', '#0097A7', '#F4511E'];
                                    const hash = (displayName || 'U').split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
                                    return colors[hash % colors.length];
                                })() : 'transparent'
                            }}
                        >
                            {displayProfileImage && !avatarLoadFailed ? (
                                <img 
                                    src={displayProfileImage} 
                                    alt={displayName} 
                                    className="w-full h-full object-cover"
                                    onError={() => setAvatarLoadFailed(true)}
                                />
                            ) : (
                                <span className="text-[32px] font-black text-white uppercase tracking-tighter">
                                    {displayName?.charAt(0) || 'U'}
                                </span>
                            )}
                            
                            {isImageUploading && (
                                <div className="absolute inset-0 bg-black/40 flex items-center justify-center backdrop-blur-[2px]">
                                    <div className="w-8 h-8 border-[3px] border-white border-t-transparent rounded-full animate-spin" />
                                </div>
                            )}
                        </div>
                        <label className="absolute bottom-0 right-0 w-8 h-8 bg-white dark:bg-zinc-800 rounded-full shadow-lg border border-gray-100 dark:border-zinc-700 flex items-center justify-center cursor-pointer hover:scale-110 transition-all active:scale-95 hover:bg-[#2e3d8e] dark:hover:bg-[#2e3d8e] hover:text-white group/cam text-gray-500 dark:text-zinc-400">
                            <Camera className="w-4 h-4 transition-transform group-hover/cam:rotate-12" />
                            <input type="file" className="hidden" accept="image/*" onChange={handleFileChange} disabled={isImageUploading} />
                        </label>
                    </div>
                    <div className="flex flex-col">
                        <div className="flex items-center gap-3 mb-1">
                            <h2 className="text-[24px] font-black text-gray-900 dark:text-white leading-none tracking-tight">{displayName}</h2>
                            {tier === 'premium' && (
                                <div className="px-2.5 py-1 bg-gradient-to-r from-[#2e3d8e] to-[#1f295e] rounded-lg shadow-sm">
                                    <span className="text-[10px] font-black text-white uppercase tracking-widest leading-none block">Pro</span>
                                </div>
                            )}
                        </div>
                        <div className="flex items-center gap-3 mt-1">
                            <div className="flex items-center gap-1.5 text-gray-500 dark:text-zinc-400">
                                <Mail className="w-4 h-4" />
                                <span className="text-[14px] font-medium">{displayEmail}</span>
                            </div>
                        </div>
                        <div className="flex items-center gap-2 mt-3">
                            <div className="w-2 h-2 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]" />
                            <span className="text-[13px] font-bold text-emerald-600 dark:text-emerald-400">Account Active</span>
                        </div>
                    </div>
                </div>

                <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5 w-full md:w-auto border-t md:border-t-0 border-gray-100 dark:border-zinc-800 pt-5 md:pt-0">
                    <div className="flex flex-col items-start md:items-end gap-1">
                        <span className="text-[11px] font-black text-gray-400 uppercase tracking-widest">Member Since</span>
                        <span className="text-[14px] font-bold text-gray-800 dark:text-zinc-200">
                            {new Date(user.createdAt || Date.now()).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
                        </span>
                    </div>
                    <div className="hidden sm:block w-px h-10 bg-gray-100 dark:bg-zinc-800"></div>
                    <button 
                        onClick={() => document.querySelector('input[type="file"]')?.click()}
                        disabled={isImageUploading}
                        className="w-full sm:w-auto px-6 py-3 bg-[#2e3d8e] hover:bg-[#1f295e] dark:bg-white dark:hover:bg-gray-100 text-white dark:text-zinc-900 text-[14px] font-bold rounded-xl transition-all flex items-center justify-center gap-2 shadow-lg shadow-[#2e3d8e]/20 dark:shadow-white/10 active:scale-95 disabled:opacity-50"
                    >
                        <Camera className="w-4 h-4" />
                        <span>{isImageUploading ? "Uploading..." : "Change Photo"}</span>
                    </button>
                </div>
            </motion.div>


            {/* Profile Content */}
            <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.25 }}
            >
            <div className="bg-white dark:bg-zinc-900 rounded-[24px] border border-gray-100 dark:border-zinc-800 shadow-sm p-6 md:p-8 flex flex-col gap-10">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <Field
                        label="First name"
                        name="firstName"
                        value={formData.firstName}
                        onChange={handleInputChange}
                        placeholder="Enter first name"
                    />
                    <Field
                        label="Last name"
                        name="lastName"
                        value={formData.lastName}
                        onChange={handleInputChange}
                        placeholder="Enter last name"
                    />
                    <Field
                        label="Email address"
                        value={user.email || ''}
                        readOnly
                        hint="Locked field"
                    />
                    <Field
                        label="Company"
                        name="company"
                        value={formData.company}
                        onChange={handleInputChange}
                        placeholder="Company name"
                    />
                    <Field
                        label="VAT number"
                        name="VATNo"
                        value={formData.VATNo}
                        onChange={handleInputChange}
                        placeholder="VAT number"
                    />
                    <Field
                        label="Street address"
                        name="streetAddress"
                        value={formData.streetAddress}
                        onChange={handleInputChange}
                        placeholder="123 Street Name"
                    />
                    <Field
                        label="Postal code"
                        name="PostalCode"
                        value={formData.PostalCode}
                        onChange={handleInputChange}
                        placeholder="00000"
                    />
                    <Field
                        label="City"
                        name="City"
                        value={formData.City}
                        onChange={handleInputChange}
                        placeholder="Enter city"
                    />
                    <Field
                        label="Country"
                        name="Country"
                        value={formData.Country}
                        onChange={handleInputChange}
                        options={[
                            { value: 'US', label: 'United States' },
                            { value: 'UK', label: 'United Kingdom' },
                            { value: 'CA', label: 'Canada' },
                            { value: 'PK', label: 'Pakistan' },
                            { value: 'AE', label: 'UAE' },
                            { value: 'DE', label: 'Germany' },
                            { value: 'FR', label: 'France' },
                        ]}
                        placeholder="Select country"
                    />
                </div>

                <div className="pt-2 border-t border-gray-50 dark:border-zinc-800/50">
                    <div className="flex flex-col gap-3">
                        <label className="text-[13px] font-bold text-gray-700 dark:text-zinc-300 ml-1">Appearance</label>
                        <div className="flex gap-2 p-1.5 bg-gray-50 dark:bg-zinc-800/50 rounded-2xl w-fit">
                            {[
                                { id: 'light', icon: Sun, label: 'Light' },
                                { id: 'dark', icon: Moon, label: 'Dark' },
                                { id: 'system', icon: Monitor, label: 'System' }
                            ].map((t) => (
                                <button
                                    key={t.id}
                                    onClick={() => setTheme(t.id)}
                                    className={`flex items-center gap-2 px-5 py-2.5 rounded-xl transition-all ${theme === t.id ? 'bg-white dark:bg-zinc-700 text-[#2e3d8e] dark:text-blue-400 shadow-sm border border-gray-200/50 dark:border-zinc-600/50' : 'text-gray-500 dark:text-zinc-400 hover:text-gray-800 dark:hover:text-zinc-200'}`}
                                >
                                    <t.icon className="w-4 h-4" />
                                    <span className="text-[12px] font-bold">{t.label}</span>
                                </button>
                            ))}
                        </div>
                    </div>
                </div>

                <div className="flex items-center justify-end pt-4 border-t border-gray-50 dark:border-zinc-800/50">
                    <motion.button
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        disabled={isUpdatingInfo}
                        onClick={handleSaveChanges}
                        className="px-10 py-3.5 bg-[#2e3d8e] hover:bg-[#1f295e] dark:bg-[#2e3d8e] dark:hover:bg-[#1f295e] text-white text-[14px] font-bold rounded-2xl shadow-xl shadow-[#2e3d8e]/20 dark:shadow-blue-900/20 transition-all disabled:opacity-50"
                    >
                        {isUpdatingInfo ? "Saving..." : "Save changes"}
                    </motion.button>
                </div>
            </div>
        </motion.div>



            {toast && (
                <Toast
                    message={toast.message}
                    type={toast.type}
                    onClose={() => setToast(null)}
                />
            )}

        </div>
    );
};

export default SettingsTab;