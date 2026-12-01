/* eslint-disable */
import React, { useEffect, useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  AlertCircle,
  CheckCircle2,
  Clapperboard,
  HardDriveUpload,
  Loader2,
  Plus,
  Video,
} from "lucide-react";
import { useShowcaseVideoUpload } from "../hooks/useShowcaseVideoUpload";
import ShowcaseUploadDrawer from "./ShowcaseUploadDrawer";
import ShowcaseVideoThumb from "./ShowcaseVideoThumb";
import { captureVideoPosterFromFile } from "../../../shared/utils/captureVideoPoster";
import { formatBytes } from "../../../shared/utils/formatBytes";

const FILE_INPUT_ID = "showcase-video-file-input";

const UploadOverlay = ({ progress, phase, currentFileName, fileIndex, fileCount, uploadedBytes, totalBytes }) => {
  const label =
    phase === "preparing"
      ? "Preparing upload…"
      : phase === "saving"
        ? "Adding to showcase"
        : fileCount > 1
          ? `Uploading ${fileIndex} of ${fileCount}`
          : "Uploading";

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="absolute inset-0 z-20 flex flex-col items-center justify-center rounded-2xl bg-zinc-950/85 backdrop-blur-md px-6 py-8"
    >
      <div className="relative w-28 h-28 mb-6">
        <svg className="w-full h-full -rotate-90" viewBox="0 0 120 120">
          <circle cx="60" cy="60" r="52" fill="none" stroke="currentColor" strokeWidth="8" className="text-zinc-800" />
          <circle
            cx="60"
            cy="60"
            r="52"
            fill="none"
            stroke="url(#showcaseUploadGrad)"
            strokeWidth="8"
            strokeLinecap="round"
            strokeDasharray={`${2 * Math.PI * 52}`}
            strokeDashoffset={`${2 * Math.PI * 52 * (1 - progress / 100)}`}
            className="transition-[stroke-dashoffset] duration-300"
          />
          <defs>
            <linearGradient id="showcaseUploadGrad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#818cf8" />
              <stop offset="100%" stopColor="#a78bfa" />
            </linearGradient>
          </defs>
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-2xl font-bold text-white tabular-nums">{progress}%</span>
        </div>
      </div>

      <p className="text-base font-semibold text-white">{label}</p>
      {currentFileName && phase !== "saving" ? (
        <p className="text-sm text-zinc-400 mt-1 max-w-md truncate text-center">{currentFileName}</p>
      ) : null}
      {totalBytes > 0 ? (
        <p className="text-xs text-zinc-500 mt-2">
          {formatBytes(uploadedBytes)} of {formatBytes(totalBytes)}
        </p>
      ) : null}

      <div className="mt-6 w-full max-w-md h-2 rounded-full bg-zinc-800 overflow-hidden">
        <motion.div
          className="h-full bg-gradient-to-r from-indigo-500 to-violet-500"
          initial={{ width: 0 }}
          animate={{ width: `${progress}%` }}
          transition={{ ease: "easeOut", duration: 0.25 }}
        />
      </div>
      <p className="text-xs text-zinc-500 mt-4">Do not close this tab while uploading</p>
    </motion.div>
  );
};

