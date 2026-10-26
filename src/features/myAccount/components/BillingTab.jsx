import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import {
  CreditCard,
  ExternalLink,
  HardDrive,
  History,
  Loader2,
  Plus,
  Receipt,
  Search,
  Sparkles,
  Trash2,
  Star,
  Wallet,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import {
  useGetSubscriptionQuery,
  useCreatePortalSessionMutation,
  useGetPaymentHistoryQuery,
  useGetPaymentMethodsQuery,
  useCreateSetupIntentMutation,
  useSetDefaultPaymentMethodMutation,
  useDetachPaymentMethodMutation,
} from "../../pricing/api/paymentApi";
import { useUserStorageQuery } from "../../auth/api/auth";
import Toast from "../../../shared/components/Toast";
import BillingAddCardModal from "./BillingAddCardModal";
import { formatPlanMoney } from "../../../shared/utils/formatMoney";
import { formatBytes } from "../../../shared/utils/formatBytes";
import { apiErrorMessage } from "../../../shared/utils/apiErrorMessage";

const PAGE_SIZE = 10;

const brandLabel = (brand) => {
  const b = String(brand || "card").toLowerCase();
  if (b === "amex") return "American Express";
  if (b === "mastercard") return "Mastercard";
  if (b === "visa") return "Visa";
  return b.charAt(0).toUpperCase() + b.slice(1);
};

const parseStorageString = (str) => {
  if (!str) return 0;
  const num = parseFloat(str);
  if (String(str).toUpperCase().includes("TB")) return num * 1024 * 1024 * 1024 * 1024;
  if (String(str).toUpperCase().includes("GB")) return num * 1024 * 1024 * 1024;
  if (String(str).toUpperCase().includes("MB")) return num * 1024 * 1024;
  return num;
};

const planStatusTone = (status) => {
  const s = String(status || "none").toLowerCase();
  if (s === "active") return "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-400 dark:border-emerald-900/50";
  if (s === "past_due" || s === "unpaid") return "bg-red-50 text-red-700 border-red-200 dark:bg-red-950/40 dark:text-red-400 dark:border-red-900/50";
  if (s === "canceled" || s === "cancelled") return "bg-slate-100 text-slate-600 border-slate-200 dark:bg-zinc-800 dark:text-zinc-400 dark:border-zinc-700";
  return "bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/30 dark:text-amber-400 dark:border-amber-900/40";
};

const paymentStatusBadge = (status) => {
  const s = String(status || "pending").toLowerCase();
  if (s === "succeeded") {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-400 dark:border-emerald-900/50">
        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
        Paid
      </span>
    );
  }
  if (s === "failed") {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-red-50 text-red-700 border border-red-200 dark:bg-red-950/40 dark:text-red-400 dark:border-red-900/50">
        Failed
      </span>
    );
  }
  if (s === "refunded") {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-slate-100 text-slate-600 border border-slate-200 dark:bg-zinc-800 dark:text-zinc-400 dark:border-zinc-700">
        Refunded
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-amber-50 text-amber-800 border border-amber-200 dark:bg-amber-950/30 dark:text-amber-400 dark:border-amber-900/40">
      Pending
    </span>
  );
};

const historyTypeLabel = (row) => {
  const cycle = row.billingCycle && row.billingCycle !== "none" ? row.billingCycle : "";
  if (cycle === "yearly") return "Renewal";
  if (cycle === "monthly") return "Subscription";
  return "Purchase";
};

const ProgressBar = ({ value, color = "#2b3a8c" }) => (
  <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-zinc-800 overflow-hidden">
    <motion.div
      initial={{ width: 0 }}
      animate={{ width: `${Math.min(100, Math.max(0, value))}%` }}
      transition={{ duration: 0.6, ease: "easeOut" }}
      className="h-full rounded-full"
      style={{ background: color }}
    />
  </div>
);

