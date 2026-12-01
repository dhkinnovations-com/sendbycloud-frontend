/* eslint-disable */
import React from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "framer-motion";
import { Loader2, Upload, X } from "lucide-react";
import { formatBytes } from "../../../shared/utils/formatBytes";

/**
 * Vimeo-style fixed upload manager — portaled to document.body so account layout overflow cannot hide it.
 */
const ShowcaseUploadDrawer = ({
  open,
  progress,
  phase,
  currentFileName,
  fileIndex,
  fileCount,
  uploadedBytes,
  totalBytes,
  error,
  onDismissError,
}) => {
  if (typeof document === "undefined") return null;

  const headline =
    phase === "saving"
      ? "Saving to your showcase"
      : phase === "preparing"
        ? "Preparing upload"
        : fileCount > 1
          ? `Uploading video ${fileIndex || 1} of ${fileCount}`
          : "Uploading to SendByCloud";

  return createPortal(
    <AnimatePresence>
      {open ? (
        <motion.div
          role="dialog"
          aria-modal="false"
          aria-label="Upload progress"
          initial={{ opacity: 0, y: 40, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 24, scale: 0.98 }}
          transition={{ type: "spring", stiffness: 420, damping: 32 }}
          className="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-6 sm:max-w-md z-[200000] pointer-events-auto"
        >
          <div className="rounded-2xl border border-zinc-700/80 bg-zinc-900/95 backdrop-blur-xl shadow-2xl shadow-black/50 overflow-hidden">
            <div className="px-5 py-4 flex items-start gap-3 border-b border-zinc-800">
              <div className="p-2 rounded-xl bg-indigo-500/20 shrink-0">
                {error ? (
                  <X className="w-5 h-5 text-red-400" />
                ) : progress >= 100 ? (
                  <Upload className="w-5 h-5 text-emerald-400" />
                ) : (
                  <Loader2 className="w-5 h-5 text-indigo-400 animate-spin" />
                )}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-white">{error ? "Upload failed" : headline}</p>
                {error ? (
                  <p className="text-xs text-red-300/90 mt-1 leading-relaxed">{error}</p>
                ) : (
                  <>
                    {currentFileName ? (
                      <p className="text-xs text-zinc-400 mt-0.5 truncate">{currentFileName}</p>
                    ) : null}
                    {totalBytes > 0 ? (
                      <p className="text-xs text-zinc-500 mt-1">
                        {formatBytes(uploadedBytes)} of {formatBytes(totalBytes)}
                      </p>
                    ) : null}
                  </>
                )}
              </div>
              <span className="text-xl font-bold tabular-nums text-white shrink-0">
                {error ? "!" : `${Math.min(100, Math.max(0, progress))}%`}
              </span>
            </div>

            <div className="px-5 py-4 space-y-3">
              <div className="h-2.5 w-full rounded-full bg-zinc-800 overflow-hidden">
                <motion.div
                  className={`h-full rounded-full ${error ? "bg-red-500" : "bg-gradient-to-r from-indigo-500 via-violet-500 to-fuchsia-500"}`}
                  initial={false}
                  animate={{ width: `${error ? 100 : Math.min(100, Math.max(progress, phase === "preparing" ? 4 : 0))}%` }}
                  transition={{ duration: 0.2 }}
                />
              </div>
              {!error ? (
                <p className="text-[11px] text-zinc-500 text-center">
                  Keep this tab open. Large videos can take several minutes.
                </p>
              ) : (
                <button
                  type="button"
                  onClick={onDismissError}
                  className="w-full py-2 text-xs font-semibold rounded-lg bg-zinc-800 text-zinc-200 hover:bg-zinc-700"
                >
                  Dismiss
                </button>
              )}
            </div>
          </div>
        </motion.div>
      ) : null}
    </AnimatePresence>,
    document.body
  );
};

export default ShowcaseUploadDrawer;
