/** Matches backend userQualifiesForExtendedRetention (Plus and above, active). */
const EXTENDED_RETENTION_TIERS = new Set(["plus", "pro", "max", "ultra", "enterprise"]);

export function userQualifiesForExtendedLinkExpiry(user) {
  if (!user) return false;
  const tier = String(user.storageTier || "free").toLowerCase();
  return user.subscriptionStatus === "active" && EXTENDED_RETENTION_TIERS.has(tier);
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
