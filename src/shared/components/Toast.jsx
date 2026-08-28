/* eslint-disable */
import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';

const Toast = ({ message, type = 'error', onClose, duration = 4000 }) => {
    useEffect(() => {
        if (duration) {
            const timer = setTimeout(onClose, duration);
            return () => clearTimeout(timer);
        }
    }, [duration, onClose]);

    const icons = {
        error: <AlertCircle className="w-5 h-5 text-red-500" />,
        success: <CheckCircle2 className="w-5 h-5 text-green-500" />,
        info: <Info className="w-5 h-5 text-blue-500" />,
    };

    const colors = {
        error: 'bg-red-50 border-red-100 dark:bg-red-950/30 dark:border-red-900/50',
        success: 'bg-green-50 border-green-100 dark:bg-green-950/30 dark:border-green-900/50',
        info: 'bg-blue-50 border-blue-100 dark:bg-blue-950/30 dark:border-blue-900/50',
    };

    const textColors = {
        error: 'text-red-800 dark:text-red-200',
        success: 'text-green-800 dark:text-green-200',
        info: 'text-blue-800 dark:text-blue-200',
    };

    if (typeof window === 'undefined') return null;

    return createPortal(
        <motion.div
            initial={{ opacity: 0, y: 50, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95, transition: { duration: 0.2 } }}
            className={`fixed bottom-6 left-1/2 -translate-x-1/2 z-[9999] flex items-center gap-3 px-4 py-3 rounded-2xl border shadow-lg backdrop-blur-md min-w-[300px] max-w-[90vw] ${colors[type]}`}
        >
            <div className="shrink-0">{icons[type]}</div>
            <p className={`flex-1 text-[13px] font-bold leading-tight ${textColors[type]}`}>
                {message}
            </p>
            <button
                onClick={onClose}
                className="shrink-0 p-1 hover:bg-black/5 dark:hover:bg-white/5 rounded-lg transition-colors"
                aria-label="Close"
            >
                <X className={`w-4 h-4 ${textColors[type]} opacity-50 hover:opacity-100`} />
            </button>
        </motion.div>,
        document.body
    );
};

export default Toast;
