const STORAGE_KEY = "sbc_pricing_country";

/** IANA timezone → ISO country (common South Asia + defaults). */
const TIMEZONE_COUNTRY = {
  "Asia/Karachi": "PK",
  "Asia/Kolkata": "IN",
  "Asia/Calcutta": "IN",
  "Asia/Colombo": "LK",
  "Asia/Dhaka": "BD",
};

/** Optional ISO-3166 override (QA / user preference). */
export function getPricingCountryOverride() {
  if (typeof sessionStorage === "undefined") return "";
  const v = sessionStorage.getItem(STORAGE_KEY);
  return v && /^[a-zA-Z]{2}$/.test(v) ? v.toUpperCase() : "";
}

export function setPricingCountryOverride(iso2) {
  if (typeof sessionStorage === "undefined") return;
  if (!iso2) {
    sessionStorage.removeItem(STORAGE_KEY);
    return;
  }
  const code = String(iso2).trim().toUpperCase();
  if (/^[A-Z]{2}$/.test(code)) sessionStorage.setItem(STORAGE_KEY, code);
}

/** Best-effort country when IP geo is unavailable (localhost). */
export function inferPricingCountryFromBrowser() {
  if (typeof Intl !== "undefined") {
    try {
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
      if (tz && TIMEZONE_COUNTRY[tz]) return TIMEZONE_COUNTRY[tz];
    } catch {
      /* ignore */
    }
  }

  if (typeof navigator !== "undefined") {
    const langs = navigator.languages?.length ? navigator.languages : [navigator.language];
    for (const lang of langs) {
      if (!lang) continue;
      const region = lang.split("-")[1];
      if (region && /^[a-zA-Z]{2}$/.test(region)) {
        const iso = region.toUpperCase();
        if (iso === "UK") return "GB";
        return iso;
      }
    }
  }

  return "";
}

export function getPricingCountryHint() {
  return getPricingCountryOverride() || inferPricingCountryFromBrowser();
}

export function currencyForPricingCountry(countryIso) {
  const iso = String(countryIso || "").toUpperCase();
  if (iso === "PK") return "PKR";
  if (iso === "IN") return "INR";
  return "USD";
}
