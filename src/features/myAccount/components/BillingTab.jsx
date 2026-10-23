import React, { useState } from "react";
import { Link } from "react-router-dom";
import { CreditCard, ExternalLink, Loader2, Sparkles } from "lucide-react";
import {
  useGetSubscriptionQuery,
  useCreatePortalSessionMutation,
  useGetPaymentHistoryQuery,
} from "../../pricing/api/paymentApi";
import Toast from "../../../shared/components/Toast";

const BillingTab = () => {
  const [toast, setToast] = useState(null);
  const { data: subData, isLoading: subLoading } = useGetSubscriptionQuery();
  const { data: historyData, isLoading: historyLoading } = useGetPaymentHistoryQuery();
  const [openPortal, { isLoading: portalLoading }] = useCreatePortalSessionMutation();

  const sub = subData?.subscription;
  const history = historyData?.history || [];

  const handlePortal = async () => {
    try {
      const res = await openPortal().unwrap();
      if (res?.url) window.location.href = res.url;
      else setToast({ type: "error", message: "Could not open billing portal." });
    } catch (err) {
      setToast({ type: "error", message: err?.data?.msg || "Billing portal unavailable." });
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 py-8">
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}

      <h1 className="text-2xl font-black text-[#2b3a8c] dark:text-white mb-2">Billing & plans</h1>
      <p className="text-sm text-gray-600 dark:text-zinc-400 mb-8">
        Manage your subscription, invoices, and payment method in Stripe.
      </p>

      <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 shadow-sm mb-8">
        {subLoading ? (
          <Loader2 className="w-6 h-6 animate-spin text-[#2b3a8c]" />
        ) : (
          <>
            <div className="flex items-start justify-between gap-4 flex-wrap">
              <div>
                <p className="text-xs font-bold uppercase text-slate-500 tracking-wider">Current plan</p>
                <p className="text-xl font-black text-gray-900 dark:text-white mt-1">
                  {sub?.planName || sub?.plan || "Registered Free"}
                </p>
                <p className="text-sm text-gray-600 dark:text-zinc-400 mt-1">
                  {sub?.userStorage || "15 GB"} storage
                  {sub?.billingCycle && sub.billingCycle !== "none" ? ` · ${sub.billingCycle}` : ""}
                </p>
                <p className="text-sm font-semibold mt-2 capitalize text-emerald-600 dark:text-emerald-400">
                  Status: {sub?.status || "none"}
                </p>
                {sub?.currentPeriodEnd && (
                  <p className="text-xs text-gray-500 mt-1">
                    Renews / ends: {new Date(sub.currentPeriodEnd).toLocaleDateString()}
                  </p>
                )}
              </div>
              <Link
                to="/pricing"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#F47920] text-white text-sm font-bold hover:bg-[#e06a10]"
              >
                <Sparkles className="w-4 h-4" /> Upgrade
              </Link>
            </div>

            {sub?.status === "active" && sub?.plan && sub.plan !== "free" ? (
              <button
                type="button"
                onClick={handlePortal}
                disabled={portalLoading}
                className="mt-6 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border-2 border-[#2b3a8c] text-[#2b3a8c] dark:text-blue-400 font-bold text-sm hover:bg-[#2b3a8c]/5 disabled:opacity-60"
              >
                {portalLoading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <CreditCard className="w-4 h-4" />
                )}
                Manage subscription
                <ExternalLink className="w-3.5 h-3.5 opacity-60" />
              </button>
            ) : (
              <p className="mt-4 text-sm text-gray-500">
                No active paid subscription.{" "}
                <Link to="/pricing" className="text-[#2b3a8c] dark:text-blue-400 font-semibold underline">
                  View plans
                </Link>
              </p>
            )}
          </>
        )}
      </div>

      <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-4">Payment history</h2>
      <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 overflow-hidden">
        {historyLoading ? (
          <div className="p-8 flex justify-center">
            <Loader2 className="w-6 h-6 animate-spin text-[#2b3a8c]" />
          </div>
        ) : history.length === 0 ? (
          <p className="p-6 text-sm text-gray-500">No payments yet.</p>
        ) : (
          <ul className="divide-y divide-slate-100 dark:divide-zinc-800">
            {history.slice(0, 10).map((row) => (
              <li key={row._id} className="px-6 py-4 flex justify-between items-center text-sm">
                <div>
                  <p className="font-semibold text-gray-900 dark:text-white capitalize">{row.planId}</p>
                  <p className="text-gray-500 text-xs">
                    {row.createdAt ? new Date(row.createdAt).toLocaleString() : ""}
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-bold text-gray-900 dark:text-white">
                    {(row.currency || "usd").toUpperCase()} {Number(row.amount || 0).toFixed(2)}
                  </p>
                  <p className="text-xs capitalize text-emerald-600">{row.status}</p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
};

export default BillingTab;
