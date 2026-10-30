import React, { useEffect, useMemo, useState } from "react";
import { Link, Navigate } from "react-router-dom";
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
  useGetCreditsQuery,
} from "../../pricing/api/paymentApi";
import { useUserStorageQuery } from "../../auth/api/auth";
import Toast from "../../../shared/components/Toast";
import BillingAddCardModal from "./BillingAddCardModal";
import { formatPlanMoney } from "../../../shared/utils/formatMoney";
import { formatBytes } from "../../../shared/utils/formatBytes";
import { apiErrorMessage } from "../../../shared/utils/apiErrorMessage";
import { useBillingAccess } from "../hooks/useBillingAccess";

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
  if (s === "active") {
    return "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-400 dark:border-emerald-900/50";
  }
  if (s === "past_due" || s === "unpaid") {
    return "bg-red-50 text-red-700 border-red-200 dark:bg-red-950/40 dark:text-red-400 dark:border-red-900/50";
  }
  if (s === "canceled" || s === "cancelled") {
    return "bg-slate-100 text-slate-600 border-slate-200 dark:bg-zinc-800 dark:text-zinc-400 dark:border-zinc-700";
  }
  return "bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/30 dark:text-amber-400 dark:border-amber-900/40";
};

const paymentStatusBadge = (status) => {
  const s = String(status || "pending").toLowerCase();
  if (s === "succeeded") {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-400 dark:border-emerald-900/50">
        Paid
      </span>
    );
  }
  if (s === "failed") {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-red-50 text-red-700 border border-red-200 dark:bg-red-950/40 dark:text-red-400 dark:border-red-900/50">
        Failed
      </span>
    );
  }
  if (s === "refunded") {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-600 border border-slate-200 dark:bg-zinc-800 dark:text-zinc-400 dark:border-zinc-700">
        Refunded
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-amber-50 text-amber-800 border border-amber-200 dark:bg-amber-950/30 dark:text-amber-400 dark:border-amber-900/40">
      Pending
    </span>
  );
};

