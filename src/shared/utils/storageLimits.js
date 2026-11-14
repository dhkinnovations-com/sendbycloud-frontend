const BYTES_PER_GB = 1024 * 1024 * 1024;

export const GUEST_TRANSFER_LIMIT_GB = 7;
export const GUEST_TRANSFER_LIMIT_BYTES = GUEST_TRANSFER_LIMIT_GB * BYTES_PER_GB;

export const DEFAULT_REGISTERED_STORAGE_GB = 30;
export const DEFAULT_REGISTERED_STORAGE_BYTES = DEFAULT_REGISTERED_STORAGE_GB * BYTES_PER_GB;

export function parseStorageLabelToBytes(str, fallbackGb = 30) {
    if (!str) return fallbackGb * BYTES_PER_GB;
    const raw = String(str).trim();
    if (!raw || /unlimited/i.test(raw)) return null;

    const num = parseFloat(raw);
    if (!Number.isFinite(num) || num <= 0) return fallbackGb * BYTES_PER_GB;

    if (raw.toUpperCase().includes("TB")) return num * BYTES_PER_GB * 1024;
    if (raw.toUpperCase().includes("MB")) return num * 1024 * 1024;
    if (raw.toUpperCase().includes("KB")) return num * 1024;
    if (raw.toUpperCase().includes("GB") || /^\d+(\.\d+)?$/.test(raw)) {
        return num * BYTES_PER_GB;
    }
    return fallbackGb * BYTES_PER_GB;
}

export function getGuestTransferLimitBytes(globalGuestLabel) {
    return parseStorageLabelToBytes(globalGuestLabel || `${GUEST_TRANSFER_LIMIT_GB}GB`, GUEST_TRANSFER_LIMIT_GB);
}