const BillingTab = () => {
  const [toast, setToast] = useState(null);
  const [addCardOpen, setAddCardOpen] = useState(false);
  const [setupSecret, setSetupSecret] = useState("");
  const [activeTab, setActiveTab] = useState("history");
  const [historySearch, setHistorySearch] = useState("");
  const [historyPage, setHistoryPage] = useState(1);

  const { data: subData, isLoading: subLoading } = useGetSubscriptionQuery();
  const { data: historyData, isLoading: historyLoading } = useGetPaymentHistoryQuery();
  const { data: pmData, isLoading: pmLoading, refetch: refetchPm } = useGetPaymentMethodsQuery();
  const { data: storageData, isLoading: storageLoading } = useUserStorageQuery();
  const [openPortal, { isLoading: portalLoading }] = useCreatePortalSessionMutation();
  const [createSetupIntent] = useCreateSetupIntentMutation();
  const [setDefaultPm, { isLoading: settingDefault }] = useSetDefaultPaymentMethodMutation();
  const [detachPm, { isLoading: detaching }] = useDetachPaymentMethodMutation();

  const sub = subData?.subscription;
  const history = historyData?.history || [];
  const paymentMethods = pmData?.paymentMethods || [];
  const canManageBilling = pmData?.canManage !== false && !sub?.isTeamMember;

  const storageLimitStr = sub?.userStorage || storageData?.userStorage || "15 GB";
  const quotaBytes =
    storageData?.teamQuotaBytes ??
    storageData?.personalQuotaBytes ??
    parseStorageString(storageLimitStr);
  const usedBytes =
    storageData?.teamPoolUsedBytes ?? storageData?.personalStorageUsed ?? storageData?.storage ?? 0;
  const storagePct = quotaBytes > 0 ? Math.min(100, (usedBytes / quotaBytes) * 100) : 0;

  useEffect(() => {
    const onToast = (e) => {
      if (e.detail?.message) setToast({ type: e.detail.type || "error", message: e.detail.message });
    };
    window.addEventListener("billing-toast", onToast);
    return () => window.removeEventListener("billing-toast", onToast);
  }, []);

  useEffect(() => {
    setHistoryPage(1);
  }, [historySearch]);

  const filteredHistory = useMemo(() => {
    const q = historySearch.trim().toLowerCase();
    if (!q) return history;
    return history.filter((row) => {
      const plan = String(row.planId || "").toLowerCase();
      const status = String(row.status || "").toLowerCase();
      const inv = String(row.stripeInvoiceId || row._id || "").toLowerCase();
      const date = row.createdAt ? new Date(row.createdAt).toLocaleString().toLowerCase() : "";
      return plan.includes(q) || status.includes(q) || inv.includes(q) || date.includes(q);
    });
  }, [history, historySearch]);

  const totalPages = Math.max(1, Math.ceil(filteredHistory.length / PAGE_SIZE));
  const safePage = Math.min(historyPage, totalPages);
  const pageRows = filteredHistory.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const handlePortal = async () => {
    try {
      const res = await openPortal().unwrap();
      if (res?.url) window.location.href = res.url;
      else setToast({ type: "error", message: "Could not open billing portal." });
    } catch (err) {
      setToast({ type: "error", message: err?.data?.msg || "Billing portal unavailable." });
    }
  };

  const openAddCard = async () => {
    setAddCardOpen(true);
    setSetupSecret("");
    try {
      const res = await createSetupIntent().unwrap();
      if (!res?.clientSecret) {
        setAddCardOpen(false);
        setToast({ type: "error", message: "Stripe did not return a setup token." });
        return;
      }
      setSetupSecret(res.clientSecret);
    } catch (err) {
      setAddCardOpen(false);
      setToast({
        type: "error",
        message: apiErrorMessage(err, "Could not start card setup."),
      });
    }
  };

  const closeAddCard = () => {
    setAddCardOpen(false);
    setSetupSecret("");
  };

  const onCardSaved = () => {
    closeAddCard();
    refetchPm();
    setToast({ type: "success", message: "Payment method saved." });
  };

  const handleSetDefault = async (paymentMethodId) => {
    try {
      await setDefaultPm({ paymentMethodId }).unwrap();
      setToast({ type: "success", message: "Default card updated." });
    } catch (err) {
      setToast({ type: "error", message: err?.data?.msg || "Could not update default card." });
    }
  };

  const handleRemove = async (pm) => {
    const label = `${brandLabel(pm.brand)} •••• ${pm.last4}`;
    if (!window.confirm(`Remove ${label}?`)) return;
    try {
      await detachPm(pm.id).unwrap();
      setToast({ type: "success", message: "Card removed." });
    } catch (err) {
      setToast({ type: "error", message: err?.data?.msg || "Could not remove card." });
    }
  };

  const cardBusy = settingDefault || detaching;
  const cycleLabel =
    sub?.billingCycle && sub.billingCycle !== "none"
      ? sub.billingCycle.charAt(0).toUpperCase() + sub.billingCycle.slice(1)
      : "Free";

  const tabs = [
    { id: "history", label: "Billing history", icon: History },
    { id: "methods", label: "Payment methods", icon: CreditCard },
  ];

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}

      <BillingAddCardModal
        open={addCardOpen}
        clientSecret={setupSecret}
        onClose={closeAddCard}
        onSaved={onCardSaved}
      />

      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-8">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-[#2b3a8c] dark:text-white tracking-tight">
            Billing
          </h1>
          <p className="text-sm text-gray-600 dark:text-zinc-400 mt-1 max-w-xl">
            Manage your subscription, payment methods, and invoice history in one place.
          </p>
        </div>
        {canManageBilling && sub?.status === "active" && sub?.plan && sub.plan !== "free" && (
          <button
            type="button"
            onClick={handlePortal}
            disabled={portalLoading}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 text-[#2b3a8c] dark:text-blue-400 font-bold text-sm hover:bg-slate-50 dark:hover:bg-zinc-800 disabled:opacity-60 shadow-sm"
          >
            {portalLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <ExternalLink className="w-4 h-4" />}
            Billing portal
          </button>
        )}
      </div>

      {/* Plan summary cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-8">
        <section className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 shadow-sm">
          {subLoading ? (
            <div className="py-8 flex justify-center">
              <Loader2 className="w-6 h-6 animate-spin text-[#2b3a8c]" />
            </div>
          ) : (
            <>
              <div className="flex items-start justify-between gap-3 flex-wrap mb-5">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2 className="text-lg font-black text-gray-900 dark:text-white">
                      {sub?.planName || sub?.plan || "Registered Free"}
                    </h2>
                    <span className="text-[11px] font-bold uppercase tracking-wide px-2 py-0.5 rounded-md bg-slate-100 dark:bg-zinc-800 text-slate-600 dark:text-zinc-400">
                      {cycleLabel}
                    </span>
                  </div>
                  <p className="text-sm text-gray-500 dark:text-zinc-400 mt-1">
                    {sub?.userStorage || "15 GB"} included storage
                  </p>
                </div>
                <span
                  className={`text-[11px] font-bold uppercase tracking-wide px-2.5 py-1 rounded-full border capitalize ${planStatusTone(sub?.status)}`}
                >
                  {sub?.status || "none"}
                </span>
              </div>

              <div className="space-y-2 mb-4">
                <div className="flex justify-between text-xs font-semibold text-gray-600 dark:text-zinc-400">
                  <span className="flex items-center gap-1.5">
                    <HardDrive className="w-3.5 h-3.5 text-[#2b3a8c]" />
                    Storage used
                  </span>
                  <span className="text-gray-900 dark:text-white">
                    {storageLoading ? "…" : formatBytes(usedBytes)}{" "}
                    <span className="text-gray-400 dark:text-zinc-500 font-medium">/ {storageLimitStr}</span>
                  </span>
                </div>
                <ProgressBar value={storagePct} color="#2b3a8c" />
                <p className="text-[11px] text-gray-400 dark:text-zinc-500">{storagePct.toFixed(1)}% of plan quota</p>
              </div>

              <div className="flex items-center justify-between gap-3 pt-4 border-t border-slate-100 dark:border-zinc-800 flex-wrap">
                <p className="text-xs text-gray-500 dark:text-zinc-400">
                  {sub?.currentPeriodEnd
                    ? `Renews ${new Date(sub.currentPeriodEnd).toLocaleDateString(undefined, {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })}`
                    : "No renewal date"}
                  {sub?.cancelAtPeriodEnd ? " · Cancels at period end" : ""}
                </p>
                {!sub?.isTeamMember && (
                  <Link
                    to="/pricing"
                    className="inline-flex items-center gap-1.5 text-sm font-bold text-[#F47920] hover:text-[#e06a10]"
                  >
                    <Sparkles className="w-4 h-4" />
                    Manage plan
                  </Link>
                )}
              </div>

              {sub?.isTeamMember && (
                <p className="text-xs text-amber-600 dark:text-amber-400 mt-3 rounded-xl bg-amber-50 dark:bg-amber-950/20 border border-amber-100 dark:border-amber-900/30 px-3 py-2">
                  You&apos;re on a team plan — billing is managed by the account owner.
                </p>
              )}
            </>
          )}
        </section>

        <section className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 shadow-sm flex flex-col">
          <div className="flex items-center gap-2 mb-2">
            <Wallet className="w-5 h-5 text-[#2b3a8c]" />
            <h2 className="text-lg font-bold text-gray-900 dark:text-white">Payments & cards</h2>
          </div>
          <p className="text-xs text-gray-500 dark:text-zinc-400 mb-5 flex-1">
            Cards on file are used for subscription renewals. View receipts and update billing details in the Stripe
            customer portal when you have an active paid plan.
          </p>

          <div className="grid grid-cols-2 gap-3 mb-5">
            <div className="rounded-xl bg-slate-50 dark:bg-zinc-950/50 border border-slate-100 dark:border-zinc-800 p-4">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Saved cards</p>
              <p className="text-2xl font-black text-gray-900 dark:text-white mt-1">
                {pmLoading ? "—" : paymentMethods.length}
              </p>
            </div>
            <div className="rounded-xl bg-slate-50 dark:bg-zinc-950/50 border border-slate-100 dark:border-zinc-800 p-4">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Invoices</p>
              <p className="text-2xl font-black text-gray-900 dark:text-white mt-1">
                {historyLoading ? "—" : history.length}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {canManageBilling && (
              <button
                type="button"
                onClick={() => {
                  setActiveTab("methods");
                  openAddCard();
                }}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#2b3a8c] text-white text-sm font-bold hover:bg-[#243074]"
              >
                <Plus className="w-4 h-4" />
                Add card
              </button>
            )}
            {canManageBilling && (!sub?.status || sub.status !== "active" || sub.plan === "free") && (
              <Link
                to="/pricing"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#F47920] text-white text-sm font-bold hover:bg-[#e06a10]"
              >
                View plans
              </Link>
            )}
          </div>
        </section>
      </div>

      {/* Tabs */}
      <nav className="inline-flex items-center gap-1 p-1 mb-6 rounded-2xl bg-slate-100 dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800">
        {tabs.map(({ id, label, icon: Icon }) => {
          const active = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setActiveTab(id)}
              className={`relative px-4 sm:px-5 py-2.5 rounded-xl text-[13px] font-bold flex items-center gap-2 transition-colors ${
                active ? "text-gray-900 dark:text-white" : "text-gray-500 dark:text-zinc-400 hover:text-gray-700 dark:hover:text-zinc-300"
              }`}
            >
              {active && (
                <motion.div
                  layoutId="billingTabActive"
                  className="absolute inset-0 bg-white dark:bg-zinc-800 rounded-xl shadow-sm border border-slate-200/60 dark:border-zinc-700"
                  style={{ zIndex: 0 }}
                  transition={{ type: "spring", stiffness: 400, damping: 35 }}
                />
              )}
              <Icon className="w-4 h-4 relative z-10" />
              <span className="relative z-10">{label}</span>
            </button>
          );
        })}
      </nav>

      {activeTab === "history" && (
        <section className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-sm overflow-hidden">
          <div className="px-5 sm:px-6 py-5 border-b border-slate-100 dark:border-zinc-800 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h2 className="text-base font-black text-gray-900 dark:text-white">Billing history</h2>
              <p className="text-xs text-gray-500 dark:text-zinc-400 mt-0.5">
                Payments and renewals for your SendByCloud subscription.
              </p>
            </div>
            <div className="relative w-full sm:w-72">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="search"
                value={historySearch}
                onChange={(e) => setHistorySearch(e.target.value)}
                placeholder="Search invoices…"
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-950 text-sm font-medium text-gray-900 dark:text-white placeholder:text-gray-400 outline-none focus:border-[#2b3a8c] focus:ring-2 focus:ring-[#2b3a8c]/10"
              />
            </div>
          </div>

          {historyLoading ? (
            <div className="p-12 flex justify-center">
              <Loader2 className="w-6 h-6 animate-spin text-[#2b3a8c]" />
            </div>
          ) : filteredHistory.length === 0 ? (
            <div className="p-12 text-center">
              <Receipt className="w-10 h-10 text-slate-300 dark:text-zinc-600 mx-auto mb-3" />
              <p className="text-sm font-semibold text-gray-700 dark:text-zinc-300">No payments yet</p>
              <p className="text-xs text-gray-500 dark:text-zinc-500 mt-1">
                {historySearch ? "Try a different search term." : "Your invoices will appear here after checkout."}
              </p>
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full text-left min-w-[640px]">
                  <thead>
                    <tr className="bg-slate-50/80 dark:bg-zinc-950/50 border-b border-slate-100 dark:border-zinc-800">
                      <th className="px-5 sm:px-6 py-3.5 text-[11px] font-black uppercase tracking-wider text-slate-500">
                        Invoice
                      </th>
                      <th className="px-4 py-3.5 text-[11px] font-black uppercase tracking-wider text-slate-500">
                        Plan
                      </th>
                      <th className="px-4 py-3.5 text-[11px] font-black uppercase tracking-wider text-slate-500">
                        Type
                      </th>
                      <th className="px-4 py-3.5 text-[11px] font-black uppercase tracking-wider text-slate-500">
                        Amount
                      </th>
                      <th className="px-4 py-3.5 text-[11px] font-black uppercase tracking-wider text-slate-500">
                        Status
                      </th>
                      <th className="px-5 sm:px-6 py-3.5 text-[11px] font-black uppercase tracking-wider text-slate-500">
                        Date
                      </th>
                      <th className="px-4 py-3.5 text-[11px] font-black uppercase tracking-wider text-slate-500 text-right">
                        Receipt
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-zinc-800">
                    {pageRows.map((row) => {
                      const invLabel = row.stripeInvoiceId
                        ? `#${String(row.stripeInvoiceId).slice(-8).toUpperCase()}`
                        : `#${String(row._id).slice(-8).toUpperCase()}`;
                      const receipt = row.receiptUrl || row.invoiceUrl;
                      return (
                        <tr key={row._id} className="hover:bg-slate-50/50 dark:hover:bg-zinc-950/30 transition-colors">
                          <td className="px-5 sm:px-6 py-4">
                            <p className="text-sm font-bold text-gray-900 dark:text-white">{invLabel}</p>
                            <p className="text-[11px] text-gray-400 dark:text-zinc-500 capitalize">{row.planId} plan</p>
                          </td>
                          <td className="px-4 py-4 text-sm font-semibold text-gray-700 dark:text-zinc-300 capitalize">
                            {row.planId}
                          </td>
                          <td className="px-4 py-4">
                            <span className="text-[11px] font-bold px-2 py-1 rounded-md bg-[#2b3a8c]/10 text-[#2b3a8c] dark:text-blue-400">
                              {historyTypeLabel(row)}
                            </span>
                          </td>
                          <td className="px-4 py-4 text-sm font-black text-gray-900 dark:text-white">
                            {formatPlanMoney((row.currency || "USD").toUpperCase(), Number(row.amount || 0))}
                          </td>
                          <td className="px-4 py-4">{paymentStatusBadge(row.status)}</td>
                          <td className="px-5 sm:px-6 py-4 text-sm text-gray-600 dark:text-zinc-400 whitespace-nowrap">
                            {row.createdAt
                              ? new Date(row.createdAt).toLocaleString(undefined, {
                                  day: "numeric",
                                  month: "short",
                                  year: "numeric",
                                  hour: "2-digit",
                                  minute: "2-digit",
                                })
                              : "—"}
                          </td>
                          <td className="px-4 py-4 text-right">
                            {receipt ? (
                              <a
                                href={receipt}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-xs font-bold text-[#2b3a8c] dark:text-blue-400 hover:underline"
                              >
                                View
                                <ExternalLink className="w-3 h-3" />
                              </a>
                            ) : (
                              <span className="text-xs text-gray-300 dark:text-zinc-600">—</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div className="px-5 sm:px-6 py-4 border-t border-slate-100 dark:border-zinc-800 flex flex-col sm:flex-row items-center justify-between gap-3">
                <p className="text-xs text-gray-500 dark:text-zinc-400">
                  Page {safePage} of {totalPages} · {filteredHistory.length} record
                  {filteredHistory.length === 1 ? "" : "s"}
                </p>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    disabled={safePage <= 1}
                    onClick={() => setHistoryPage((p) => Math.max(1, p - 1))}
                    className="p-2 rounded-lg border border-slate-200 dark:border-zinc-700 disabled:opacity-40 hover:bg-slate-50 dark:hover:bg-zinc-800"
                    aria-label="Previous page"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    disabled={safePage >= totalPages}
                    onClick={() => setHistoryPage((p) => Math.min(totalPages, p + 1))}
                    className="p-2 rounded-lg border border-slate-200 dark:border-zinc-700 disabled:opacity-40 hover:bg-slate-50 dark:hover:bg-zinc-800"
                    aria-label="Next page"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </>
          )}
        </section>
      )}

      {activeTab === "methods" && (
        <section className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 shadow-sm">
          <div className="flex items-start justify-between gap-4 flex-wrap mb-6">
            <div>
              <h2 className="text-base font-black text-gray-900 dark:text-white">Payment methods</h2>
              <p className="text-xs text-gray-500 dark:text-zinc-400 mt-0.5">
                Cards on file for subscriptions and renewals.
              </p>
            </div>
            {canManageBilling && (
              <button
                type="button"
                onClick={openAddCard}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#2b3a8c] text-white text-sm font-bold hover:bg-[#243074]"
              >
                <Plus className="w-4 h-4" />
                Add card
              </button>
            )}
          </div>

          {!canManageBilling ? (
            <p className="text-sm text-gray-500 dark:text-zinc-400 rounded-xl border border-dashed border-slate-200 dark:border-zinc-700 p-8 text-center">
              Only the team owner can add or remove payment methods.
            </p>
          ) : pmLoading ? (
            <div className="py-10 flex justify-center">
              <Loader2 className="w-6 h-6 animate-spin text-[#2b3a8c]" />
            </div>
          ) : paymentMethods.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 dark:border-zinc-700 p-10 text-center">
              <CreditCard className="w-10 h-10 text-slate-300 dark:text-zinc-600 mx-auto mb-3" />
              <p className="text-sm font-semibold text-gray-700 dark:text-zinc-300">No cards saved yet</p>
              <button
                type="button"
                onClick={openAddCard}
                className="mt-3 text-sm font-bold text-[#2b3a8c] dark:text-blue-400 hover:underline"
              >
                Add your first card
              </button>
            </div>
          ) : (
            <ul className="space-y-3">
              {paymentMethods.map((pm) => (
                <li
                  key={pm.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-100 dark:border-zinc-800 px-4 py-4 bg-slate-50/60 dark:bg-zinc-950/40 hover:border-[#2b3a8c]/20 transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-11 h-11 rounded-xl bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 flex items-center justify-center shrink-0">
                      <CreditCard className="w-5 h-5 text-[#2b3a8c]" />
                    </div>
                    <div>
                      <p className="font-bold text-gray-900 dark:text-white text-sm">
                        {brandLabel(pm.brand)} •••• {pm.last4}
                        {pm.isDefault && (
                          <span className="ml-2 text-[10px] uppercase font-black tracking-wide text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/30 px-1.5 py-0.5 rounded">
                            Default
                          </span>
                        )}
                      </p>
                      <p className="text-xs text-gray-500 dark:text-zinc-400">
                        Expires {String(pm.expMonth).padStart(2, "0")}/{pm.expYear}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {!pm.isDefault && (
                      <button
                        type="button"
                        disabled={cardBusy}
                        onClick={() => handleSetDefault(pm.id)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold border border-slate-200 dark:border-zinc-700 text-gray-700 dark:text-zinc-300 hover:bg-white dark:hover:bg-zinc-800 disabled:opacity-50"
                      >
                        <Star className="w-3.5 h-3.5" />
                        Make default
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={cardBusy}
                      onClick={() => handleRemove(pm)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold text-red-600 dark:text-red-400 border border-red-200 dark:border-red-900/50 hover:bg-red-50 dark:hover:bg-red-950/30 disabled:opacity-50"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Remove
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}

          {canManageBilling && sub?.status === "active" && sub?.plan && sub.plan !== "free" && (
            <div className="mt-8 pt-6 border-t border-slate-100 dark:border-zinc-800">
              <p className="text-xs text-gray-500 dark:text-zinc-400 mb-3">
                Need to cancel, switch billing cycle, or download PDF invoices?
              </p>
              <button
                type="button"
                onClick={handlePortal}
                disabled={portalLoading}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border-2 border-[#2b3a8c] text-[#2b3a8c] dark:text-blue-400 font-bold text-sm hover:bg-[#2b3a8c]/5 disabled:opacity-60"
              >
                {portalLoading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <ExternalLink className="w-4 h-4" />
                )}
                Open Stripe billing portal
              </button>
            </div>
          )}
        </section>
      )}
    </div>
  );
};

export default BillingTab;