const QueueRow = ({ item }) => {
  const statusIcon =
    item.status === "done" ? (
      <CheckCircle2 className="w-4 h-4 text-emerald-500" />
    ) : item.status === "error" ? (
      <AlertCircle className="w-4 h-4 text-red-500" />
    ) : (
      <Loader2 className="w-4 h-4 text-indigo-400 animate-spin" />
    );

  return (
    <li className="flex items-center gap-3 px-4 py-3 rounded-xl bg-zinc-900/80 border border-zinc-800">
      <Video className="w-4 h-4 text-zinc-500 shrink-0" />
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-zinc-200 truncate">{item.name}</p>
        <div className="mt-1.5 h-1.5 rounded-full bg-zinc-800 overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-300 ${
              item.status === "error" ? "bg-red-500" : "bg-indigo-500"
            }`}
            style={{ width: `${item.progress}%` }}
          />
        </div>
      </div>
      <span className="text-xs tabular-nums text-zinc-500 w-10 text-right">{item.progress}%</span>
      {statusIcon}
    </li>
  );
};

const ShowcaseVideoUploader = ({ productId, transferShortId, files = [], onUploaded }) => {
  const inputRef = useRef(null);
  const [dragOver, setDragOver] = useState(false);
  const [justFinished, setJustFinished] = useState(false);
  const [drawerPinned, setDrawerPinned] = useState(false);
  const [pendingFiles, setPendingFiles] = useState([]);
  const [localPosters, setLocalPosters] = useState({});

  const {
    uploadVideos,
    prepareNewBatch,
    uploading,
    progress,
    error,
    setError,
    phase,
    currentFileName,
    fileIndex,
    fileCount,
    uploadedBytes,
    totalBytes,
    queue,
  } = useShowcaseVideoUpload(productId, transferShortId);

  const runUpload = async (fileArray, posterByName = {}) => {
    try {
      const uploaded = await uploadVideos(fileArray);
      if (uploaded?.length) {
        setPendingFiles(uploaded);
        setLocalPosters((prev) => {
          const next = { ...prev };
          uploaded.forEach((meta) => {
            if (meta?.key && posterByName[meta.name]) {
              next[meta.key] = posterByName[meta.name];
            }
            if (posterByName[meta.name]) delete next[meta.name];
          });
          return next;
        });
      }
      setJustFinished(true);
      window.setTimeout(() => setDrawerPinned(false), 3500);
      window.setTimeout(() => setJustFinished(false), 5000);
      await onUploaded?.();
    } catch {
      setDrawerPinned(true);
    }
  };

  const beginUpload = (fileList) => {
    const fileArray = Array.from(fileList || []).filter((f) => f && f.size > 0);
    if (!fileArray.length) return;

    prepareNewBatch();
    flushSync(() => {
      setDrawerPinned(true);
      setJustFinished(false);
      setError(null);
    });

    const posterByName = {};
    void Promise.all(
      fileArray.map(async (file) => {
        try {
          const poster = await captureVideoPosterFromFile(file, { seekRatio: 0.5 });
          posterByName[file.name] = poster;
          setLocalPosters((prev) => ({ ...prev, [file.name]: poster }));
        } catch {
          /* server thumb after transcode */
        }
      })
    );

    void runUpload(fileArray, posterByName);
  };

  useEffect(() => {
    if (files.length > 0) setPendingFiles([]);
  }, [files]);

  const onPick = (e) => {
    const fileArray = Array.from(e.target.files || []);
    e.target.value = "";
    beginUpload(fileArray);
  };

  const onDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragOver(false);
    if (e.dataTransfer?.files?.length) beginUpload(e.dataTransfer.files);
  };

  const displayFiles = useMemo(() => {
    const existingKeys = new Set((files || []).map((f) => f?.key).filter(Boolean));
    const extra = (pendingFiles || []).filter((p) => p?.key && !existingKeys.has(p.key));
    return [...(files || []), ...extra];
  }, [files, pendingFiles]);

  useEffect(() => {
    const needsServerThumb = displayFiles.some((f) => {
      if (!f?.key) return false;
      if (localPosters[f.key]) return false;
      return !f.thumbnailKey && !f.thumbnailUrl;
    });
    if (!needsServerThumb) return undefined;
    const timer = window.setInterval(() => onUploaded?.(), 12000);
    return () => window.clearInterval(timer);
  }, [displayFiles, localPosters, onUploaded]);

  const hasLibrary = displayFiles.length > 0;
  const drawerOpen = drawerPinned || uploading || Boolean(error);
  const overlayActive = uploading || (drawerPinned && !error);
  const showQueue = queue.length > 0 && (uploading || queue.some((q) => q.status === "error"));
  const displayProgress = uploading ? progress : drawerPinned ? Math.max(progress, 5) : progress;

  return (
    <>
      <ShowcaseUploadDrawer
        open={drawerOpen}
        progress={displayProgress}
        phase={phase}
        currentFileName={currentFileName}
        fileIndex={fileIndex}
        fileCount={fileCount}
        uploadedBytes={uploadedBytes}
        totalBytes={totalBytes}
        error={error}
        onDismissError={() => {
          setError(null);
          setDrawerPinned(false);
        }}
      />
    <section className="rounded-2xl border border-zinc-800 bg-zinc-950/50 overflow-hidden shadow-xl">
      {drawerOpen ? (
        <div className="px-6 py-4 border-b border-indigo-500/30 bg-indigo-950/40 space-y-2">
          <div className="flex items-center justify-between gap-2 text-sm">
            <span className="font-semibold text-white flex items-center gap-2">
              <Loader2 className={`w-4 h-4 ${uploading && !error ? "animate-spin text-indigo-400" : "text-zinc-500"}`} />
              {error ? "Upload could not start" : uploading ? "Uploading…" : "Starting upload…"}
            </span>
            <span className="tabular-nums font-bold text-indigo-300">{error ? "—" : `${displayProgress}%`}</span>
          </div>
          {!error ? (
            <div className="h-2 rounded-full bg-zinc-800 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-indigo-500 to-violet-500 transition-[width] duration-200"
                style={{ width: `${displayProgress}%` }}
              />
            </div>
          ) : (
            <p className="text-xs text-red-300">{error}</p>
          )}
          {currentFileName && !error ? (
            <p className="text-xs text-zinc-400 truncate">{currentFileName}</p>
          ) : null}
        </div>
      ) : null}
      <header className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 border-b border-zinc-800 bg-zinc-900/60">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-indigo-500/15">
            <Clapperboard className="w-5 h-5 text-indigo-400" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-white">Videos</h2>
            <p className="text-xs text-zinc-500">
              {hasLibrary
                ? `${files.length} video${files.length === 1 ? "" : "s"} in this showcase`
                : "Build your collection — buyers get access after purchase"}
            </p>
          </div>
        </div>
        <button
          type="button"
          disabled={!transferShortId}
          onClick={() => inputRef.current?.click()}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-white text-zinc-900 text-sm font-semibold hover:bg-zinc-100 transition-colors disabled:opacity-40"
        >
          {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
          Add videos
        </button>
      </header>

      <input
        id={FILE_INPUT_ID}
        ref={inputRef}
        type="file"
        accept="video/*,.mp4,.mov,.webm,.mkv,.m4v,.avi"
        multiple
        className="hidden"
        onChange={onPick}
      />

      {!transferShortId ? (
        <div className="mx-6 mt-4 mb-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-200/90 flex gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          Upload container is still loading. Refresh if this does not clear in a few seconds.
        </div>
      ) : null}

      <AnimatePresence>
        {!uploading && justFinished ? (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ opacity: 0 }}
            className="mx-6 mt-4 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-200 flex items-center gap-2"
          >
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            Upload complete — your showcase was updated.
          </motion.div>
        ) : null}
      </AnimatePresence>

      {error ? (
        <div className="mx-6 mt-4 rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm text-red-200 flex items-start gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span className="flex-1">{error}</span>
          <button type="button" className="text-xs underline text-red-300" onClick={() => setError(null)}>
            Dismiss
          </button>
        </div>
      ) : null}

      {hasLibrary ? (
        <div className="p-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {displayFiles.map((f, i) => {
            const name =
              typeof f === "string" ? f : f?.name || f?.key?.split("/").pop() || `Video ${i + 1}`;
            const size = typeof f === "object" ? f?.size : 0;
            const key = typeof f === "object" ? f?.key : null;
            const localPoster = (key && localPosters[key]) || localPosters[name] || null;
            return (
              <ShowcaseVideoThumb
                key={f?.key || `${name}-${i}`}
                file={typeof f === "object" ? f : { name: f }}
                transferShortId={transferShortId}
                name={name}
                size={size}
                index={i}
                localPoster={localPoster}
              />
            );
          })}
        </div>
      ) : null}

      <div className={`px-6 ${hasLibrary ? "pb-6 pt-0" : "py-8"}`}>
        <div
          className={`relative rounded-2xl border-2 border-dashed transition-all duration-200 ${
            dragOver
              ? "border-indigo-400 bg-indigo-500/10 scale-[1.01]"
              : "border-zinc-700 bg-zinc-900/40 hover:border-zinc-600"
          } ${hasLibrary ? "min-h-[140px]" : "min-h-[280px]"}`}
          onDragEnter={(e) => {
            e.preventDefault();
            setDragOver(true);
          }}
          onDragLeave={(e) => {
            e.preventDefault();
            if (!e.currentTarget.contains(e.relatedTarget)) setDragOver(false);
          }}
          onDragOver={(e) => e.preventDefault()}
          onDrop={onDrop}
        >
          <AnimatePresence>
            {overlayActive ? (
              <UploadOverlay
                progress={displayProgress}
                phase={phase === "idle" && drawerPinned ? "preparing" : phase}
                currentFileName={currentFileName}
                fileIndex={fileIndex}
                fileCount={fileCount}
                uploadedBytes={uploadedBytes}
                totalBytes={totalBytes}
              />
            ) : null}
          </AnimatePresence>

          {!overlayActive ? (
            <div className="flex flex-col items-center justify-center text-center px-6 py-10">
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-indigo-500 to-violet-600 flex items-center justify-center shadow-lg shadow-indigo-500/25 mb-4">
                <HardDriveUpload className="w-7 h-7 text-white" />
              </div>
              <p className="text-lg font-semibold text-white">
                {hasLibrary ? "Add more videos" : "Drag videos here"}
              </p>
              <p className="text-sm text-zinc-500 mt-1 max-w-sm">
                MP4, MOV, WebM and more. Uploads stay private until you publish your showcase.
              </p>
              <button
                type="button"
                disabled={!transferShortId}
                onClick={() => inputRef.current?.click()}
                className="mt-5 text-sm font-semibold text-indigo-400 hover:text-indigo-300 underline-offset-2 hover:underline disabled:opacity-40"
              >
                or browse files
              </button>
            </div>
          ) : null}
        </div>
      </div>

      {showQueue ? (
        <div className="px-6 pb-6 space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500">Upload queue</p>
          <ul className="space-y-2">
            {queue.map((item) => (
              <QueueRow key={item.id} item={item} />
            ))}
          </ul>
        </div>
      ) : !hasLibrary && !uploading ? (
        <p className="text-center text-xs text-zinc-600 pb-6">No videos yet — your first upload appears above.</p>
      ) : null}
    </section>
    </>
  );
};

export default ShowcaseVideoUploader;
