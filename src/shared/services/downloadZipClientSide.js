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
      const { chunk, resolve, reject } = writeQueue.shift();
      try {
        if (useInMemory) {
          inMemoryChunks.push(chunk);
          resolve();
        } else {
          await writer.write(chunk);
          resolve();
        }
      } catch (err) {
        reject(err);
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
    for (const file of files) {
      // Use ZipPassThrough to just store the file without doing any compression math
      const deflater = new fflate.ZipPassThrough(file.name);
      zip.add(deflater);

      if (file.isRemote && file.content) {
        // Handle shortcut files
        const encoder = new TextEncoder();
        deflater.push(encoder.encode(file.content), true);
        continue;
      }

      // 4. Stream the file from R2
      const response = await fetch(file.url);
      
      if (!response.ok) {
        console.error(`[Client ZIP] Failed to fetch ${file.name}: ${response.statusText}`);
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
