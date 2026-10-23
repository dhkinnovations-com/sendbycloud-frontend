/* eslint-disable */
import React, { useEffect, useMemo, useState } from "react";
import { Helmet } from "react-helmet-async";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useSelector } from "react-redux";
import { Check, ChevronDown, Loader2, X } from "lucide-react";
import Footer from "../../../shared/components/Footer";
import {
  useGetPlansQuery,
  useGetSubscriptionQuery,
  useCreateCheckoutSessionMutation,
  useVerifyCheckoutSessionMutation,
} from "../api/paymentApi";
import {
  PRICING_FALLBACK,
  COMPARE_ROWS,
  COMPARE_COLUMNS,
  PRO_STORAGE_OPTIONS,
  PRO_PLAN_IDS,
  FREE_PLAN_COPY,
  LITE_PLAN_COPY,
  PRO_PLAN_COPY,
  CUSTOM_PLAN_COPY,
  proCompareFromPlan,
} from "../pricingPlanData";
import Toast from "../../../shared/components/Toast";

const freeFeatures = [
  "15 GB permanent storage",
  "7-day transfer links",
  "Referral program",
  "Unlimited uploads within quota",
];

const featureBullets = (plan) => {
  const f = plan?.features || {};
  const bullets = [];
  if (plan?.userStorage) bullets.push(`${plan.userStorage} storage`);
  if (f.linkExtensionDays) bullets.push(`${f.linkExtensionDays}-day link extension`);
  if (f.customLinkExpiry) bullets.push("Custom link expiry");
  if (f.referralBonus) bullets.push("100 MB per referral (up to 30 GB)");
  if (f.maxBackgrounds > 0) bullets.push(`${f.maxBackgrounds} custom backgrounds`);
  if (f.maxSubUsers > 0) bullets.push(`${f.maxSubUsers} sub-users`);
  if (f.paymentOnLink) bullets.push("Payment on link");
  if (f.feedbackPdfExport) bullets.push("Feedback PDF export");
  if (f.landingPage) bullets.push("Landing page");
  if (f.customLink) bullets.push("Custom branded links");
  if (f.timecodeComments) bullets.push("Timecode comments");
  if (f.googleAds === false && plan?.id !== "free") bullets.push("Ad-free experience");
  return bullets.slice(0, 8);
};

const FEATURE_LINE_COUNT = 8;
/** Same row count on every plan card so heights stay matched when Pro storage changes. */
const paddedFeatureLines = (bullets) => {
  const lines = [...bullets];
  while (lines.length < FEATURE_LINE_COUNT) lines.push(null);
  return lines.slice(0, FEATURE_LINE_COUNT);
};

const liteBullets = (plan) => {
  const fromApi = featureBullets(plan);
  if (fromApi.length) return fromApi;
  return [
    "15 GB storage (same as Free)",
    "30-day link extension",
    "Referral rewards",
    "Ad-free experience",
  ];
};

const customBullets = [
  "Custom storage quota",
  "Dedicated support",
  "Team & agency workflows",
  "All pro features available",
  "Invoicing & custom Stripe pricing",
];

