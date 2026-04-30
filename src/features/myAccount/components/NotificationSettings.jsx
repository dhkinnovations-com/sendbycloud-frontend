import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { 
    Bell, 
    Info, 
    Clock, 
    CheckCircle2, 
    AlertTriangle,
    Download,
    Video,
    XCircle,
    UserPlus,
    Mail
} from 'lucide-react';

const Toggle = ({ checked, onChange }) => (
    <button
        onClick={() => onChange(!checked)}
        className={`relative inline-flex items-center w-11 h-6 rounded-full transition-all duration-300 focus:outline-none ${
            checked ? 'bg-[#2b3a8c] dark:bg-blue-600' : 'bg-gray-200 dark:bg-zinc-700'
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

const NotificationItem = ({ title, description, icon: Icon, checked, onChange }) => (
    <div className="group relative flex items-center justify-between gap-4 p-5 rounded-2xl border border-gray-100 dark:border-zinc-800 bg-white dark:bg-zinc-900/40 hover:border-indigo-100 dark:hover:border-zinc-700 transition-all duration-300 shadow-sm hover:shadow-md">
        <div className="flex items-start gap-4">
            <div className="w-10 h-10 rounded-xl bg-gray-50 dark:bg-zinc-800/50 flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform">
                <Icon className="w-5 h-5 text-[#2b3a8c] dark:text-blue-400" />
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
            <Toggle checked={checked} onChange={onChange} />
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
    const [settings, setSettings] = useState({
        transferSent: true,
        transferExpiring: true,
        receivedExpired: true,
        transferDownloaded: true,
        fileReceived: true,
        videoReady: true,
        uploadCanceled: true
    });

    const handleToggle = (key) => {
        setSettings(prev => ({ ...prev, [key]: !prev[key] }));
    };

    return (
        <div className="w-full max-w-5xl mx-auto flex flex-col gap-10 pb-10">
            
            {/* Minimal Header */}
            <div className="flex flex-col gap-1">
                <h1 className="text-[28px] font-black text-[#1e2a6a] dark:text-white tracking-tight flex items-center gap-3">
                    <Bell className="w-7 h-7 text-[#2b3a8c] dark:text-blue-400" />
                    Notification Settings
                </h1>
                <p className="text-[14px] text-gray-500 dark:text-zinc-400 font-medium">
                    Customize how you want to be notified about platform activities.
                </p>
            </div>

            {/* Transfers Section */}
            <div className="flex flex-col">
                <SectionHeader title="About Your Transfers" />
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <NotificationItem 
                        title="Your transfer has been sent"
                        description="Notification when your files are successfully uploaded and sent."
                        icon={CheckCircle2}
                        checked={settings.transferSent}
                        onChange={() => handleToggle('transferSent')}
                    />
                    <NotificationItem 
                        title="Someone shared files with you"
                        description="Get notified when a new file or video is shared with your account."
                        icon={UserPlus}
                        checked={settings.fileReceived}
                        onChange={() => handleToggle('fileReceived')}
                    />
                    <NotificationItem 
                        title="A transfer you sent is about to expire"
                        description="Reminder email when one of your active transfers is near expiry."
                        icon={Clock}
                        checked={settings.transferExpiring}
                        onChange={() => handleToggle('transferExpiring')}
                    />
                    <NotificationItem 
                        title="A transfer you received has expired"
                        description="Notification when a received transfer is no longer available."
                        icon={AlertTriangle}
                        checked={settings.receivedExpired}
                        onChange={() => handleToggle('receivedExpired')}
                    />
                </div>
            </div>

            {/* Processing Section */}
            <div className="flex flex-col">
                <SectionHeader title="Processing & System" />
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <NotificationItem 
                        title="Video processing ready"
                        description="Alert when your video is transcoded and ready for high-quality streaming."
                        icon={Video}
                        checked={settings.videoReady}
                        onChange={() => handleToggle('videoReady')}
                    />
                    <NotificationItem 
                        title="Upload failed or canceled"
                        description="Alert if your upload process fails or is manually canceled."
                        icon={XCircle}
                        checked={settings.uploadCanceled}
                        onChange={() => handleToggle('uploadCanceled')}
                    />
                </div>
            </div>

            {/* Downloads Section */}
            <div className="flex flex-col">
                <SectionHeader title="Download Activity" />
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <NotificationItem 
                        title="A transfer you sent has been downloaded"
                        description="Notification when someone views or downloads your shared files."
                        icon={Download}
                        checked={settings.transferDownloaded}
                        onChange={() => handleToggle('transferDownloaded')}
                    />
                </div>
            </div>

            {/* Save Action */}
            <div className="flex justify-end pt-4 border-t border-gray-100 dark:border-zinc-800">
                <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    className="flex items-center gap-2 px-10 py-3.5 bg-[#2b3a8c] dark:bg-blue-600 hover:bg-[#1e2a6a] dark:hover:bg-blue-700 text-white text-[14px] font-black rounded-2xl shadow-xl shadow-[#2b3a8c]/10 transition-all uppercase tracking-wider"
                >
                    Save Preferences
                </motion.button>
            </div>
        </div>
    );
};

export default NotificationSettings;
