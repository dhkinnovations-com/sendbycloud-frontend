import React, { useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { ChevronLeft, ShieldCheck } from "lucide-react";
import Toast from "../../../shared/components/Toast";
import { useBillingAccess } from "../hooks/useBillingAccess";
import {
  CardOutlineIcon,
  NetBankingIcon,
  PaymentBrandMark,
  SUPPORTED_BRAND_TILES,
  UpiIcon,
} from "../../../shared/components/payment/PaymentBrandIcons";

const Panel = ({ children, className = "" }) => (
  <section
    className={`rounded-2xl border border-slate-200/80 dark:border-white/[0.08] bg-slate-50/60 dark:bg-[#12141a] ${className}`}
  >
    {children}
  </section>
);

const PaymentMethodsTab = () => {
  const [toast, setToast] = useState(null);
  const { teamOnlyNoBilling, isLoading: accessLoading } = useBillingAccess();

  if (!accessLoading && teamOnlyNoBilling) {
    return <Navigate to="/my-account/sub-users" replace />;
  }

  return (
    <div className="w-full flex flex-col gap-6 -mt-2 sm:-mt-4 animate-in fade-in slide-in-from-bottom-4 duration-500 ease-out">
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}

      <div>
        <Link
          to="/my-account/billing"
          className="inline-flex items-center gap-1 text-sm font-semibold text-slate-500 dark:text-zinc-400 hover:text-[#2C50CC] dark:hover:text-blue-400 transition-colors mb-4"
        >
          <ChevronLeft className="w-4 h-4" />
          Billing
        </Link>
        <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white mb-1.5">
          Payment Methods
        </h1>
        <p className="text-sm font-medium text-slate-500 dark:text-zinc-400">
          Cards, UPI, and net banking are collected securely by Razorpay at checkout.
        </p>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1.55fr)_minmax(300px,1fr)] gap-5 items-start">
        <Panel className="overflow-hidden">
          <div className="px-4 sm:px-5 py-4 border-b border-slate-200/80 dark:border-white/[0.06]">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">How payments work</h2>
          </div>
          <div className="p-5 sm:p-6 flex flex-col gap-4">
            <div className="flex items-start gap-3 rounded-xl bg-white dark:bg-zinc-900/60 border border-slate-200/80 dark:border-white/[0.06] p-4">
              <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-semibold text-slate-900 dark:text-white">Secured by Razorpay</p>
                <p className="text-sm text-slate-500 dark:text-zinc-400 mt-1">
                  We no longer store cards in-app. When you upgrade a plan or buy a paid link, Razorpay Checkout
                  handles card, UPI, wallets, and net banking.
                </p>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <button
                type="button"
                onClick={() =>
                  setToast({ type: "info", message: "Use Pricing or a paid link — Razorpay opens at checkout." })
                }
                className="flex items-center gap-2 rounded-xl border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-zinc-900 px-4 py-3 text-left"
              >
                <CardOutlineIcon className="w-5 h-5" />
                <span className="text-sm font-semibold text-slate-800 dark:text-zinc-100">Cards</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  setToast({ type: "info", message: "UPI is available inside Razorpay Checkout." })
                }
                className="flex items-center gap-2 rounded-xl border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-zinc-900 px-4 py-3 text-left"
              >
                <UpiIcon className="w-5 h-5" />
                <span className="text-sm font-semibold text-slate-800 dark:text-zinc-100">UPI</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  setToast({ type: "info", message: "Net banking is available inside Razorpay Checkout." })
                }
                className="flex items-center gap-2 rounded-xl border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-zinc-900 px-4 py-3 text-left"
              >
                <NetBankingIcon className="w-5 h-5" />
                <span className="text-sm font-semibold text-slate-800 dark:text-zinc-100">Net banking</span>
              </button>
            </div>
            <Link
              to="/pricing"
              className="inline-flex self-start items-center justify-center rounded-xl bg-[#2C50CC] hover:bg-[#2443ad] text-white text-sm font-semibold px-4 py-2.5 transition-colors"
            >
              Go to pricing
            </Link>
          </div>
        </Panel>

        <Panel>
          <div className="px-4 sm:px-5 py-4 border-b border-slate-200/80 dark:border-white/[0.06]">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">Accepted brands</h2>
          </div>
          <div className="p-5 flex flex-wrap gap-3">
            {SUPPORTED_BRAND_TILES.map((brand) => (
              <div
                key={brand}
                className="rounded-lg border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-zinc-900 px-3 py-2"
              >
                <PaymentBrandMark brand={brand} />
              </div>
            ))}
          </div>
        </Panel>
      </div>
    </div>
  );
};

export default PaymentMethodsTab;
