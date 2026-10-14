import React, { useState, useEffect } from 'react';
// eslint-disable-next-line no-unused-vars
import { motion, AnimatePresence } from 'framer-motion';
import { 
    Bell, 
    CheckCircle2, 
    AlertTriangle,
    Download,
    Video,
    XCircle,
    UserPlus,
    Link as LinkIcon,
    ArrowDownCircle,
    Activity,
    Save,
    Loader2
} from 'lucide-react';
import { 
    useUpdateNotificationPrefrenceMutation, 
    useGetNotificationPrefrenceQuery 
} from '../api/Notification';

const Toggle = ({ checked, onChange, disabled }) => (
    <button
        onClick={() => !disabled && onChange(!checked)}
        disabled={disabled}
        className={`relative inline-flex items-center w-11 h-6 rounded-full transition-all duration-300 focus:outline-none ${
            disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'
        } ${
            checked ? 'bg-[var(--sbc-primary-600)] dark:bg-[var(--sbc-primary-600)]' : 'bg-gray-200 dark:bg-zinc-700'
        }`}
    >
        <motion.span
            layout
            transition={{ type: 'spring', stiffness: 500, damping: 30 }}
            className="absolute w-4.5 h-4.5 bg-white rounded-full shadow-md"
            style={{ left: checked ? '24px' : '3px' }}
        />
    </button>
);

const NotificationItem = ({ title, description, icon: Icon, checked, onChange, disabled }) => (
    <div className="group relative flex items-center justify-between gap-4 p-5 rounded-2xl border border-gray-100 dark:border-zinc-800 bg-white dark:bg-zinc-900/40 hover:border-indigo-100 dark:hover:border-zinc-700 transition-all duration-300 shadow-sm hover:shadow-md">
        <div className="flex items-start gap-4">
            <div className="w-10 h-10 rounded-xl bg-gray-50 dark:bg-zinc-800/50 flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform">
                {Icon && <Icon className="w-5 h-5 text-[#2e3d8e] dark:text-blue-400" />}
            </div>
            <div className="flex-1 min-w-0">
                <h4 className="text-[14px] font-bold text-gray-900 dark:text-zinc-100 leading-tight truncate">
                    {title}
                </h4>
                <p className="text-[12px] text-gray-500 dark:text-zinc-400 mt-1 line-clamp-2">
                    {description}
                </p>
            </div>
        </div>
        <div className="shrink-0">
            <Toggle checked={checked} onChange={onChange} disabled={disabled} />
        </div>
    </div>
);

const SectionHeader = ({ title }) => (
    <div className="flex items-center gap-3 mb-5 mt-2">
        <h3 className="text-[12px] font-black text-gray-400 dark:text-zinc-500 uppercase tracking-[0.1em]">
            {title}
        </h3>
        <div className="h-[1px] flex-1 bg-gray-100 dark:bg-zinc-800" />
    </div>
);

