/**
 * Account storage quota helpers for the upload card (bytes throughout).
 */

export function sumSelectedUploadBytes(uploadedItems) {
    let total = 0;
    for (const item of uploadedItems || []) {
        if (item?._isFolder) {
            for (const f of item.files || []) {
                total += f?.size || 0;
            }
        } else {
            total += item?.size || 0;
        }
    }
    return total;
}

export function resolveAccountStorageFromApi(storageData, fallbackLimitBytes = null) {
    const limitBytes =
        storageData?.limitBytes != null
            ? storageData.limitBytes
            : fallbackLimitBytes;

    const usedBytes = Math.max(
        0,
        Number(storageData?.usedBytes ?? storageData?.storage) || 0
    );
    const reservedBytes = Math.max(0, Number(storageData?.reservedBytes) || 0);

    let remainingBytes = null;
    if (storageData?.remainingBytes != null) {
        remainingBytes = Math.max(0, Number(storageData.remainingBytes) || 0);
    } else if (limitBytes != null) {
        remainingBytes = Math.max(0, limitBytes - usedBytes - reservedBytes);
    }

    return {
        limitBytes,
        usedBytes,
        reservedBytes,
        remainingBytes,
    };
}

export function isSelectionOverQuota(selectedBytes, remainingBytes) {
    if (remainingBytes == null) return false;
    return selectedBytes > remainingBytes;
}

/**
 * Build reserve-upload manifest for local multipart and optional remote entries.
 */
export function buildTransferReservationManifest(localFiles = [], remoteFiles = []) {
    const manifest = [];
    for (const f of localFiles) {
        if (f?._isEmptyFolder) {
            manifest.push({ name: f.name, _isEmptyFolder: true });
            continue;
        }
        manifest.push({
            name: f.webkitRelativePath || f.name,
            size: f.size ?? 0,
        });
    }
    for (const f of remoteFiles) {
        manifest.push({
            name: f.name,
            size: f.size ?? 0,
            isRemote: true,
        });
    }
    return manifest;
}

export function sumReservationManifestBytes(manifest = []) {
    let total = 0;
    for (const entry of manifest) {
        if (entry?._isEmptyFolder || entry?.isEmptyFolder) continue;
        total += Math.max(0, Number(entry?.size) || 0);
    }
    return total;
}

export function formatUploadStorageError(err, { formatBytes: formatFn } = {}) {
    const code = err?.data?.code;
    const msg = err?.data?.msg || err?.data?.message;
    if (code === 'STORAGE_QUOTA_EXCEEDED' && formatFn) {
        const remaining = err?.data?.remainingBytes;
        const requested = err?.data?.requestedBytes;
        if (remaining != null && requested != null) {
            return `Not enough storage. You need ${formatFn(requested)} but only ${formatFn(remaining)} is available. Delete files or upgrade your plan.`;
        }
    }
    if (msg) return String(msg);
    return 'Could not reserve storage for this transfer. Please try again.';
}

export function canSendTransfer({
    hasFiles,
    isGuest,
    isStorageReady,
    isStorageError,
    selectedBytes,
    remainingBytes,
    guestLimitBytes,
    guestExpiryBlocked,
}) {
    if (!hasFiles || guestExpiryBlocked) return false;
    if (isGuest) {
        return selectedBytes <= guestLimitBytes;
    }
    if (!isStorageReady || isStorageError) return false;
    if (remainingBytes == null) return false;
    return selectedBytes <= remainingBytes;
}