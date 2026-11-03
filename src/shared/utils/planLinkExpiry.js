/** Matches backend userQualifiesForExtendedRetention (Plus and above, active). */
const EXTENDED_RETENTION_TIERS = new Set(["plus", "pro", "max", "ultra", "enterprise"]);

/** Referred users within the referral bonus window get 30-day link retention (∞ in UI). */
export function userHasActiveReferralLinkExpiry(user) {
  if (!user?.isReferred || !user?.referralBonusExpiresAt) return false;
  const end = new Date(user.referralBonusExpiresAt);
  return !Number.isNaN(end.getTime()) && end > new Date();
}

export function userQualifiesForExtendedLinkExpiry(user) {
  if (!user) return false;
  if (userHasActiveReferralLinkExpiry(user)) return true;
  const tier = String(user.storageTier || "free").toLowerCase();
  return user.subscriptionStatus === "active" && EXTENDED_RETENTION_TIERS.has(tier);
}

export function buildExtendedLinkExpiryHint(user) {
  if (userHasActiveReferralLinkExpiry(user)) {
    const endLabel = formatPlanPeriodEnd(user.referralBonusExpiresAt);
    return endLabel
      ? `Up to 30-day link retention during your referral bonus (until ${endLabel})`
      : "Up to 30-day link retention during your referral bonus";
  }
  const endLabel = formatPlanPeriodEnd(user?.currentPeriodEnd);
  if (endLabel) {
    return `Link active until your plan renews (${endLabel})`;
  }
  return "Link active until your current billing period ends";
}

export function formatPlanPeriodEnd(dateValue) {
  if (!dateValue) return null;
  const d = new Date(dateValue);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
}

export function buildTransferExpiryOptions(canPlanExpiry) {
  const options = [
    { v: "1", l: "1d" },
    { v: "3", l: "3d" },
    { v: "7", l: "7d" },
  ];
  if (canPlanExpiry) {
    options.push({ v: "never", l: "∞" });
  }
  return options;
}
