import React from "react";
import amexUrl from "../../../assets/payment-brands/americanexpress.svg";
import googlepayUrl from "../../../assets/payment-brands/googlepay.svg";
import phonepeUrl from "../../../assets/payment-brands/phonepe.svg";
import paytmUrl from "../../../assets/payment-brands/paytm.svg";

const cn = (...parts) => parts.filter(Boolean).join(" ");

/** Mastercard — twin circles (mock / card art) */
export const MastercardIcon = ({ className = "" }) => (
  <svg
    className={cn("block h-[22px] w-[34px] shrink-0", className)}
    viewBox="0 0 34 22"
    role="img"
    aria-label="Mastercard"
    xmlns="http://www.w3.org/2000/svg"
  >
    <circle cx="12" cy="11" r="9" fill="#EB001B" />
    <circle cx="22" cy="11" r="9" fill="#F79E1B" />
    <path
      d="M17 4.8a9 9 0 0 1 0 12.4A9 9 0 0 1 17 4.8Z"
      fill="#FF5F00"
      fillOpacity="0.92"
    />
  </svg>
);

/** Visa — italic wordmark (white on dark rows, blue on light tiles) */
export const VisaIcon = ({ className = "", variant = "onDark" }) => {
  const fill = variant === "color" || variant === "blue" ? "#1A1F71" : "#FFFFFF";
  return (
    <svg
      className={cn("block h-[18px] w-auto shrink-0", className)}
      viewBox="0 0 52 18"
      role="img"
      aria-label="Visa"
      xmlns="http://www.w3.org/2000/svg"
    >
      <text
        x="0"
        y="15"
        fill={fill}
        fontSize="16"
        fontWeight="700"
        fontStyle="italic"
        fontFamily="Arial, Helvetica, sans-serif"
        letterSpacing="0.5"
      >
        VISA
      </text>
    </svg>
  );
};

/** RuPay — white wordmark + green / orange arrows (mock) */
export const RuPayIcon = ({ className = "" }) => (
  <svg
    className={cn("block h-[18px] w-auto shrink-0", className)}
    viewBox="0 0 86 20"
    role="img"
    aria-label="RuPay"
    xmlns="http://www.w3.org/2000/svg"
  >
    <text
      x="0"
      y="15"
      fill="#FFFFFF"
      fontSize="14"
      fontWeight="700"
      fontStyle="italic"
      fontFamily="Arial, Helvetica, sans-serif"
    >
      RuPay
    </text>
    <path fill="#F58220" d="M50 4.5 56.5 10 50 15.5Z" />
    <path fill="#008C44" d="M56 4.5 62.5 10 56 15.5Z" />
  </svg>
);

/** Google Pay — colored G + Pay (mock) */
export const GPayIcon = ({ className = "" }) => (
  <svg
    className={cn("block h-[18px] w-[66px] shrink-0", className)}
    viewBox="0 0 66 20"
    role="img"
    aria-label="Google Pay"
    xmlns="http://www.w3.org/2000/svg"
  >
    <path
      fill="#4285F4"
      d="M10 10.2V8H15.2v1.4H11.6v.8h3.2v1.2H10z"
    />
    <path
      fill="#EA4335"
      d="M5.6 11.9a4 4 0 0 1-.2-1.1L3 9.6a6.5 6.5 0 1 0 .1 3.6l2.4-1.9a4 4 0 0 1-.1-.9z"
    />
    <path
      fill="#FBBC04"
      d="M10 14.2a3.7 3.7 0 0 1-2.2-.7L5.1 15.5a6.5 6.5 0 0 0 4.9 1.8c1.7 0 3.2-.5 4.5-1.4l-1.7-1.5a4 4 0 0 1-1.9.5z"
    />
    <path
      fill="#34A853"
      d="M10 5.9a3.4 3.4 0 0 1 2.1.7l1.5-1.5A6.5 6.5 0 0 0 10 4.5 6.5 6.5 0 0 0 5.1 6.5l2.4 1.9c.5-1.2 1.7-2 3-2z"
    />
    <text
      x="21"
      y="14.5"
      fill="#E8EAED"
      fontSize="12"
      fontWeight="500"
      fontFamily="Arial, Helvetica, sans-serif"
    >
      Pay
    </text>
  </svg>
);

const BrandImage = ({ src, title, className = "" }) => (
  <img
    src={src}
    alt={title}
    title={title}
    draggable={false}
    className={cn("block h-7 w-auto max-h-7 max-w-[52px] object-contain shrink-0", className)}
  />
);

export const AmexIcon = (props) => (
  <BrandImage src={amexUrl} title="American Express" className={props.className} />
);

export const PhonePeIcon = (props) => (
  <BrandImage src={phonepeUrl} title="PhonePe" className={props.className} />
);

