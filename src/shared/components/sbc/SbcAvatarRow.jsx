/* eslint-disable */
import React from 'react';
import SbcAvatar from './SbcAvatar.jsx';

const SbcAvatarRow = ({
    name,
    subtitle,
    email,
    initials,
    size = 'md',
    className = '',
}) => {
    const rowClass = ['avatar-row', className].filter(Boolean).join(' ');

    return (
        <div className={rowClass}>
            <SbcAvatar name={name} email={email} initials={initials} size={size} title={name} />
            <div className="who min-w-0 text-left">
                <div className="name truncate">{name}</div>
                {subtitle ? <div className="sub truncate">{subtitle}</div> : null}
            </div>
        </div>
    );
};

export default SbcAvatarRow;
