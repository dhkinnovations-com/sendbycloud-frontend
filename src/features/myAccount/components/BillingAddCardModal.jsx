import { useState } from "react";
import { loadStripe } from "@stripe/stripe-js";
import { Elements, PaymentElement, useElements, useStripe } from "@stripe/react-stripe-js";
import { Loader2, X } from "lucide-react";
import { STRIPE_PUBLISHABLE_KEY } from "../../../app/constant";

const stripePromise = loadStripe(STRIPE_PUBLISHABLE_KEY);

const AddCardForm = ({ onSuccess, onError }) => {
  const stripe = useStripe();
  const elements = useElements();
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!stripe || !elements) return;
    setBusy(true);
    try {
      const { error } = await stripe.confirmSetup({
        elements,
        confirmParams: {
          return_url: `${window.location.origin}/my-account/billing`,
        },
        redirect: "if_required",
      });
      if (error) {
        onError(error.message || "Could not save card.");
        return;
      }
      onSuccess();
    } catch (err) {
      onError(err?.message || "Could not save card.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <PaymentElement options={{ layout: "tabs" }} />
      <button
        type="submit"
        disabled={!stripe || busy}
        className="w-full py-3 rounded-xl bg-[#2b3a8c] text-white font-bold text-sm hover:bg-[#243074] disabled:opacity-60 flex items-center justify-center gap-2"
      >
        {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
        Save card
      </button>
    </form>
  );
};

const BillingAddCardModal = ({ open, clientSecret, onClose, onSaved }) => {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
      <div
        className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 shadow-2xl p-6"
        role="dialog"
        aria-labelledby="add-card-title"
      >
        <div className="flex items-start justify-between gap-3 mb-4">
          <div>
            <h2 id="add-card-title" className="text-lg font-black text-gray-900 dark:text-white">
              Add payment method
            </h2>
            <p className="text-xs text-gray-500 dark:text-zinc-400 mt-1">
              Secured by Stripe. Used for subscriptions and renewals.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-gray-500 hover:bg-slate-100 dark:hover:bg-zinc-800"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {!clientSecret ? (
          <div className="py-10 flex justify-center">
            <Loader2 className="w-8 h-8 animate-spin text-[#2b3a8c]" />
          </div>
        ) : (
          <Elements stripe={stripePromise} options={{ clientSecret }}>
            <AddCardForm
              onSuccess={onSaved}
              onError={(msg) => {
                if (typeof window !== "undefined") {
                  window.dispatchEvent(new CustomEvent("billing-toast", { detail: { type: "error", message: msg } }));
                }
              }}
            />
          </Elements>
        )}
      </div>
    </div>
  );
};

export default BillingAddCardModal;
