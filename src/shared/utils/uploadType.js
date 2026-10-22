/** True when the transfer was created via the home page "Video" tab (HLS streaming upload). */
export const isVideosUploadType = (uploadType) => {
    const kind = String(uploadType || '').trim().toLowerCase();
    return kind === 'videos' || kind === 'video';
};

export const isVideoFileName = (nameOrKey) => {
    return /\.(mp4|mov|avi|wmv|flv|webm|mkv|m4v)$/i.test(String(nameOrKey || ''));
};

/** True when this file is still waiting on HLS. */
export const isAwaitingVideoTranscode = (file, uploadType, isDownloadAble = false) => {
    if (!file) return false;
    const name = file.name || file.fileName || file.key || file.objectKey || '';
    const isVideo = isVideoFileName(name) || (file.qualities && file.qualities.length > 0);
    if (!isVideo) return false;

    if (file.transcodeFailed) return false;
    const hasHls =
        file.hlsReady ||
        file.qualities?.some((q) => q.label === 'HLS_Master');
    if (hasHls || file.transcodeProgress === 100) return false;

    // transcoding===false with partial progress means the worker finished (failed) without HLS
    if (file.transcoding === false && file.transcodeProgress > 0 && file.transcodeProgress < 100) {
        return false;
    }

    if (isDownloadAble || isVideosUploadType(uploadType)) {
        return true;
    }
    return file.transcodeProgress !== undefined && file.transcodeProgress !== null;
};
