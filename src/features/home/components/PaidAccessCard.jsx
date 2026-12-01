/* eslint-disable */
import React, { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { CreditCard, Eye, Flag } from "lucide-react";
import { useNavigate, useParams } from "react-router-dom";
import { formatBytes } from "../../../shared/utils/formatBytes";
import { displayNameFromSender } from "../../../shared/utils/getInitials";
import { SbcButton, SbcIconButton } from "../../../shared/components/sbc";
import ReportModal from "./ReportModal";

const PaidAccessCard = ({
  paidProduct,
  transferData,
  onPurchase,
  onPreview,
  isLoading,
  error,
}) => {
  const navigate = useNavigate();
  const { id: transferId } = useParams();
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);

  const { transferDetails = {} } = transferData || {};
  const senderEmail = transferDetails?.senderEmail || transferData?.senderEmail;
  const senderName = transferDetails?.senderName || transferData?.senderName;
  const senderDisplayName =
    paidProduct?.creatorName ||
    displayNameFromSender(senderName, senderEmail) ||
    "Creator";

  const fileCount =
    paidProduct?.fileCount ??
    (Array.isArray(transferDetails?.files) ? transferDetails.files.length : 0);
  const totalSize = paidProduct?.totalSize ?? transferDetails?.totalSize ?? transferData?.totalSize ?? 0;

  const priceLabel = useMemo(() => {
    if (paidProduct?.price == null) return "";
    return new Intl.NumberFormat(undefined, {
      style: "currency",
      currency: (paidProduct.currency || "usd").toUpperCase(),
      minimumFractionDigits: paidProduct.price % 1 === 0 ? 0 : 2,
    }).format(paidProduct.price);
  }, [paidProduct]);

  const handlePreview = () => {
    if (paidProduct?.allowPreview && onPreview) {
      onPreview();
      return;
    }
    if (paidProduct?.slug) {
      navigate(`/paid/${paidProduct.slug}`);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: "easeOut" }}
      className="flex flex-col h-full bg-white dark:bg-[#15171e] rounded-[inherit] relative overflow-hidden flex-1 text-center shadow-sm pb-6 border-transparent dark:border-white/5"
    >
      <SbcIconButton
        dismiss
        className="absolute top-4 right-4 z-20"
        ariaLabel="Close"
        onClick={() => navigate("/")}
      />

      <div className="flex flex-col items-center justify-center pt-8 pb-3 px-6">
        <div className="w-[72px] h-[72px] bg-[#f8fafc] dark:bg-[#131927] rounded-full flex items-center justify-center mb-5">
          <svg
            className="w-[36px] h-[36px] text-[#38bdf8]"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M4 14.899A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 2.5 8.242M12 12v9m0 0l-4-4m4 4l4-4"
            />
          </svg>
        </div>

        <div className="space-y-2">
          <h2 className="text-[22px] font-bold text-gray-900 dark:text-white tracking-tight">
            Access files with payment
          </h2>
          <p className="text-[14.5px] text-[#6b7280] dark:text-[#9ca3af] font-medium leading-[1.4] w-full max-w-[240px] mx-auto">
            Pay to unlock and download the files.
          </p>
        </div>
      </div>

      <div className="flex flex-col flex-1 px-5 mt-3">
        <div className="w-full flex justify-center mb-4">
          <span className="inline-flex items-center px-4 py-1.5 rounded-full border border-[#e5e7eb] dark:border-white/10 bg-white dark:bg-[#18181b] text-[12px] font-semibold text-gray-700 dark:text-zinc-200">
            From {senderDisplayName}
          </span>
        </div>

        <div className="w-full flex items-center bg-white dark:bg-[#18181b] rounded-[16px] border border-[#f1f4f9] dark:border-white/5 p-3.5 mb-4 shadow-sm">
          <div className="flex flex-col text-left flex-1 border-r border-[#f1f4f9] dark:border-white/5 pr-4 pl-2 items-center justify-center">
            <span className="text-[11px] font-bold text-[#9ca3af] uppercase tracking-wider mb-1">Items</span>
            <span className="text-[15px] font-bold text-gray-900 dark:text-white">
              {fileCount} {fileCount === 1 ? "file" : "files"}
            </span>
          </div>
          <div className="flex flex-col text-left flex-1 pl-5 items-center justify-center">
            <span className="text-[11px] font-bold text-[#9ca3af] uppercase tracking-wider mb-1">Size</span>
            <span className="text-[15px] font-bold text-gray-900 dark:text-white">{formatBytes(totalSize)}</span>
          </div>
        </div>

        {error ? <p className="text-[12px] text-red-500 dark:text-red-400 mb-2">{error}</p> : null}

        <SbcButton
          type="button"
          size="lg"
          fullWidth
          className="mb-3 !h-[54px] !text-[16px] !rounded-[var(--sbc-radius-btn)]"
          disabled={isLoading || !paidProduct?.slug}
          loading={isLoading}
          onClick={onPurchase}
        >
          <span className="inline-flex items-center justify-center gap-2">
            {!isLoading ? <CreditCard className="w-5 h-5" strokeWidth={2} /> : null}
            Pay {priceLabel || "now"} to Unlock
          </span>
        </SbcButton>

        <div className="w-full flex items-center gap-3 mt-auto">
          <button
            type="button"
            onClick={() => setIsReportModalOpen(true)}
            className="w-[54px] h-[54px] flex items-center justify-center bg-white dark:bg-[#18181b] hover:bg-gray-50 dark:hover:bg-zinc-800 rounded-[14px] text-gray-500 hover:text-gray-700 transition-colors border border-[#e5e7eb] dark:border-white/5 shrink-0 shadow-sm"
            title="Report transfer"
          >
            <Flag className="w-[18px] h-[18px]" strokeWidth={2} />
          </button>

          <button
            type="button"
            onClick={handlePreview}
            className="flex-1 h-[54px] bg-white dark:bg-[#18181b] hover:bg-gray-50 dark:hover:bg-zinc-800 text-[#374151] dark:text-zinc-200 rounded-[14px] font-bold text-[14px] transition-colors flex items-center justify-center gap-2 border border-[#e5e7eb] dark:border-white/5 shadow-sm"
          >
            <Eye className="w-5 h-5 text-gray-400" />
            Preview
          </button>
        </div>
      </div>

      <ReportModal
        isOpen={isReportModalOpen}
        onClose={() => setIsReportModalOpen(false)}
        transferId={transferId}
      />
    </motion.div>
  );
};

export default PaidAccessCard;
