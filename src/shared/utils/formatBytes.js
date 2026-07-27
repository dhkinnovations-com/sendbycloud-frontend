export const formatBytes = (bytes) => {
    if (bytes === 0) return '0 B';
    const absBytes = Math.abs(bytes);
    if (absBytes < 1000) return bytes + ' B';
    if (absBytes < 1000 * 1000) return (bytes / 1000).toFixed(1) + ' KB';
    if (absBytes < 1000 * 1000 * 1000) return (bytes / (1000 * 1000)).toFixed(1) + ' MB';
    return (bytes / (1000 * 1000 * 1000)).toFixed(2) + ' GB';
};
