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
  // 1. Create the destination stream (directly to user's disk)
  const fileStream = streamSaver.createWriteStream(zipName);
  const writer = fileStream.getWriter();

  // 2. Setup fflate ZIP compression pipeline
  const zip = new fflate.Zip((err, dat, final) => {
    if (err) {
      console.error("[Client ZIP] Error during zipping:", err);
      writer.abort(err);
      throw err;
    }
    writer.write(dat);
    if (final) {
      writer.close();
    }
  });

  try {
    for (const file of files) {
      // 3. We use level: 0 (Store) since we just want to package them into a zip, 
      // avoiding heavy CPU compression in the browser.
      const deflater = new fflate.ZipDeflate(file.name, { level: 0 });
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
        // Push empty data so the ZIP isn't corrupted, but log error
        deflater.push(new Uint8Array(0), true);
        continue;
      }

      const reader = response.body.getReader();

      // 5. Pipe chunks directly into the deflater
      while (true) {
        const { done, value } = await reader.read();
        
        if (done) {
          // true indicates this is the last chunk for this file
          deflater.push(new Uint8Array(0), true);
          break;
        }

        if (value) {
          // false indicates there are more chunks coming
          deflater.push(value, false);
        }
      }
    }
    
    // 6. Finalize the ZIP archive (writes the central directory)
    zip.end();
    
    return { success: true };
  } catch (error) {
    console.error("[Client ZIP] Fatal error:", error);
    writer.abort(error);
    throw error;
  }
}
