const OPFS_FILENAME = 'download_tmp';

self.onmessage = async (e) => {
    const { type, payload } = e.data;

    if (type === 'init') {
        const {
            shortId,
            fileKey,
            totalSize,
            password,
            partSize,
            concurrencyLimit,
            baseUrl,
            downloadUrl,
            token
        } = payload;

        let syncAccessHandle = null;
        let fileHandle = null;

        try {
            // Request OPFS root and create a temporary file handle
            const root = await navigator.storage.getDirectory();
            fileHandle = await root.getFileHandle(OPFS_FILENAME, { create: true });
            
            // Sync access handle for ultra-fast, zero-overhead direct writes
            syncAccessHandle = await fileHandle.createSyncAccessHandle();
            
            // Truncate to allocate space on disk immediately
            syncAccessHandle.truncate(totalSize);

            const numParts = Math.ceil(totalSize / partSize);
            const queue = Array.from({ length: numParts }, (_, i) => i);
            let downloadedBytes = 0;
            let isRejected = false;

            const emitProgress = () => {
                self.postMessage({
                    type: 'progress',
                    payload: { downloadedBytes, totalBytes: totalSize }
                });
            };

            const fetchPart = async (partIdx, retryCount = 0) => {
                if (isRejected) return;

                const start = partIdx * partSize;
                const end = Math.min(start + partSize, totalSize);
                const actualPartSize = end - start;

                try {
                    // 1. Fetch presigned URL using raw fetch (bypassing main thread RTK Query)
                    const backendUrl = `${baseUrl}${downloadUrl}/download-part/${shortId}`;
                    const headers = { 'Content-Type': 'application/json' };
                    if (token) {
                        headers['Authorization'] = `Bearer ${token}`; // Just in case it's authenticated
                    }

                    const resUrl = await fetch(backendUrl, {
                        method: 'POST',
                        headers,
                        body: JSON.stringify({
                            key: fileKey,
                            partNumber: partIdx + 1,
                            partSize: actualPartSize,
                            password
                        })
                    });

                    if (!resUrl.ok) throw new Error(`Failed to get URL for part ${partIdx + 1}`);
                    const data = await resUrl.json();
                    if (!data.url) throw new Error(`Backend returned no URL for part ${partIdx + 1}`);

                    // 2. Fetch the actual file chunk from the Storage Provider (S3/R2)
                    const fetchOptions = { credentials: 'omit' };
                    if (data.range) {
                        fetchOptions.headers = { Range: `bytes=${data.range.start}-${data.range.end}` };
                    }

                    const partResponse = await fetch(data.url, fetchOptions);
                    if (!partResponse.ok) throw new Error(`Failed to read part ${partIdx + 1}`);

                    // 3. Read raw buffer and write directly to the OPFS offset
                    const buffer = await partResponse.arrayBuffer();
                    
                    if (isRejected) return;

                    syncAccessHandle.write(new Uint8Array(buffer), { at: start });
                    
                    downloadedBytes += actualPartSize;
                    emitProgress();

                } catch (err) {
                    if (retryCount < 3) {
                        // Exponential backoff
                        await new Promise(r => setTimeout(r, 300 * Math.pow(2, retryCount)));
                        return fetchPart(partIdx, retryCount + 1);
                    }
                    if (!isRejected) {
                        isRejected = true;
                        throw err;
                    }
                }
            };

            const runWorker = async () => {
                while (queue.length > 0 && !isRejected) {
                    const partIdx = queue.shift();
                    await fetchPart(partIdx);
                }
            };

            const workers = Array.from({ length: Math.min(concurrencyLimit, numParts) }, () => runWorker());
            await Promise.all(workers);

            if (isRejected) throw new Error('Download failed during chunk fetching.');

            // Flush changes to disk and release the handle
            syncAccessHandle.flush();
            syncAccessHandle.close();
            syncAccessHandle = null;

            self.postMessage({ type: 'done', payload: { fileName: OPFS_FILENAME } });

        } catch (error) {
            console.error('[Download Worker] Error:', error);
            if (syncAccessHandle) {
                try { syncAccessHandle.close(); } catch(e) {}
            }
            self.postMessage({ type: 'error', payload: { error: error.message } });
        }
    }
};
