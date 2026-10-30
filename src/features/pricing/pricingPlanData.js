/** Client fallback when /api/payments/plans is unavailable — keep in sync with backend catalog. */

import { formatPlanMoney } from "../../shared/utils/formatMoney";
import { currencyForPricingCountry } from "../../shared/utils/pricingCountry";

/** Pro card storage tiers (checkout plan ids — not separate pricing cards). */
export const PRO_STORAGE_OPTIONS = [
  { planId: "plus", label: "100 GB", shortLabel: "100 GB" },
  { planId: "pro", label: "300 GB", shortLabel: "300 GB" },
  { planId: "max", label: "500 GB", shortLabel: "500 GB" },
  { planId: "ultra", label: "1 TB", shortLabel: "1 TB", fallbacks: ["pro_plus"] },
];

export const PRO_PLAN_IDS = new Set(PRO_STORAGE_OPTIONS.flatMap((o) => [o.planId, ...(o.fallbacks || [])]));

export const resolveProStoragePlanId = (option, planById) => {
  const ids = [option.planId, ...(option.fallbacks || [])];
  for (const id of ids) {
    if (planById[id]?.purchasable !== false) return id;
  }
  return option.planId;
};

export const PRICING_CARD_FREE = {
  id: "free",
  name: "FREE",
  cta: "Go to dashboard",
  ctaAuthenticated: "Go to dashboard",
  bullets: [
    "15 GB storage",
    "7-day link expiry",
    "Download tracking",
    "Referral program",
    "Secure & password protected",
  ],
};

export const PRICING_CARD_LITE = {
  id: "lite",
  name: "LITE",
  cta: "Get Lite",
  bullets: [
    "15 GB storage",
    "30-day link extension",
    "100 MB per referral",
    "Ad-free experience",
    "Secure & password protected",
  ],
};

export const PRICING_CARD_PRO = {
  name: "PRO",
  badge: "MOST POPULAR",
  cta: "Get Pro",
  bulletsForTier: (storageLabel) => [
    `${storageLabel} storage`,
    "Custom link expiry",
    "100 MB per referral (up to 30 GB)",
    "2 custom backgrounds",
    "Payment on link",
    "Ad-free experience",
  ],
};

export const PRICING_CARD_CUSTOM = {
  id: "enterprise",
  name: "CUSTOM",
  cta: "Contact sales",
  contactPlanIds: ["enterprise", "business_team"],
  bullets: [
    "Custom storage quota",
    "Team & sub-users",
    "All pro features",
    "Dedicated support",
    "Invoicing & custom pricing",
  ],
};

/** @deprecated — kept for API merge fallbacks */
export const PERSONAL_PLANS = [];
export const TEAM_PLANS = [];

export const PRICING_FALLBACK = {
  currency: "USD",
  plans: [],
};

const OFFLINE_AMOUNTS = {
  INR: {
    lite: { monthly: 149, yearly: 1490 },
    plus: { monthly: 499, yearly: 4990 },
    pro: { monthly: 1099, yearly: 10990 },
    max: { monthly: 1699, yearly: 16990 },
    ultra: { monthly: 2499, yearly: 24990 },
    pro_plus: { monthly: 2499, yearly: 24990 },
    pro_team: { monthly: 4199, yearly: 41990 },
  },
  PKR: {
    lite: { monthly: 549, yearly: 5490 },
    plus: { monthly: 1699, yearly: 16990 },
    pro: { monthly: 3599, yearly: 35990 },
    max: { monthly: 5599, yearly: 55990 },
    ultra: { monthly: 8399, yearly: 83990 },
    pro_plus: { monthly: 8399, yearly: 83990 },
    pro_team: { monthly: 13999, yearly: 139990 },
  },
};

export function offlinePlanDisplayPrice(planId, currency, billingCycle) {
  const table = OFFLINE_AMOUNTS[currency] || OFFLINE_AMOUNTS.PKR;
  const row = table[planId];
  if (!row) return null;
  const cycle = billingCycle === "yearly" ? "yearly" : "monthly";
  const amount = row[cycle];
  return {
    currency,
    monthly: row.monthly,
    yearly: row.yearly,
    amount,
    label:
      cycle === "yearly"
        ? `${formatPlanMoney(currency, row.yearly)}/yr`
        : `${formatPlanMoney(currency, row.monthly)}/mo`,
  };
}

export function getPricingFallbackForCountry(countryIso) {
  const currency = currencyForPricingCountry(countryIso);
  return {
    currency,
    country: countryIso || "US",
    localCheckoutReady: false,
    checkoutCurrency: "USD",
  };
}

/** Feature matrix — columns match pricing cards (Free, Lite, Pro, Custom). */
export const COMPARE_SECTIONS = [
  {
    title: "Storage & delivery",
    rows: [
      { label: "Included storage", free: "15 GB", lite: "15 GB", pro: "100 GB – 1 TB", custom: "Custom quota" },
      { label: "Link expiry", free: "7 days", lite: "30-day extension", pro: "Custom", custom: "Custom" },
      { label: "Download tracking", free: "Yes", lite: "Yes", pro: "Yes", custom: "Yes" },
      { label: "Referral bonus", free: "Yes", lite: "100 MB / referral", pro: "Up to 30 GB", custom: "Custom" },
      { label: "Ad-free experience", free: "—", lite: "Yes", pro: "Yes", custom: "Yes" },
    ],
  },
  {
    title: "Pro tools",
    rows: [
      { label: "Password protection", free: "—", lite: "Yes", pro: "Yes", custom: "Yes" },
      { label: "Payment on link", free: "—", lite: "—", pro: "Yes", custom: "Yes" },
      { label: "Custom backgrounds", free: "—", lite: "—", pro: "Yes", custom: "Yes" },
      { label: "Custom branded links", free: "—", lite: "—", pro: "Higher tiers", custom: "Yes" },
      { label: "Analytics & reporting", free: "Basic", lite: "Standard", pro: "Advanced", custom: "Enterprise" },
    ],
  },
  {
    title: "Team & support",
    rows: [
      { label: "Team members & shared pool", free: "—", lite: "—", pro: "Pro tiers", custom: "Yes" },
      { label: "Centralized billing", free: "—", lite: "—", pro: "—", custom: "Yes" },
      { label: "Dedicated support", free: "—", lite: "—", pro: "Priority", custom: "Dedicated" },
      { label: "Invoicing & custom pricing", free: "—", lite: "—", pro: "—", custom: "Yes" },
    ],
  },
];

export const PRICING_FAQ = [
  {
    q: "Can I change Pro storage later?",
    a: "Yes. Upgrade to a higher storage tier anytime from pricing or billing. Stripe prorates the difference on your current subscription when possible.",
  },
  {
    q: "What happens when I downgrade?",
    a: "Downgrades take effect at the end of the billing period. Unused paid value can become account credit per our billing policy. Your files are not deleted.",
  },
  {
    q: "Do team invites require a separate team plan?",
    a: "No separate team card is required. Pro tiers include shared storage and invites based on your storage level. Custom plans cover larger teams and invoicing.",
  },
];
