/* eslint-disable */
import React, { useState, useEffect } from 'react';

const ScreenshotProtection = ({ children, isEnabled = false }) => {
    const [isBlurred, setIsBlurred] = useState(false);
    const [hasBeenFocused, setHasBeenFocused] = useState(false);

    useEffect(() => {
        if (!isEnabled) return;

        // Check if document has focus initially
        if (document.hasFocus()) {
            setHasBeenFocused(true);
        }

        const handleBlur = () => {
            // Only trigger blur protection if the page has been focused/interacted with first
            if (hasBeenFocused) {
                setIsBlurred(true);
            }
        };

        const handleFocus = () => {
            setHasBeenFocused(true);
            setIsBlurred(false);
        };

        window.addEventListener('blur', handleBlur);
        window.addEventListener('focus', handleFocus);

        // Prevent Right Click
        const handleContextMenu = (e) => {
            e.preventDefault();
        };
        document.addEventListener('contextmenu', handleContextMenu);

        // Block Key Shortcuts (Print, DevTools, Screenshot keys)
        const handleKeyDown = (e) => {
            if ((e.metaKey || e.ctrlKey) && e.key === 'p') {
                e.preventDefault();
                setIsBlurred(true);
                alert('Printing is disabled for this view-only content.');
                return;
            }

            if (
                e.key === 'F12' ||
                ((e.metaKey || e.ctrlKey) && e.shiftKey && e.key === 'I') ||
                ((e.metaKey || e.ctrlKey) && e.altKey && e.key === 'i') ||
                ((e.metaKey || e.ctrlKey) && e.shiftKey && e.key === 'C') ||
                ((e.metaKey || e.ctrlKey) && e.altKey && e.key === 'c') ||
                ((e.metaKey || e.ctrlKey) && e.key === 'u')
            ) {
                e.preventDefault();
                return;
            }

            if (e.key === 'PrintScreen' || e.key === 'Snapshot') {
                e.preventDefault();
                setIsBlurred(true);
            }
        };
        window.addEventListener('keydown', handleKeyDown);

        // Inject Print Block CSS
        const style = document.createElement('style');
        style.type = 'text/css';
        style.innerHTML = `@media print { body { display: none !important; } }`;
        document.head.appendChild(style);

        return () => {
            window.removeEventListener('blur', handleBlur);
            window.removeEventListener('focus', handleFocus);
            document.removeEventListener('contextmenu', handleContextMenu);
            window.removeEventListener('keydown', handleKeyDown);
            if (document.head.contains(style)) {
                document.head.removeChild(style);
            }
        };
    }, [isEnabled, hasBeenFocused]);

    if (!isEnabled) {
        return <>{children}</>;
    }

    return (
        <div className="relative w-full h-full select-none" style={{ WebkitUserSelect: 'none', MozUserSelect: 'none', msUserSelect: 'none', userSelect: 'none' }}>
            {/* Main Content */}
            <div className={`w-full h-full transition-all duration-200 ${isBlurred ? 'blur-2xl pointer-events-none filter select-none' : ''}`}>
                {children}
            </div>

            {/* Blurred / Hidden Overlay */}
            {isBlurred && (
                <div className="absolute inset-0 bg-black/95 z-[99999] flex flex-col items-center justify-center text-center p-6 transition-opacity duration-200">
                    <div className="max-w-md space-y-3">
                        <div className="w-14 h-14 bg-red-500/10 border border-red-500/20 rounded-full flex items-center justify-center mx-auto mb-2 text-red-500">
                            <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2.5">
                                <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 10.5V6.75a4.5 4.5 0 10-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 002.25-2.25v-6.75a2.25 2.25 0 00-2.25-2.25H6.75a2.25 2.25 0 00-2.25 2.25v6.75a2.25 2.25 0 002.25 2.25z" />
                            </svg>
                        </div>
                        <h3 className="text-lg font-bold text-white">Protected Content</h3>
                        <p className="text-sm text-gray-400">
                            This content is view-only and protected. Screen capturing and background recording are strictly restricted.
                        </p>
                    </div>
                </div>
            )}
        </div>
    );
};

export default ScreenshotProtection;
