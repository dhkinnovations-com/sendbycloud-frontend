/* eslint-disable */
import { useCallback, useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";
import {
  useInitiateMultipartMutation,
  useGetAllPartUrlsMutation,
  useCompleteMultipartMutation,
} from "../../home/api/homeApi";
import { useAppendShowcaseVideosMutation } from "../api/paidLinksApi";
import { filterVideoFiles, uploadFileToTransfer } from "../../../shared/utils/multipartFileUpload";

const newQueueId = () =>
  typeof crypto !== "undefined" && crypto.randomUUID
    ? crypto.randomUUID()
    : `q-${Date.now()}-${Math.random().toString(36).slice(2)}`;

/**
 * @typedef {{ id: string, name: string, size: number, progress: number, status: 'queued'|'uploading'|'done'|'error'|'saving', error?: string }} UploadQueueItem
 */

export function useShowcaseVideoUpload(productId, transferShortId) {
  const [initiateMultipart] = useInitiateMultipartMutation();
  const [getAllPartUrls] = useGetAllPartUrlsMutation();
  const [completeMultipart] = useCompleteMultipartMutation();
  const [appendVideos] = useAppendShowcaseVideosMutation();

  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState(null);
  const [phase, setPhase] = useState("idle");
  const [currentFileName, setCurrentFileName] = useState("");
  const [fileIndex, setFileIndex] = useState(0);
  const [fileCount, setFileCount] = useState(0);
  const [uploadedBytes, setUploadedBytes] = useState(0);
  const [totalBytes, setTotalBytes] = useState(0);
  /** @type {[UploadQueueItem[], Function]} */
  const [queue, setQueue] = useState([]);

  const totalBytesRef = useRef(0);
  const uploadedBytesRef = useRef(0);
  const fileBytesRef = useRef(0);
  const currentFileSizeRef = useRef(0);
  const currentQueueIdRef = useRef(null);

  const patchQueueItem = useCallback((id, patch) => {
    setQueue((prev) => prev.map((item) => (item.id === id ? { ...item, ...patch } : item)));
  }, []);

  const api = useMemo(
    () => ({
      initiateMultipart: (body) => initiateMultipart(body),
      getAllPartUrls: (body) => getAllPartUrls(body),
      completeMultipart: (body) => completeMultipart(body),
    }),
    [initiateMultipart, getAllPartUrls, completeMultipart]
  );

  const prepareNewBatch = useCallback(() => {
    flushSync(() => {
      setError(null);
      setUploading(false);
      setProgress(0);
      setPhase("preparing");
      setFileIndex(0);
      setFileCount(0);
      setCurrentFileName("");
      setUploadedBytes(0);
      setTotalBytes(0);
      setQueue([]);
    });
  }, []);

  const uploadVideos = useCallback(
    async (fileList) => {
      if (!productId || !transferShortId) {
        const msg = "Showcase is not ready for uploads yet. Refresh the page and try again.";
        setError(msg);
        throw new Error(msg);
      }

      const videos = filterVideoFiles(fileList);
      if (!videos.length) {
        const msg = "Please choose video files (MP4, MOV, WebM, etc.).";
        setError(msg);
        throw new Error(msg);
      }

      const initialQueue = videos.map((file) => ({
        id: newQueueId(),
        name: file.name,
        size: file.size,
        progress: 0,
        status: "queued",
      }));

      const queueIds = initialQueue.map((q) => q.id);
      const bytesTotal = videos.reduce((s, f) => s + f.size, 0);
      totalBytesRef.current = bytesTotal;
      uploadedBytesRef.current = 0;

      flushSync(() => {
        setError(null);
        setQueue(initialQueue);
        setUploading(true);
        setPhase("preparing");
        setProgress(4);
        setFileCount(videos.length);
        setFileIndex(0);
        setCurrentFileName(videos[0]?.name || "");
        setTotalBytes(bytesTotal);
        setUploadedBytes(0);
      });

      const startedAt = Date.now();

      try {
        const uploaded = [];
        for (let i = 0; i < videos.length; i += 1) {
          const file = videos[i];
          const qid = queueIds[i];
          currentQueueIdRef.current = qid;
          currentFileSizeRef.current = file.size || 1;
          fileBytesRef.current = 0;

          setPhase("uploading");
          setFileIndex(i + 1);
          setCurrentFileName(file.name);
          patchQueueItem(qid, { status: "uploading", progress: 2 });

          const meta = await uploadFileToTransfer(file, transferShortId, api, {
            onPhase: (p) => {
              if (p === "initiating" || p === "parts") {
                patchQueueItem(qid, { progress: 5, status: "uploading" });
                setProgress((prev) => Math.max(prev, 3));
              }
            },
            onProgressDelta: (delta) => {
              fileBytesRef.current += delta;
              uploadedBytesRef.current += delta;
              const loaded = uploadedBytesRef.current;
              setUploadedBytes(loaded);
              const overall =
                bytesTotal > 0 ? Math.min(97, Math.round((loaded / bytesTotal) * 100)) : 1;
              setProgress(Math.max(1, overall));
              const filePct = Math.min(
                100,
                Math.round((fileBytesRef.current / currentFileSizeRef.current) * 100)
              );
              patchQueueItem(qid, { progress: Math.max(2, filePct) });
            },
          });
          patchQueueItem(qid, { status: "done", progress: 100 });
          uploaded.push(meta);
        }

        setPhase("saving");
        setProgress(98);
        setQueue((prev) =>
          prev.map((item) =>
            item.status === "done" ? item : { ...item, status: "saving", progress: 100 }
          )
        );

        await appendVideos({
          productId,
          files: uploaded,
          addedBytes: uploaded.reduce((s, f) => s + (f.size || 0), 0),
        }).unwrap();

        setProgress(100);
        setPhase("idle");

        const elapsed = Date.now() - startedAt;
        if (elapsed < 600) {
          await new Promise((r) => setTimeout(r, 600 - elapsed));
        }

        return uploaded;
      } catch (err) {
        let msg =
          err?.data?.msg ||
          err?.data?.error ||
          err?.error ||
          err?.message ||
          (typeof err?.status === "number" ? `Request failed (${err.status})` : "Upload failed");
        if (/network error|part \d+ failed \(0\)|status 0/i.test(String(msg))) {
          msg =
            "Could not reach cloud storage from the browser (same direct upload as the home page). " +
            "Hard-refresh (Cmd+Shift+R), retry once, and ensure B2 CORS is set: run npm run setup:cors in sbc-backend-v2.";
        }
        setError(msg);
        if (currentQueueIdRef.current) {
          patchQueueItem(currentQueueIdRef.current, { status: "error", error: msg });
        }
        throw err;
      } finally {
        setPhase("idle");
        setCurrentFileName("");
        window.setTimeout(() => {
          setUploading(false);
          setQueue((prev) => prev.filter((item) => item.status === "error"));
        }, 800);
      }
    },
    [productId, transferShortId, api, appendVideos, patchQueueItem]
  );

  const clearQueue = useCallback(() => setQueue([]), []);

  return {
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
    clearQueue,
  };
}
