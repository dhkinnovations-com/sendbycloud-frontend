/* eslint-disable */
import React, { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams, useSearchParams, Link } from "react-router-dom";
import { motion } from "framer-motion";
import { CheckCircle2, Loader2 } from "lucide-react";
import {
  useGetPublicPaidProductQuery,
  useInitiatePaidCheckoutMutation,
  useVerifyPaidCheckoutSessionMutation,
} from "../api/paidLinksApi";
import { formatBytes } from "../../../shared/utils/formatBytes";
import { baseApi } from "../../../app/baseApi";
import { useDispatch, useSelector } from "react-redux";
import PrerenderAwareHelmet from "../../../shared/components/PrerenderAwareHelmet";
import PaidProductCheckoutPanel from "../components/PaidProductCheckoutPanel";
import PaidCourseContentList from "../components/PaidCourseContentList";
import PurchaseAccessModal from "../components/PurchaseAccessModal";
import logoBright from "../../../assets/sbc-logo-bright.svg";
import { openRazorpayCheckout, razorpayUserMessage } from "../../../shared/utils/razorpayCheckout";

/** Keep storefront media on the same origin when possible (Vite proxy). */
function storefrontMediaUrl(url) {
  const raw = String(url || "").trim();
  if (!raw) return "";
  if (raw.startsWith("/api/")) return raw;
  try {
    const parsed = new URL(raw);
    if (parsed.pathname.startsWith("/api/")) return `${parsed.pathname}${parsed.search}`;
  } catch {
    /* ignore */
  }
  return raw;
}

