/* eslint-disable */
/**
 * Extract a JPEG data-URL poster from a local File (mid-frame by default).
 */
export function captureVideoPosterFromFile(file, { seekRatio = 0.5 } = {}) {
  return new Promise((resolve, reject) => {
    if (!file || !file.size) {
      reject(new Error("Empty file"));
      return;
    }

    const url = URL.createObjectURL(file);
    const video = document.createElement("video");
    video.muted = true;
    video.playsInline = true;
    video.preload = "metadata";
    video.src = url;

    const cleanup = () => {
      video.removeAttribute("src");
      video.load();
      URL.revokeObjectURL(url);
    };

    const fail = (err) => {
      cleanup();
      reject(err || new Error("Could not capture frame"));
    };

    const capture = () => {
      try {
        const w = video.videoWidth || 640;
        const h = video.videoHeight || 360;
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(video, 0, 0, w, h);
        const dataUrl = canvas.toDataURL("image/jpeg", 0.82);
        cleanup();
        resolve(dataUrl);
      } catch (e) {
        fail(e);
      }
    };

    video.addEventListener("error", () => fail(new Error("Video load error")));

    video.addEventListener("loadedmetadata", () => {
      try {
        const d = Number(video.duration);
        let t = 0.15;
        if (Number.isFinite(d) && d > 0) {
          t = seekRatio === 0 ? 0.05 : Math.min(Math.max(d * seekRatio, 0.05), Math.max(d - 0.15, 0.05));
        }
        video.currentTime = t;
      } catch {
        capture();
      }
    });

    video.addEventListener("seeked", capture, { once: true });
  });
}
