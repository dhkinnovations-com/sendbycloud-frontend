/* eslint-disable */
import React, { useEffect, useState } from "react";
import { Loader2, X } from "lucide-react";
import {
  useRequestPurchaseAccessOtpMutation,
  useVerifyPurchaseAccessOtpMutation,
} from "../api/paidLinksApi";

/**
 * Guest reclaim flow: email → OTP → access cookies.
 */
export default function PurchaseAccessModal({ open, slug, onClose, onSuccess }) {
  const [step, setStep] = useState("email"); // email | otp
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [cooldownUntil, setCooldownUntil] = useState(0);

  const [requestOtp, { isLoading: requesting }] = useRequestPurchaseAccessOtpMutation();
  const [verifyOtp, { isLoading: verifying }] = useVerifyPurchaseAccessOtpMutation();

  useEffect(() => {
    if (!open) {
      setStep("email");
      setOtp("");
      setError("");
      setInfo("");
    }
  }, [open]);

  if (!open) return null;

  const cooldownLeft = Math.max(0, Math.ceil((cooldownUntil - Date.now()) / 1000));

  const sendCode = async () => {
    setError("");
    setInfo("");
    const trimmed = email.trim().toLowerCase();
    if (!trimmed.includes("@")) {
      setError("Enter the email you used at checkout.");
      return;
    }
    try {
      const res = await requestOtp({ slug, email: trimmed }).unwrap();
      setInfo(res?.msg || "If this email has a purchase, a verification code has been sent.");
      setStep("otp");
      setCooldownUntil(Date.now() + 60_000);
    } catch (err) {
      setError(err?.data?.msg || "Could not send code. Try again.");
    }
  };

  const confirmCode = async () => {
    setError("");
    const code = otp.replace(/\D/g, "");
    if (code.length !== 6) {
      setError("Enter the 6-digit code from your email.");
      return;
    }
    try {
      const res = await verifyOtp({
        slug,
        email: email.trim().toLowerCase(),
        otp: code,
      }).unwrap();
      onSuccess?.(res);
      onClose?.();
    } catch (err) {
      setError(err?.data?.msg || "Invalid or expired verification code");
    }
  };

  return (
    <div className="fixed inset-0 z-[80] flex items-end sm:items-center justify-center p-4">
      <button
        type="button"
        className="absolute inset-0 bg-black/40"
        aria-label="Close"
        onClick={onClose}
      />
      <div className="relative w-full max-w-md rounded-2xl bg-white shadow-xl border border-[#e7eaf5] p-5 sm:p-6">
        <div className="flex items-start justify-between gap-3 mb-4">
          <div>
            <h2 className="text-[17px] font-semibold text-[#181b3d]">Access your purchase</h2>
            <p className="mt-1 text-[13px] text-[#6d7591]">
              Verify the email you used at checkout. No SendByCloud account required.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#7a8197] hover:bg-[#f2f3f8]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {step === "email" ? (
          <div className="space-y-3">
            <label className="block">
              <span className="text-[12px] font-medium text-[#3a4166]">Purchase email</span>
              <input
                type="email"
                autoFocus
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") void sendCode();
                }}
                placeholder="you@example.com"
                className="mt-1.5 w-full px-3.5 py-3 rounded-xl border border-[#e2e8f0] bg-[#f8fafc] text-[14px] outline-none focus:border-[#2e3d8e] focus:ring-2 focus:ring-[#2e3d8e]/15"
              />
            </label>
            {error ? <p className="text-[13px] text-[#ef4444]">{error}</p> : null}
            <button
              type="button"
              disabled={requesting}
              onClick={() => void sendCode()}
              className="w-full py-3 rounded-xl bg-[#2e3d8e] text-white font-semibold text-[14px] disabled:opacity-60 flex items-center justify-center gap-2"
            >
              {requesting ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
              Send verification code
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {info ? <p className="text-[13px] text-[#6d7591]">{info}</p> : null}
            <label className="block">
              <span className="text-[12px] font-medium text-[#3a4166]">6-digit code</span>
              <input
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                autoFocus
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
                onKeyDown={(e) => {
                  if (e.key === "Enter") void confirmCode();
                }}
                placeholder="••••••"
                className="mt-1.5 w-full px-3.5 py-3 rounded-xl border border-[#e2e8f0] bg-[#f8fafc] text-[18px] tracking-[0.35em] text-center font-semibold outline-none focus:border-[#2e3d8e] focus:ring-2 focus:ring-[#2e3d8e]/15"
              />
            </label>
            {error ? <p className="text-[13px] text-[#ef4444]">{error}</p> : null}
            <button
              type="button"
              disabled={verifying}
              onClick={() => void confirmCode()}
              className="w-full py-3 rounded-xl bg-[#2e3d8e] text-white font-semibold text-[14px] disabled:opacity-60 flex items-center justify-center gap-2"
            >
              {verifying ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
              Verify & open content
            </button>
            <button
              type="button"
              disabled={requesting || cooldownLeft > 0}
              onClick={() => void sendCode()}
              className="w-full py-2 text-[13px] font-medium text-[#2e3d8e] disabled:opacity-50"
            >
              {cooldownLeft > 0 ? `Resend code in ${cooldownLeft}s` : "Resend code"}
            </button>
            <button
              type="button"
              onClick={() => {
                setStep("email");
                setOtp("");
                setError("");
              }}
              className="w-full py-1 text-[12px] text-[#7a8197]"
            >
              Use a different email
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
