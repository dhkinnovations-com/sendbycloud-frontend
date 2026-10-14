/* eslint-disable */
import React, { useCallback, useEffect, useId, useRef, useState } from 'react';
import { SbcIconGlyph } from './sbcIconGlyphs.jsx';

const CheckIcon = () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <polyline points="20 6 9 17 4 12" />
    </svg>
);

const SbcCopyField = ({
    value,
    className = '',
    fullWidth = false,
    copyDuration = 2000,
    inputAriaLabel = 'Share link',
}) => {
    const [copied, setCopied] = useState(false);
    const inputId = useId();
    const resetTimerRef = useRef(null);

    useEffect(() => () => {
        if (resetTimerRef.current) clearTimeout(resetTimerRef.current);
    }, []);

    const handleCopy = useCallback(async () => {
        if (!value) return;

        try {
            await navigator.clipboard.writeText(value);
        } catch {
            return;
        }

        setCopied(true);
        if (resetTimerRef.current) clearTimeout(resetTimerRef.current);
        resetTimerRef.current = setTimeout(() => setCopied(false), copyDuration);
    }, [value, copyDuration]);

    const fieldClass = ['copy-field', copied ? 'is-copied' : '', className].filter(Boolean).join(' ');
    const buttonClass = copied ? 'btn btn-primary btn-sm is-success' : 'btn btn-outline btn-sm';

    return (
        <div className={fieldClass} style={fullWidth ? { maxWidth: 'none' } : undefined}>
            <input
                id={inputId}
                type="text"
                readOnly
                value={value}
                aria-label={inputAriaLabel}
                onFocus={(e) => e.target.select()}
            />
            <button type="button" className={buttonClass} onClick={handleCopy}>
                {copied ? (
                    <>
                        <CheckIcon />
                        Copied
                    </>
                ) : (
                    <>
                        <SbcIconGlyph name="copy" />
                        Copy
                    </>
                )}
            </button>
        </div>
    );
};

export default SbcCopyField;
