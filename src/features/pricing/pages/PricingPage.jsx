/* eslint-disable */
import React, { useEffect, useMemo, useState } from "react";
import { Helmet } from "react-helmet-async";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useSelector } from "react-redux";
import { Check, ChevronDown, Loader2, Minus } from "lucide-react";
import Footer from "../../../shared/components/Footer";
import {
  useGetPlansQuery,
  useGetSubscriptionQuery,
  useCreateCheckoutSessionMutation,
  useVerifyCheckoutSessionMutation,
} from "../api/paymentApi";
import {
  PRICING_FALLBACK,
  getPricingFallbackForCountry,
  COMPARE_SECTIONS,
  COMPARE_COLUMNS,
  PRO_STORAGE_OPTIONS,
  PRO_PLAN_IDS,
  FREE_PLAN_COPY,
  LITE_PLAN_COPY,
  PRO_PLAN_COPY,
  CUSTOM_PLAN_COPY,
  PRICING_FAQ,
  proCompareFromPlan,
} from "../pricingPlanData";
import Toast from "../../../shared/components/Toast";
import { formatPlanMoney } from "../../../shared/utils/formatMoney";
import { getPricingCountryHint } from "../../../shared/utils/pricingCountry";
import { BASE_URL } from "../../../app/constant";

const freeFeatures = [
  "15 GB storage",
  "7-day link expiry",
  "Download tracking",
  "Referral program",
  "Secure & password protected",
];

const liteCardFeatures = (plan) => {
  const fromApi = plan?.features?.linkExtensionDays;
  return [
    "15 GB storage",
    fromApi ? `${fromApi}-day link extension` : "30-day link extension",
    "100 MB per referral",
    "Ad-free experience",
    "Secure & password protected",
  ];
};

/** Pro card + comparison — updates when storage tier (plan id) changes. */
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
  if (bullets.length < 6) bullets.push("Priority support");
  return [...new Set(bullets)].slice(0, 8);
};

const FEATURE_LINE_COUNT = 8;
const paddedFeatureLines = (bullets) => {
  const lines = [...bullets];
  while (lines.length < FEATURE_LINE_COUNT) lines.push(null);
  return lines.slice(0, FEATURE_LINE_COUNT);
};

const customFeatures = [
  "Custom storage quota",
  "Team & sub-users",
  "All pro features",
  "Dedicated support",
  "Invoicing & custom pricing",
];

const CompareCell = ({ value }) => {
  if (value === "yes") {
    return (
      <Check
        className="w-4 h-4 text-[var(--sbc-primary-600)] dark:text-[var(--sbc-link)] mx-auto"
        strokeWidth={2.5}
        aria-label="Included"
      />
    );
  }
  if (value === "—" || value === "-" || !value) {
    return <Minus className="w-4 h-4 text-[var(--sbc-muted)] mx-auto" aria-label="Not included" />;
  }
  return <span className="text-[var(--sbc-body)] text-sm">{value}</span>;
};

