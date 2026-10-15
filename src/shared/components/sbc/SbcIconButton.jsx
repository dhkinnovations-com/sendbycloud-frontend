/* eslint-disable */
import React from 'react';
import { SbcIconGlyph, getDefaultIconButtonSize } from './sbcIconGlyphs.jsx';

/**
 * docs/styles §7.5 — square icon buttons (copy / download / share) + circular dismiss.
 */
const SbcIconButton = ({
    name,
    size,
    dismiss = false,
    plain = false,
    className = '',
    ariaLabel,
    type = 'button',
    ...rest
}) => {
    const isDismiss = dismiss || name === 'close';
    const resolvedSize = size || (isDismiss ? null : getDefaultIconButtonSize(name));
    const plainSizeClass = resolvedSize ? `btn-icon-plain-${resolvedSize}` : 'btn-icon-plain-sm';
    const filledSizeClass = resolvedSize ? `btn-icon-${resolvedSize}` : 'btn-icon-md';

    const classes = [
        isDismiss ? 'btn-icon btn-icon-dismiss' : plain
            ? ['btn-icon-plain', plainSizeClass]
            : ['btn-icon', filledSizeClass],
        className,
    ].flat().filter(Boolean).join(' ');

    const label = ariaLabel || {
        copy: 'Copy link',
        download: 'Download',
        share: 'Share',
        close: 'Close',
    }[name] || 'Action';

    return (
        <button type={type} className={classes} aria-label={label} {...rest}>
            <SbcIconGlyph name={isDismiss ? 'close' : name} />
        </button>
    );
};

export default SbcIconButton;
