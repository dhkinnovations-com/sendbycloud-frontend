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