const PublicPaidProductPage = () => {
  const { slug } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const [buyerEmail, setBuyerEmail] = useState("");
  const [checkoutError, setCheckoutError] = useState("");
  const [accessModalOpen, setAccessModalOpen] = useState(false);
  const authUser = useSelector((s) => s.auth?.user);

  const { data, isLoading, isError, refetch } = useGetPublicPaidProductQuery(slug, {
    skip: !slug,
    refetchOnMountOrArgChange: true,
  });
  const product = data?.data;

  const [initiateCheckout, { isLoading: checkoutLoading }] = useInitiatePaidCheckoutMutation();
  const [verifySession, { isLoading: verifyLoading }] = useVerifyPaidCheckoutSessionMutation();

  useEffect(() => {
    if (searchParams.get("payment") || searchParams.get("session_id")) {
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const handleCheckout = async () => {
    setCheckoutError("");
    try {
      const res = await initiateCheckout({ slug, buyerEmail: buyerEmail || undefined }).unwrap();
      if (res.alreadyPurchased && res.transferShortId) {
        navigate(`/transfer/${res.transferShortId}`);
        return;
      }
      if (!res?.keyId || !res?.orderId) {
        setCheckoutError(res?.msg || "Could not start checkout");
        return;
      }

      const payment = await openRazorpayCheckout({
        keyId: res.keyId,
        orderId: res.orderId,
        amount: res.amount,
        currency: res.currency,
        name: res.name,
        description: res.description,
        prefill: {
          ...(res.prefill || {}),
          email: buyerEmail || res.prefill?.email,
        },
      });

      const result = await verifySession({
        razorpay_order_id: payment.razorpay_order_id || res.orderId,
        razorpay_payment_id: payment.razorpay_payment_id,
        razorpay_signature: payment.razorpay_signature,
      }).unwrap();

      dispatch(baseApi.util.invalidateTags(["Transfer"]));
      if (result.transferShortId) {
        navigate(`/transfer/${result.transferShortId}`, { replace: true });
      } else {
        refetch();
      }
    } catch (err) {
      const msg = razorpayUserMessage(err, "Checkout failed");
      if (msg) setCheckoutError(msg);
    }
  };

  const handleAlreadyPurchased = () => {
    if (product?.hasAccess && product?.transferShortId) {
      navigate(`/transfer/${product.transferShortId}`);
      return;
    }
    // Logged-in owners are resolved by the public GET; if still locked, use OTP.
    if (authUser?.email && product?.hasAccess) {
      navigate(`/transfer/${product.transferShortId}`);
      return;
    }
    setAccessModalOpen(true);
  };

  const handleAccessRestored = (res) => {
    dispatch(baseApi.util.invalidateTags(["Transfer"]));
    refetch();
    if (res?.transferShortId) {
      navigate(`/transfer/${res.transferShortId}`);
    }
  };

  const contents = useMemo(() => {
    if (Array.isArray(product?.contents) && product.contents.length) return product.contents;
    return [];
  }, [product]);

  const curriculum = product?.curriculum || null;

  if (isLoading || verifyLoading) {
    return (
      <div className="min-h-screen bg-[#f4f6fb] flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-[#2e3d8e]" />
      </div>
    );
  }

  if (isError || !product) {
    return (
      <div className="min-h-screen bg-[#f4f6fb] text-[#181b3d] flex flex-col items-center justify-center px-6 text-center">
        <h1 className="text-2xl font-semibold">Product not found</h1>
        <p className="text-[#6d7591] mt-2 max-w-md">
          This paid link may be unpublished, expired, or removed by the creator.
        </p>
        <Link to="/" className="mt-8 text-[#2e3d8e] font-semibold hover:underline">
          Back to SendByCloud
        </Link>
      </div>
    );
  }

  const priceLabel = new Intl.NumberFormat(undefined, {
    style: "currency",
    currency: (product.currency || "usd").toUpperCase(),
  }).format(product.price);

  const creatorName = product.creator?.name || product.creator?.email?.split("@")[0] || "Creator";
  const heroPosterUrl = storefrontMediaUrl(product.heroPosterUrl || product.thumbnail || "");
  const introVideoUrl = storefrontMediaUrl(product.introVideoUrl || "");
  const descriptionParagraphs = (product.description || "")
    .split(/\n+/)
    .map((s) => s.trim())
    .filter(Boolean);

  const accessDays = product.buyerAccessDurationDays || 30;
  const lessonCount = contents.length || Number(product.fileCount) || 0;

  return (
    <>
      <PrerenderAwareHelmet
        title={`${product.title} | SendByCloud`}
        description={product.description || `Purchase ${product.title} on SendByCloud.`}
      />
      {heroPosterUrl ? <meta property="og:image" content={heroPosterUrl} /> : null}

      <div className="min-h-screen bg-[#f4f6fb] text-[#181b3d]">
        <header className="border-b border-[#e7eaf5] bg-white">
          <div className="max-w-6xl mx-auto px-5 h-14 flex items-center justify-between">
            <Link to="/" className="flex items-center" aria-label="SendByCloud home">
              <img src={logoBright} alt="SendByCloud" className="h-7 w-auto" />
            </Link>
            <span className="text-[12px] text-[#7a8197] hidden sm:inline">Secure paid link</span>
          </div>
        </header>

        <section className="bg-[#12141c]">
          <div className="relative w-full max-w-6xl mx-auto aspect-[16/8] sm:aspect-[21/9] min-h-[240px] max-h-[460px] overflow-hidden">
            {introVideoUrl ? (
              <video
                key={introVideoUrl}
                src={introVideoUrl}
                poster={heroPosterUrl || undefined}
                controls
                playsInline
                preload="metadata"
                className="absolute inset-0 h-full w-full object-cover"
              />
            ) : heroPosterUrl ? (
              <img
                src={heroPosterUrl}
                alt=""
                className="absolute inset-0 h-full w-full object-cover"
                loading="eager"
                decoding="async"
              />
            ) : (
              <div className="absolute inset-0 flex items-center justify-center">
                <p className="text-[14px] text-white/60">Course preview</p>
              </div>
            )}
          </div>
        </section>

        <main className="max-w-6xl mx-auto px-5 pb-24 pt-8 lg:pt-10">
          <div className="grid lg:grid-cols-[minmax(0,1fr)_340px] gap-10 lg:gap-12 items-start">
            <div className="min-w-0 space-y-9">
              <motion.section
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3 }}
              >
                {product.hasAccess ? (
                  <p className="mb-3 inline-flex items-center gap-1.5 text-[13px] font-medium text-[#0e9974]">
                    <CheckCircle2 className="w-4 h-4" /> You own this course
                  </p>
                ) : null}

                <h1 className="text-[2rem] sm:text-[2.6rem] font-semibold tracking-tight leading-[1.12] text-[#181b3d]">
                  {product.title}
                </h1>

                <div className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-[14px] text-[#6d7591]">
                  <span className="font-medium text-[#181b3d]">{creatorName}</span>
                  <span aria-hidden>·</span>
                  <span>
                    {lessonCount} lesson{lessonCount === 1 ? "" : "s"}
                    {product.totalSize ? ` · ${formatBytes(product.totalSize)}` : ""}
                  </span>
                </div>

                {descriptionParagraphs.length > 0 ? (
                  <div className="mt-5 space-y-3 text-[16px] text-[#4b5168] leading-relaxed max-w-2xl">
                    {descriptionParagraphs.map((para) => (
                      <p key={para.slice(0, 40)}>{para}</p>
                    ))}
                  </div>
                ) : null}
              </motion.section>

              <motion.section
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35, delay: 0.04 }}
              >
                <div className="mb-4">
                  <h2 className="text-[22px] font-semibold text-[#181b3d]">Course content</h2>
                  <p className="mt-1 text-[14px] text-[#6d7591]">
                    {lessonCount
                      ? `${lessonCount} lesson${lessonCount === 1 ? "" : "s"} unlock after purchase`
                      : "Lessons added by the creator show up here"}
                  </p>
                </div>
                <PaidCourseContentList
                  contents={contents}
                  curriculum={curriculum}
                  locked={!product.hasAccess}
                />
              </motion.section>

              <section className="rounded-xl border border-[#e7eaf5] bg-white px-5 py-5">
                <h2 className="text-[16px] font-semibold text-[#181b3d] mb-3">Access details</h2>
                <ul className="space-y-2 text-[14px] text-[#4b5168]">
                  <li>
                    {product.allowDownload
                      ? "Download and stream after purchase"
                      : "Stream securely in your browser"}
                  </li>
                  <li>{accessDays} days of access from purchase date (UTC)</li>
                  {product.sellingExpiresAt ? (
                    <li>Sales end {new Date(product.sellingExpiresAt).toLocaleDateString()}</li>
                  ) : null}
                </ul>
              </section>

              <div className="lg:hidden">
                <PaidProductCheckoutPanel
                  product={product}
                  priceLabel={priceLabel}
                  buyerEmail={buyerEmail}
                  setBuyerEmail={setBuyerEmail}
                  checkoutError={checkoutError}
                  checkoutLoading={checkoutLoading}
                  onCheckout={handleCheckout}
                  onOpenContent={() => navigate(`/transfer/${product.transferShortId}`)}
                  onAlreadyPurchased={handleAlreadyPurchased}
                  sellingOpen={product.sellingOpen !== false}
                  purchaseExpiresAt={product.purchaseExpiresAt}
                  lessonCount={lessonCount}
                  sticky={false}
                />
              </div>
            </div>

            <aside className="hidden lg:block">
              <PaidProductCheckoutPanel
                product={product}
                priceLabel={priceLabel}
                buyerEmail={buyerEmail}
                setBuyerEmail={setBuyerEmail}
                checkoutError={checkoutError}
                checkoutLoading={checkoutLoading}
                onCheckout={handleCheckout}
                onOpenContent={() => navigate(`/transfer/${product.transferShortId}`)}
                onAlreadyPurchased={handleAlreadyPurchased}
                sellingOpen={product.sellingOpen !== false}
                purchaseExpiresAt={product.purchaseExpiresAt}
                lessonCount={lessonCount}
              />
            </aside>
          </div>
        </main>

        <footer className="border-t border-[#e7eaf5] py-8 text-center text-[12px] text-[#7a8197]">
          Powered by{" "}
          <Link to="/" className="text-[#2e3d8e] hover:underline font-medium">
            SendByCloud
          </Link>
        </footer>
      </div>

      <PurchaseAccessModal
        open={accessModalOpen}
        slug={slug}
        onClose={() => setAccessModalOpen(false)}
        onSuccess={handleAccessRestored}
      />
    </>
  );
};

export default PublicPaidProductPage;
