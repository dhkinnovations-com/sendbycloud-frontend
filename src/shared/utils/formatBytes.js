export const formatBytes = (bytes) => {
    if (bytes === 0) return '0 B';
    const absBytes = Math.abs(bytes);
    if (absBytes < 1024) return bytes + ' B';
    if (absBytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    if (absBytes < 1024 * 1024 * 1024) return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
    return (bytes / (1024 * 1024 * 1024)).toFixed(2) + ' GB';
};
