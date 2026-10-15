/* eslint-disable */
import React from 'react';
import { getInitialsFromLabel } from '../../utils/getInitials';

const SIZE_CLASS = {
    sm: 'avatar avatar-sm',
    md: 'avatar',
    lg: 'avatar avatar-lg',
};

const SbcAvatar = ({
    initials,
    name,
    email,
    label,
    size = 'md',
    className = '',
    title,
}) => {
    const derivedLabel = label ?? name ?? email ?? '';
    const text = (initials ?? getInitialsFromLabel(derivedLabel)).slice(0, 2).toUpperCase();
    const classes = [SIZE_CLASS[size] || SIZE_CLASS.md, className].filter(Boolean).join(' ');

    return (
        <div className={classes} title={title ?? (derivedLabel || undefined)} aria-hidden={!title}>
            {text}
        </div>
    );
};

export default SbcAvatar;
