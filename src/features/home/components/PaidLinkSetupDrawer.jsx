/* eslint-disable */
import React, { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Calendar, ChevronDown, Coins } from "lucide-react";

const EXPIRY_OPTIONS = [
  { value: "7", label: "7 days" },
  { value: "14", label: "14 days" },
  { value: "30", label: "30 days" },
  { value: "90", label: "90 days" },
];

const PaidLinkSetupDrawer = ({
  isOpen,
  price,
  setPrice,
  expiresIn,
  setExpiresIn,
  onSaved,
  onCancel,
}) => {
  const [localPrice, setLocalPrice] = useState(price || "");
  const [localExpiry, setLocalExpiry] = useState(expiresIn || "7");
  const [error, setError] = useState("");
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== "undefined" ? window.innerWidth < 640 : false
  );

  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth < 640);
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    setLocalPrice(price && parseFloat(price) > 0 ? price : "");
    setLocalExpiry(expiresIn || "7");
    setError("");
  }, [isOpen, price, expiresIn]);

  const handleSave = () => {
    const num = parseFloat(localPrice);
    if (!Number.isFinite(num) || num < 0.5) {
      setError("Minimum price is $0.50.");
      return;
    }
    setPrice(String(num));
    setExpiresIn(localExpiry);
    onSaved?.({ price: num, expiresIn: localExpiry });
  };

  return (
    <AnimatePresence>
      {isOpen ? (
        <motion.div
          initial={isMobile ? { y: "100%" } : { x: "-100%", y: "-50%" }}
          animate={isMobile ? { y: 0 } : { x: 0, y: "-50%" }}
          exit={isMobile ? { y: "100%" } : { x: "-100%", y: "-50%" }}
          transition={{ type: "tween", ease: "easeInOut", duration: 0.4 }}
          className="fixed sm:absolute bottom-0 sm:bottom-auto sm:top-1/2 left-0 right-0 sm:left-full sm:right-auto w-full sm:w-[300px] z-[60] sm:z-[-1] pointer-events-auto"
        >
          <div className="bg-white dark:bg-[#1c1d21] rounded-t-[24px] rounded-b-none sm:rounded-r-[24px] sm:rounded-l-none p-[24px] pb-[28px] sm:pb-[24px] shadow-[0_24px_64px_rgba(0,0,0,0.15),0_8px_24px_rgba(0,0,0,0.1)] dark:shadow-[0_24px_64px_rgba(0,0,0,0.55),0_8px_24px_rgba(0,0,0,0.35)] w-full border border-b-0 sm:border-b sm:border-l-0 border-black/5 dark:border-white/5 relative font-sans">
            <button
              type="button"
              onClick={onCancel}
              className="absolute top-[18px] right-[18px] w-[36px] h-[36px] rounded-full bg-gray-100 hover:bg-gray-200 dark:bg-[#2a2b31] dark:hover:bg-[#35363d] flex items-center justify-center text-gray-500 hover:text-gray-900 dark:text-[#9a9ba8] dark:hover:text-white transition-colors"
            >
              <svg
                viewBox="0 0 14 14"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                className="w-[14px] h-[14px]"
              >
                <line x1="1" y1="1" x2="13" y2="13" />
                <line x1="1" y1="13" x2="13" y2="1" />
              </svg>
            </button>

            <div className="pr-[36px]">
              <div className="flex items-center gap-2.5 mb-1">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--sbc-primary-600)] shadow-[0_4px_14px_rgba(46,61,142,0.35)]">
                  <Coins className="w-[18px] h-[18px] text-white" strokeWidth={2.25} />
                </span>
                <h2 className="text-[20px] font-extrabold text-gray-900 dark:text-white tracking-[-0.5px] leading-[1.15]">
                  Paid Link Setup
                </h2>
              </div>
              <p className="text-[13px] font-normal text-gray-500 dark:text-[#9a9ba8] leading-[1.5] mt-2">
                Set the price and expiry for this link.
              </p>
            </div>

            <div className="h-[1px] bg-black/[0.05] dark:bg-white/[0.07] my-[18px]" />

            <div className="space-y-5">
              <label className="block">
                <span className="text-[13px] font-semibold text-gray-800 dark:text-white">Price</span>
                <div className="relative mt-2 group/input">
                  <div className="absolute inset-0 rounded-xl border border-gray-200 dark:border-zinc-700/80 bg-gray-50 dark:bg-[#25262c] transition-colors group-focus-within/input:border-[var(--sbc-primary-600)] dark:group-focus-within/input:border-blue-500" />
                  <div className="relative flex items-center z-10">
                    <span className="pl-3.5 text-[14px] font-bold text-gray-500 dark:text-zinc-400">$</span>
                    <input
                      type="number"
                      min="0.5"
                      step="0.01"
                      value={localPrice}
                      onChange={(e) => setLocalPrice(e.target.value)}
                      placeholder="0.00"
                      className="w-full bg-transparent outline-none text-[14px] font-bold text-gray-900 dark:text-white placeholder:text-zinc-500 px-2 py-3 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                    />
                  </div>
                </div>
              </label>

              <label className="block">
                <span className="text-[13px] font-semibold text-gray-800 dark:text-white">Expiry</span>
                <div className="relative mt-2">
                  <div className="absolute inset-0 rounded-xl border border-gray-200 dark:border-zinc-700/80 bg-gray-50 dark:bg-[#25262c] pointer-events-none" />
                  <Calendar className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 dark:text-zinc-500 z-10 pointer-events-none" />
                  <select
                    value={localExpiry}
                    onChange={(e) => setLocalExpiry(e.target.value)}
                    className="relative w-full appearance-none bg-transparent border-0 outline-none text-[13px] font-semibold text-gray-900 dark:text-white pl-10 pr-10 py-3 z-10 cursor-pointer"
                  >
                    {EXPIRY_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value} className="bg-white dark:bg-zinc-900">
                        {opt.label}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="absolute right-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 dark:text-zinc-500 z-10 pointer-events-none" />
                </div>
              </label>
            </div>

            {error ? <p className="text-[12px] text-red-500 mt-3">{error}</p> : null}

            <div className="h-[1px] bg-black/[0.05] dark:bg-white/[0.07] my-[20px]" />

            <button
              type="button"
              onClick={handleSave}
              className="w-full py-[13px] px-5 bg-[var(--sbc-primary-600)] hover:bg-[var(--sbc-primary-700)] active:translate-y-0 hover:-translate-y-[1px] text-white text-[15px] font-bold text-center rounded-full transition-all shadow-[0_4px_18px_rgba(46,61,142,0.28)] hover:shadow-[0_6px_24px_rgba(46,61,142,0.38)]"
            >
              Save
            </button>
          </div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
};

export default PaidLinkSetupDrawer;