const ProgressBar = ({ value, color = "#2b3a8c" }) => (
  <div className="h-1.5 w-full rounded-full bg-slate-100 dark:bg-zinc-800 overflow-hidden">
    <motion.div
      initial={{ width: 0 }}
      animate={{ width: `${Math.min(100, Math.max(0, value))}%` }}
      transition={{ duration: 0.5, ease: "easeOut" }}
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

  const { teamOnlyNoBilling, personalSub, isTeamMember, isLoading: accessLoading } = useBillingAccess();

  const { data: storageData, isLoading: storageLoading } = useUserStorageQuery();
  const { data: subData, isLoading: subLoading } = useGetSubscriptionQuery();

  const { data: historyData, isLoading: historyLoading } = useGetPaymentHistoryQuery(undefined, {
    skip: teamOnlyNoBilling,
  });
  const { data: pmData, isLoading: pmLoading, refetch: refetchPm } = useGetPaymentMethodsQuery(undefined, {
    skip: teamOnlyNoBilling,
  });
  const [openPortal, { isLoading: portalLoading }] = useCreatePortalSessionMutation();
  const [createSetupIntent] = useCreateSetupIntentMutation();
  const [setDefaultPm, { isLoading: settingDefault }] = useSetDefaultPaymentMethodMutation();
  const [detachPm, { isLoading: detaching }] = useDetachPaymentMethodMutation();
  const { data: creditsData } = useGetCreditsQuery(undefined, { skip: teamOnlyNoBilling });

  const sub = subData?.subscription;
  const hasDualPlans = Boolean(personalSub) && Boolean(isTeamMember);
  const billingSub = hasDualPlans ? personalSub : sub;
  const availableCredit = creditsData?.availableTotal ?? billingSub?.creditBalance ?? sub?.creditBalance ?? 0;
  const history = historyData?.history || [];
  const paymentMethods = pmData?.paymentMethods || [];
  const canManageBilling = pmData?.canManage !== false;

  const storageLimitStr =
    billingSub?.userStorage || personalSub?.userStorage || sub?.userStorage || storageData?.userStorage || "15 GB";
  const quotaBytes = storageData?.personalQuotaBytes ?? parseStorageString(storageLimitStr);
  const usedBytes = storageData?.personalStorageUsed ?? 0;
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

  if (!accessLoading && teamOnlyNoBilling) {
    return <Navigate to="/my-account/sub-users" replace />;
  }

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
    if (!window.confirm("Remove this payment method?")) return;
    try {
      await detachPm(pm.id).unwrap();
      setToast({ type: "success", message: "Card removed." });
    } catch (err) {
      setToast({ type: "error", message: err?.data?.msg || "Could not remove card." });
    }
  };

  const cardBusy = settingDefault || detaching;

  const cycleLabel =
    billingSub?.billingCycle && billingSub.billingCycle !== "none"
      ? billingSub.billingCycle.charAt(0).toUpperCase() + billingSub.billingCycle.slice(1)
      : "Free";

  const statusLabel = billingSub?.status || sub?.status || "none";
  const planLoading = subLoading || accessLoading;

  const tabs = [
    { id: "history", label: "Invoices", icon: History },
    { id: "methods", label: "Payment methods", icon: CreditCard },
  ];

  const effectivePlanId = billingSub?.plan || sub?.plan;
  const effectiveStatus = billingSub?.status || sub?.status;
  const showPortal =
    canManageBilling &&
    effectiveStatus === "active" &&
    effectivePlanId &&
    effectivePlanId !== "free";

  return (
    <div className="max-w-4xl mx-auto w-full">
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}

      <BillingAddCardModal
        open={addCardOpen}
        clientSecret={setupSecret}
        onClose={closeAddCard}
        onSaved={onCardSaved}
      />

      <header className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 mb-8">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">Billing</h1>
          <p className="text-sm text-slate-600 dark:text-zinc-400 mt-1 max-w-lg leading-relaxed">
            {hasDualPlans
              ? "Your personal subscription and payment details. Team pool billing is managed by your workspace owner."
              : "Subscription, invoices, and payment methods for your account."}
          </p>
        </div>
        {showPortal && (
          <button
            type="button"
            onClick={handlePortal}
            disabled={portalLoading}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#2b3a8c] text-white text-sm font-semibold hover:bg-[#243074] disabled:opacity-60 shrink-0"
          >
            {portalLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <ExternalLink className="w-4 h-4" />}
            Manage in Stripe
          </button>
        )}
      </header>

      {hasDualPlans && (
        <p className="mb-6 text-sm text-slate-600 dark:text-zinc-400 rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50/80 dark:bg-zinc-800/30 px-4 py-3">
          You&apos;re on a team shared pool.{" "}
          <Link to="/my-account/sub-users" className="font-semibold text-[#2b3a8c] dark:text-blue-400 hover:underline">
            View team usage
          </Link>
        </p>
      )}

      {Number(availableCredit) > 0 && (
        <div className="mb-6 flex items-center justify-between gap-4 rounded-xl border border-[#2b3a8c]/15 dark:border-blue-900/40 bg-[#2b3a8c]/5 dark:bg-blue-950/20 px-5 py-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-[#2b3a8c] dark:text-blue-400">
              Account credit
            </p>
            <p className="text-xl font-bold text-slate-900 dark:text-white mt-0.5">
              ${Number(availableCredit).toFixed(2)}
            </p>
            <p className="text-xs text-slate-500 dark:text-zinc-500 mt-1">Applied automatically on your next invoice.</p>
          </div>
        </div>
      )}

      <section className="mb-8 rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 p-5 sm:p-6">
        {planLoading ? (
          <div className="py-6 flex justify-center">
            <Loader2 className="w-6 h-6 animate-spin text-[#2b3a8c] dark:text-blue-400" />
          </div>
        ) : (
          <>
            <div className="flex flex-wrap items-start justify-between gap-3 mb-5">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-zinc-500">
                  Current plan
                </p>
                <h2 className="text-lg font-semibold text-slate-900 dark:text-white mt-1">
                  {billingSub?.planName || billingSub?.plan || sub?.planName || "Registered Free"}
                </h2>
                <p className="text-sm text-slate-500 dark:text-zinc-400 mt-0.5">
                  {cycleLabel} · {storageLimitStr} storage
                </p>
              </div>
              <span
                className={`text-[11px] font-semibold uppercase tracking-wide px-2.5 py-1 rounded-full border capitalize ${planStatusTone(billingSub?.status || sub?.status)}`}
              >
                {statusLabel}
              </span>
            </div>

            <div className="space-y-2">
              <div className="flex justify-between text-xs font-medium text-slate-600 dark:text-zinc-400">
                <span className="flex items-center gap-1.5">
                  <HardDrive className="w-3.5 h-3.5" />
                  Storage used
                </span>
                <span className="text-slate-900 dark:text-white tabular-nums">
                  {storageLoading ? "…" : `${formatBytes(usedBytes)} / ${storageLimitStr}`}
                </span>
              </div>
              <ProgressBar value={storagePct} />
            </div>

            <div className="mt-5 pt-5 border-t border-slate-100 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs text-slate-500 dark:text-zinc-400">
                {billingSub?.currentPeriodEnd
                  ? `Renews ${new Date(billingSub.currentPeriodEnd).toLocaleDateString(undefined, {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                    })}`
                  : "No active renewal"}
                {billingSub?.cancelAtPeriodEnd ? " · Cancels at period end" : ""}
              </p>
              <Link
                to="/pricing"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#F47920] hover:text-[#e06a10]"
              >
                <Sparkles className="w-4 h-4" />
                Change plan
              </Link>
            </div>
          </>
        )}
      </section>

      <nav className="flex gap-1 p-1 mb-6 rounded-xl bg-slate-100 dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 w-full sm:w-auto sm:inline-flex">
        {tabs.map(({ id, label, icon: Icon }) => {
          const active = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setActiveTab(id)}
              className={`relative flex-1 sm:flex-none px-4 py-2.5 rounded-lg text-sm font-semibold flex items-center justify-center gap-2 transition-colors ${
                active ? "text-slate-900 dark:text-white" : "text-slate-500 dark:text-zinc-400 hover:text-slate-700"
              }`}
            >
              {active && (
                <motion.div
                  layoutId="billingTabActive"
                  className="absolute inset-0 bg-white dark:bg-zinc-800 rounded-lg shadow-sm border border-slate-200/60 dark:border-zinc-700"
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
        <section className="rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 dark:border-zinc-800 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Invoice history</h2>
              <p className="text-xs text-slate-500 dark:text-zinc-500 mt-0.5">Payments and subscription renewals.</p>
            </div>
            <div className="relative w-full sm:w-64">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="search"
                value={historySearch}
                onChange={(e) => setHistorySearch(e.target.value)}
                placeholder="Search…"
                className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-950 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 outline-none focus:border-[#2b3a8c] focus:ring-2 focus:ring-[#2b3a8c]/10"
              />
            </div>
          </div>

          {historyLoading ? (
            <div className="p-12 flex justify-center">
              <Loader2 className="w-6 h-6 animate-spin text-[#2b3a8c] dark:text-blue-400" />
            </div>
          ) : filteredHistory.length === 0 ? (
            <div className="p-12 text-center">
              <Receipt className="w-9 h-9 text-slate-300 dark:text-zinc-600 mx-auto mb-3" />
              <p className="text-sm font-medium text-slate-700 dark:text-zinc-300">No invoices yet</p>
              <p className="text-xs text-slate-500 dark:text-zinc-500 mt-1">
                {historySearch ? "Try another search." : "Invoices appear here after you subscribe."}
              </p>
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full text-left min-w-[560px]">
                  <thead>
                    <tr className="border-b border-slate-100 dark:border-zinc-800 text-xs font-semibold uppercase tracking-wide text-slate-500">
                      <th className="px-5 py-3">Reference</th>
                      <th className="px-4 py-3">Plan</th>
                      <th className="px-4 py-3">Amount</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3">Date</th>
                      <th className="px-5 py-3 text-right">Receipt</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-zinc-800 text-sm">
                    {pageRows.map((row) => {
                      const invLabel = row.stripeInvoiceId
                        ? String(row.stripeInvoiceId).slice(-8).toUpperCase()
                        : String(row._id).slice(-8).toUpperCase();
                      const receipt = row.receiptUrl || row.invoiceUrl;
                      return (
                        <tr key={row._id} className="hover:bg-slate-50/80 dark:hover:bg-zinc-950/40">
                          <td className="px-5 py-3.5 font-medium text-slate-900 dark:text-white">{invLabel}</td>
                          <td className="px-4 py-3.5 capitalize text-slate-700 dark:text-zinc-300">{row.planId}</td>
                          <td className="px-4 py-3.5 font-medium text-slate-900 dark:text-white tabular-nums">
                            {formatPlanMoney((row.currency || "USD").toUpperCase(), Number(row.amount || 0))}
                          </td>
                          <td className="px-4 py-3.5">{paymentStatusBadge(row.status)}</td>
                          <td className="px-4 py-3.5 text-slate-600 dark:text-zinc-400 whitespace-nowrap text-xs">
                            {row.createdAt
                              ? new Date(row.createdAt).toLocaleDateString(undefined, {
                                  day: "numeric",
                                  month: "short",
                                  year: "numeric",
                                })
                              : "—"}
                          </td>
                          <td className="px-5 py-3.5 text-right">
                            {receipt ? (
                              <a
                                href={receipt}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-xs font-semibold text-[#2b3a8c] dark:text-blue-400 hover:underline inline-flex items-center gap-1"
                              >
                                Open
                                <ExternalLink className="w-3 h-3" />
                              </a>
                            ) : (
                              <span className="text-xs text-slate-300 dark:text-zinc-600">—</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div className="px-5 py-3 border-t border-slate-100 dark:border-zinc-800 flex items-center justify-between gap-3">
                <p className="text-xs text-slate-500 dark:text-zinc-500">
                  Page {safePage} of {totalPages}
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
        <section className="rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 p-5 sm:p-6">
          <div className="flex items-start justify-between gap-4 flex-wrap mb-5">
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Saved cards</h2>
              <p className="text-xs text-slate-500 dark:text-zinc-500 mt-0.5">
                Used for subscription renewals. Managed securely via Stripe.
              </p>
            </div>
            {canManageBilling && (
              <button
                type="button"
                onClick={openAddCard}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#2b3a8c] text-white text-sm font-bold hover:bg-[#243074]"
              >
                <Plus className="w-4 h-4" />
                Add card
              </button>
            )}
          </div>

          {pmLoading ? (
            <div className="py-10 flex justify-center">
              <Loader2 className="w-6 h-6 animate-spin text-[#2b3a8c] dark:text-blue-400" />
            </div>
          ) : paymentMethods.length === 0 ? (
            <div className="rounded-lg border border-dashed border-slate-200 dark:border-zinc-700 p-10 text-center">
              <CreditCard className="w-9 h-9 text-slate-300 dark:text-zinc-600 mx-auto mb-3" />
              <p className="text-sm font-medium text-slate-700 dark:text-zinc-300">No payment methods</p>
              {canManageBilling && (
                <button
                  type="button"
                  onClick={openAddCard}
                  className="mt-3 text-sm font-semibold text-[#2b3a8c] dark:text-blue-400 hover:underline"
                >
                  Add a card
                </button>
              )}
            </div>
          ) : (
            <ul className="space-y-2">
              {paymentMethods.map((pm) => (
                <li
                  key={pm.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-100 dark:border-zinc-800 px-4 py-3.5 bg-slate-50/50 dark:bg-zinc-950/30"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-lg bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 flex items-center justify-center shrink-0">
                      <CreditCard className="w-4 h-4 text-[#2b3a8c] dark:text-blue-400" />
                    </div>
                    <div>
                      <p className="font-medium text-slate-900 dark:text-white text-sm">
                        {brandLabel(pm.brand)}
                        {pm.isDefault && (
                          <span className="ml-2 text-[10px] uppercase font-semibold text-emerald-600 dark:text-emerald-400">
                            Default
                          </span>
                        )}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-zinc-400">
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
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold border border-slate-200 dark:border-zinc-700 text-slate-700 dark:text-zinc-300 hover:bg-white dark:hover:bg-zinc-800 disabled:opacity-50"
                      >
                        <Star className="w-3.5 h-3.5" />
                        Default
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={cardBusy}
                      onClick={() => handleRemove(pm)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold text-red-600 dark:text-red-400 border border-red-200 dark:border-red-900/50 hover:bg-red-50 dark:hover:bg-red-950/30 disabled:opacity-50"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Remove
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}

          {showPortal && (
            <div className="mt-6 pt-5 border-t border-slate-100 dark:border-zinc-800">
              <p className="text-xs text-slate-500 dark:text-zinc-500 mb-2">
                Cancel, change billing cycle, or download PDF invoices in Stripe.
              </p>
              <button
                type="button"
                onClick={handlePortal}
                disabled={portalLoading}
                className="inline-flex items-center gap-2 text-sm font-semibold text-[#2b3a8c] dark:text-blue-400 hover:underline disabled:opacity-60"
              >
                {portalLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <ExternalLink className="w-4 h-4" />}
                Open Stripe customer portal
              </button>
            </div>
          )}
        </section>
      )}
    </div>
  );
};

export default BillingTab;
