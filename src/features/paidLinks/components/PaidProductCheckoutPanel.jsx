/* eslint-disable */
import React from "react";
import { Loader2, Lock } from "lucide-react";

const PaidProductCheckoutPanel = ({
  product,
  priceLabel,
  buyerEmail,
  setBuyerEmail,
  checkoutError,
  checkoutLoading,
  onCheckout,
  onOpenContent,
  onAlreadyPurchased,
  sticky = true,
  sellingOpen = true,
  purchaseExpiresAt = null,
  lessonCount = 0,
}) => {
  const panel = (
    <div className="rounded-2xl border border-[#e7eaf5] bg-white shadow-[0_12px_40px_rgba(24,27,61,0.08)] overflow-hidden">
      <div className="px-5 pt-5 pb-4 border-b border-[#eef0f6]">
        <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#7a8197]">
          Checkout
        </p>
        <p className="mt-2 text-[14px] font-semibold text-[#181b3d] leading-snug line-clamp-2">
          {product.title}
        </p>
        <div className="mt-4 flex items-baseline gap-2.5">
          <span className="text-[2rem] font-semibold tracking-tight text-[#181b3d] tabular-nums leading-none">
            {priceLabel}
          </span>
          <span className="text-[12px] text-[#6d7591]">one-time</span>
        </div>
        {lessonCount > 0 ? (
          <p className="mt-3 text-[12px] text-[#6d7591]">
            Includes {lessonCount} lesson{lessonCount === 1 ? "" : "s"}
          </p>
        ) : null}
      </div>

      <div className="p-5 space-y-4">
        {product.hasAccess ? (
          <>
            <button
              type="button"
              onClick={onOpenContent}
              className="w-full py-3.5 rounded-xl bg-[#2e3d8e] hover:bg-[#263274] text-white font-semibold text-[15px] transition-colors"
            >
              Open your content
            </button>
            {purchaseExpiresAt ? (
              <p className="text-[12px] text-[#7a8197] text-center">
                Access until {new Date(purchaseExpiresAt).toLocaleString()}
              </p>
            ) : null}
          </>
        ) : !sellingOpen ? (
          <p className="text-[14px] text-[#e0653c] text-center py-2">
            Sales have ended for this showcase.
          </p>
        ) : (
          <>
            <label className="block">
              <span className="text-[12px] font-medium text-[#3a4166]">Email for receipt</span>
              <input
                type="email"
                placeholder="you@example.com"
                value={buyerEmail}
                onChange={(e) => setBuyerEmail(e.target.value)}
                className="mt-1.5 w-full px-3.5 py-3 rounded-xl border border-[#e2e8f0] bg-[#f8fafc] text-[14px] text-[#181b3d] placeholder:text-[#9aa3b5] outline-none focus:border-[#2e3d8e] focus:ring-2 focus:ring-[#2e3d8e]/15"
              />
            </label>
            {checkoutError ? <p className="text-[13px] text-[#ef4444]">{checkoutError}</p> : null}
            <button
              type="button"
              disabled={checkoutLoading}
              onClick={onCheckout}
              className="w-full py-3.5 rounded-xl bg-[#2e3d8e] hover:bg-[#263274] text-white font-semibold text-[15px] flex items-center justify-center gap-2 disabled:opacity-60 transition-colors"
            >
              {checkoutLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : null}
              Buy now
            </button>
            {onAlreadyPurchased ? (
              <button
                type="button"
                onClick={onAlreadyPurchased}
                className="w-full py-2.5 text-[13px] font-semibold text-[#2e3d8e] hover:underline"
              >
                Already purchased? Access your content
              </button>
            ) : null}
          </>
        )}

        {!product.hasAccess && !sellingOpen && onAlreadyPurchased ? (
          <button
            type="button"
            onClick={onAlreadyPurchased}
            className="w-full py-2.5 text-[13px] font-semibold text-[#2e3d8e] hover:underline"
          >
            Already purchased? Access your content
          </button>
        ) : null}

        <div className="flex items-start gap-2 text-[12px] text-[#7a8197] leading-relaxed">
          <Lock className="w-3.5 h-3.5 shrink-0 mt-0.5" />
          <span>Secure Razorpay checkout. Lessons unlock after payment.</span>
        </div>
      </div>
    </div>
  );

  if (sticky) {
    return <div className="lg:sticky lg:top-24">{panel}</div>;
  }
  return panel;
};

export default PaidProductCheckoutPanel;
