/* eslint-disable */
import React, { useEffect, useRef, useState } from "react";
import { Film } from "lucide-react";

const isHlsSource = (url) => {
  if (!url) return false;
  const s = String(url);
  if (s.includes(".m3u8")) return true;
  try {
    const key = new URL(s, typeof window !== "undefined" ? window.location.origin : "http://localhost")
      .searchParams.get("key") || "";
    return key.includes(".m3u8");
  } catch {
    return false;
  }
};

/**
 * Renders a mid-frame (or near-start) JPEG from a remote video URL when no poster image exists.
 */
const VideoFrameThumbnail = ({ src, alt = "", className = "w-full h-full object-cover", seekRatio = 0.5 }) => {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const [thumbnail, setThumbnail] = useState(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!src || isHlsSource(src)) {
      setFailed(true);
      return undefined;
    }

    setThumbnail(null);
    setFailed(false);

    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas) return undefined;

    const capture = () => {
      try {
        const ctx = canvas.getContext("2d");
        canvas.width = video.videoWidth || 320;
        canvas.height = video.videoHeight || 180;
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        setThumbnail(canvas.toDataURL("image/jpeg", 0.82));
      } catch {
        setFailed(true);
      }
    };

    const handleLoadedMetadata = () => {
      try {
        const d = Number(video.duration);
        let t = 0.15;
        if (Number.isFinite(d) && d > 0) {
          t =
            seekRatio === 0
              ? 0.05
              : Math.min(Math.max(d * seekRatio, 0.05), Math.max(d - 0.2, 0.05));
        }
        video.currentTime = t;
      } catch {
        capture();
      }
    };

    const handleSeeked = () => capture();
    const handleError = () => setFailed(true);

    video.addEventListener("loadedmetadata", handleLoadedMetadata);
    video.addEventListener("seeked", handleSeeked);
    video.addEventListener("error", handleError);

    return () => {
      video.removeEventListener("loadedmetadata", handleLoadedMetadata);
      video.removeEventListener("seeked", handleSeeked);
      video.removeEventListener("error", handleError);
    };
  }, [src, seekRatio]);

  if (thumbnail) {
    return <img src={thumbnail} alt={alt} className={className} loading="lazy" decoding="async" />;
  }

  if (failed) {
    return (
      <div className={`flex items-center justify-center bg-zinc-900 ${className}`}>
        <Film className="w-8 h-8 text-zinc-500" />
      </div>
    );
  }

  return (
    <>
      <video
        ref={videoRef}
        src={src}
        muted
        playsInline
        preload="metadata"
        crossOrigin="anonymous"
        style={{ display: "none" }}
      />
      <canvas ref={canvasRef} style={{ display: "none" }} aria-hidden="true" />
      <div className={`animate-pulse bg-zinc-800 ${className}`} />
    </>
  );
};

export default VideoFrameThumbnail;
