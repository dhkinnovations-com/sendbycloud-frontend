const ZERO_DECIMAL = new Set(["INR", "PKR", "JPY", "KRW"]);

export function formatPlanMoney(currency, amount) {
  const cur = String(currency || "USD").toUpperCase();
  const n = Number(amount);
  if (!Number.isFinite(n)) return "—";
  const fractionDigits = ZERO_DECIMAL.has(cur) ? 0 : 2;
  try {
    return new Intl.NumberFormat("en", {
      style: "currency",
      currency: cur,
      minimumFractionDigits: fractionDigits,
      maximumFractionDigits: fractionDigits,
    }).format(n);
  } catch {
    return `${cur} ${n.toFixed(fractionDigits)}`;
  }
}