const PricingPage = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const isAuthenticated = useSelector((state) => state.auth.isAuthenticated);
  const token = useSelector((state) => state.auth.token);

  const [billingCycle, setBillingCycle] = useState("monthly");
  const [proPlanId, setProPlanId] = useState(PRO_STORAGE_OPTIONS[0].planId);
  const [checkoutPlanId, setCheckoutPlanId] = useState(null);
  const [toast, setToast] = useState(null);
  const [openFaq, setOpenFaq] = useState(0);

  const countryHint = getPricingCountryHint();
  const { data: plansRes, isLoading: plansLoading, isError: plansError } = useGetPlansQuery();
  const { data: subRes } = useGetSubscriptionQuery(undefined, {
    skip: !isAuthenticated && !token,
  });
  const [createCheckout, { isLoading: checkoutLoading }] = useCreateCheckoutSessionMutation();
  const [verifyCheckout, { isLoading: verifyLoading }] = useVerifyCheckoutSessionMutation();

  const offlinePlans = useMemo(
    () => getPricingFallbackForCountry(countryHint),
    [countryHint]
  );
  const activePlans = plansRes ?? (plansError ? offlinePlans : null);

  const currency = activePlans?.currency || PRICING_FALLBACK.currency;
  const pricingCountry = activePlans?.country || countryHint || null;
  const localCheckoutReady = plansError ? false : activePlans?.localCheckoutReady !== false;

  const plansById = useMemo(() => {
    let list = activePlans?.plans?.length
      ? activePlans.plans
      : activePlans?.catalog?.filter((p) => p.purchasable);
    if (!list?.length) list = offlinePlans.plans?.length ? offlinePlans.plans : PRICING_FALLBACK.plans;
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
      const tierIsProStorage = PRO_PLAN_IDS.has(p.id);
      map[p.id] = {
        ...p,
        ...existing,
        userStorage: tierIsProStorage ? p.userStorage || existing.userStorage : existing.userStorage || p.userStorage,
        displayPrice: existing.displayPrice ?? p.displayPrice,
        features: tierIsProStorage
          ? { ...(existing.features || {}), ...(p.features || {}) }
          : { ...(p.features || {}), ...(existing.features || {}) },
        hasMonthlyPrice: Boolean(existing.hasMonthlyPrice || p.hasMonthlyPrice),
        hasYearlyPrice: Boolean(existing.hasYearlyPrice || p.hasYearlyPrice),
      };
    });
    return map;
  }, [activePlans, offlinePlans]);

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
    const planCurrency = dp.currency || currency;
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
        main: dp.yearlyLabel?.replace(/\/yr$/i, "") || formatPlanMoney(planCurrency, yearly),
        strike: strike != null ? formatPlanMoney(planCurrency, strike) : null,
        sub: "per year",
        savePct,
        renewalNote:
          monthly != null
            ? `Auto-renews at ${formatPlanMoney(planCurrency, monthly)}/mo. Billed every 12 months, excl. taxes.`
            : "Billed yearly, excl. taxes.",
      };
    }

    const main =
      dp.monthlyLabel?.replace(/\/mo$/i, "") ||
      (monthly != null ? formatPlanMoney(planCurrency, monthly) : "—");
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

  const resolveCompareValue = (row, columnId) => {
    if (columnId === "pro") {
      if (row.proKey) return proCompare[row.proKey];
      return row.pro;
    }
    return row[columnId];
  };

  const cardBase =
    "flex flex-col rounded-2xl border border-[var(--sbc-card-border)] bg-[var(--sbc-card-bg)] p-6 sm:p-7 h-full shadow-[var(--sbc-elevation-2)]";
  const cardPro = `${cardBase} border-[var(--sbc-secondary-600)] ring-1 ring-[var(--sbc-secondary-600)]/35 relative`;
  const featureLi = "flex gap-2.5 text-sm text-[var(--sbc-body)] leading-snug";
  const checkSmall =
    "w-4 h-4 text-[var(--sbc-primary-600)] dark:text-[var(--sbc-link)] shrink-0 mt-0.5";

  const FeatureList = ({ items, listKey, padRows = false }) => (
    <ul className="mt-6 space-y-3 pt-5 border-t border-[var(--sbc-divider)] flex-1" key={listKey}>
      {(padRows ? paddedFeatureLines(items) : items).map((b, i) => (
        <li
          key={padRows ? `${listKey}-feat-${i}` : b}
          className={`${featureLi} ${padRows && !b ? "invisible" : ""}`}
          aria-hidden={padRows && !b}
        >
          <Check className={checkSmall} strokeWidth={2.5} />
          <span>{b || "—"}</span>
        </li>
      ))}
    </ul>
  );

  const PlanPrice = ({ price, accentOrange }) => (
    <div className="mt-5 min-h-[4.5rem]">
      {price.main != null ? (
        <>
          <div className="flex flex-wrap items-baseline gap-2">
            {price.strike && (
              <span className="text-base text-[var(--sbc-muted)] line-through font-medium">{price.strike}</span>
            )}
            <span
              className={`text-3xl sm:text-[2rem] font-bold tracking-tight ${
                accentOrange ? "text-[var(--sbc-secondary-600)]" : "text-[var(--sbc-strong)]"
              }`}
            >
              {price.main}
            </span>
          </div>
          <p className="text-xs text-[var(--sbc-muted)] mt-1 capitalize">{price.sub}</p>
        </>
      ) : (
        <>
          <p className="text-3xl font-bold text-[var(--sbc-strong)]">Custom</p>
          <p className="text-xs text-[var(--sbc-muted)] mt-1">{price.sub}</p>
        </>
      )}
    </div>
  );

  const btnBase = "sbc-btn w-full py-3 text-sm font-bold transition-all disabled:opacity-55 rounded-full";
  const btnOutline = `${btnBase} border-2 border-[var(--sbc-primary-600)] text-[var(--sbc-primary-600)] bg-transparent hover:bg-[var(--sbc-primary-tint)] dark:border-[var(--sbc-primary-border)] dark:text-[var(--sbc-link)] text-center`;
  const btnPrimary = `${btnBase} bg-[var(--sbc-primary-600)] text-white`;
  const btnAccent = `${btnBase} bg-[var(--sbc-secondary-600)] text-white shadow-[0_8px_24px_rgba(241,102,34,0.28)]`;

  return (
    <div className="min-h-screen bg-[var(--sbc-bg)] text-[var(--sbc-strong)] font-sans selection:bg-[rgba(var(--sbc-primary-600-rgb),0.25)] overflow-x-hidden">
      <Helmet>
        <title>Pricing — SendByCloud</title>
        <meta
          name="description"
          content="Simple plans for every kind of work. Free, Lite, Pro with flexible storage, and Custom for teams."
        />
      </Helmet>

      <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_80%_50%_at_50%_-20%,rgba(var(--sbc-primary-600-rgb),0.12),transparent)]" />

      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}

      {(verifyLoading || checkoutLoading) && (
        <div className="fixed inset-0 z-[100] bg-black/60 flex items-center justify-center backdrop-blur-sm">
          <div className="bg-[var(--sbc-card-bg)] rounded-2xl px-8 py-6 flex items-center gap-3 border border-[var(--sbc-card-border)]">
            <Loader2 className="w-6 h-6 animate-spin text-[var(--sbc-primary-600)]" />
            <span className="font-semibold text-[var(--sbc-strong)]">
              {verifyLoading ? "Confirming subscription…" : "Opening secure checkout…"}
            </span>
          </div>
        </div>
      )}

      <main className="relative z-10 pt-[100px] pb-4 px-4 sm:px-6 lg:px-8 max-w-[1200px] mx-auto">
        <header className="text-center max-w-3xl mx-auto mb-10">
          <h1 className="text-3xl sm:text-4xl md:text-[2.75rem] font-bold tracking-tight leading-[1.15] text-[var(--sbc-strong)]">
            Simple plans for{" "}
            <span className="text-[var(--sbc-primary-600)] dark:text-[var(--sbc-link)]">every kind of work.</span>
          </h1>
          <p className="mt-4 text-base sm:text-lg text-[var(--sbc-body)] leading-relaxed">
            Send large files, share securely, track downloads, and collaborate with confidence — pick the plan that
            matches how you deliver work.
          </p>

          {currentPlanId && currentPlanId !== "free" && (
            <div className="mt-6 inline-flex flex-col items-center rounded-xl border border-[var(--sbc-card-border)] bg-[var(--sbc-primary-tint)] px-5 py-3 text-sm">
              <span className="text-[var(--sbc-muted)] text-xs uppercase tracking-wider font-semibold">Your plan</span>
              <span className="font-bold text-[var(--sbc-secondary-600)] mt-0.5">
                {isOnProTier
                  ? `Pro · ${selectedProPlan?.userStorage || ""}`
                  : subRes?.subscription?.planName || currentPlanId}
              </span>
              <Link to="/my-account/billing" className="text-[var(--sbc-link)] text-xs mt-1 hover:underline">
                Manage billing →
              </Link>
            </div>
          )}
        </header>

        <div className="flex justify-center mb-10">
          <div className="inline-flex p-1 rounded-full bg-[var(--sbc-seg-bg)] border border-[var(--sbc-card-border)]">
            {["monthly", "yearly"].map((cycle) => (
              <button
                key={cycle}
                type="button"
                onClick={() => setBillingCycle(cycle)}
                className={`sbc-btn px-5 sm:px-6 py-2.5 text-sm font-semibold capitalize transition-all ${
                  billingCycle === cycle
                    ? "bg-[var(--sbc-primary-600)] text-white shadow-[var(--sbc-elevation-1)]"
                    : "text-[var(--sbc-muted)] hover:text-[var(--sbc-strong)] bg-transparent"
                }`}
              >
                {cycle}
                {cycle === "yearly" && (
                  <span className="ml-1.5 text-[10px] font-bold opacity-90">Save up to 17%</span>
                )}
              </button>
            ))}
          </div>
        </div>

        {plansError && (
          <p className="text-center text-sm text-amber-400/90 bg-amber-950/30 border border-amber-800/50 rounded-xl py-3 px-4 mb-6">
            Could not reach the pricing API at {BASE_URL}. Start the backend in{" "}
            <code className="text-amber-200/90">sbc-backend-v2</code> (
            <code className="text-amber-200/90">npm run server</code>, PORT 3001), then refresh.
            Showing {currency} preview from your region until the API connects.
          </p>
        )}

        {plansLoading ? (
          <div className="flex justify-center py-24">
            <Loader2 className="w-10 h-10 animate-spin text-[var(--sbc-primary-600)]" />
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-5 items-stretch mb-16">
              <div className={cardBase}>
                <p className="text-xs font-bold uppercase tracking-widest text-[var(--sbc-muted)]">{FREE_PLAN_COPY.title}</p>
                <PlanPrice price={{ main: "$0", sub: "forever" }} />
                <Link
                  to={isAuthenticated ? "/my-account/uploads" : "/register"}
                  className={`${btnOutline} mt-6 block`}
                >
                  {isAuthenticated ? "Go to dashboard" : "Sign up free"}
                </Link>
                <FeatureList items={freeFeatures} />
              </div>

              <div className={cardBase}>
                <p className="text-xs font-bold uppercase tracking-widest text-[var(--sbc-muted)]">{LITE_PLAN_COPY.title}</p>
                <PlanPrice price={litePrice} />
                <button
                  type="button"
                  disabled={currentPlanId === "lite" || checkoutPlanId === "lite"}
                  onClick={() => handleSubscribe(litePlan)}
                  className={`${btnPrimary} mt-6`}
                >
                  {currentPlanId === "lite" ? "Current plan" : checkoutPlanId === "lite" ? "Please wait…" : "Get Lite"}
                </button>
                <FeatureList items={liteCardFeatures(litePlan)} />
              </div>

              <div className={cardPro}>
                <span className="absolute -top-3 left-1/2 -translate-x-1/2 bg-[var(--sbc-secondary-600)] text-white text-[10px] font-black uppercase tracking-wide px-3 py-1 rounded-full sbc-btn">
                  {PRO_PLAN_COPY.badge}
                </span>
                <p className="text-xs font-bold uppercase tracking-widest text-[var(--sbc-muted)]">{PRO_PLAN_COPY.title}</p>
                <PlanPrice price={proPrice} accentOrange />
                <button
                  type="button"
                  disabled={currentPlanId === proPlanId || checkoutPlanId === proPlanId}
                  onClick={() => handleSubscribe(selectedProPlan)}
                  className={`${btnAccent} mt-6`}
                >
                  {currentPlanId === proPlanId
                    ? "Current plan"
                    : checkoutPlanId === proPlanId
                      ? "Please wait…"
                      : "Get Pro"}
                </button>
                <div className="mt-3">
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-[var(--sbc-muted)] mb-1.5">
                    Storage
                  </label>
                  <div className="relative">
                    <select
                      value={proPlanId}
                      onChange={(e) => setProPlanId(e.target.value)}
                      className="w-full appearance-none rounded-xl border border-[var(--sbc-fborder)] bg-[var(--sbc-fbg)] py-2.5 pl-3 pr-9 text-sm font-semibold text-[var(--sbc-strong)] focus:outline-none focus:ring-2 focus:ring-[var(--sbc-secondary-600)]/45"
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
                    <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--sbc-muted)]" />
                  </div>
                </div>
                <FeatureList
                  listKey={proPlanId}
                  padRows
                  items={featureBullets(selectedProPlan)}
                />
              </div>

              <div className={cardBase}>
                <p className="text-xs font-bold uppercase tracking-widest text-[var(--sbc-muted)]">{CUSTOM_PLAN_COPY.title}</p>
                <PlanPrice price={priceParts(customPlan)} />
                <button type="button" onClick={() => handleSubscribe(customPlan)} className={`${btnOutline} mt-6`}>
                  {currentPlanId === "enterprise" ? "Current plan" : "Contact sales"}
                </button>
                <FeatureList items={customFeatures} />
              </div>
            </div>

            <section className="mb-16">
              <h2 className="text-2xl sm:text-3xl font-bold text-[var(--sbc-strong)] mb-2">Compare plans in detail</h2>
              <p className="text-sm text-[var(--sbc-body)] mb-8">
                Pro column reflects your selected storage ({selectedProPlan?.userStorage}).
              </p>

              <div className="rounded-2xl border border-[var(--sbc-card-border)] overflow-hidden bg-[var(--sbc-card-bg)]">
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[760px] text-sm border-collapse">
                    <thead>
                      <tr className="border-b border-[var(--sbc-divider)] bg-[var(--sbc-fbg)]">
                        <th className="text-left p-4 font-semibold text-[var(--sbc-muted)] w-[28%] sticky left-0 bg-[var(--sbc-fbg)] z-10">
                          Feature
                        </th>
                        {COMPARE_COLUMNS.map((col) => (
                          <th
                            key={col.id}
                            className={`p-4 font-bold text-[var(--sbc-strong)] text-center ${
                              col.id === "pro"
                                ? "bg-[var(--sbc-accent-tint)] border-x border-[var(--sbc-secondary-600)]/35"
                                : ""
                            }`}
                          >
                            {col.label}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {COMPARE_SECTIONS.map((section) => (
                        <React.Fragment key={section.title}>
                          <tr className="bg-[var(--sbc-primary-tint)]">
                            <td
                              colSpan={5}
                              className="px-4 py-3 text-xs font-bold uppercase tracking-wider text-[var(--sbc-primary-600)] dark:text-[var(--sbc-link)] sticky left-0"
                            >
                              {section.title}
                            </td>
                          </tr>
                          {section.rows.map((row) => (
                            <tr
                              key={`${section.title}-${row.label}`}
                              className="border-t border-[var(--sbc-divider)] hover:bg-[var(--sbc-primary-tint)]/40"
                            >
                              <td className="p-4 text-[var(--sbc-body)] font-medium sticky left-0 bg-[var(--sbc-card-bg)] z-[1]">
                                {row.label}
                              </td>
                              {COMPARE_COLUMNS.map((col) => (
                                <td
                                  key={col.id}
                                  className={`p-4 text-center ${
                                    col.id === "pro"
                                      ? "border-x border-[var(--sbc-secondary-600)]/20 bg-[var(--sbc-accent-tint)]/50"
                                      : ""
                                  }`}
                                >
                                  <CompareCell value={resolveCompareValue(row, col.id)} />
                                </td>
                              ))}
                            </tr>
                          ))}
                        </React.Fragment>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </section>

            <section className="mb-16 max-w-3xl mx-auto">
              <h2 className="text-2xl sm:text-3xl font-bold text-[var(--sbc-strong)] text-center mb-8">
                Frequently asked questions
              </h2>
              <div className="space-y-2">
                {PRICING_FAQ.map((item, index) => {
                  const isOpen = openFaq === index;
                  return (
                    <div
                      key={item.q}
                      className="rounded-xl border border-[var(--sbc-card-border)] bg-[var(--sbc-card-bg)] overflow-hidden"
                    >
                      <button
                        type="button"
                        onClick={() => setOpenFaq(isOpen ? -1 : index)}
                        className="w-full flex items-center justify-between gap-4 px-5 py-4 text-left font-semibold text-[var(--sbc-strong)] hover:bg-[var(--sbc-primary-tint)] transition-colors"
                        aria-expanded={isOpen}
                      >
                        <span className="text-sm sm:text-base pr-2">{item.q}</span>
                        <ChevronDown
                          className={`w-5 h-5 shrink-0 text-[var(--sbc-muted)] transition-transform ${isOpen ? "rotate-180" : ""}`}
                        />
                      </button>
                      {isOpen && (
                        <div className="px-5 pb-4 text-sm text-[var(--sbc-body)] leading-relaxed border-t border-[var(--sbc-divider)] pt-3">
                          {item.a}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>

          </>
        )}
      </main>

      <Footer
        topNotice={
          <>
            Prices in {currency}
            {pricingCountry ? ` (${pricingCountry})` : ""}.
            {!localCheckoutReady && activePlans?.checkoutCurrency
              ? ` Checkout is temporarily in ${activePlans.checkoutCurrency} until local billing is enabled.`
              : ""}{" "}
            Subscriptions renew until cancelled in{" "}
            <Link to="/my-account/billing" className="text-[var(--sbc-link)] underline underline-offset-2">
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
