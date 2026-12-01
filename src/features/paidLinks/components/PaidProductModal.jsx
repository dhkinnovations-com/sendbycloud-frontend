/* eslint-disable */
import React, { useEffect, useState } from "react";
import { X, Loader2 } from "lucide-react";
import {
  useCreatePaidProductMutation,
  useUpdatePaidProductMutation,
} from "../api/paidLinksApi";

const PaidProductModal = ({ open, onClose, upload, existingProduct }) => {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("9.99");
  const [slug, setSlug] = useState("");
  const [allowDownload, setAllowDownload] = useState(true);
  const [publish, setPublish] = useState(true);
  const [error, setError] = useState("");

  const [createProduct, { isLoading: creating }] = useCreatePaidProductMutation();
  const [updateProduct, { isLoading: updating }] = useUpdatePaidProductMutation();

  useEffect(() => {
    if (!open) return;
    setTitle(existingProduct?.title || upload?.message || "");
    setDescription(existingProduct?.description || "");
    setPrice(String(existingProduct?.price ?? "9.99"));
    setSlug(existingProduct?.slug || "");
    setAllowDownload(existingProduct?.allowDownload !== false);
    setPublish(existingProduct?.status === "published" || !existingProduct);
    setError("");
  }, [open, upload, existingProduct]);

  if (!open) return null;

  const isEdit = Boolean(existingProduct?._id);
  const loading = creating || updating;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    const priceNum = parseFloat(price);
    if (!title.trim() || Number.isNaN(priceNum) || priceNum < 0.5) {
      setError("Title and minimum price $0.50 are required.");
      return;
    }

    try {
      if (isEdit) {
        await updateProduct({
          id: existingProduct._id,
          title: title.trim(),
          description,
          price: priceNum,
          slug: slug.trim() || undefined,
          allowDownload,
          status: publish ? "published" : "draft",
        }).unwrap();
      } else {
        await createProduct({
          transferId: upload._id,
          title: title.trim(),
          description,
          price: priceNum,
          slug: slug.trim() || undefined,
          allowDownload,
          status: publish ? "published" : "draft",
        }).unwrap();
      }
      onClose(true);
    } catch (err) {
      setError(err?.data?.msg || "Could not save paid product");
    }
  };

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-black/50">
      <div className="w-full max-w-md rounded-2xl bg-white dark:bg-zinc-900 shadow-2xl border border-slate-200 dark:border-zinc-800">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-zinc-800">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            {isEdit ? "Edit paid link" : "Create paid link"}
          </h2>
          <button type="button" onClick={() => onClose(false)} className="text-slate-400 hover:text-slate-600">
            <X className="w-5 h-5" />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="text-xs font-medium text-slate-500">Product title</label>
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-zinc-700 bg-transparent text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-medium text-slate-500">Description</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-zinc-700 bg-transparent text-sm"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-medium text-slate-500">Price (USD)</label>
              <input
                type="number"
                min="0.5"
                step="0.01"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-zinc-700 bg-transparent text-sm"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-slate-500">URL slug (optional)</label>
              <input
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                placeholder="my-course"
                className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-zinc-700 bg-transparent text-sm"
              />
            </div>
          </div>
          <label className="flex items-center gap-2 text-sm text-slate-600 dark:text-zinc-400">
            <input type="checkbox" checked={allowDownload} onChange={(e) => setAllowDownload(e.target.checked)} />
            Allow downloads after purchase
          </label>
          <label className="flex items-center gap-2 text-sm text-slate-600 dark:text-zinc-400">
            <input type="checkbox" checked={publish} onChange={(e) => setPublish(e.target.checked)} />
            Publish immediately
          </label>
          {upload?.shortId ? (
            <p className="text-xs text-slate-400">Linked transfer: {upload.shortId}</p>
          ) : null}
          {error ? <p className="text-sm text-red-500">{error}</p> : null}
          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 rounded-xl bg-indigo-600 text-white font-semibold text-sm flex items-center justify-center gap-2 disabled:opacity-60"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
            {isEdit ? "Save changes" : "Create paid link"}
          </button>
        </form>
      </div>
    </div>
  );
};

export default PaidProductModal;
