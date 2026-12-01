/* eslint-disable */
import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
    X,
    CreditCard,
    ShieldCheck,
    AlertCircle,
    ArrowRight
} from 'lucide-react';
import { SbcButton } from '../../../shared/components/sbc';
import { useCreateCheckoutSessionMutation, useVerifyCheckoutSessionMutation } from '../../pricing/api/paymentApi';
import { openRazorpayCheckout, razorpayUserMessage } from '../../../shared/utils/razorpayCheckout';

const CheckoutModal = ({ isOpen, onClose, selectedPlan, billingCycle }) => {
    const [createCheckoutSession, { isLoading: isCreatingSession }] = useCreateCheckoutSessionMutation();
    const [verifyCheckout] = useVerifyCheckoutSessionMutation();
    const [apiError, setApiError] = useState('');
    const [busy, setBusy] = useState(false);

    if (!isOpen || !selectedPlan) return null;

    const isAnnual = billingCycle === 'yearly';
    const price = isAnnual ? selectedPlan.priceYearly : selectedPlan.priceMonthly;
    const billedTotal = isAnnual ? (price * 12) : price;

    const handleRazorpayCheckout = async () => {
        try {
            setApiError('');
            setBusy(true);
            const res = await createCheckoutSession({
                planId: selectedPlan.id,
                billingCycle,
            }).unwrap();

            if (!res?.keyId || (!res?.orderId && !res?.subscriptionId)) {
                setApiError(res?.msg || 'Failed to initialize Razorpay checkout.');
                return;
            }

            const payment = await openRazorpayCheckout({
                keyId: res.keyId,
                orderId: res.orderId,
                subscriptionId: res.subscriptionId,
                amount: res.amount,
                currency: res.currency,
                name: res.name,
                description: res.description,
                prefill: res.prefill,
            });

            await verifyCheckout({
                razorpay_payment_id: payment.razorpay_payment_id,
                razorpay_order_id: payment.razorpay_order_id || res.orderId,
                razorpay_subscription_id: payment.razorpay_subscription_id || res.subscriptionId,
                razorpay_signature: payment.razorpay_signature,
            }).unwrap();

            onClose?.();
            window.location.href = '/my-account/billing';
        } catch (err) {
            const msg = razorpayUserMessage(err, 'Failed to start checkout. Please make sure you are logged in.');
            if (msg) setApiError(msg);
        } finally {
            setBusy(false);
        }
    };

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={onClose}
                className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            />

            <motion.div
                initial={{ opacity: 0, scale: 0.95, y: 15 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 15 }}
                className="relative w-full max-w-[520px] bg-white dark:bg-[#151722] rounded-[24px] shadow-2xl border border-gray-100 dark:border-white/10 overflow-hidden z-10"
            >
                <div className="bg-gradient-to-r from-[var(--sbc-primary-600)] to-[#1e2a6a] p-6 text-white relative">
                    <button
                        onClick={onClose}
                        className="absolute top-5 right-5 w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white/80 hover:text-white transition-colors"
                        aria-label="Close"
                    >
                        <X className="w-4 h-4" />
                    </button>
                    <div className="flex items-center gap-2 mb-1.5">
                        <span className="px-2.5 py-0.5 rounded-full bg-white/20 text-[11px] font-bold uppercase tracking-wider">
                            Checkout
                        </span>
                    </div>
                    <h3 className="text-2xl font-bold tracking-tight">Upgrade to {selectedPlan.name}</h3>
                    <p className="text-white/75 text-xs mt-1">
                        Get immediate access to {selectedPlan.storage} storage & premium delivery tools.
                    </p>
                </div>

                <div className="p-6">
                    <div className="space-y-4">
                        <div className="bg-slate-50 dark:bg-zinc-800/80 rounded-xl p-4 border border-slate-200/80 dark:border-white/5 flex items-center justify-between">
                            <div>
                                <div className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
                                    Plan Summary
                                </div>
                                <div className="text-base font-bold text-slate-900 dark:text-white mt-0.5">
                                    {selectedPlan.name} • {selectedPlan.storage}
                                </div>
                                <div className="text-[11px] text-slate-500 dark:text-zinc-400">
                                    {isAnnual ? 'Billed annually' : 'Billed month-to-month'}
                                </div>
                            </div>
                            <div className="text-right">
                                <div className="text-2xl font-black text-[var(--sbc-primary-600)] dark:text-blue-400">
                                    ${billedTotal}
                                </div>
                                <div className="text-[10px] text-slate-400 font-medium">
                                    {isAnnual ? `($${price}/mo)` : 'per month'}
                                </div>
                            </div>
                        </div>

                        {apiError && (
                            <div className="p-3 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/50 rounded-xl flex items-start gap-2.5 text-xs text-red-600 dark:text-red-400 font-medium">
                                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                                <span>{apiError}</span>
                            </div>
                        )}

                        <div className="p-4 bg-slate-50 dark:bg-zinc-800/50 rounded-xl border border-slate-100 dark:border-zinc-750">
                            <div className="flex items-center gap-2 mb-2">
                                <CreditCard className="w-4 h-4 text-[var(--sbc-primary-600)] dark:text-blue-400" />
                                <span className="text-xs font-bold text-slate-900 dark:text-white">
                                    Secure Razorpay Checkout
                                </span>
                            </div>
                            <p className="text-xs text-slate-600 dark:text-zinc-400 leading-relaxed">
                                Complete payment with card, UPI, wallets, or net banking inside Razorpay Checkout.
                            </p>
                        </div>

                        <div className="flex items-center justify-center gap-4 py-1 text-[11px] text-gray-400 dark:text-zinc-500">
                            <span className="flex items-center gap-1">
                                <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
                                256-Bit SSL Encrypted
                            </span>
                            <span>•</span>
                            <span>Cancel Anytime</span>
                        </div>

                        <SbcButton
                            type="button"
                            size="md"
                            fullWidth
                            loading={isCreatingSession || busy}
                            disabled={isCreatingSession || busy}
                            className="!h-[48px] !text-[15px]"
                            onClick={handleRazorpayCheckout}
                        >
                            Proceed to Razorpay Checkout
                            <ArrowRight className="w-4 h-4 ml-1" />
                        </SbcButton>
                    </div>
                </div>
            </motion.div>
        </div>
    );
};

export default CheckoutModal;
