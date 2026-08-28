import React from 'react';

export const RestrictedDownload = ({ className = "w-4 h-4" }) => (
    <svg 
        xmlns="http://www.w3.org/2000/svg" 
        viewBox="0 0 24 24" 
        className={className}
        fill="none" 
        stroke="currentColor" 
        strokeLinecap="round" 
        strokeLinejoin="round"
    >
        {/* Tray */}
        <path d="M3 16v3a2 2 0 0 0 2 2h8" strokeWidth="3.5" />
        
        {/* Arrow */}
        <line x1="12" y1="2" x2="12" y2="15" strokeWidth="3.5" />
        <polyline points="6 9 12 15 18 9" strokeWidth="3.5" />

        {/* Restricted Sign (Red) */}
        <circle cx="18" cy="18" r="5" stroke="#ef4444" strokeWidth="2.5" fill="currentColor" className="fill-white dark:fill-zinc-800" />
        <line x1="15.5" y1="15.5" x2="20.5" y2="20.5" stroke="#ef4444" strokeWidth="2.5" />
    </svg>
);
