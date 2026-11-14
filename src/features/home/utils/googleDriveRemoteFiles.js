import { BASE_URL } from '../../../app/constant';

const FOLDER_MIME = 'application/vnd.google-apps.folder';

const driveLinkForPickerDoc = (doc) => {
    if (doc.url) return doc.url;
    if (!doc.id) return '';
    if (doc.mimeType === FOLDER_MIME) return `https://drive.google.com/drive/folders/${doc.id}`;
    return `https://drive.google.com/file/d/${doc.id}/view`;
};

export async function drivePickerDocsToTransferFiles(pickerDocs) {
    const mockFiles = [];
    for (const doc of pickerDocs) {
        let fileSize = doc.sizeBytes ? parseInt(doc.sizeBytes, 10) : 0;
        const urlString = driveLinkForPickerDoc(doc);
        if (doc.mimeType === FOLDER_MIME) {
            try {
                const url = `${BASE_URL}/api/transfer/folder-metadata?link=${encodeURIComponent(urlString)}&t=${Date.now()}`;
                const token = typeof window !== 'undefined' ? window.localStorage.getItem('token') : null;
                const headers = {};
                if (token) {
                    headers.Authorization = `Bearer ${token.replace(/^["']|["']$/g, '')}`;
                }
                const res = await fetch(url, { headers });
                if (res.ok) {
                    const data = await res.json();
                    if (data.status) fileSize = data.totalBytes || 0;
                }
            } catch (err) {
                console.error('Folder metadata fetch failed:', err);
            }
        }
        mockFiles.push({
            name: doc.name,
            size: fileSize,
            type: doc.mimeType || 'application/octet-stream',
            isRemote: true,
            url: urlString,
        });
    }
    return mockFiles;
}