const PricingPage = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const isAuthenticated = useSelector((state) => state.auth.isAuthenticated);
  const token = useSelector((state) => state.auth.token);

  const [billingCycle, setBillingCycle] = useState("monthly");
  const [proPlanId, setProPlanId] = useState(PRO_STORAGE_OPTIONS[0].planId);
  const [checkoutPlanId, setCheckoutPlanId] = useState(null);
  const [toast, setToast] = useState(null);

  const { data: plansRes, isLoading: plansLoading, isError: plansError } = useGetPlansQuery();
  const { data: subRes } = useGetSubscriptionQuery(undefined, {
    skip: !isAuthenticated && !token,
  });
  const [createCheckout, { isLoading: checkoutLoading }] = useCreateCheckoutSessionMutation();
  const [verifyCheckout, { isLoading: verifyLoading }] = useVerifyCheckoutSessionMutation();

  const currency = plansRes?.currency || PRICING_FALLBACK.currency;

  const plansById = useMemo(() => {
    let list = plansRes?.plans?.length ? plansRes.plans : plansRes?.catalog?.filter((p) => p.purchasable);
    if (!list?.length) list = PRICING_FALLBACK.plans;
    const map = {};
    list.forEach((p) => {
      map[p.id] = p;
    });
    PRICING_FALLBACK.plans.forEach((p) => {
      const existing = map[p.id];
      if (!existing) {
        map[p.id] = p;
        return;
      }
      // Older API deployments may omit new Stripe price env vars; still show purchasable cycles.
      map[p.id] = {
        ...existing,
        hasMonthlyPrice: Boolean(existing.hasMonthlyPrice || p.hasMonthlyPrice),
        hasYearlyPrice: Boolean(existing.hasYearlyPrice || p.hasYearlyPrice),
      };
    });
    return map;
  }, [plansRes]);

  const litePlan = plansById.lite;
  const customPlan = plansById.enterprise;
  const selectedProPlan = plansById[proPlanId] || plansById.plus;

  const currentPlanId = subRes?.subscription?.planId || subRes?.subscription?.plan;
  const isOnProTier = PRO_PLAN_IDS.has(currentPlanId);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  useEffect(() => {
    if (PRO_PLAN_IDS.has(currentPlanId)) {
      setProPlanId(currentPlanId);
    }
  }, [currentPlanId]);

  useEffect(() => {
    const payment = searchParams.get("payment");
    const sessionId = searchParams.get("session_id");
    if (payment !== "success" || !sessionId || (!isAuthenticated && !token)) return;

    let cancelled = false;
    (async () => {
      try {
        await verifyCheckout({ sessionId }).unwrap();
        if (!cancelled) {
          setToast({ type: "success", message: "Subscription active. Thank you!" });
          setSearchParams({}, { replace: true });
        }
      } catch (err) {
        if (!cancelled) {
          setToast({
            type: "error",
            message: err?.data?.msg || "Payment received — your plan will update shortly.",
          });
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [searchParams, isAuthenticated, token, verifyCheckout, setSearchParams]);

  useEffect(() => {
    if (searchParams.get("payment") === "cancelled") {
      setToast({ type: "info", message: "Checkout cancelled." });
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const priceParts = (plan) => {
    const dp = plan?.displayPrice || {};
    if (!plan || plan.id === "enterprise") {
      return { main: null, strike: null, sub: "Contact sales", savePct: null };
    }
    const monthly = dp.monthly != null ? Number(dp.monthly) : null;
    const yearly = dp.yearly != null ? Number(dp.yearly) : null;

    if (billingCycle === "yearly" && yearly != null) {
      const strike = monthly != null ? monthly * 12 : null;
      const savePct =
        strike && yearly < strike ? Math.round((1 - yearly / strike) * 100) : null;
      return {
        main: dp.yearlyLabel?.replace(/\/yr$/i, "") || `$${yearly.toFixed(2)}`,
        strike: strike != null ? `$${strike.toFixed(2)}` : null,
        sub: "per year",
        savePct,
        renewalNote:
          monthly != null
            ? `Auto-renews at $${monthly.toFixed(2)}/mo. Billed every 12 months, excl. taxes.`
            : "Billed yearly, excl. taxes.",
      };
    }

    const main = dp.monthlyLabel?.replace(/\/mo$/i, "") || (monthly != null ? `$${monthly.toFixed(2)}` : "—");
    return {
      main,
      strike: null,
      sub: "per month",
      savePct: null,
      renewalNote: "Billed monthly, excl. taxes. Cancel anytime.",
    };
  };

  const handleSubscribe = async (plan) => {
    if (!plan) return;
    if (plan.id === "enterprise") {
      navigate("/contact");
      return;
    }
    if (!isAuthenticated && !token) {
      navigate(`/login?next=${encodeURIComponent("/pricing")}`);
      return;
    }
    const origin = window.location.origin;
    setCheckoutPlanId(plan.id);
    try {
      const res = await createCheckout({
        planId: plan.id,
        billingCycle,
        successUrl: `${origin}/pricing?payment=success&session_id={CHECKOUT_SESSION_ID}`,
        cancelUrl: `${origin}/pricing?payment=cancelled`,
      }).unwrap();
      if (res?.url) window.location.href = res.url;
      else setToast({ type: "error", message: "Could not start checkout." });
    } catch (err) {
      setToast({ type: "error", message: err?.data?.msg || "Checkout failed." });
    } finally {
      setCheckoutPlanId(null);
    }
  };

  const proCompare = proCompareFromPlan(selectedProPlan);
  const litePrice = priceParts(litePlan);
  const proPrice = priceParts(selectedProPlan);

  /** xl: subgrid rows = title, tagline, price, meta, spacer, CTA (aligned), storage row, features */
  const plansGrid =
    "grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 xl:grid-rows-[auto_auto_auto_auto_minmax(0,1fr)_auto_minmax(4.75rem,4.75rem)_minmax(18rem,18rem)] gap-5 items-stretch";
  const cardShell =
    "grid h-full min-h-[36rem] rounded-2xl p-6 sm:p-7 border bg-white dark:bg-zinc-900 shadow-[0_12px_30px_rgba(26,43,107,0.06)] dark:shadow-none xl:min-h-0 xl:row-span-8 xl:grid-rows-subgrid gap-0";
  const cardTagline = "text-sm text-[#6F7C99] dark:text-zinc-400 mt-2 min-h-[2.5rem] leading-snug";
  const planMetaLine = "text-[11px] text-[#6F7C99] dark:text-zinc-500 mt-2 leading-relaxed min-h-[2.75rem]";
  const ctaBtn =
    "sbc-btn w-full py-3.5 font-bold text-sm transition-all disabled:opacity-55 rounded-full";

  const featureList =
    "mt-5 space-y-2.5 text-sm pt-3 border-t border-[#EEF2FA] dark:border-zinc-800 h-[18rem] min-h-[18rem] overflow-hidden";
  const featureItem = "flex gap-2 text-slate-700 dark:text-zinc-300 min-h-[1.375rem]";
  const checkIcon = "w-4 h-4 text-[#1A6B3A] shrink-0 mt-0.5";

  const FeatureList = ({ bullets }) => (
    <ul className={featureList}>
      {paddedFeatureLines(bullets).map((b, i) => (
        <li key={`feat-${i}`} className={`${featureItem} ${b ? "" : "invisible"}`} aria-hidden={!b}>
          <Check className={checkIcon} /> {b || "—"}
        </li>
      ))}
    </ul>
  );

  const ProStorageDropdown = () => (
    <div className="mt-3 h-[4.75rem] flex flex-col justify-start">
      <label className="block text-[11px] font-extrabold uppercase tracking-wider text-[#6F7C99] dark:text-zinc-500">
        Storage
      </label>
      <div className="relative mt-1.5 shrink-0">
        <select
          value={proPlanId}
          onChange={(e) => setProPlanId(e.target.value)}
          className="w-full appearance-none rounded-xl border border-[#DDE4F3] dark:border-zinc-600 bg-white dark:bg-zinc-800 py-3 pl-4 pr-10 text-sm font-bold text-[#1A2B6B] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#F47920]/40"
        >
          {PRO_STORAGE_OPTIONS.map((opt) => {
            const tier = plansById[opt.planId];
            const tierPrice = priceParts(tier);
            const amount =
              billingCycle === "yearly"
                ? tier?.displayPrice?.yearlyLabel || tierPrice.main
                : tier?.displayPrice?.monthlyLabel || tierPrice.main;
            return (
              <option key={opt.planId} value={opt.planId}>
                {opt.label}
                {amount ? ` · ${amount}` : ""}
              </option>
            );
          })}
        </select>
        <ChevronDown className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-[#6F7C99]" />
      </div>
    </div>
  );

  const PlanPriceBlock = ({ price, highlightOrange, fixedLayout = false }) => (
    <div className={`mt-4 ${fixedLayout ? "h-[5.5rem]" : "min-h-[84px]"}`}>
      {price.main != null ? (
        <div className="flex flex-nowrap items-baseline gap-2 min-h-[2.75rem]">
          <span
            className={`text-lg text-[#6F7C99] dark:text-zinc-500 line-through font-semibold shrink-0 ${
              price.strike ? "" : "invisible"
            }`}
            aria-hidden={!price.strike}
          >
            {price.strike || "$0.00"}
          </span>
          <span
            className={`text-3xl sm:text-4xl font-black leading-none shrink-0 ${
              highlightOrange ? "text-[#F47920]" : "text-[#1A2B6B] dark:text-white"
            }`}
          >
            {price.main}
          </span>
          <span
            className={`text-[10px] font-extrabold uppercase tracking-wide text-[#1A6B3A] bg-emerald-50 dark:bg-emerald-950/50 px-2 py-0.5 rounded-full shrink-0 ${
              price.savePct != null && price.savePct > 0 ? "" : "invisible"
            }`}
            aria-hidden={!(price.savePct != null && price.savePct > 0)}
          >
            Save {price.savePct || 0}%
          </span>
        </div>
      ) : (
        <p className="text-3xl sm:text-4xl font-black text-[#1A2B6B] dark:text-white min-h-[2.75rem]">Custom</p>
      )}
      <p className="text-xs text-[#6F7C99] dark:text-zinc-500 mt-1 capitalize">{price.sub}</p>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F4F6FB] dark:bg-zinc-950 text-slate-900 dark:text-white font-sans selection:bg-[#2e3d8e]/30 overflow-x-hidden">
      <Helmet>
        <title>Pricing — SendByCloud</title>
        <meta
          name="description"
          content="SendByCloud plans: Free, Lite, Pro with flexible storage (100 GB to 1 TB), and Custom for teams."
        />
      </Helmet>

      <div className="fixed top-0 left-1/2 w-[900px] h-[600px] -translate-x-1/2 bg-[radial-gradient(circle,rgba(30,79,200,0.08)_0%,transparent_70%)] dark:bg-[radial-gradient(circle,rgba(244,121,32,0.06)_0%,transparent_70%)] pointer-events-none z-0" />

      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}

      {(verifyLoading || checkoutLoading) && (
        <div className="fixed inset-0 z-[100] bg-black/40 flex items-center justify-center backdrop-blur-sm">
          <div className="bg-white dark:bg-zinc-900 rounded-2xl px-8 py-6 flex items-center gap-3 shadow-2xl border border-slate-200 dark:border-zinc-700">
            <Loader2 className="w-6 h-6 animate-spin text-[#1E4FC8]" />
            <span className="font-semibold text-[#1A2B6B] dark:text-white">
              {verifyLoading ? "Confirming subscription…" : "Opening secure checkout…"}
            </span>
          </div>
        </div>
      )}

      <main className="relative z-10 pt-[100px] pb-8 px-4 sm:px-6 lg:px-8 max-w-[1400px] mx-auto">
        <section className="rounded-[26px] bg-gradient-to-br from-[#1A2B6B] via-[#1E4FC8] to-[#1A2B6B] text-white p-8 sm:p-12 shadow-[0_18px_45px_rgba(26,43,107,0.25)] relative overflow-hidden mb-8">
          <div className="absolute w-[280px] h-[280px] rounded-full bg-[#F47920]/20 -right-20 -top-24" />
          <div className="absolute w-[190px] h-[190px] rounded-full bg-white/10 right-32 -bottom-20" />
          <div className="relative z-10 flex flex-wrap items-start justify-between gap-6">
            <div className="max-w-2xl">
              <span className="inline-block text-xs font-extrabold uppercase tracking-[0.12em] bg-white/15 border border-white/20 px-3 py-1.5 rounded-full mb-4">
                Plans & pricing
              </span>
              <h1 className="text-3xl sm:text-5xl font-black tracking-tight leading-[1.05]">
                Free, Lite, Pro &{" "}
                <em className="not-italic text-[#FFA04D]">Custom</em>
              </h1>
              <p className="mt-4 text-lg text-white/85 leading-relaxed max-w-xl">
                Start with 15 GB free. Extend links with Lite, scale Pro storage from 100 GB to 1 TB, or talk to us for a
                tailored Custom plan.
              </p>
            </div>
            {currentPlanId && currentPlanId !== "free" && (
              <div className="bg-white/10 backdrop-blur border border-white/20 rounded-2xl px-5 py-4 text-sm">
                <p className="text-white/70 text-xs uppercase font-bold tracking-wider">Your plan</p>
                <p className="font-bold text-lg text-[#FFA04D] mt-1">
                  {isOnProTier
                    ? `Pro · ${selectedProPlan?.userStorage || ""}`
                    : subRes?.subscription?.planName || currentPlanId}
                </p>
                <Link to="/my-account/billing" className="text-white underline underline-offset-2 text-sm mt-2 inline-block">
                  Manage billing →
                </Link>
              </div>
            )}
          </div>
        </section>

        {plansError && (
          <p className="text-center text-sm text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900 rounded-xl py-3 px-4 mb-6">
            Showing standard plan list — live checkout loads when the API is connected.
          </p>
        )}

        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mb-8">
          <div>
            <h2 className="text-2xl font-black text-[#1A2B6B] dark:text-white">Choose a plan</h2>
            <p className="text-sm text-[#6F7C99] dark:text-zinc-400 mt-1">
              Pro includes a storage selector — features update with your choice.
            </p>
          </div>
          <div className="inline-flex p-1 rounded-full bg-white dark:bg-zinc-900 border border-[#DDE4F3] dark:border-zinc-700 shadow-sm">
            {["monthly", "yearly"].map((cycle) => (
              <button
                key={cycle}
                type="button"
                onClick={() => setBillingCycle(cycle)}
                className={`px-5 py-2.5 rounded-full text-sm font-bold capitalize transition-all ${
                  billingCycle === cycle
                    ? "bg-[#1A2B6B] text-white shadow-md dark:bg-blue-600"
                    : "text-[#6F7C99] dark:text-zinc-400 hover:text-[#1A2B6B] dark:hover:text-white"
                }`}
              >
                {cycle}
                {cycle === "yearly" && <span className="ml-1 text-[10px] opacity-80">save ~17%</span>}
              </button>
            ))}
          </div>
        </div>

        {plansLoading ? (
          <div className="flex justify-center py-24">
            <Loader2 className="w-10 h-10 animate-spin text-[#1E4FC8]" />
          </div>
        ) : (
          <>
            <div className={plansGrid}>
              {/* Free */}
              <div className={`${cardShell} border-[#DDE4F3] dark:border-zinc-700`}>
                <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#6F7C99] dark:text-zinc-500">
                  {FREE_PLAN_COPY.title}
                </p>
                <p className={cardTagline}>{FREE_PLAN_COPY.tagline}</p>
                <PlanPriceBlock price={{ main: "$0", sub: "forever" }} />
                <p className={`${planMetaLine} font-semibold text-[#1E4FC8] dark:text-blue-400`}>
                  {FREE_PLAN_COPY.storage} · {FREE_PLAN_COPY.linkExpiry}
                </p>
                <div className="hidden xl:block min-h-0" aria-hidden />
                <Link
                  to={isAuthenticated ? "/my-account/uploads" : "/register"}
                  className={`${ctaBtn} block text-center border-2 border-[#1A2B6B] dark:border-blue-500 text-[#1A2B6B] dark:text-blue-400 hover:bg-[#1A2B6B]/5 dark:hover:bg-blue-500/10 transition-colors`}
                >
                  {isAuthenticated ? "Current dashboard" : "Sign up free"}
                </Link>
                <div aria-hidden className="hidden xl:block xl:h-[4.75rem]" />
                <FeatureList bullets={freeFeatures} />
              </div>

              {/* Lite */}
              <div className={`${cardShell} border-[#DDE4F3] dark:border-zinc-700`}>
                <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#6F7C99] dark:text-zinc-500">
                  {LITE_PLAN_COPY.title}
                </p>
                <p className={cardTagline}>{LITE_PLAN_COPY.tagline}</p>
                <PlanPriceBlock price={litePrice} />
                <p className={planMetaLine}>{litePrice.renewalNote}</p>
                <div className="hidden xl:block min-h-0" aria-hidden />
                <button
                  type="button"
                  disabled={currentPlanId === "lite" || checkoutPlanId === "lite"}
                  onClick={() => handleSubscribe(litePlan)}
                  className={`${ctaBtn} bg-[#1A2B6B] hover:bg-[#102052] text-white dark:bg-blue-600 dark:hover:bg-blue-700`}
                >
                  {currentPlanId === "lite" ? "Current plan" : checkoutPlanId === "lite" ? "Please wait…" : "Get Lite"}
                </button>
                <div aria-hidden className="hidden xl:block xl:h-[4.75rem]" />
                <FeatureList bullets={liteBullets(litePlan)} />
              </div>

              {/* Pro */}
              <div
                className={`${cardShell} relative border-[#F47920] bg-gradient-to-b from-[#FFF4EB] to-white dark:from-orange-950/30 dark:to-zinc-900 ring-2 ring-[#F47920]/25`}
              >
                <span className="absolute -top-3 left-1/2 -translate-x-1/2 bg-[#F47920] text-white text-[10px] font-black uppercase px-3 py-1 rounded-full shadow-md">
                  {PRO_PLAN_COPY.badge}
                </span>
                <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#6F7C99] dark:text-zinc-500">
                  {PRO_PLAN_COPY.title}
                </p>
                <p className={cardTagline}>{PRO_PLAN_COPY.tagline}</p>
                <PlanPriceBlock price={proPrice} highlightOrange fixedLayout />
                <p className={planMetaLine}>{proPrice.renewalNote}</p>
                <div className="hidden xl:block min-h-0" aria-hidden />
                <button
                  type="button"
                  disabled={currentPlanId === proPlanId || checkoutPlanId === proPlanId}
                  onClick={() => handleSubscribe(selectedProPlan)}
                  className={`${ctaBtn} bg-[#F47920] hover:bg-[#e06a10] text-white shadow-[0_8px_24px_rgba(244,121,32,0.35)]`}
                >
                  {currentPlanId === proPlanId
                    ? "Current plan"
                    : checkoutPlanId === proPlanId
                      ? "Please wait…"
                      : `Get Pro · ${PRO_STORAGE_OPTIONS.find((o) => o.planId === proPlanId)?.label}`}
                </button>
                <ProStorageDropdown />
                <FeatureList bullets={featureBullets(selectedProPlan)} />
              </div>

              {/* Custom */}
              <div className={`${cardShell} border-[#DDE4F3] dark:border-zinc-700`}>
                <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#6F7C99] dark:text-zinc-500">
                  {CUSTOM_PLAN_COPY.title}
                </p>
                <p className={cardTagline}>{CUSTOM_PLAN_COPY.tagline}</p>
                <PlanPriceBlock price={priceParts(customPlan)} />
                <p className={`${planMetaLine} font-semibold text-[#1E4FC8] dark:text-blue-400`}>
                  Volume · SSO · SLA
                </p>
                <div className="hidden xl:block min-h-0" aria-hidden />
                <button
                  type="button"
                  onClick={() => handleSubscribe(customPlan)}
                  className={`${ctaBtn} bg-[#1A2B6B] hover:bg-[#102052] text-white dark:bg-blue-600 dark:hover:bg-blue-700`}
                >
                  {currentPlanId === "enterprise" ? "Current plan" : "Contact sales"}
                </button>
                <div aria-hidden className="hidden xl:block xl:h-[4.75rem]" />
                <FeatureList bullets={customBullets} />
              </div>
            </div>

            <section className="mt-16 mb-12">
              <h2 className="text-2xl font-black text-[#1A2B6B] dark:text-white mb-2">Feature comparison</h2>
              <p className="text-sm text-[#6F7C99] dark:text-zinc-400 mb-6">
                Pro column reflects selected storage ({selectedProPlan?.userStorage}).
              </p>
              <div className="overflow-x-auto rounded-[22px] border border-[#DDE4F3] dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-[0_16px_44px_rgba(26,43,107,0.08)] dark:shadow-none">
                <table className="w-full min-w-[720px] text-sm border-collapse">
                  <thead>
                    <tr className="bg-[#EEF3FF] dark:bg-zinc-800/80">
                      <th className="text-left p-4 font-black text-[#1A2B6B] dark:text-white sticky left-0 bg-[#EEF3FF] dark:bg-zinc-800 z-10">
                        Feature
                      </th>
                      {COMPARE_COLUMNS.map((col) => (
                        <th key={col.id} className="p-3 font-bold text-[#1A2B6B] dark:text-zinc-300">
                          {col.label}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {COMPARE_ROWS.map((row, i) => (
                      <tr key={row.label} className={i % 2 === 0 ? "bg-[#FBFCFF] dark:bg-zinc-900/50" : ""}>
                        <td className="p-4 font-bold text-[#1A2B6B] dark:text-white sticky left-0 bg-inherit border-t border-[#DDE4F3] dark:border-zinc-800">
                          {row.label}
                        </td>
                        <td className="p-3 text-center border-t border-[#DDE4F3] dark:border-zinc-800 text-slate-600 dark:text-zinc-400">
                          {row.free}
                        </td>
                        <td className="p-3 text-center border-t border-[#DDE4F3] dark:border-zinc-800 text-slate-600 dark:text-zinc-400">
                          {row.lite}
                        </td>
                        <td className="p-3 text-center border-t border-[#DDE4F3] dark:border-zinc-800 text-slate-700 dark:text-zinc-300 font-medium">
                          {row.proKey ? (
                            proCompare[row.proKey]
                          ) : row.pro === "Yes" ? (
                            <Check className="w-4 h-4 text-[#1A6B3A] mx-auto" />
                          ) : row.pro === "—" ? (
                            <X className="w-4 h-4 text-[#8B1A1A]/60 dark:text-red-400/60 mx-auto" />
                          ) : (
                            row.pro
                          )}
                        </td>
                        <td className="p-3 text-center border-t border-[#DDE4F3] dark:border-zinc-800 text-slate-600 dark:text-zinc-400">
                          {row.custom === "Yes" ? (
                            <Check className="w-4 h-4 text-[#1A6B3A] mx-auto" />
                          ) : row.custom === "—" ? (
                            <X className="w-4 h-4 text-[#8B1A1A]/60 dark:text-red-400/60 mx-auto" />
                          ) : (
                            row.custom
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

          </>
        )}
      </main>

      <Footer
        topNotice={
          <>
            Prices in {currency}. Subscriptions renew until cancelled in{" "}
            <Link to="/my-account/billing" className="text-[#1E4FC8] dark:text-blue-400 underline underline-offset-2">
              billing settings
            </Link>
            . Taxes may apply.
          </>
        }
      />
    </div>
  );
};

export default PricingPage;