const NotificationSettings = () => {
    const { data: prefData, isLoading: isFetching } = useGetNotificationPrefrenceQuery();
    const [updatePref, { isLoading: isUpdating }] = useUpdateNotificationPrefrenceMutation();

    const [settings, setSettings] = useState({
        videoStreamReady: true,
        downloadActivity: true,
        fileReceived: true,
        recipientTransfer: true,
        recipientDownload: true,
        transferDestroyed: true,
        transferDownloaded: true,
        shareableLink: true,
        uploadCanceled: true,
        uploadConfirmed: true
    });

    const [saveStatus, setSaveStatus] = useState(null);

    useEffect(() => {
        if (prefData?.notifications) {
            // eslint-disable-next-line react-hooks/set-state-in-effect
            setSettings(prefData.notifications);
        }
    }, [prefData]);

    const handleToggle = (key) => {
        setSettings(prev => ({ ...prev, [key]: !prev[key] }));
    };

    const handleSave = async () => {
        try {
            setSaveStatus(null);
            await updatePref(settings).unwrap();
            setSaveStatus('success');
            setTimeout(() => setSaveStatus(null), 3000);
        } catch (err) {
            console.error("Failed to update preferences:", err);
            setSaveStatus('error');
            setTimeout(() => setSaveStatus(null), 3000);
        }
    };

    if (isFetching) {
        return (
            <div className="w-full flex flex-col items-center justify-center py-20 gap-4">
                <Loader2 className="w-10 h-10 text-[#2e3d8e] dark:text-blue-500 animate-spin" />
                <p className="text-gray-500 dark:text-zinc-400 font-bold">Loading your preferences...</p>
            </div>
        );
    }

    return (
        <div className="w-full max-w-5xl mx-auto flex flex-col gap-10 pb-10">
            
            {/* Header */}
            <div className="flex flex-col gap-1">
                <h1 className="text-[28px] font-black text-[#1e2a6a] dark:text-white tracking-tight flex items-center gap-3">
                    <Bell className="w-7 h-7 text-[#2e3d8e] dark:text-blue-400" />
                    Notification Settings
                </h1>
                <p className="text-[14px] text-gray-500 dark:text-zinc-400 font-medium">
                    Customize how you want to be notified about platform activities.
                </p>
            </div>

            {/* Sender Section */}
            <div className="flex flex-col">
                <SectionHeader title="Sender Notifications" />
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <NotificationItem 
                        title="Upload Confirmation"
                        description="Notification when your files are successfully uploaded."
                        icon={CheckCircle2}
                        checked={settings.uploadConfirmed}
                        onChange={() => handleToggle('uploadConfirmed')}
                    />
                    <NotificationItem 
                        title="Transfer Downloaded"
                        description="Get notified when someone downloads your shared files."
                        icon={Download}
                        checked={settings.transferDownloaded}
                        onChange={() => handleToggle('transferDownloaded')}
                    />
                    <NotificationItem 
                        title="Shareable Link Ready"
                        description="Notification when your shareable link is generated."
                        icon={LinkIcon}
                        checked={settings.shareableLink}
                        onChange={() => handleToggle('shareableLink')}
                    />
                    <NotificationItem 
                        title="Transfer Expired"
                        description="Notification when your transfer is no longer available."
                        icon={AlertTriangle}
                        checked={settings.transferDestroyed}
                        onChange={() => handleToggle('transferDestroyed')}
                    />
                    <NotificationItem 
                        title="Video Stream Ready"
                        description="Alert when your video is transcoded and ready for streaming."
                        icon={Video}
                        checked={settings.videoStreamReady}
                        onChange={() => handleToggle('videoStreamReady')}
                    />
                    <NotificationItem 
                        title="Upload Failed"
                        description="Alert if your upload process fails or is canceled."
                        icon={XCircle}
                        checked={settings.uploadCanceled}
                        onChange={() => handleToggle('uploadCanceled')}
                    />
                </div>
            </div>

            {/* Recipient Section */}
            <div className="flex flex-col">
                <SectionHeader title="Recipient Notifications" />
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <NotificationItem 
                        title="New File Received"
                        description="Notification when a new file or video is shared with you."
                        icon={UserPlus}
                        checked={settings.fileReceived}
                        onChange={() => handleToggle('fileReceived')}
                    />
                    <NotificationItem 
                        title="Transfer Received"
                        description="General alert for incoming transfers."
                        icon={ArrowDownCircle}
                        checked={settings.recipientTransfer}
                        onChange={() => handleToggle('recipientTransfer')}
                    />
                    <NotificationItem 
                        title="Download Alert"
                        description="Notification when you complete a download."
                        icon={Download}
                        checked={settings.recipientDownload}
                        onChange={() => handleToggle('recipientDownload')}
                    />
                    <NotificationItem 
                        title="Download Activity"
                        description="Summary of your download and interaction history."
                        icon={Activity}
                        checked={settings.downloadActivity}
                        onChange={() => handleToggle('downloadActivity')}
                    />
                </div>
            </div>

            {/* Save Action */}
            <div className="flex flex-col items-end gap-2 pt-4 border-t border-gray-100 dark:border-zinc-800">
                <AnimatePresence>
                    {saveStatus === 'success' && (
                        <motion.span 
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0 }}
                            className="text-[13px] font-bold text-emerald-600 dark:text-emerald-400 mr-2"
                        >
                            Preferences saved successfully! ✨
                        </motion.span>
                    )}
                    {saveStatus === 'error' && (
                        <motion.span 
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0 }}
                            className="text-[13px] font-bold text-red-500 mr-2"
                        >
                            Oops! Failed to save preferences.
                        </motion.span>
                    )}
                </AnimatePresence>
                <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={handleSave}
                    disabled={isUpdating}
                    className="flex items-center gap-2 px-10 py-3.5 bg-[var(--sbc-primary-600)] dark:bg-[var(--sbc-primary-600)] hover:bg-[var(--sbc-primary-700)] dark:hover:bg-[var(--sbc-primary-700)] text-white text-[14px] font-black rounded-2xl shadow-xl shadow-[#2e3d8e]/10 transition-all uppercase tracking-wider disabled:opacity-50 disabled:cursor-not-allowed"
                >
                    {isUpdating ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                        <Save className="w-4 h-4" />
                    )}
                    {isUpdating ? 'Saving...' : 'Save Preferences'}
                </motion.button>
            </div>
        </div>
    );
};

export default NotificationSettings;
