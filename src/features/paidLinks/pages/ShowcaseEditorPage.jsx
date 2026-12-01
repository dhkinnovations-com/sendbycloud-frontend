/* eslint-disable */
import React, { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, ExternalLink, Loader2, Save, Sparkles } from "lucide-react";
import {
  useGetPaidProductQuery,
  useUpdatePaidProductMutation,
  useUpdatePaidProductStatusMutation,
} from "../api/paidLinksApi";
import ShowcaseVideoUploader from "../components/ShowcaseVideoUploader";
import { formatBytes } from "../../../shared/utils/formatBytes";

const statusStyles = {
  draft: "bg-zinc-800 text-zinc-300 border-zinc-700",
  published: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30",
};

const ShowcaseEditorPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { data, isLoading, refetch } = useGetPaidProductQuery(id, { skip: !id });
  const [updateProduct, { isLoading: saving }] = useUpdatePaidProductMutation();
  const [updateStatus, { isLoading: publishing }] = useUpdatePaidProductStatusMutation();

  const product = data?.data;
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [error, setError] = useState("");

  React.useEffect(() => {
    if (product?.title) setTitle(product.title);
    if (product?.description != null) setDescription(product.description);
  }, [product?.title, product?.description]);

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-24 gap-3">
        <Loader2 className="w-8 h-8 animate-spin text-indigo-500" />
        <p className="text-sm text-zinc-500">Loading showcase…</p>
      </div>
    );
  }

  if (!product) {
    return <p className="text-red-400 px-4">Showcase not found.</p>;
  }

  const transferShortId = product.transferShortId;
  const showcaseFiles = product.showcaseFiles || [];
  const statusKey = product.status || "draft";
  const statusClass = statusStyles[statusKey] || statusStyles.draft;

  const handleSave = async () => {
    setError("");
    try {
      await updateProduct({ id, title, description }).unwrap();
      refetch();
    } catch (err) {
      setError(err?.data?.msg || "Save failed");
    }
  };

  const handlePublish = async () => {
    setError("");
    try {
      await handleSave();
      await updateStatus({ id, status: "published" }).unwrap();
      refetch();
    } catch (err) {
      setError(err?.data?.msg || "Publish failed");
    }
  };

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100">
      <div className="border-b border-zinc-800 bg-zinc-900/80 backdrop-blur sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => navigate("/my-account/paid-links")}
            className="flex items-center gap-2 text-sm font-medium text-zinc-400 hover:text-white transition-colors"
          >
            <ArrowLeft className="w-4 h-4" /> Back to paid links
          </button>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={saving}
              onClick={handleSave}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-zinc-700 text-sm font-semibold hover:bg-zinc-800 disabled:opacity-50"
            >
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              Save
            </button>
            <button
              type="button"
              disabled={publishing}
              onClick={handlePublish}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-sm font-semibold disabled:opacity-50"
            >
              {publishing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
              Publish
            </button>
            {product.slug ? (
              <Link
                to={`/paid/${product.slug}`}
                target="_blank"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-zinc-700 text-sm font-semibold hover:bg-zinc-800"
              >
                Preview <ExternalLink className="w-3.5 h-3.5" />
              </Link>
            ) : null}
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-indigo-400 mb-2">Paid showcase</p>
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full max-w-2xl text-3xl sm:text-4xl font-bold bg-transparent border-none outline-none placeholder:text-zinc-600"
              placeholder="Untitled showcase"
            />
          </div>
          <span
            className={`text-xs font-semibold uppercase tracking-wider px-3 py-1.5 rounded-full border ${statusClass}`}
          >
            {statusKey}
          </span>
        </div>

        {error ? (
          <div className="rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm text-red-200">{error}</div>
        ) : null}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-4 space-y-6">
            <div className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-5 space-y-4">
              <label className="text-xs font-semibold uppercase tracking-wider text-zinc-500">Description</label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={6}
                className="w-full text-sm bg-zinc-950 border border-zinc-800 rounded-xl p-4 outline-none focus:border-indigo-500/50 resize-none text-zinc-300"
                placeholder="Tell buyers what’s inside this collection…"
              />
            </div>

            <div className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-5 space-y-3 text-sm">
              <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500">Details</p>
              {product.slug ? (
                <p className="text-zinc-400">
                  Public link{" "}
                  <code className="text-indigo-300 text-xs bg-zinc-950 px-1.5 py-0.5 rounded">/paid/{product.slug}</code>
                </p>
              ) : null}
              {product.price != null ? (
                <p className="text-zinc-400">
                  Price <span className="text-white font-medium">${Number(product.price).toFixed(2)}</span>
                </p>
              ) : null}
              <p className="text-zinc-400">
                Library{" "}
                <span className="text-white font-medium">
                  {showcaseFiles.length} file{showcaseFiles.length === 1 ? "" : "s"} ·{" "}
                  {formatBytes(product.showcaseTotalSize || 0)}
                </span>
              </p>
              {transferShortId ? (
                <p className="text-zinc-500 text-xs">Upload target · {transferShortId}</p>
              ) : (
                <p className="text-amber-400/90 text-xs">Missing upload container — refresh or recreate showcase.</p>
              )}
            </div>
          </div>

          <div className="lg:col-span-8">
            <ShowcaseVideoUploader
              productId={id}
              transferShortId={transferShortId}
              files={showcaseFiles}
              onUploaded={async () => {
          await refetch();
        }}
            />
          </div>
        </div>
      </div>
    </div>
  );
};

export default ShowcaseEditorPage;
