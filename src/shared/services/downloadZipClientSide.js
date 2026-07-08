import * as fflate from 'fflate';
import streamSaver from 'streamsaver';

/**
 * Downloads a list of files from signed URLs, streams them into a ZIP archive, 
 * and saves the ZIP directly to disk without exhausting browser RAM.
 *
 * @param {Array<{name: string, url: string, size?: number, isRemote?: boolean, content?: string}>} files 
 * @param {string} zipName 
 */
export async function downloadZipClientSide(files, zipName) {
  let writer;
  let useNativeFS = false;

  const dontAsk = typeof window !== 'undefined' && localStorage.getItem('sbc_dont_ask_download') !== 'false';

  // 1. Create the destination stream (try native File System Access API first, fallback to StreamSaver or In-Memory)
  if ('showSaveFilePicker' in window && !dontAsk) {
    try {
      const handle = await window.showSaveFilePicker({
        suggestedName: zipName,
        types: [{
          description: 'ZIP Archive',
          accept: { 'application/zip': ['.zip'] }
        }]
      });
      const writable = await handle.createWritable();
      writer = writable;
      useNativeFS = true;
    } catch (err) {
      console.warn("[Client ZIP] Native save picker cancelled or failed, falling back to StreamSaver:", err);
    }
  }

  // We do not want to use in-memory buffering for large files as it hides the download
  // from the browser's download list and crashes on large files.
  const useInMemory = false;

  if (!useNativeFS && !useInMemory) {
    const fileStream = streamSaver.createWriteStream(zipName);
    writer = fileStream.getWriter();
  }

  const writeQueue = [];
  let isWriting = false;
  const inMemoryChunks = [];

  const processQueue = async () => {
    if (isWriting || writeQueue.length === 0) return;
    isWriting = true;
    
    while (writeQueue.length > 0) {
      if (useInMemory) {
        const { chunk, resolve } = writeQueue.shift();
        inMemoryChunks.push(chunk);
        resolve();
      } else {
        // BATCHING: combine multiple chunks into one write call.
        // This is CRITICAL for high speeds. Calling writer.write() for small chunks
        // causes massive IPC overhead and throttles download to ~100-200 KB/s.
        let totalSize = 0;
        const batch = [];
        const resolves = [];
        const rejects = [];
        
        while (writeQueue.length > 0 && totalSize < 5 * 1024 * 1024) {
          const item = writeQueue.shift();
          batch.push(item.chunk);
          resolves.push(item.resolve);
          rejects.push(item.reject);
          totalSize += item.chunk.byteLength || item.chunk.length;
        }
        
        try {
          if (batch.length === 1) {
            await writer.write(batch[0]);
          } else {
            const combined = new Uint8Array(totalSize);
            let offset = 0;
            for (const chunk of batch) {
              combined.set(chunk, offset);
              offset += chunk.byteLength || chunk.length;
            }
            await writer.write(combined);
          }
          for (const res of resolves) res();
        } catch (err) {
          for (const rej of rejects) rej(err);
        }
      }
    }
    isWriting = false;
  };

  const queueWrite = (chunk) => {
    return new Promise((resolve, reject) => {
      writeQueue.push({ chunk, resolve, reject });
      processQueue();
    });
  };

  const closeStream = async () => {
    if (useInMemory) {
      const blob = new Blob(inMemoryChunks, { type: 'application/zip' });
      const blobUrl = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = zipName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(() => URL.revokeObjectURL(blobUrl), 1000);
    } else {
      await writer.close();
    }
  };

  // Helper to abort stream
  const abortStream = async (err) => {
    if (useNativeFS) {
      await writer.abort(err);
    } else if (!useInMemory && writer) {
      await writer.abort(err);
    }
  };

  // 3. Setup fflate ZIP compression pipeline
  const zip = new fflate.Zip((err, dat, final) => {
    if (err) {
      console.error("[Client ZIP] Error during zipping:", err);
      abortStream(err);
      throw err;
    }
    
    // Queue the chunk for sequential writing
    queueWrite(dat).catch(writeErr => {
      console.error("[Client ZIP] Error writing chunk to disk:", writeErr);
    });

    if (final) {
      // Periodically check if the queue is empty before closing the stream
      const checkAndClose = setInterval(() => {
        if (writeQueue.length === 0 && !isWriting) {
          clearInterval(checkAndClose);
          closeStream().catch(closeErr => {
            console.error("[Client ZIP] Error closing stream:", closeErr);
          });
        }
      }, 30);
    }
  });

  try {
    const MAX_CONCURRENT_FETCHES = 3;
    const fetchQueue = [];
    let currentFetchIndex = 0;

    const getNextResponse = async (index) => {
      const file = files[index];
      if (file.isRemote && file.content) {
        return { file, response: null, isShortcut: true };
      }
      try {
        const response = await fetch(file.url);
        return { file, response, isShortcut: false };
      } catch (err) {
        return { file, error: err, isShortcut: false };
      }
    };

    const fillPrefetchQueue = () => {
      while (fetchQueue.length < MAX_CONCURRENT_FETCHES && currentFetchIndex < files.length) {
        fetchQueue.push(getNextResponse(currentFetchIndex));
        currentFetchIndex++;
      }
    };

    for (let i = 0; i < files.length; i++) {
      fillPrefetchQueue();
      const prefetchPromise = fetchQueue.shift();
      const { file, response, error, isShortcut } = await prefetchPromise;

      // Use ZipPassThrough to just store the file without doing any compression math
      const deflater = new fflate.ZipPassThrough(file.name);
      zip.add(deflater);

      if (isShortcut) {
        // Handle shortcut files
        const encoder = new TextEncoder();
        deflater.push(encoder.encode(file.content), true);
        continue;
      }

      if (error || !response.ok) {
        console.error(`[Client ZIP] Failed to fetch ${file.name}: ${error || response?.statusText}`);
        deflater.push(new Uint8Array(0), true);
        continue;
      }

      const reader = response.body.getReader();

      // 5. Pipe chunks directly into the deflater
      while (true) {
        // BACKPRESSURE: Prevent memory explosion if disk write is slower than network fetch.
        // This ensures constant, stable download speeds instead of massive fluctuations and GC stutters.
        if (writeQueue.length > 50) {
          await new Promise(resolve => {
            const check = setInterval(() => {
              if (writeQueue.length < 20) {
                clearInterval(check);
                resolve();
              }
            }, 5);
          });
        }

        const { done, value } = await reader.read();
        
        if (done) {
          deflater.push(new Uint8Array(0), true);
          break;
        }

        if (value) {
          deflater.push(value, false);
        }
      }
    }
    
    // 6. Finalize the ZIP archive
    zip.end();
    
    return { success: true };
  } catch (error) {
    console.error("[Client ZIP] Fatal error:", error);
    abortStream(error);
    throw error;
  }
}
