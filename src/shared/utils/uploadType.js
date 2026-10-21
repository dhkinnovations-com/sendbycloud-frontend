/** True when the transfer was created via the home page "Video" tab (HLS streaming upload). */
export const isVideosUploadType = (uploadType) => {
    const kind = String(uploadType || '').trim().toLowerCase();
    return kind === 'videos' || kind === 'video';
};

/** True when this file is still waiting on HLS (Video-tab uploads only). */
export const isAwaitingVideoTranscode = (file, uploadType) => {
    if (!file || !isVideosUploadType(uploadType)) return false;
    if (file.transcodeFailed) return false;
    const hasHls =
        file.hlsReady ||
        file.qualities?.some((q) => q.label === 'HLS_Master');
    if (hasHls || file.transcodeProgress === 100) return false;
    // transcoding===false with partial progress means the worker finished (failed) without HLS
    if (file.transcoding === false && file.transcodeProgress > 0 && file.transcodeProgress < 100) {
        return false;
    }
    return file.transcodeProgress !== undefined && file.transcodeProgress !== null;
};
