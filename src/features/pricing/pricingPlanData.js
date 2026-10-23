/** Client fallback when /api/payments/plans is unavailable — keep in sync with backend catalog. */

/** Backend plan ids for Pro storage tiers (checkout uses these). */
export const PRO_STORAGE_OPTIONS = [
  { planId: "plus", label: "100 GB", shortLabel: "100 GB" },
  { planId: "pro", label: "300 GB", shortLabel: "300 GB" },
  { planId: "max", label: "500 GB", shortLabel: "500 GB" },
  { planId: "ultra", label: "1 TB", shortLabel: "1 TB" },
];

export const PRO_PLAN_IDS = new Set(PRO_STORAGE_OPTIONS.map((o) => o.planId));

export const PRICING_FALLBACK = {
  currency: "USD",
  plans: [
    {
      id: "lite",
      name: "Lite",
      userStorage: "15 GB",
      purchasable: true,
      displayPrice: {
        currency: "USD",
        monthly: 1.99,
        yearly: 19.9,
        monthlyLabel: "$1.99",
        yearlyLabel: "$19.90",
        label: "$1.99/mo",
        note: "30-day links + referrals",
      },
      hasMonthlyPrice: true,
      hasYearlyPrice: true,
      features: { linkExtensionDays: 30, referralBonus: true, passwordSecurity: true, googleAds: false },
    },
    {
      id: "plus",
      name: "Pro",
      userStorage: "100 GB",
      purchasable: true,
      displayPrice: {
        currency: "USD",
        monthly: 5.99,
        yearly: 59.9,
        monthlyLabel: "$5.99",
        yearlyLabel: "$59.90",
        label: "$5.99/mo",
        note: "100 GB storage pack",
      },
      hasMonthlyPrice: true,
      hasYearlyPrice: true,
      features: {
        customLinkExpiry: true,
        paymentOnLink: true,
        maxBackgrounds: 2,
        referralBonus: true,
        googleAds: false,
      },
    },
    {
      id: "pro",
      name: "Pro",
      userStorage: "300 GB",
      purchasable: true,
      displayPrice: {
        currency: "USD",
        monthly: 12.99,
        yearly: 129.9,
        monthlyLabel: "$12.99",
        yearlyLabel: "$129.90",
        label: "$12.99/mo",
        note: "300 GB · 3 sub-users",
      },
      hasMonthlyPrice: true,
      hasYearlyPrice: true,
      features: {
        customLinkExpiry: true,
        paymentOnLink: true,
        maxBackgrounds: 5,
        maxSubUsers: 3,
        timecodeComments: true,
        googleAds: false,
      },
    },
    {
      id: "max",
      name: "Pro",
      userStorage: "500 GB",
      purchasable: true,
      displayPrice: {
        currency: "USD",
        monthly: 19.99,
        yearly: 199.9,
        monthlyLabel: "$19.99",
        yearlyLabel: "$199.90",
        label: "$19.99/mo",
        note: "Feedback PDF export",
      },
      hasMonthlyPrice: true,
      hasYearlyPrice: true,
      features: {
        customLinkExpiry: true,
        paymentOnLink: true,
        maxBackgrounds: 10,
        maxSubUsers: 10,
        feedbackPdfExport: true,
        landingPage: true,
        googleAds: false,
      },
    },
    {
      id: "ultra",
      name: "Pro",
      userStorage: "1 TB",
      purchasable: true,
      displayPrice: {
        currency: "USD",
        monthly: 29.99,
        yearly: 299.9,
        monthlyLabel: "$29.99",
        yearlyLabel: "$299.90",
        label: "$29.99/mo",
        note: "Full pro toolkit",
      },
      hasMonthlyPrice: true,
      hasYearlyPrice: true,
      features: {
        customLinkExpiry: true,
        paymentOnLink: true,
        maxBackgrounds: 20,
        maxSubUsers: 20,
        feedbackPdfExport: true,
        landingPage: true,
        customLink: true,
        ipIdentification: true,
        googleAds: false,
      },
    },
    {
      id: "enterprise",
      name: "Custom",
      userStorage: "Custom Quota",
      purchasable: true,
      displayPrice: { currency: "USD", label: "Custom", note: "Dedicated support & custom quota" },
      hasMonthlyPrice: false,
      hasYearlyPrice: false,
      features: { customLinkExpiry: true, paymentOnLink: true, googleAds: false },
    },
  ],
};

export const FREE_PLAN_COPY = {
  title: "Free",
  tagline: "Get online with generous free storage",
  storage: "15 GB",
  linkExpiry: "7-day links",
};

export const LITE_PLAN_COPY = {
  title: "Lite",
  tagline: "Longer links without a storage upgrade",
};

export const PRO_PLAN_COPY = {
  title: "Pro",
  tagline: "Scale storage and unlock pro delivery tools",
  badge: "Most popular",
};

export const CUSTOM_PLAN_COPY = {
  title: "Custom",
  tagline: "For teams and agencies that need a tailored quota",
};

/** @deprecated Use PRO_STORAGE_OPTIONS + lite/enterprise for display columns */
export const PLAN_ORDER = ["lite", "plus", "pro", "max", "ultra", "enterprise"];

export const COMPARE_COLUMNS = [
  { id: "free", label: "Free" },
  { id: "lite", label: "Lite" },
  { id: "pro", label: "Pro" },
  { id: "custom", label: "Custom" },
];

export const COMPARE_ROWS = [
  { label: "Storage", free: "15 GB", lite: "15 GB", custom: "Custom", proKey: "storage" },
  { label: "Link expiry", free: "7 days", lite: "30 days", pro: "Custom", custom: "Custom" },
  { label: "Referral bonus", free: "Yes", lite: "Yes", pro: "Yes", custom: "Custom" },
  { label: "Backgrounds", free: "—", lite: "—", proKey: "backgrounds", custom: "Custom" },
  { label: "Sub-users", free: "—", lite: "—", proKey: "subUsers", custom: "Custom" },
  { label: "Payment on link", free: "—", lite: "—", pro: "Yes", custom: "Yes" },
  { label: "Feedback PDF", free: "—", lite: "—", proKey: "feedbackPdf", custom: "Yes" },
  { label: "No Google ads", free: "—", lite: "Yes", pro: "Yes", custom: "Yes" },
];

export const proCompareFromPlan = (plan) => {
  if (!plan) return { storage: "—", backgrounds: "—", subUsers: "—", feedbackPdf: "—" };
  const f = plan.features || {};
  return {
    storage: plan.userStorage || "—",
    backgrounds: f.maxBackgrounds > 0 ? String(f.maxBackgrounds) : "—",
    subUsers: f.maxSubUsers > 0 ? String(f.maxSubUsers) : "—",
    feedbackPdf: f.feedbackPdfExport ? "Yes" : "—",
  };
};
