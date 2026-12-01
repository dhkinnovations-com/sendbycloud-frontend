const SCRIPT_URL = "https://checkout.razorpay.com/v1/checkout.js";

let scriptPromise = null;

export const loadRazorpayScript = () => {
  if (typeof window === "undefined") {
    return Promise.reject(new Error("Razorpay requires a browser"));
  }
  if (window.Razorpay) return Promise.resolve(window.Razorpay);
  if (scriptPromise) return scriptPromise;

  scriptPromise = new Promise((resolve, reject) => {
    const existing = document.querySelector(`script[src="${SCRIPT_URL}"]`);
    if (existing) {
      existing.addEventListener("load", () => {
        if (window.Razorpay) resolve(window.Razorpay);
        else reject(new Error("Razorpay SDK failed to load"));
      });
      if (window.Razorpay) resolve(window.Razorpay);
      return;
    }

    const script = document.createElement("script");
    script.src = SCRIPT_URL;
    script.async = true;
    script.onload = () => {
      if (window.Razorpay) resolve(window.Razorpay);
      else reject(new Error("Razorpay SDK failed to load"));
    };
    script.onerror = () => {
      scriptPromise = null;
      reject(new Error("Failed to load Razorpay Checkout"));
    };
    document.body.appendChild(script);
  });

  return scriptPromise;
};

/**
 * Open Razorpay Checkout modal for an order or subscription.
 * @returns {Promise<object>} Razorpay success response
 */
export const openRazorpayCheckout = async (opts) => {
  const RazorpayCtor = await loadRazorpayScript();

  if (!opts?.keyId) {
    throw new Error("Missing Razorpay keyId");
  }
  if (!opts?.orderId && !opts?.subscriptionId) {
    throw new Error("Missing Razorpay orderId or subscriptionId");
  }

  return new Promise((resolve, reject) => {
    const options = {
      key: opts.keyId,
      name: opts.name || "SendByCloud",
      description: opts.description || "Secure payment",
      image: opts.image,
      order_id: opts.orderId || undefined,
      subscription_id: opts.subscriptionId || undefined,
      amount: opts.amount || undefined,
      currency: opts.currency || undefined,
      prefill: opts.prefill || {},
      notes: opts.notes || {},
      theme: { color: opts.themeColor || "#2C50CC" },
      modal: {
        ondismiss: () => reject(Object.assign(new Error("Payment cancelled"), { code: "CANCELLED" })),
      },
      handler: (response) => resolve(response),
    };

    const rzp = new RazorpayCtor(options);
    rzp.on("payment.failed", (response) => {
      reject(
        Object.assign(new Error(response?.error?.description || "Payment failed"), {
          code: "PAYMENT_FAILED",
          details: response?.error,
        })
      );
    });
    rzp.open();
  });
};

/** Normalize RTK / Razorpay errors for toasts */
export const razorpayUserMessage = (err, fallback = "Checkout failed") => {
  const msg = err?.data?.msg || err?.message || fallback;
  if (err?.code === "CANCELLED" || msg === "Payment cancelled") return null;
  return msg;
};
