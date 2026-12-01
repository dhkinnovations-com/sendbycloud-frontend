/* eslint-disable */
import React, { useEffect, useMemo, useRef, useState } from "react";
import { Helmet } from "react-helmet-async";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useSelector } from "react-redux";
import { motion, useScroll, useTransform } from "framer-motion";
import { Check, ChevronDown, Loader2, Sparkles } from "lucide-react";
import Footer from "../../../shared/components/Footer";
import {
  useGetPlansQuery,
  useGetSubscriptionQuery,
  useCreateCheckoutSessionMutation,
  useVerifyCheckoutSessionMutation,
} from "../api/paymentApi";
import {
  PRO_STORAGE_OPTIONS,
  PRICING_CARD_FREE,
  PRICING_CARD_LITE,
  PRICING_CARD_PRO,
  PRICING_CARD_CUSTOM,
  PRICING_FAQ,
  COMPARE_SECTIONS,
  resolveProStoragePlanId,
  offlinePlanDisplayPrice,
} from "../pricingPlanData";
import Toast from "../../../shared/components/Toast";
import { formatPlanMoney } from "../../../shared/utils/formatMoney";
import { currencyForPricingCountry, getPricingCountryHint } from "../../../shared/utils/pricingCountry";
import { openRazorpayCheckout, razorpayUserMessage } from "../../../shared/utils/razorpayCheckout";

