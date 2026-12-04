/**
 * SEC-25 B1: In-tab guest transfer grant storage (not Redux persist / URLs).
 */
const KEY_PREFIX = 'sbc_guest_xfer_v1_';

function storageKey(transferId) {
  return `${KEY_PREFIX}${transferId}`;
}

export function saveGuestTransferSession({ transferId, grant, email }) {
  if (!transferId || !grant) return;
  try {
    sessionStorage.setItem(
      storageKey(transferId),
      JSON.stringify({
        transferId,
        grant,
        email: email || '',
        savedAt: Date.now(),
      }),
    );
  } catch {
    /* quota / private mode */
  }
}

export function readGuestTransferSession(transferId) {
  if (!transferId) return null;
  try {
    const raw = sessionStorage.getItem(storageKey(transferId));
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed?.transferId !== transferId || !parsed?.grant) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function clearGuestTransferSession(transferId) {
  if (!transferId) return;
  try {
    sessionStorage.removeItem(storageKey(transferId));
  } catch {
    /* ignore */
  }
}