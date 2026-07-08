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

  // 1. Create the destination stream (try native File System Access API first, fallback to StreamSaver)
  if ('showSaveFilePicker' in window) {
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
      // User cancelled or permission denied, abort download
      console.warn("[Client ZIP] Native save picker cancelled or failed, falling back to StreamSaver:", err);
    }
  }

  if (!useNativeFS) {
    const fileStream = streamSaver.createWriteStream(zipName);
    writer = fileStream.getWriter();
  }

  // Helper to write chunk
  const writeChunk = async (chunk) => {
    if (useNativeFS) {
      await writer.write(chunk);
    } else {
      await writer.write(chunk);
    }
  };

  // Helper to close stream
  const closeStream = async () => {
    if (useNativeFS) {
      await writer.close();
    } else {
      await writer.close();
    }
  };

  // Helper to abort stream
  const abortStream = async (err) => {
    if (useNativeFS) {
      await writer.abort(err);
    } else {
      await writer.abort(err);
    }
  };

  // 2. Setup fflate ZIP compression pipeline (using ZipPassThrough for Store mode, much faster)
  const zip = new fflate.Zip((err, dat, final) => {
    if (err) {
      console.error("[Client ZIP] Error during zipping:", err);
      abortStream(err);
      throw err;
    }
    writeChunk(dat).catch(writeErr => {
      console.error("[Client ZIP] Error writing chunk to disk:", writeErr);
    });
    if (final) {
      closeStream().catch(closeErr => {
        console.error("[Client ZIP] Error closing stream:", closeErr);
      });
    }
  });

  try {
    for (const file of files) {
      // Use ZipPassThrough to just store the file without doing any compression math (faster)
      const deflater = new fflate.ZipPassThrough(file.name);
      zip.add(deflater);

      if (file.isRemote && file.content) {
        // Handle shortcut files
        const encoder = new TextEncoder();
        deflater.push(encoder.encode(file.content), true);
        continue;
      }

      // 3. Stream the file from R2
      const response = await fetch(file.url);
      
      if (!response.ok) {
        console.error(`[Client ZIP] Failed to fetch ${file.name}: ${response.statusText}`);
        deflater.push(new Uint8Array(0), true);
        continue;
      }

      const reader = response.body.getReader();

      // 4. Pipe chunks directly into the deflater
      while (true) {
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
    
    // 5. Finalize the ZIP archive
    zip.end();
    
    return { success: true };
  } catch (error) {
    console.error("[Client ZIP] Fatal error:", error);
    abortStream(error);
    throw error;
  }
}
