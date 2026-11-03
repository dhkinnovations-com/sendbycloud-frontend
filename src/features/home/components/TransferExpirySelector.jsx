/* eslint-disable */
import React from "react";
import { motion } from "framer-motion";
import { buildTransferExpiryOptions } from "../../../shared/utils/planLinkExpiry";

const TransferExpirySelector = ({
  expiresIn,
  setExpiresIn,
  isAuthenticated,
  canPlanExpiry,
  planPeriodEndLabel,
  infinityHint: infinityHintProp,
  onExpiryWarning,
  layoutId,
}) => {
  const options = buildTransferExpiryOptions(canPlanExpiry);

  const handleSelect = (v) => {
    if (v === "never") {
      if (!canPlanExpiry) return;
      setExpiresIn("never");
      return;
    }
    setExpiresIn(v);
    if ((v === "3" || v === "7") && !isAuthenticated) {
      if (onExpiryWarning) onExpiryWarning(v);
      else alert("Please sign in to get more days expiry.");
    }
  };

  const infinityHint =
    infinityHintProp ??
    (planPeriodEndLabel != null
      ? `Link active until your plan renews (${planPeriodEndLabel})`
      : "Link active until your current billing period ends");

  return (
    <div className="mt-1">
      <p className="text-[10px] font-bold text-gray-500 dark:text-zinc-500 uppercase tracking-widest mb-1.5">
        ⏰ Expires in
      </p>
      <div className="relative flex items-center bg-gray-100 dark:bg-zinc-800 rounded-xl p-[3px] gap-[2px]">
        {options.map(({ v, l }) => (
          <button
            key={v}
            type="button"
            title={v === "never" ? infinityHint : undefined}
            onClick={() => handleSelect(v)}
            className="relative flex-1 text-center text-[10px] font-bold py-1 rounded-lg z-10 transition-colors duration-200 cursor-pointer min-w-0"
            style={{ color: expiresIn === v ? "#fff" : "#9ca3af" }}
          >
            {expiresIn === v && (
              <motion.span
                layoutId={layoutId}
                className="absolute inset-0 rounded-lg bg-[var(--sbc-primary-600)] shadow-[0_2px_8px_rgba(43,58,140,0.4)]"
                transition={{ type: "spring", stiffness: 500, damping: 35 }}
              />
            )}
            <span className="relative z-10">{l}</span>
          </button>
        ))}
      </div>
      {canPlanExpiry && expiresIn === "never" && (
        <p className="text-[9px] text-[var(--sbc-muted)] mt-1 leading-snug">{infinityHint}</p>
      )}
    </div>
  );
};

export default TransferExpirySelector;
