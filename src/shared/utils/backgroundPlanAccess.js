/**
 * Custom background limits — mirrors backend planAccess.canCreateBackground / getMaxBackgroundsForUser.
 * @param {object} subscription from GET /api/payments/subscription
 */
export function getBackgroundPlanLimits(subscription) {
  const features = subscription?.features || {};
  const rawMax = features.maxBackgrounds;
  const maxBackgrounds = rawMax === -1 ? -1 : Math.max(0, Number(rawMax) || 0);

  const isActive = subscription?.status === "active";
  const planName = subscription?.planName || subscription?.plan || "Free";

  return {
    maxBackgrounds,
    isActive,
    planName,
    hasBackgroundFeature: isActive && (maxBackgrounds === -1 || maxBackgrounds > 0),
  };
}

export function canAddBackground(subscription, currentCount) {
  const { maxBackgrounds, isActive, hasBackgroundFeature } = getBackgroundPlanLimits(subscription);
  if (!hasBackgroundFeature || !isActive) return false;
  if (maxBackgrounds === -1) return true;
  return currentCount < maxBackgrounds;
}

export function backgroundUsageLabel(subscription, currentCount) {
  const { maxBackgrounds, planName, hasBackgroundFeature } = getBackgroundPlanLimits(subscription);
  if (!hasBackgroundFeature) {
    return { text: "Custom backgrounds require Plus or higher.", showUpgrade: true };
  }
  if (maxBackgrounds === -1) {
    return { text: `${currentCount} background${currentCount === 1 ? "" : "s"} · ${planName}`, showUpgrade: false };
  }
  return {
    text: `${currentCount} of ${maxBackgrounds} backgrounds · ${planName}`,
    showUpgrade: currentCount >= maxBackgrounds,
  };
}
