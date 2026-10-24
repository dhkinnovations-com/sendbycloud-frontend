import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  CreditCard,
  ExternalLink,
  Loader2,
  Plus,
  Sparkles,
  Trash2,
  Star,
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
import Toast from "../../../shared/components/Toast";
import BillingAddCardModal from "./BillingAddCardModal";
import { formatPlanMoney } from "../../../shared/utils/formatMoney";
import { apiErrorMessage } from "../../../shared/utils/apiErrorMessage";

const brandLabel = (brand) => {
  const b = String(brand || "card").toLowerCase();
  if (b === "amex") return "American Express";
  if (b === "mastercard") return "Mastercard";
  if (b === "visa") return "Visa";
  return b.charAt(0).toUpperCase() + b.slice(1);
};

const BillingTab = () => {
  const [toast, setToast] = useState(null);
  const [addCardOpen, setAddCardOpen] = useState(false);
  const [setupSecret, setSetupSecret] = useState("");

  const { data: subData, isLoading: subLoading } = useGetSubscriptionQuery();
  const { data: historyData, isLoading: historyLoading } = useGetPaymentHistoryQuery();
  const { data: pmData, isLoading: pmLoading, refetch: refetchPm } = useGetPaymentMethodsQuery();
  const [openPortal, { isLoading: portalLoading }] = useCreatePortalSessionMutation();
  const [createSetupIntent] = useCreateSetupIntentMutation();
  const [setDefaultPm, { isLoading: settingDefault }] = useSetDefaultPaymentMethodMutation();
  const [detachPm, { isLoading: detaching }] = useDetachPaymentMethodMutation();

  const sub = subData?.subscription;
  const history = historyData?.history || [];
  const paymentMethods = pmData?.paymentMethods || [];
  const canManageBilling = pmData?.canManage !== false && !sub?.isTeamMember;

  useEffect(() => {
    const onToast = (e) => {
      if (e.detail?.message) setToast({ type: e.detail.type || "error", message: e.detail.message });
    };
    window.addEventListener("billing-toast", onToast);
    return () => window.removeEventListener("billing-toast", onToast);
  }, []);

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

  return (
    <div className="max-w-3xl mx-auto px-4 py-8">
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}

      <BillingAddCardModal
        open={addCardOpen}
        clientSecret={setupSecret}
        onClose={closeAddCard}
        onSaved={onCardSaved}
      />

      <h1 className="text-2xl font-black text-[#2b3a8c] dark:text-white mb-2">Billing</h1>
      <p className="text-sm text-gray-600 dark:text-zinc-400 mb-8">
        Manage your plan, payment methods, and invoices.
      </p>

      {/* Current plan */}
      <section className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 shadow-sm mb-6">
        {subLoading ? (
          <Loader2 className="w-6 h-6 animate-spin text-[#2b3a8c]" />
        ) : (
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
              {sub?.isTeamMember && (
                <p className="text-xs text-amber-600 dark:text-amber-400 mt-2">
                  You&apos;re on a team plan — billing is managed by the account owner.
                </p>
              )}
            </div>
            {!sub?.isTeamMember && (
              <Link
                to="/pricing"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#F47920] text-white text-sm font-bold hover:bg-[#e06a10]"
              >
                <Sparkles className="w-4 h-4" /> Change plan
              </Link>
            )}
          </div>
        )}
      </section>

      {/* Payment methods */}
      <section className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 shadow-sm mb-6">
        <div className="flex items-start justify-between gap-4 flex-wrap mb-4">
          <div>
            <h2 className="text-lg font-bold text-gray-900 dark:text-white flex items-center gap-2">
              <CreditCard className="w-5 h-5 text-[#2b3a8c]" />
              Payment methods
            </h2>
            <p className="text-xs text-gray-500 dark:text-zinc-400 mt-1">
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
          <p className="text-sm text-gray-500 dark:text-zinc-400">
            Only the team owner can add or remove payment methods.
          </p>
        ) : pmLoading ? (
          <div className="py-6 flex justify-center">
            <Loader2 className="w-6 h-6 animate-spin text-[#2b3a8c]" />
          </div>
        ) : paymentMethods.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-200 dark:border-zinc-700 p-6 text-center">
            <CreditCard className="w-8 h-8 text-slate-300 dark:text-zinc-600 mx-auto mb-2" />
            <p className="text-sm text-gray-600 dark:text-zinc-400">No cards saved yet.</p>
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
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-100 dark:border-zinc-800 px-4 py-3 bg-slate-50/50 dark:bg-zinc-950/40"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-lg bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 flex items-center justify-center shrink-0">
                    <CreditCard className="w-5 h-5 text-[#2b3a8c]" />
                  </div>
                  <div>
                    <p className="font-semibold text-gray-900 dark:text-white text-sm">
                      {brandLabel(pm.brand)} •••• {pm.last4}
                      {pm.isDefault && (
                        <span className="ml-2 text-[10px] uppercase font-bold tracking-wide text-emerald-600 dark:text-emerald-400">
                          Default
                        </span>
                      )}
                    </p>
                    <p className="text-xs text-gray-500">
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
      </section>

      {/* Subscription portal */}
      {canManageBilling && sub?.status === "active" && sub?.plan && sub.plan !== "free" && (
        <section className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 shadow-sm mb-6">
          <h2 className="text-sm font-bold text-gray-900 dark:text-white mb-2">Subscription & invoices</h2>
          <p className="text-xs text-gray-500 dark:text-zinc-400 mb-4">
            Cancel, change billing cycle, or download invoices in Stripe&apos;s customer portal.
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
            Open billing portal
          </button>
        </section>
      )}

      {canManageBilling && (!sub?.status || sub.status !== "active" || sub.plan === "free") && (
        <p className="text-sm text-gray-500 mb-6">
          No active paid subscription.{" "}
          <Link to="/pricing" className="text-[#2b3a8c] dark:text-blue-400 font-semibold underline">
            View plans
          </Link>
        </p>
      )}

      {/* Payment history */}
      <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-4">Payment history</h2>
      <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 overflow-hidden bg-white dark:bg-zinc-900">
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
                    {formatPlanMoney((row.currency || "USD").toUpperCase(), Number(row.amount || 0))}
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
