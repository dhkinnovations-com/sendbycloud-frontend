import React, { useEffect, useMemo, useRef, useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { motion } from "framer-motion";
import {
  Calendar,
  ChevronRight,
  CreditCard,
  Download,
  ExternalLink,
  FileText,
  Layers,
  Loader2,
  MoreVertical,
  Plus,
} from "lucide-react";
import {
  useGetSubscriptionQuery,
  useCreatePortalSessionMutation,
  useGetPaymentHistoryQuery,
  useGetPaymentMethodsQuery,
  useGetCreditsQuery,
  useGetPlansQuery,
} from "../../pricing/api/paymentApi";
import { useUserStorageQuery } from "../../auth/api/auth";
import Toast from "../../../shared/components/Toast";
import { formatPlanMoney } from "../../../shared/utils/formatMoney";
import { formatBytes } from "../../../shared/utils/formatBytes";
import { useBillingAccess } from "../hooks/useBillingAccess";
import { PaymentBrandMark } from "../../../shared/components/payment/PaymentBrandIcons";
import { offlinePlanDisplayPrice } from "../../pricing/pricingPlanData";

const PAGE_SIZE = 8;

const parseStorageString = (str) => {
  if (!str) return 0;
  const num = parseFloat(str);
  if (String(str).toUpperCase().includes("TB")) return num * 1024 * 1024 * 1024 * 1024;
  if (String(str).toUpperCase().includes("GB")) return num * 1024 * 1024 * 1024;
  if (String(str).toUpperCase().includes("MB")) return num * 1024 * 1024;
  return num;
};

const formatShortDate = (value) => {
  if (!value) return "—";
  return new Date(value).toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

const paymentStatusBadge = (status) => {
  const s = String(status || "pending").toLowerCase();
  if (s === "succeeded") {
    return (
      <span className="inline-flex items-center px-3 py-1 rounded-full text-[11px] font-semibold bg-emerald-500/15 text-emerald-500 border border-emerald-500/25">
        Paid
      </span>
    );
  }
  if (s === "failed") {
    return (
      <span className="inline-flex items-center px-3 py-1 rounded-full text-[11px] font-semibold bg-red-500/15 text-red-400 border border-red-500/25">
        Failed
      </span>
    );
  }
  return (
    <span className="inline-flex items-center px-3 py-1 rounded-full text-[11px] font-semibold bg-amber-500/15 text-amber-400 border border-amber-500/25">
      Pending
    </span>
  );
};

const StorageMeter = ({ usedBytes, quotaBytes, limitLabel }) => {
  const pct = quotaBytes > 0 ? Math.min(100, Math.round((usedBytes / quotaBytes) * 100)) : 0;
  const usedLabel = quotaBytes > 0 ? formatBytes(usedBytes) : formatBytes(usedBytes);
  const capLabel = limitLabel || (quotaBytes > 0 ? formatBytes(quotaBytes) : "—");

  return (
    <div className="w-full min-w-0">
      <div className="flex items-center justify-between gap-2 text-[11px] font-medium text-slate-500 dark:text-zinc-400 mb-1.5">
        <span className="tabular-nums text-slate-700 dark:text-zinc-300">
          {usedLabel} <span className="text-slate-400 dark:text-zinc-500">of</span> {capLabel}
        </span>
        <span className="tabular-nums text-slate-600 dark:text-zinc-400">{pct}%</span>
      </div>
      <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-zinc-800/80 overflow-hidden">
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${pct}%` }}
          transition={{ duration: 0.45, ease: "easeOut" }}
          className="h-full rounded-full bg-gradient-to-r from-[#2C50CC] to-[#5B7FFF]"
        />
      </div>
    </div>
  );
};

const SectionCard = ({ children, className = "" }) => (
  <section
    className={`rounded-2xl border border-slate-200/80 dark:border-white/[0.08] bg-slate-50/50 dark:bg-[#12141a] shadow-sm dark:shadow-none ${className}`}
  >
    {children}
  </section>
);

const BillingTab = () => {
  const [toast, setToast] = useState(null);
  const [historyPlanFilter, setHistoryPlanFilter] = useState("all");
  const [historyPage, setHistoryPage] = useState(1);
  const [openMenuId, setOpenMenuId] = useState(null);
  const menuRef = useRef(null);

  const { teamOnlyNoBilling, personalSub, isTeamMember, isLoading: accessLoading } = useBillingAccess();

  const { data: storageData } = useUserStorageQuery();
  const { data: subData, isLoading: subLoading } = useGetSubscriptionQuery();
  const { data: plansRes } = useGetPlansQuery();

  const { data: historyData, isLoading: historyLoading } = useGetPaymentHistoryQuery(undefined, {
    skip: teamOnlyNoBilling,
  });
  const { data: pmData, isLoading: pmLoading } = useGetPaymentMethodsQuery(undefined, {
    skip: teamOnlyNoBilling,
  });
  const [openPortal, { isLoading: portalLoading }] = useCreatePortalSessionMutation();
  const { data: creditsData } = useGetCreditsQuery(undefined, { skip: teamOnlyNoBilling });

  const sub = subData?.subscription;
  const teamWorkspaceSub = subData?.teamSubscription;
  const hasDualPlans = Boolean(personalSub) && Boolean(isTeamMember);
  const history = historyData?.history || [];
  const paymentMethods = pmData?.paymentMethods || [];
  const canManageBilling = pmData?.canManage !== false;
  const activeCurrency = plansRes?.currency || "USD";

  const planById = useMemo(() => {
    const map = {};
    const merge = (list) => {
      (list || []).forEach((p) => {
        if (p?.id) map[p.id] = { ...map[p.id], ...p };
      });
    };
    merge(plansRes?.plans);
    merge(plansRes?.checkoutPlans);
    merge(plansRes?.personalPlans);
    merge(plansRes?.teamPlans);
    return map;
  }, [plansRes]);

  const lastPaidByPlan = useMemo(() => {
    const map = {};
    history.forEach((row) => {
      if (String(row.status).toLowerCase() !== "succeeded") return;
      const pid = row.planId;
      if (!pid || map[pid]) return;
      map[pid] = row;
    });
    return map;
  }, [history]);

  const resolvePlanPrice = (planId, billingCycle) => {
    if (!planId || planId === "free") return null;
    const offline = offlinePlanDisplayPrice(planId, activeCurrency, billingCycle || "monthly");
    if (offline?.amount != null) {
      return { amount: offline.amount, currency: activeCurrency, cycle: billingCycle || "monthly" };
    }
    const paid = lastPaidByPlan[planId];
    if (paid?.amount != null) {
      return {
        amount: Number(paid.amount),
        currency: (paid.currency || activeCurrency).toUpperCase(),
        cycle: paid.billingCycle || billingCycle || "monthly",
      };
    }
    return null;
  };

  const priceLine = (planId, billingCycle) => {
    const p = resolvePlanPrice(planId, billingCycle);
    if (!p) return null;
    const suffix = p.cycle === "yearly" ? "/year" : "/month";
    const gst = String(p.currency).toUpperCase() === "INR" ? " (incl. GST)" : "";
    return `${formatPlanMoney(p.currency, p.amount)}${suffix}${gst}`;
  };

  const defaultUsedBytes = storageData?.personalStorageUsed ?? 0;
  const defaultQuota =
    storageData?.personalQuotaBytes ?? parseStorageString(sub?.userStorage || personalSub?.userStorage || "15 GB");

  const planItems = useMemo(() => {
    const rows = [];
    let counter = 0;
    const subNo = () => {
      counter += 1;
      return String(counter).padStart(2, "0");
    };

    const push = (row) => {
      rows.push({ subscriptionNo: subNo(), ...row });
    };

    if (personalSub) {
      push({
        id: "personal",
        planId: personalSub.planId || personalSub.plan,
        title: `${personalSub.planName || personalSub.plan} · Subscription`,
        status: personalSub.status,
        billingCycle: personalSub.billingCycle,
        currentPeriodEnd: personalSub.currentPeriodEnd,
        cancelAtPeriodEnd: personalSub.cancelAtPeriodEnd,
        storageLabel: personalSub.userStorage,
        usedBytes: defaultUsedBytes,
        quotaBytes: storageData?.personalQuotaBytes ?? parseStorageString(personalSub.userStorage),
      });
    }

    if (hasDualPlans && sub?.isTeamMember) {
      push({
        id: "team-pool",
        planId: sub.planId || sub.plan,
        title: `${sub.planName || "Team"} · Shared pool`,
        status: "active",
        billingCycle: null,
        currentPeriodEnd: null,
        cancelAtPeriodEnd: false,
        storageLabel: sub.userStorage,
        usedBytes: storageData?.teamPoolUsedBytes ?? storageData?.storage ?? 0,
        quotaBytes: storageData?.teamQuotaBytes ?? parseStorageString(sub.userStorage),
        hidePrice: true,
      });
    } else if (!personalSub && sub) {
      push({
        id: "main",
        planId: sub.planId || sub.plan,
        title: `${sub.planName || sub.plan || "Registered Free"} · Subscription`,
        status: sub.status,
        billingCycle: sub.billingCycle,
        currentPeriodEnd: sub.currentPeriodEnd,
        cancelAtPeriodEnd: sub.cancelAtPeriodEnd,
        storageLabel: sub.userStorage,
        usedBytes: defaultUsedBytes,
        quotaBytes: defaultQuota,
      });
    }

    if (
      teamWorkspaceSub &&
      String(teamWorkspaceSub.subscriptionStatus || "").toLowerCase() === "active" &&
      !rows.some((r) => r.id === "team-ws")
    ) {
      push({
        id: "team-ws",
        planId: teamWorkspaceSub.planId,
        title: `${teamWorkspaceSub.workspaceName || "Team"} · Workspace`,
        status: teamWorkspaceSub.subscriptionStatus,
        billingCycle: teamWorkspaceSub.billingCycle,
        currentPeriodEnd: teamWorkspaceSub.currentPeriodEnd,
        cancelAtPeriodEnd: false,
        storageLabel: teamWorkspaceSub.quotaBytes ? formatBytes(teamWorkspaceSub.quotaBytes) : "Team",
        usedBytes: storageData?.teamPoolUsedBytes ?? 0,
        quotaBytes: teamWorkspaceSub.quotaBytes || storageData?.teamQuotaBytes || 0,
      });
    }

    if (rows.length === 0) {
      push({
        id: "free",
        planId: "free",
        title: "Registered Free · Subscription",
        status: "active",
        billingCycle: "none",
        currentPeriodEnd: null,
        cancelAtPeriodEnd: false,
        storageLabel: sub?.userStorage || "15 GB",
        usedBytes: defaultUsedBytes,
        quotaBytes: defaultQuota,
        hidePrice: true,
      });
    }

    return rows;
  }, [
    personalSub,
    sub,
    hasDualPlans,
    teamWorkspaceSub,
    storageData,
    defaultUsedBytes,
    defaultQuota,
  ]);

  const planFilterOptions = useMemo(() => {
    const ids = new Set(planItems.map((p) => p.planId).filter(Boolean));
    history.forEach((h) => {
      if (h.planId) ids.add(h.planId);
    });
    return ["all", ...Array.from(ids)];
  }, [planItems, history]);

  const filteredHistory = useMemo(() => {
    if (historyPlanFilter === "all") return history;
    return history.filter((row) => String(row.planId) === historyPlanFilter);
  }, [history, historyPlanFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredHistory.length / PAGE_SIZE));
  const safePage = Math.min(historyPage, totalPages);
  const pageRows = filteredHistory.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const nextBillingRows = useMemo(() => {
    const horizon = Date.now() + 30 * 24 * 60 * 60 * 1000;
    return planItems
      .filter((p) => {
        if (p.hidePrice || !p.currentPeriodEnd || p.cancelAtPeriodEnd) return false;
        const st = String(p.status || "").toLowerCase();
        if (st !== "active" && st !== "team_member") return false;
        return new Date(p.currentPeriodEnd).getTime() <= horizon;
      })
      .map((p) => {
        const price = resolvePlanPrice(p.planId, p.billingCycle);
        return {
          id: p.id,
          label: p.title.replace(/ · Subscription$/, "").replace(/ · Workspace$/, ""),
          date: p.currentPeriodEnd,
          amount: price?.amount ?? 0,
          currency: price?.currency ?? activeCurrency,
        };
      })
      .sort((a, b) => new Date(a.date) - new Date(b.date));
  }, [planItems, activeCurrency, lastPaidByPlan]);

  const nextBillingTotal = nextBillingRows.reduce((sum, row) => sum + (Number(row.amount) || 0), 0);
  const nextBillingCurrency = nextBillingRows[0]?.currency || activeCurrency;

  const primaryCard = paymentMethods.find((pm) => pm.isDefault) || paymentMethods[0];

  const effectivePlanId = personalSub?.plan || sub?.plan;
  const effectiveStatus = personalSub?.status || sub?.status;
  const showPortal =
    canManageBilling && effectiveStatus === "active" && effectivePlanId && effectivePlanId !== "free";

  const availableCredit = creditsData?.availableTotal ?? personalSub?.creditBalance ?? sub?.creditBalance ?? 0;
  const planLoading = subLoading || accessLoading;

  useEffect(() => {
    const onToast = (e) => {
      if (e.detail?.message) setToast({ type: e.detail.type || "error", message: e.detail.message });
    };
    window.addEventListener("billing-toast", onToast);
    return () => window.removeEventListener("billing-toast", onToast);
  }, []);

  useEffect(() => {
    setHistoryPage(1);
  }, [historyPlanFilter]);

  useEffect(() => {
    const onDocClick = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) setOpenMenuId(null);
    };
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, []);

  if (!accessLoading && teamOnlyNoBilling) {
    return <Navigate to="/my-account/sub-users" replace />;
  }

  const handlePortal = async () => {
    try {
      const res = await openPortal().unwrap();
      if (res?.cancelledAtPeriodEnd || res?.status) {
        setToast({
          type: "success",
          message: res.msg || "Subscription will cancel at the end of the billing period.",
        });
        return;
      }
      if (res?.url) window.location.href = res.url;
      else setToast({ type: "success", message: res?.msg || "Billing updated." });
    } catch (err) {
      setToast({ type: "error", message: err?.data?.msg || "Could not manage subscription." });
    }
  };

  const statusPill = (row) => {
    if (row.cancelAtPeriodEnd && row.currentPeriodEnd) {
      return (
        <span className="inline-flex shrink-0 items-center px-3 py-1 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-600 border border-slate-200 dark:bg-zinc-800 dark:text-zinc-300 dark:border-zinc-700">
          Cancels on {formatShortDate(row.currentPeriodEnd)}
        </span>
      );
    }
    const st = String(row.status || "").toLowerCase();
    if (st === "active" || st === "team_member") {
      return (
        <span className="inline-flex shrink-0 items-center px-3 py-1 rounded-full text-[11px] font-semibold bg-emerald-500/15 text-emerald-500 border border-emerald-500/25">
          Active
        </span>
      );
    }
    return (
      <span className="inline-flex shrink-0 items-center px-3 py-1 rounded-full text-[11px] font-semibold capitalize bg-amber-500/15 text-amber-400 border border-amber-500/25">
        {row.status || "—"}
      </span>
    );
  };

  const renewalLine = (row) => {
    if (row.cancelAtPeriodEnd && row.currentPeriodEnd) {
      return `Access until ${formatShortDate(row.currentPeriodEnd)}`;
    }
    if (row.currentPeriodEnd) {
      return `Renews on ${formatShortDate(row.currentPeriodEnd)}`;
    }
    if (row.id === "team-pool") return "Billed by workspace owner";
    return "No renewal scheduled";
  };

  return (
    <div className="w-full flex flex-col gap-6 -mt-2 sm:-mt-4 animate-in fade-in slide-in-from-bottom-4 duration-500 ease-out">
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}

      <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white mb-1.5">Billing</h1>
          <p className="text-sm font-medium text-slate-500 dark:text-zinc-400">
            Manage your subscriptions, payment methods and invoices.
          </p>
        </div>
        <Link
          to="/pricing"
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-2xl bg-[#2C50CC] hover:bg-[#2340a8] text-white text-xs font-bold shrink-0 transition-colors shadow-lg shadow-blue-600/20"
        >
          Buy Another Plan
        </Link>
      </header>

      {hasDualPlans && (
        <p className="mb-6 text-sm text-slate-600 dark:text-zinc-400 rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50/80 dark:bg-zinc-900/40 px-4 py-3">
          You&apos;re on a team shared pool.{" "}
          <Link to="/my-account/sub-users" className="font-semibold text-[#2C50CC] hover:underline">
            View team usage
          </Link>
        </p>
      )}

      {Number(availableCredit) > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-6 rounded-2xl border border-[#2C50CC]/20 bg-[#2C50CC]/5 dark:bg-blue-950/20 px-5 py-4"
        >
          <p className="text-xs font-semibold uppercase tracking-wide text-[#2C50CC]">Account credit</p>
          <p className="text-xl font-bold text-slate-900 dark:text-white mt-0.5">
            {formatPlanMoney(activeCurrency, availableCredit)}
          </p>
          <p className="text-xs text-slate-500 dark:text-zinc-500 mt-1">Applied automatically on your next invoice.</p>
        </motion.div>
      )}

      <SectionCard className="overflow-hidden">
        <div className="px-4 sm:px-5 py-4 border-b border-slate-200/80 dark:border-white/[0.06]">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white">
            Your Plans {planItems.length > 0 ? `(${planItems.length})` : ""}
          </h2>
        </div>

        {planLoading ? (
          <div className="py-14 flex justify-center">
            <Loader2 className="w-6 h-6 animate-spin text-[#2C50CC]" />
          </div>
        ) : (
          <ul className="divide-y divide-slate-200/80 dark:divide-white/[0.06]">
            {planItems.map((row) => (
              <li
                key={row.id}
                className="px-4 sm:px-5 py-5 grid grid-cols-1 xl:grid-cols-[minmax(220px,1.05fr)_auto_minmax(0,1.5fr)_minmax(140px,auto)_auto] xl:items-center gap-4 xl:gap-5"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-[#1c1f26] border border-slate-200/80 dark:border-white/[0.08] flex items-center justify-center shrink-0">
                    <Layers className="w-[18px] h-[18px] text-[#2C50CC]" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-slate-900 dark:text-white truncate">
                      {row.title} {row.subscriptionNo}
                    </p>
                    {!row.hidePrice && priceLine(row.planId, row.billingCycle) ? (
                      <p className="text-xs text-slate-500 dark:text-zinc-400 mt-0.5">
                        {priceLine(row.planId, row.billingCycle)}
                      </p>
                    ) : (
                      <p className="text-xs text-slate-500 dark:text-zinc-400 mt-0.5">{row.storageLabel}</p>
                    )}
                    <p className="text-[11px] text-slate-400 dark:text-zinc-500 mt-1 xl:hidden">{renewalLine(row)}</p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3 xl:contents">
                  <div className="xl:justify-self-start">{statusPill(row)}</div>
                  <div className="w-full xl:w-auto xl:min-w-0">
                    <StorageMeter
                      usedBytes={row.usedBytes}
                      quotaBytes={row.quotaBytes}
                      limitLabel={row.storageLabel}
                    />
                  </div>
                  <p className="hidden xl:block text-[11px] text-slate-400 dark:text-zinc-500 whitespace-nowrap text-right">
                    {renewalLine(row)}
                  </p>
                  <div className="relative shrink-0 xl:justify-self-end" ref={openMenuId === row.id ? menuRef : null}>
                    <button
                      type="button"
                      onClick={() => setOpenMenuId(openMenuId === row.id ? null : row.id)}
                      className="p-2 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-zinc-800 transition-colors"
                      aria-label="Plan options"
                    >
                      <MoreVertical className="w-4 h-4" />
                    </button>
                    {openMenuId === row.id && (
                      <div className="absolute right-0 top-full mt-1 z-20 w-48 rounded-xl border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 shadow-lg py-1 text-sm">
                        <Link
                          to="/pricing"
                          className="block px-4 py-2.5 text-slate-700 dark:text-zinc-200 hover:bg-slate-50 dark:hover:bg-zinc-800"
                          onClick={() => setOpenMenuId(null)}
                        >
                          Change plan
                        </Link>
                        {showPortal && (
                          <button
                            type="button"
                            disabled={portalLoading}
                            onClick={() => {
                              setOpenMenuId(null);
                              handlePortal();
                            }}
                            className="w-full text-left px-4 py-2.5 text-slate-700 dark:text-zinc-200 hover:bg-slate-50 dark:hover:bg-zinc-800 disabled:opacity-50"
                          >
                            Cancel at period end
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </SectionCard>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <SectionCard className="overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 dark:border-white/[0.06] flex items-start gap-3">
            <Calendar className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Next Billing</h2>
              <p className="text-xs text-slate-500 dark:text-zinc-500 mt-0.5">Upcoming charges for your active plans.</p>
            </div>
          </div>
          <div className="px-5 py-4">
            {nextBillingRows.length === 0 ? (
              <p className="text-sm text-slate-500 dark:text-zinc-500 py-4">No renewals in the next 30 days.</p>
            ) : (
              <ul className="space-y-3">
                {nextBillingRows.map((row) => (
                  <li key={row.id} className="flex items-center justify-between gap-3 text-sm">
                    <span className="text-slate-700 dark:text-zinc-300 truncate">
                      {row.label} · {formatShortDate(row.date)}
                    </span>
                    <span className="font-semibold text-slate-900 dark:text-white tabular-nums shrink-0">
                      {row.amount > 0
                        ? formatPlanMoney(row.currency, row.amount)
                        : "—"}
                    </span>
                  </li>
                ))}
              </ul>
            )}
            <div className="mt-5 pt-4 border-t border-slate-100 dark:border-white/[0.06] flex items-center justify-between">
              <span className="text-sm font-semibold text-slate-900 dark:text-white">Total (Next 30 days)</span>
              <span className="text-base font-bold text-slate-900 dark:text-white tabular-nums">
                {nextBillingTotal > 0
                  ? formatPlanMoney(nextBillingCurrency, nextBillingTotal)
                  : formatPlanMoney(nextBillingCurrency, 0)}
              </span>
            </div>
          </div>
        </SectionCard>

        <SectionCard className="overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 dark:border-white/[0.06] flex items-start gap-3">
            <CreditCard className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Payment Method</h2>
              <p className="text-xs text-slate-500 dark:text-zinc-500 mt-0.5">Used for all subscription renewals.</p>
            </div>
          </div>
          <div className="px-5 py-4">
            {pmLoading ? (
              <div className="py-8 flex justify-center">
                <Loader2 className="w-5 h-5 animate-spin text-[#2C50CC]" />
              </div>
            ) : !primaryCard ? (
              <p className="text-sm text-slate-500 dark:text-zinc-500 py-2">No card on file yet.</p>
            ) : (
              <Link
                to="/my-account/payment-methods"
                className="w-full flex items-center gap-3 rounded-xl border border-slate-200 dark:border-white/[0.08] bg-slate-50/50 dark:bg-zinc-900/50 px-4 py-3.5 text-left hover:border-slate-300 dark:hover:border-zinc-600 transition-colors"
              >
                <PaymentBrandMark brand={primaryCard.brand} />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-slate-900 dark:text-white flex items-center gap-2 flex-wrap">
                    <span className="tabular-nums">•••• {primaryCard.last4 || "····"}</span>
                    {primaryCard.isDefault && (
                      <span className="text-[10px] font-bold uppercase tracking-wide px-2 py-0.5 rounded-full bg-[#2C50CC]/15 text-[#5B7FFF] border border-[#2C50CC]/25">
                        Primary
                      </span>
                    )}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-zinc-400 mt-0.5">
                    Expires {String(primaryCard.expMonth).padStart(2, "0")}/{primaryCard.expYear}
                  </p>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
              </Link>
            )}

            <Link
              to="/my-account/payment-methods"
              className="mt-4 w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl border border-dashed border-slate-300 dark:border-zinc-600 text-sm font-semibold text-slate-700 dark:text-zinc-200 hover:bg-slate-50 dark:hover:bg-zinc-900/80 transition-colors"
            >
              <Plus className="w-4 h-4" />
              Manage payment methods
            </Link>

            {showPortal && (
              <button
                type="button"
                onClick={handlePortal}
                disabled={portalLoading}
                className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-[#2C50CC] hover:underline disabled:opacity-50"
              >
                {portalLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <ExternalLink className="w-3.5 h-3.5" />}
                Cancel subscription
              </button>
            )}
          </div>
        </SectionCard>
      </div>

      <SectionCard className="overflow-hidden">
        <div className="px-4 sm:px-5 py-4 border-b border-slate-200/80 dark:border-white/[0.06] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-start gap-3">
            <FileText className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Invoice History</h2>
              <p className="text-xs text-slate-500 dark:text-zinc-500 mt-0.5">
                All invoices across your subscriptions.
              </p>
            </div>
          </div>
          <select
            value={historyPlanFilter}
            onChange={(e) => setHistoryPlanFilter(e.target.value)}
            className="text-sm rounded-lg border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-950 px-3 py-2 text-slate-900 dark:text-white outline-none focus:border-[#2C50CC]"
          >
            {planFilterOptions.map((opt) => (
              <option key={opt} value={opt}>
                {opt === "all" ? "All Plans" : opt}
              </option>
            ))}
          </select>
        </div>

        {historyLoading ? (
          <div className="py-14 flex justify-center">
            <Loader2 className="w-6 h-6 animate-spin text-[#2C50CC]" />
          </div>
        ) : filteredHistory.length === 0 ? (
          <div className="py-14 text-center text-sm text-slate-500 dark:text-zinc-500">No invoices yet.</div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left min-w-[560px]">
                <thead>
                  <tr className="border-b border-slate-100 dark:border-white/[0.06] text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-zinc-500">
                    <th className="px-5 py-3 font-semibold">Date</th>
                    <th className="px-4 py-3 font-semibold">Plan / Subscription</th>
                    <th className="px-4 py-3 font-semibold">Amount</th>
                    <th className="px-4 py-3 font-semibold">Status</th>
                    <th className="px-5 py-3 font-semibold text-right">Invoice</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-white/[0.06] text-sm">
                  {pageRows.map((row) => {
                    const receipt = row.receiptUrl || row.invoiceUrl;
                    const planLabel =
                      planById[row.planId]?.name || row.planId || "Subscription";
                    return (
                      <tr key={row._id} className="hover:bg-slate-50/60 dark:hover:bg-zinc-900/40">
                        <td className="px-5 py-3.5 text-slate-600 dark:text-zinc-400 whitespace-nowrap">
                          {formatShortDate(row.createdAt)}
                        </td>
                        <td className="px-4 py-3.5 text-slate-800 dark:text-zinc-200 capitalize">{planLabel}</td>
                        <td className="px-4 py-3.5 font-medium text-slate-900 dark:text-white tabular-nums">
                          {formatPlanMoney((row.currency || activeCurrency).toUpperCase(), Number(row.amount || 0))}
                        </td>
                        <td className="px-4 py-3.5">{paymentStatusBadge(row.status)}</td>
                        <td className="px-5 py-3.5 text-right">
                          {receipt ? (
                            <a
                              href={receipt}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center justify-end p-2 rounded-lg text-slate-500 hover:text-[#2C50CC] hover:bg-slate-100 dark:hover:bg-zinc-800 transition-colors"
                              aria-label="Download invoice"
                            >
                              <Download className="w-4 h-4" />
                            </a>
                          ) : (
                            <span className="text-slate-300 dark:text-zinc-600">—</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            {totalPages > 1 && (
              <div className="px-5 py-3 border-t border-slate-100 dark:border-white/[0.06] flex items-center justify-between text-xs text-slate-500">
                <span>
                  Page {safePage} of {totalPages}
                </span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={safePage <= 1}
                    onClick={() => setHistoryPage((p) => Math.max(1, p - 1))}
                    className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-zinc-700 disabled:opacity-40"
                  >
                    Previous
                  </button>
                  <button
                    type="button"
                    disabled={safePage >= totalPages}
                    onClick={() => setHistoryPage((p) => Math.min(totalPages, p + 1))}
                    className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-zinc-700 disabled:opacity-40"
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </SectionCard>
    </div>
  );
};

export default BillingTab;
