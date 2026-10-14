export function getInitialsFromLabel(label = '') {
    const trimmed = String(label).trim();
    if (!trimmed) return '?';

    if (trimmed.includes('@')) {
        const local = trimmed.split('@')[0];
        const parts = local.split(/[._-]+/).filter(Boolean);
        if (parts.length >= 2) {
            return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
        }
        return local.slice(0, 2).toUpperCase();
    }

    const words = trimmed.split(/\s+/).filter(Boolean);
    if (words.length >= 2) {
        return `${words[0][0]}${words[1][0]}`.toUpperCase();
    }
    return words[0].slice(0, 2).toUpperCase();
}

export function displayNameFromSender(senderName, senderEmail) {
    if (senderName && String(senderName).trim()) {
        return String(senderName).trim();
    }
    if (senderEmail && String(senderEmail).includes('@')) {
        const local = String(senderEmail).split('@')[0];
        return local
            .split(/[._-]+/)
            .filter(Boolean)
            .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
            .join(' ');
    }
    if (senderEmail) return String(senderEmail);
    return 'Link transfer';
}
