/* eslint-disable */
import React from 'react';

const VARIANT_CLASS = {
    primary: 'btn-primary',
    outline: 'btn-outline',
    ghost: 'btn-ghost-btn',
};

const SIZE_CLASS = {
    sm: 'btn-sm',
    md: 'btn-md',
    lg: 'btn-lg',
};

const SbcButton = ({
    variant = 'primary',
    size = 'md',
    fullWidth = false,
    loading = false,
    success = false,
    className = '',
    as: Component = 'button',
    type = 'button',
    children,
    ...rest
}) => {
    const classes = [
        'btn',
        VARIANT_CLASS[variant] || VARIANT_CLASS.primary,
        SIZE_CLASS[size] || SIZE_CLASS.md,
        fullWidth ? 'btn-full' : '',
        loading ? 'is-loading' : '',
        success ? 'is-success' : '',
        className,
    ].filter(Boolean).join(' ');

    const componentProps = {
        className: classes,
        ...rest,
    };

    if (Component === 'button') {
        componentProps.type = type;
    }

    return <Component {...componentProps}>{children}</Component>;
};

export default SbcButton;
