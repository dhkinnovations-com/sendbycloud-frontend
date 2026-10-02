export const pickSingleItemDownloadKey = (file) => {
    if (!file) return null;
    if (Array.isArray(file.qualities) && file.qualities.length > 0) {
        const original =
            file.qualities.find((q) => q?.isOriginal) ||
            file.qualities.find((q) => (q?.label || '').toLowerCase() === 'original');
        if (original?.key) return original.key;
        if (original?.objectKey) return original.objectKey;
    }
    return file.key || file.objectKey || file.storageKey || null;
};

export const getTransferFileList = (transferData) => {
    if (!transferData) return [];
    const { files = [], transferDetails = {} } = transferData;
    return files.length > 0 ? files : transferDetails.files || [];
};

export const getTransferUploadType = (transferData) =>
    (
        transferData?.transferDetails?.uploadType ||
        transferData?.uploadType ||
        ''
    )
        .toString()
        .toLowerCase();

export const isFolderTransfer = (transferData, files = null) => {
    const list = files || getTransferFileList(transferData);
    const uploadType = getTransferUploadType(transferData);
    if (uploadType === 'folder') return true;
    return list.some((f) => f?.isFolder || f?._isFolder);
};

/** One downloadable file (not a folder bundle). */
export const isSingleFileTransfer = (transferData) => {
    const fileList = getTransferFileList(transferData);
    if (fileList.length !== 1) return false;
    return !isFolderTransfer(transferData, fileList);
};

export const resolveSingleFileDownloadKey = (transferData) => {
    if (!isSingleFileTransfer(transferData)) return null;
    const fileList = getTransferFileList(transferData);
    return pickSingleItemDownloadKey(fileList[0]);
};