export const PaytmIcon = (props) => (
  <BrandImage src={paytmUrl} title="Paytm" className={cn("!h-5", props.className)} />
);

/** Supported-row Google Pay (full-color asset) */
export const GPayTileIcon = (props) => (
  <BrandImage src={googlepayUrl} title="Google Pay" className={cn("!h-6", props.className)} />
);

/** UPI — BHIM / UPI badge for add-method row & tiles */
export const UpiIcon = ({ className = "", compact = false }) => (
  <svg
    className={cn("block shrink-0", compact ? "h-6 w-[52px]" : "h-7 w-[58px]", className)}
    viewBox="0 0 58 24"
    role="img"
    aria-label="UPI"
    xmlns="http://www.w3.org/2000/svg"
  >
    <rect width="58" height="24" rx="4" fill="#F4F6F8" />
    <text
      x="8"
      y="16"
      fill="#3D3D3D"
      fontSize="11"
      fontWeight="800"
      fontStyle="italic"
      fontFamily="Arial, Helvetica, sans-serif"
    >
      UPI
    </text>
    <rect x="34" y="7" width="2.5" height="10" rx="0.5" fill="#097939" />
    <path fill="#F37F20" d="M38.5 9c1.8 1.6 1.8 5.4 0 7l-1.5-1.3c1.2-1 1.2-3.2 0-4.2l1.5-1.2z" />
  </svg>
);

export const NetBankingIcon = ({ className = "", title = "Net Banking" }) => (
  <svg
    className={cn("block h-6 w-7 shrink-0", className)}
    viewBox="0 0 32 32"
    role="img"
    aria-label={title}
    xmlns="http://www.w3.org/2000/svg"
  >
    <path fill="#94A3B8" d="M4 14 16 6l12 8v2H4v-2z" />
    <rect x="7" y="18" width="4" height="8" fill="#CBD5E1" />
    <rect x="14" y="18" width="4" height="8" fill="#CBD5E1" />
    <rect x="21" y="18" width="4" height="8" fill="#CBD5E1" />
    <rect x="4" y="26" width="24" height="2" fill="#64748B" />
  </svg>
);

export const CardOutlineIcon = ({ className = "", title = "Card" }) => (
  <svg
    className={cn("block h-5 w-8 shrink-0", className)}
    viewBox="0 0 32 32"
    fill="none"
    role="img"
    aria-label={title}
    xmlns="http://www.w3.org/2000/svg"
  >
    <rect x="3" y="8" width="26" height="16" rx="3" stroke="#5B7FFF" strokeWidth="1.8" />
    <rect x="3" y="12" width="26" height="4" fill="#5B7FFF" opacity="0.35" />
    <rect x="6" y="19" width="8" height="2" rx="1" fill="#5B7FFF" opacity="0.7" />
  </svg>
);

const BRAND_MAP = {
  mastercard: MastercardIcon,
  visa: VisaIcon,
  amex: AmexIcon,
  american_express: AmexIcon,
  rupay: RuPayIcon,
  google_pay: GPayIcon,
  gpay: GPayIcon,
  paytm: PaytmIcon,
  phonepe: PhonePeIcon,
  upi: UpiIcon,
  link: GPayIcon,
};

const BRAND_SLOT = {
  mastercard: "w-[40px]",
  visa: "w-[44px]",
  rupay: "w-[72px]",
  google_pay: "w-[64px]",
  gpay: "w-[64px]",
  link: "w-[64px]",
  default: "w-[52px]",
};

export const PaymentBrandMark = ({ brand, className = "", variant }) => {
  const b = String(brand || "")
    .toLowerCase()
    .replace(/\s+/g, "_");
  const Icon = BRAND_MAP[b] || CardOutlineIcon;
  const slotW = BRAND_SLOT[b] || BRAND_SLOT.default;
  const visaVariant = variant === "color" ? "color" : "onDark";

  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center justify-start h-8",
        slotW,
        className
      )}
    >
      {Icon === VisaIcon ? (
        <VisaIcon variant={visaVariant} />
      ) : (
        <Icon />
      )}
    </span>
  );
};

export const SUPPORTED_BRAND_TILES = {
  light: [
    { id: "gpay", Icon: GPayTileIcon, label: "Google Pay" },
    { id: "phonepe", Icon: PhonePeIcon, label: "PhonePe" },
    { id: "paytm", Icon: PaytmIcon, label: "Paytm" },
    { id: "upi", Icon: UpiIcon, label: "UPI", iconProps: { compact: true } },
    { id: "rupay", Icon: RuPayIcon, label: "RuPay", onDarkTile: true },
  ],
  dark: [
    { id: "visa", Icon: VisaIcon, label: "Visa", iconProps: { variant: "onDark" } },
    { id: "mastercard", Icon: MastercardIcon, label: "Mastercard" },
    { id: "amex", Icon: AmexIcon, label: "American Express" },
  ],
};
