export async function getNativeZipWriter(zipName) {
    if (typeof window !== 'undefined' && window.showSaveFilePicker) {
        try {
            const handle = await window.showSaveFilePicker({
                suggestedName: zipName,
                types: [{ description: 'ZIP Archive', accept: { 'application/zip': ['.zip'] } }],
            });
            const writable = await handle.createWritable();
            return writable;
        } catch (err) {
            if (err.name === 'AbortError') {
                throw new Error('USER_CANCELLED');
            }
            alert("Native File System API failed: " + err.message + "\nStack: " + err.stack);
            console.warn("Native File System API failed:", err);
            return null;
        }
    } else {
        alert("Native File System API is NOT supported in this browser. Falling back to StreamSaver.");
    }
    return null;
}