const PricingPage = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const isAuthenticated = useSelector((state) => state.auth.isAuthenticated);
  const token = useSelector((state) => state.auth.token);

  const [billingCycle, setBillingCycle] = useState("monthly");
  const [proOptionIndex, setProOptionIndex] = useState(0);
  const [proMenuOpen, setProMenuOpen] = useState(false);
  const [checkoutPlanId, setCheckoutPlanId] = useState(null);
  const [toast, setToast] = useState(null);
  const [openFaq, setOpenFaq] = useState(0);
  const proMenuRef = useRef(null);

  const { scrollYProgress } = useScroll();
  const yBg = useTransform(scrollYProgress, [0, 1], ["0%", "50%"]);

  const countryHint = getPricingCountryHint();
  const { data: plansRes, isLoading: plansLoading } = useGetPlansQuery();
  const { data: subRes } = useGetSubscriptionQuery(undefined, {
    skip: !isAuthenticated && !token,
  });
  const [createCheckout, { isLoading: checkoutLoading }] = useCreateCheckoutSessionMutation();
  const [verifyCheckout, { isLoading: verifyLoading }] = useVerifyCheckoutSessionMutation();

  const activeCurrency = plansRes?.currency || currencyForPricingCountry(countryHint) || "USD";
  const currentPlanId = subRes?.subscription?.planId || subRes?.subscription?.plan;

  const planById = useMemo(() => {
    const map = {};
    const merge = (list) => {
      (list || []).forEach((p) => {
        if (p?.id) map[p.id] = { ...map[p.id], ...p };
      });
    };
    merge(plansRes?.plans);
    merge(plansRes?.personalPlans);
    merge(plansRes?.teamPlans);
    merge(plansRes?.checkoutPlans);
    return map;
  }, [plansRes]);

  const proOptionsResolved = useMemo(() => {
    return PRO_STORAGE_OPTIONS.map((opt) => {
      const planId = resolveProStoragePlanId(opt, planById);
      const apiPlan = planById[planId];
      const offline = offlinePlanDisplayPrice(planId, activeCurrency, billingCycle);
      return { ...opt, planId, apiPlan, offline };
    }).filter((opt) => opt.planId);
  }, [planById, activeCurrency, billingCycle]);

  const selectedPro = proOptionsResolved[proOptionIndex] || proOptionsResolved[0];

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  useEffect(() => {
    const onDoc = (e) => {
      if (proMenuRef.current && !proMenuRef.current.contains(e.target)) {
        setProMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, []);

  useEffect(() => {
    const payment = searchParams.get("payment");
    if (payment === "cancelled") {
      setToast({ type: "info", message: "Checkout cancelled." });
      setSearchParams({}, { replace: true });
      return;
    }
    // Clear legacy Stripe return params if present
    if (payment === "success" || searchParams.get("session_id")) {
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const planMoney = (planId, apiPlan) => {
    const dp = apiPlan?.displayPrice;
    const cur = dp?.currency || activeCurrency;
    if (planId === "free") {
      return { main: formatPlanMoney(cur, 0), sub: "Forever", perMonth: false };
    }
    if (planId === "enterprise" || planId === "business_team") {
      return { main: "Custom", sub: "Contact sales", perMonth: false };
    }

    const offline = offlinePlanDisplayPrice(planId, cur, billingCycle);
    if (billingCycle === "yearly") {
      const yearly = dp?.yearly != null ? Number(dp.yearly) : offline?.yearly;
      if (yearly != null) {
        return {
          main: formatPlanMoney(cur, yearly),
          sub: "Per Year",
          perMonth: false,
        };
      }
    }

    const monthly = dp?.monthly != null ? Number(dp.monthly) : offline?.monthly;
    if (monthly != null) {
      return {
        main: formatPlanMoney(cur, monthly),
        sub: "Per Month",
        perMonth: true,
      };
    }

    return { main: "—", sub: "", perMonth: true };
  };

  const proTierLine = (opt) => {
    const { planId, apiPlan, offline, label } = opt;
    const cur = apiPlan?.displayPrice?.currency || activeCurrency;
    const dp = apiPlan?.displayPrice;
    let amount =
      billingCycle === "yearly"
        ? dp?.yearly != null
          ? Number(dp.yearly)
          : offline?.yearly
        : dp?.monthly != null
          ? Number(dp.monthly)
          : offline?.monthly;
    if (amount == null && offline) amount = offline.amount;
    const suffix = billingCycle === "yearly" ? "/yr" : "/mo";
    return `${label} · ${amount != null ? formatPlanMoney(cur, amount) : "—"}${suffix}`;
  };

  const handleSubscribe = async (planId) => {
    if (!planId || planId === "free") {
      navigate(isAuthenticated ? "/my-account" : "/register");
      return;
    }
    if (planId === "enterprise" || planId === "business_team") {
      navigate("/contact");
      return;
    }
    if (!isAuthenticated && !token) {
      navigate(`/login?next=${encodeURIComponent("/pricing")}`);
      return;
    }

    setCheckoutPlanId(planId);
    try {
      const res = await createCheckout({
        planId,
        billingCycle,
      }).unwrap();

      if (res?.upgradedInPlace) {
        setToast({ type: "success", message: res.msg || "Subscription upgraded successfully!" });
        return;
      }

      if (!res?.keyId || (!res?.orderId && !res?.subscriptionId)) {
        setToast({ type: "error", message: res?.msg || "Could not start checkout." });
        return;
      }

      const payment = await openRazorpayCheckout({
        keyId: res.keyId,
        orderId: res.orderId,
        subscriptionId: res.subscriptionId,
        amount: res.amount,
        currency: res.currency,
        name: res.name,
        description: res.description,
        prefill: res.prefill,
      });

      await verifyCheckout({
        razorpay_payment_id: payment.razorpay_payment_id,
        razorpay_order_id: payment.razorpay_order_id || res.orderId,
        razorpay_subscription_id: payment.razorpay_subscription_id || res.subscriptionId,
        razorpay_signature: payment.razorpay_signature,
      }).unwrap();

      setToast({ type: "success", message: "Payment successful! Your account has been upgraded." });
    } catch (err) {
      const msg = razorpayUserMessage(err, "Checkout failed.");
      if (msg) setToast({ type: "error", message: msg });
    } finally {
      setCheckoutPlanId(null);
    }
  };

  const litePlan = planById.lite;
  const litePrice = planMoney("lite", litePlan);
  const proPrice = planMoney(selectedPro?.planId, selectedPro?.apiPlan);
  const proBullets = PRICING_CARD_PRO.bulletsForTier(selectedPro?.label || "100 GB");

  const isCurrentPlan = (planId) =>
    planId && (currentPlanId === planId || normalizePlanAlias(currentPlanId) === planId);

  const fadeUp = {
    hidden: { opacity: 0, y: 28 },
    visible: {
      opacity: 1,
      y: 0,
      transition: { duration: 0.75, ease: [0.21, 0.47, 0.32, 0.98] },
    },
  };

  const staggerContainer = {
    hidden: { opacity: 0 },
    visible: { opacity: 1, transition: { staggerChildren: 0.12 } },
  };

  const cardShell =
    "relative flex flex-col rounded-[22px] border p-6 sm:p-7 min-h-[520px] bg-[#12141f]/95 dark:bg-[#12141f] border-white/[0.08] text-white shadow-xl backdrop-blur-sm";

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#0a0a0e] text-slate-900 dark:text-white font-sans selection:bg-[var(--sbc-primary-600)]/30 overflow-x-hidden pt-24">
      <Helmet>
        <title>Pricing & Plans — SendByCloud</title>
        <meta
          name="description"
          content="Free, Lite, and Pro plans with flexible storage. Pro scales from 100 GB to 1 TB in one plan."
        />
        <link rel="canonical" href="https://www.sendbycloud.com/pricing" />
      </Helmet>

      <div className="fixed inset-0 pointer-events-none z-0 flex items-center justify-center overflow-hidden">
        <motion.div
          style={{ y: yBg }}
          className="absolute w-[80vw] h-[80vw] max-w-[1200px] max-h-[1200px] rounded-full bg-[radial-gradient(circle,rgba(46,61,142,0.12)_0%,transparent_60%)] dark:bg-[radial-gradient(circle,rgba(79,110,247,0.08)_0%,transparent_60%)] blur-3xl opacity-70 animate-[spin_60s_linear_infinite]"
        />
        <motion.div
          style={{ y: yBg }}
          className="absolute w-[60vw] h-[60vw] max-w-[900px] max-h-[900px] rounded-full bg-[radial-gradient(circle,rgba(244,121,32,0.08)_0%,transparent_60%)] blur-3xl opacity-60 animate-[spin_40s_linear_infinite_reverse] translate-x-1/4 -translate-y-1/4"
        />
      </div>

      {toast && <Toast type={toast.type} message={toast.message} onClose={() => setToast(null)} />}
      {(verifyLoading || plansLoading) && (
        <div className="fixed top-28 right-4 z-50 flex items-center gap-2 px-3 py-2 rounded-xl bg-black/70 text-xs text-zinc-300">
          <Loader2 className="w-4 h-4 animate-spin" />
          Loading…
        </div>
      )}

      <main className="relative z-10 flex-grow flex flex-col pb-24">
        <section className="pt-12 md:pt-20 lg:pt-28 pb-10 md:pb-14 px-5 max-w-[1200px] mx-auto w-full text-center">
          <motion.div initial="hidden" animate="visible" variants={staggerContainer} className="flex flex-col items-center">
            <motion.div
              variants={fadeUp}
              className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-blue-50 dark:bg-blue-900/30 border border-blue-200/70 dark:border-blue-700/40 text-[12px] font-bold text-[var(--sbc-primary-600)] dark:text-blue-400 mb-6 shadow-sm"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Simple, transparent pricing</span>
            </motion.div>

            <motion.h1
              variants={fadeUp}
              className="text-[32px] md:text-[44px] lg:text-[52px] font-extrabold tracking-tight leading-[1.12] max-w-[860px] mx-auto mb-5"
            >
              <span className="text-slate-900 dark:text-white">Simple plans for </span>
              <span className="text-[#7c8cb8] dark:text-[#a8b0d6]">every kind of work.</span>
            </motion.h1>

            <motion.p
              variants={fadeUp}
              className="text-[15px] md:text-[17px] text-slate-600 dark:text-slate-400 max-w-[640px] mx-auto leading-[1.55] mb-10 md:mb-12"
            >
              Send large files, share securely, track downloads, and collaborate with confidence — pick the plan that
              matches how you deliver work.
            </motion.p>

            <motion.div variants={fadeUp} className="flex justify-center">
              <div className="inline-flex items-center gap-1 p-1.5 rounded-full bg-[#18181b] border border-[#2a2a2d] shadow-lg">
                <button
                  type="button"
                  onClick={() => setBillingCycle("monthly")}
                  className={`px-6 sm:px-8 py-2.5 sm:py-3 rounded-full text-sm font-bold transition-all ${
                    billingCycle === "monthly"
                      ? "bg-white text-black shadow-md"
                      : "text-[#a1a1aa] hover:text-white"
                  }`}
                >
                  Monthly
                </button>
                <button
                  type="button"
                  onClick={() => setBillingCycle("yearly")}
                  className={`px-6 sm:px-8 py-2.5 sm:py-3 rounded-full text-sm font-bold transition-all flex items-center gap-2 ${
                    billingCycle === "yearly"
                      ? "bg-white text-black shadow-md"
                      : "text-[#a1a1aa] hover:text-white"
                  }`}
                >
                  Yearly
                  <span className="text-[10px] font-extrabold uppercase tracking-wide text-emerald-500 dark:text-emerald-400">
                    Save up to 17%
                  </span>
                </button>
              </div>
            </motion.div>
          </motion.div>
        </section>

        <section className="px-4 sm:px-6 lg:px-8 max-w-[1280px] mx-auto w-full pb-8">
        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-40px" }}
          variants={staggerContainer}
          className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5 lg:gap-6 items-stretch"
        >
          {/* FREE */}
          <motion.div variants={fadeUp} className={cardShell}>
            <p className="text-[11px] font-bold tracking-[0.2em] text-zinc-500 uppercase">{PRICING_CARD_FREE.name}</p>
            <div className="mt-4 mb-6">
              <p className="text-4xl sm:text-[2.75rem] font-black leading-none">{planMoney("free").main}</p>
              <p className="text-sm text-zinc-500 mt-1">{planMoney("free").sub}</p>
            </div>
            <button
              type="button"
              onClick={() => handleSubscribe("free")}
              className="w-full py-3.5 rounded-xl border border-white/20 text-sm font-bold text-white hover:bg-white/5 transition-colors"
            >
              {isAuthenticated ? PRICING_CARD_FREE.ctaAuthenticated : "Get started free"}
            </button>
            <ul className="mt-8 space-y-3.5 flex-1">
              {PRICING_CARD_FREE.bullets.map((b) => (
                <li key={b} className="flex items-start gap-3 text-[13px] text-zinc-300">
                  <Check className="w-4 h-4 text-zinc-500 shrink-0 mt-0.5" strokeWidth={2.5} />
                  {b}
                </li>
              ))}
            </ul>
          </motion.div>

          {/* LITE */}
          <motion.div variants={fadeUp} className={cardShell}>
            <p className="text-[11px] font-bold tracking-[0.2em] text-zinc-500 uppercase">{PRICING_CARD_LITE.name}</p>
            <div className="mt-4 mb-6">
              <p className="text-4xl sm:text-[2.75rem] font-black leading-none text-white">{litePrice.main}</p>
              <p className="text-sm text-zinc-500 mt-1">{litePrice.sub}</p>
            </div>
            <button
              type="button"
              disabled={checkoutLoading || isCurrentPlan("lite")}
              onClick={() => handleSubscribe("lite")}
              className="w-full py-3.5 rounded-xl bg-[#2b3a8c] hover:bg-[#243074] text-sm font-bold text-white transition-colors disabled:opacity-50"
            >
              {checkoutLoading && checkoutPlanId === "lite" ? (
                <Loader2 className="w-4 h-4 animate-spin mx-auto" />
              ) : isCurrentPlan("lite") ? (
                "Current plan"
              ) : (
                PRICING_CARD_LITE.cta
              )}
            </button>
            <ul className="mt-8 space-y-3.5 flex-1">
              {PRICING_CARD_LITE.bullets.map((b) => (
                <li key={b} className="flex items-start gap-3 text-[13px] text-zinc-300">
                  <Check className="w-4 h-4 text-zinc-500 shrink-0 mt-0.5" strokeWidth={2.5} />
                  {b}
                </li>
              ))}
            </ul>
          </motion.div>

          {/* PRO */}
          <motion.div
            variants={fadeUp}
            className={`${cardShell} border-[#F47920] ring-1 ring-[#F47920]/40 shadow-[0_0_40px_rgba(244,121,32,0.12)] xl:-translate-y-1`}
          >
            <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 px-4 py-1 rounded-full bg-[#F47920] text-[10px] font-black tracking-wider text-white uppercase">
              {PRICING_CARD_PRO.badge}
            </div>
            <p className="text-[11px] font-bold tracking-[0.2em] text-zinc-500 uppercase mt-1">{PRICING_CARD_PRO.name}</p>
            <div className="mt-4 mb-4">
              <p className="text-4xl sm:text-[2.75rem] font-black leading-none text-[#F47920]">{proPrice.main}</p>
              <p className="text-sm text-zinc-500 mt-1">{proPrice.sub}</p>
            </div>
            <button
              type="button"
              disabled={checkoutLoading || isCurrentPlan(selectedPro?.planId)}
              onClick={() => handleSubscribe(selectedPro?.planId)}
              className="w-full py-3.5 rounded-xl bg-[#F47920] hover:bg-[#e06a10] text-sm font-bold text-white shadow-lg shadow-orange-500/25 transition-colors disabled:opacity-50"
            >
              {checkoutLoading && checkoutPlanId === selectedPro?.planId ? (
                <Loader2 className="w-4 h-4 animate-spin mx-auto" />
              ) : isCurrentPlan(selectedPro?.planId) ? (
                "Current plan"
              ) : (
                PRICING_CARD_PRO.cta
              )}
            </button>

            <div className="mt-5 relative" ref={proMenuRef}>
              <p className="text-[10px] font-bold tracking-[0.15em] text-zinc-500 uppercase mb-2">Storage</p>
              <button
                type="button"
                onClick={() => setProMenuOpen((o) => !o)}
                className="w-full flex items-center justify-between gap-2 px-4 py-3 rounded-xl bg-[#0c0e16] border border-white/10 text-left text-sm font-semibold text-zinc-200 hover:border-white/20"
              >
                <span className="truncate">{proTierLine(selectedPro)}</span>
                <ChevronDown className={`w-4 h-4 shrink-0 transition-transform ${proMenuOpen ? "rotate-180" : ""}`} />
              </button>
              {proMenuOpen && (
                <ul className="absolute z-20 left-0 right-0 mt-2 py-2 rounded-xl bg-[#1a1d2b] border border-white/10 shadow-2xl overflow-hidden">
                  {proOptionsResolved.map((opt, idx) => {
                    const selected = idx === proOptionIndex;
                    return (
                      <li key={opt.planId + opt.label}>
                        <button
                          type="button"
                          onClick={() => {
                            setProOptionIndex(idx);
                            setProMenuOpen(false);
                          }}
                          className={`w-full flex items-center gap-3 px-4 py-2.5 text-sm text-left hover:bg-white/5 ${
                            selected ? "text-white font-semibold" : "text-zinc-400"
                          }`}
                        >
                          {selected ? (
                            <Check className="w-4 h-4 text-[#F47920] shrink-0" />
                          ) : (
                            <span className="w-4 shrink-0" />
                          )}
                          {proTierLine(opt)}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            <ul className="mt-6 space-y-3.5 flex-1">
              {proBullets.map((b) => (
                <li key={b} className="flex items-start gap-3 text-[13px] text-zinc-300">
                  <Check className="w-4 h-4 text-zinc-500 shrink-0 mt-0.5" strokeWidth={2.5} />
                  {b}
                </li>
              ))}
            </ul>
          </motion.div>

          {/* CUSTOM */}
          <motion.div variants={fadeUp} className={cardShell}>
            <p className="text-[11px] font-bold tracking-[0.2em] text-zinc-500 uppercase">{PRICING_CARD_CUSTOM.name}</p>
            <div className="mt-4 mb-6">
              <p className="text-4xl sm:text-[2.75rem] font-black leading-none">Custom</p>
              <p className="text-sm text-zinc-500 mt-1">Contact sales</p>
            </div>
            <button
              type="button"
              onClick={() => handleSubscribe("enterprise")}
              className="w-full py-3.5 rounded-xl border border-white/20 text-sm font-bold text-white hover:bg-white/5 transition-colors"
            >
              {PRICING_CARD_CUSTOM.cta}
            </button>
            <ul className="mt-8 space-y-3.5 flex-1">
              {PRICING_CARD_CUSTOM.bullets.map((b) => (
                <li key={b} className="flex items-start gap-3 text-[13px] text-zinc-300">
                  <Check className="w-4 h-4 text-zinc-500 shrink-0 mt-0.5" strokeWidth={2.5} />
                  {b}
                </li>
              ))}
            </ul>
          </motion.div>
        </motion.div>
        </section>

        {/* Feature comparison */}
        <section className="mt-16 md:mt-24 px-4 sm:px-6 lg:px-8 max-w-[1280px] mx-auto w-full">
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-60px" }}
            transition={{ duration: 0.6 }}
            className="text-center max-w-2xl mx-auto mb-10 md:mb-12"
          >
            <h2 className="text-2xl md:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
              Compare plans at a glance
            </h2>
            <p className="mt-3 text-sm md:text-base text-slate-600 dark:text-slate-400 leading-relaxed">
              Free and Lite for getting started. Pro scales storage in one plan. Custom covers teams and invoicing.
            </p>
          </motion.div>

          <div className="overflow-x-auto rounded-2xl md:rounded-3xl border border-slate-200/80 dark:border-white/10 bg-white/90 dark:bg-[#12141f]/90 backdrop-blur-sm shadow-lg">
            <table className="w-full min-w-[640px] text-left text-xs sm:text-sm border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-white/10 bg-slate-50/80 dark:bg-white/[0.03]">
                  <th className="py-4 px-4 sm:px-6 font-bold text-slate-700 dark:text-zinc-300 w-[28%]">Feature</th>
                  <th className="py-4 px-3 sm:px-4 font-bold text-slate-800 dark:text-white text-center">Free</th>
                  <th className="py-4 px-3 sm:px-4 font-bold text-[#2b3a8c] dark:text-blue-400 text-center">Lite</th>
                  <th className="py-4 px-3 sm:px-4 font-bold text-[#F47920] text-center">Pro</th>
                  <th className="py-4 px-3 sm:px-4 font-bold text-slate-800 dark:text-zinc-200 text-center">Custom</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-white/[0.06]">
                {COMPARE_SECTIONS.map((section) => (
                  <React.Fragment key={section.title}>
                    <tr className="bg-slate-100/60 dark:bg-white/[0.02]">
                      <td
                        colSpan={5}
                        className="py-2.5 px-4 sm:px-6 text-[10px] font-extrabold uppercase tracking-widest text-slate-500 dark:text-zinc-500"
                      >
                        {section.title}
                      </td>
                    </tr>
                    {section.rows.map((row) => (
                      <tr
                        key={row.label}
                        className="hover:bg-slate-50/80 dark:hover:bg-white/[0.02] transition-colors"
                      >
                        <td className="py-3.5 px-4 sm:px-6 font-medium text-slate-800 dark:text-zinc-200">
                          {row.label}
                        </td>
                        <td className="py-3.5 px-3 sm:px-4 text-center text-slate-600 dark:text-zinc-400">{row.free}</td>
                        <td className="py-3.5 px-3 sm:px-4 text-center text-slate-700 dark:text-zinc-300">{row.lite}</td>
                        <td className="py-3.5 px-3 sm:px-4 text-center font-semibold text-[#F47920]">{row.pro}</td>
                        <td className="py-3.5 px-3 sm:px-4 text-center text-slate-700 dark:text-zinc-300">{row.custom}</td>
                      </tr>
                    ))}
                  </React.Fragment>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* FAQ */}
        <section className="mt-12 md:mt-20 max-w-2xl mx-auto px-5 w-full">
          <h2 className="text-center text-2xl md:text-3xl font-extrabold text-slate-900 dark:text-white mb-8">
            Frequently asked questions
          </h2>
          <div className="space-y-3">
            {PRICING_FAQ.map((faq, i) => {
              const isOpen = openFaq === i;
              return (
                <div
                  key={faq.q}
                  className="rounded-2xl border border-slate-200/80 dark:border-white/10 bg-white/90 dark:bg-[#12141f]/90 backdrop-blur-sm overflow-hidden shadow-sm"
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? -1 : i)}
                    className="w-full px-5 py-4 flex items-center justify-between text-left text-sm font-bold text-slate-900 dark:text-white"
                  >
                    {faq.q}
                    <ChevronDown
                      className={`w-4 h-4 text-slate-400 transition-transform ${isOpen ? "rotate-180" : ""}`}
                    />
                  </button>
                  {isOpen && (
                    <p className="px-5 pb-4 text-xs text-slate-600 dark:text-zinc-400 leading-relaxed border-t border-slate-100 dark:border-white/5 pt-3">
                      {faq.a}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
          <p className="text-center text-xs text-slate-500 dark:text-zinc-500 mt-8">
            Logged in?{" "}
            <Link to="/my-account/billing" className="text-[#F47920] font-semibold hover:underline">
              Manage billing
            </Link>
          </p>
        </section>

        <Footer />
      </main>
    </div>
  );
};

function normalizePlanAlias(planId) {
  if (!planId) return planId;
  if (planId === "pro_plus") return "ultra";
  return planId;
}

export default PricingPage;
