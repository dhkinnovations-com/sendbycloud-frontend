/* eslint-disable */
import React, { useEffect, useState } from "react";
import { Copy, DollarSign, ExternalLink, Loader2, Plus, Trash2, Pencil, Film } from "lucide-react";
import { useSelector } from "react-redux";
import {
  useListPaidProductsQuery,
  useDeletePaidProductMutation,
  useListMyPurchasesQuery,
  useLinkPurchasesToAccountMutation,
} from "../../paidLinks/api/paidLinksApi";
import { CREATOR_STUDIO_URL } from "../../../app/constant";
import { useAllUploadsQuery } from "../api/myUploads";
import PaidProductModal from "../../paidLinks/components/PaidProductModal";
import { formatBytes } from "../../../shared/utils/formatBytes";

const PaidLinksTab = () => {
  const authUser = useSelector((s) => s.auth?.user);
  const { data, isLoading, refetch } = useListPaidProductsQuery({ limit: 50 });
  const { data: purchasesData, refetch: refetchPurchases } = useListMyPurchasesQuery();
  const { data: uploadsData } = useAllUploadsQuery({ page: 1, limit: 100 });
  const [deleteProduct] = useDeletePaidProductMutation();
  const [linkPurchases] = useLinkPurchasesToAccountMutation();

  // If account email is already verified, attach guest purchases for that email (no OTP).
  useEffect(() => {
    if (!authUser?.email || !authUser?.isEmailVerified) return;
    void linkPurchases({ email: authUser.email })
      .unwrap()
      .then((res) => {
        if (res?.linked > 0) refetchPurchases();
      })
      .catch(() => {
        /* ignore — no guest purchases or already linked */
      });
  }, [authUser?.email, authUser?.isEmailVerified, linkPurchases, refetchPurchases]);

  const [modalOpen, setModalOpen] = useState(false);
  const [selectedUpload, setSelectedUpload] = useState(null);
  const [editProduct, setEditProduct] = useState(null);
  const [copiedSlug, setCopiedSlug] = useState(null);

  const products = data?.data || [];
  const uploads = uploadsData?.data || [];

  const openCreate = () => {
    setEditProduct(null);
    setSelectedUpload(uploads[0] || null);
    setModalOpen(true);
  };

  const openEdit = (product) => {
    const upload = uploads.find((u) => u._id === product.transferId) || {
      _id: product.transferId,
      shortId: product.transferShortId,
      message: product.transferMessage,
    };
    setEditProduct(product);
    setSelectedUpload(upload);
    setModalOpen(true);
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Remove this paid link?")) return;
    await deleteProduct(id);
    refetch();
  };

  const copyPublicUrl = (slug) => {
    const url = `${window.location.origin}/paid/${slug}`;
    navigator.clipboard.writeText(url);
    setCopiedSlug(slug);
    setTimeout(() => setCopiedSlug(null), 2000);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Paid Links</h1>
          <p className="text-sm text-slate-500 dark:text-zinc-400 mt-1">
            Sell access to your uploads with a shareable checkout link.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <a
            href={`${CREATOR_STUDIO_URL}/showcases/new`}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-semibold"
          >
            <Film className="w-4 h-4" />
            New showcase (Creator Studio)
          </a>
          <button
            type="button"
            onClick={openCreate}
            disabled={!uploads.length}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 text-white text-sm font-semibold disabled:opacity-50"
          >
            <Plus className="w-4 h-4" /> Paid link from upload
          </button>
        </div>
      </div>

      {!uploads.length ? (
        <p className="text-sm text-amber-600 dark:text-amber-400">Upload a transfer first, then create a paid link from it.</p>
      ) : null}

      {isLoading ? (
        <div className="flex justify-center py-16">
          <Loader2 className="w-8 h-8 animate-spin text-indigo-600" />
        </div>
      ) : (
        <div className="grid gap-4">
          {products.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 dark:border-zinc-700 p-12 text-center text-slate-500">
              No paid links yet. Create one from an existing upload.
            </div>
          ) : (
            products.map((p) => (
              <div
                key={p._id}
                className="flex flex-wrap items-center gap-4 p-5 rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900"
              >
                <div className="w-10 h-10 rounded-lg bg-emerald-50 dark:bg-emerald-500/10 flex items-center justify-center">
                  <DollarSign className="w-5 h-5 text-emerald-600" />
                </div>
                <div className="flex-1 min-w-[200px]">
                  <p className="font-semibold text-slate-900 dark:text-white">{p.title}</p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    /paid/{p.slug} · {p.status} · {formatBytes(p.totalSize || 0)}
                  </p>
                </div>
                <p className="text-lg font-bold text-emerald-600">${Number(p.price).toFixed(2)}</p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => copyPublicUrl(p.slug)}
                    className="p-2 rounded-lg border border-slate-200 dark:border-zinc-700 text-slate-600"
                    title="Copy link"
                  >
                    <Copy className="w-4 h-4" />
                  </button>
                  <a
                    href={`/paid/${p.slug}`}
                    target="_blank"
                    rel="noreferrer"
                    className="p-2 rounded-lg border border-slate-200 dark:border-zinc-700 text-slate-600"
                  >
                    <ExternalLink className="w-4 h-4" />
                  </a>
                  <button
                    type="button"
                    onClick={() =>
                      p.kind === "showcase"
                        ? window.location.assign(
                            `${CREATOR_STUDIO_URL}/showcases/${encodeURIComponent(p._id)}/edit`
                          )
                        : openEdit(p)
                    }
                    className="p-2 rounded-lg border border-slate-200 dark:border-zinc-700"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button type="button" onClick={() => handleDelete(p._id)} className="p-2 rounded-lg border border-red-200 text-red-600">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
                {copiedSlug === p.slug ? (
                  <span className="text-xs text-emerald-600 w-full">Link copied!</span>
                ) : null}
              </div>
            ))
          )}
        </div>
      )}

      {(purchasesData?.data?.length > 0) && (
        <div className="mt-10">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white mb-1">My purchases</h2>
          <p className="text-sm text-slate-500 dark:text-zinc-400 mb-4">
            Content you bought on SendByCloud. Expired items stay in history but cannot be opened.
          </p>
          <div className="grid gap-3">
            {purchasesData.data.map((p) => {
              const kindLabel =
                p.kind === "showcase" ? "Showcase" : "Paid transfer";
              const expiryLabel = p.accessExpiryDate
                ? new Date(p.accessExpiryDate).toLocaleDateString()
                : "No expiry";
              return (
                <div
                  key={p._id}
                  className="flex flex-wrap items-center gap-4 p-4 rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900"
                >
                  <div className="w-14 h-14 rounded-lg bg-slate-100 dark:bg-zinc-800 overflow-hidden shrink-0 flex items-center justify-center">
                    {p.thumbnail ? (
                      <img src={p.thumbnail} alt="" className="w-full h-full object-cover" />
                    ) : (
                      <Film className="w-5 h-5 text-slate-400" />
                    )}
                  </div>
                  <div className="flex-1 min-w-[180px]">
                    <p className="font-medium text-slate-900 dark:text-white">{p.title || "Purchase"}</p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {kindLabel} · Purchased {new Date(p.createdAt).toLocaleDateString()} · Access until{" "}
                      {expiryLabel}
                    </p>
                    <span
                      className={[
                        "inline-flex mt-1.5 text-[11px] font-semibold uppercase tracking-wide px-2 py-0.5 rounded-full",
                        p.canAccess
                          ? "bg-emerald-500/12 text-emerald-700 dark:text-emerald-400"
                          : "bg-slate-500/10 text-slate-500",
                      ].join(" ")}
                    >
                      {p.accessLabel || (p.canAccess ? "Active" : "Expired")}
                    </span>
                  </div>
                  {p.canAccess && p.transferShortId ? (
                    <a
                      href={p.slug ? `/paid/${p.slug}` : `/transfer/${p.transferShortId}`}
                      className="text-sm font-semibold text-indigo-600 hover:underline"
                    >
                      {p.kind === "showcase" ? "Watch" : "Open"}
                    </a>
                  ) : (
                    <span className="text-sm text-slate-400">Locked</span>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      <PaidProductModal
        open={modalOpen}
        upload={selectedUpload}
        existingProduct={editProduct}
        onClose={(saved) => {
          setModalOpen(false);
          if (saved) refetch();
        }}
      />
    </div>
  );
};

export default PaidLinksTab;
