function daysUntilExpire(expireDate, from = new Date()) {
  const end = new Date(expireDate);
  if (Number.isNaN(end.getTime())) return null;
  return Math.max(1, Math.ceil((end.getTime() - from.getTime()) / 86400000));
}

function labelFromDayCount(days) {
  return `${days} d`;
}

export function formatTransferExpireInLabel(record, now = new Date()) {
  const raw = record?.expireIn ?? record?.expiresIn ?? record?.expire;
  const s = String(raw ?? "")
    .trim()
    .toLowerCase();

  if (s === "never" || s === "unlimited") {
    const days = record?.expireDate ? daysUntilExpire(record.expireDate, now) : null;
    if (days != null) return labelFromDayCount(days);
    return "—";
  }

  if (!s) {
    const days = record?.expireDate ? daysUntilExpire(record.expireDate, now) : null;
    return days != null ? labelFromDayCount(days) : "7 d";
  }

  if (s === "1 year" || s === "1 years") {
    const days = record?.expireDate ? daysUntilExpire(record.expireDate, now) : 360;
    return labelFromDayCount(days ?? 360);
  }

  const compact = s.replace(/\s/g, "");
  if (/^\d+d$/i.test(compact)) {
    const n = parseInt(compact, 10);
    return Number.isFinite(n) ? labelFromDayCount(n) : String(raw);
  }

  const daysWord = s.match(/^(\d+)\s*days?$/);
  if (daysWord) return `${daysWord[1]} d`;

  const singleDay = s.match(/^(\d+)\s*d$/);
  if (singleDay) return `${singleDay[1]} d`;

  return String(raw);
}
