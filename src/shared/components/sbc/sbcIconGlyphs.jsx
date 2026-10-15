/* eslint-disable */
import React from 'react';

/** SVG paths from docs/styles §7.5 (Icon button). */
export const SBC_ICON_GLYPHS = {
    copy: {
        width: 15,
        height: 15,
        strokeWidth: 2,
        children: (
            <>
                <rect x="9" y="9" width="13" height="13" rx="2" />
                <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
            </>
        ),
    },
    download: {
        width: 18,
        height: 18,
        strokeWidth: 2,
        children: (
            <>
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                <polyline points="7 10 12 15 17 10" />
                <line x1="12" y1="15" x2="12" y2="3" />
            </>
        ),
    },
    share: {
        width: 20,
        height: 20,
        strokeWidth: 2,
        children: (
            <>
                <circle cx="18" cy="5" r="3" />
                <circle cx="6" cy="12" r="3" />
                <circle cx="18" cy="19" r="3" />
                <line x1="8.59" y1="13.51" x2="15.42" y2="17.49" />
                <line x1="15.41" y1="6.51" x2="8.59" y2="10.49" />
            </>
        ),
    },
    close: {
        width: 14,
        height: 14,
        strokeWidth: 2.5,
        children: (
            <>
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
            </>
        ),
    },
};

const DEFAULT_SIZE_BY_GLYPH = {
    copy: 'sm',
    download: 'md',
    share: 'lg',
};

export function SbcIconGlyph({ name, className }) {
    const glyph = SBC_ICON_GLYPHS[name];
    if (!glyph) return null;

    return (
        <svg
            width={glyph.width}
            height={glyph.height}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={glyph.strokeWidth}
            strokeLinecap="round"
            strokeLinejoin="round"
            className={className}
            aria-hidden
        >
            {glyph.children}
        </svg>
    );
}

export function getDefaultIconButtonSize(name) {
    return DEFAULT_SIZE_BY_GLYPH[name] || 'md';
}
