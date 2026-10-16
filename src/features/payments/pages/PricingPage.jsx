import  { useEffect, useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { motion, AnimatePresence } from 'framer-motion';
import { 
    Check, 
    X, 
    Sparkles, 
    Zap, 
    HelpCircle, 
    ChevronDown, 
    ChevronUp, 
    ArrowRight,
    HardDrive,
    Lock,
    Users,
    FileCheck
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import Footer from '../../../shared/components/Footer';
import { SbcButton } from '../../../shared/components/sbc';
import { PLANS_DATA, FAQ_DATA } from '../data/plansData';
import CheckoutModal from '../components/CheckoutModal';

const PricingPage = () => {
    const navigate = useNavigate();
    const [billingCycle, setBillingCycle] = useState('yearly');
    const [selectedPlanForCheckout, setSelectedPlanForCheckout] = useState(null);
    const [openFaqIndex, setOpenFaqIndex] = useState(null);

    useEffect(() => {
        window.scrollTo(0, 0);
    }, []);

    const toggleFaq = (index) => {
        setOpenFaqIndex(openFaqIndex === index ? null : index);
    };

    const handlePlanAction = (plan) => {
        if (plan.id === 'free') {
            navigate('/register');
            return;
        }
        if (plan.id === 'enterprise') {
            navigate('/contact');
            return;
        }
        setSelectedPlanForCheckout(plan);
    };

    return (
        <div className="min-h-screen bg-slate-50 dark:bg-[#0a0a0e] text-slate-900 dark:text-white font-sans selection:bg-[var(--sbc-primary-600)]/30 overflow-hidden pt-24">
            <Helmet>
                <title>Plans & Pricing | SendByCloud - Fast & Secure File Delivery</title>
                <meta 
                    name="description" 
                    content="Choose the perfect SendByCloud plan. From Free 30 GB to Pro 1 TB, Business 5 TB, and Custom Enterprise cloud storage for creators and teams." 
                />
                <link rel="canonical" href="https://www.sendbycloud.com/pricing" />
            </Helmet>

            {/* Background Ambient Glows */}
            <div className="fixed inset-0 pointer-events-none z-0 flex items-center justify-center overflow-hidden">
                <div className="absolute w-[80vw] h-[80vw] max-w-[1200px] max-h-[1200px] rounded-full bg-[radial-gradient(circle,rgba(46,61,142,0.12)_0%,transparent_60%)] dark:bg-[radial-gradient(circle,rgba(79,110,247,0.08)_0%,transparent_60%)] blur-3xl opacity-70 animate-[spin_60s_linear_infinite]" />
                <div className="absolute w-[60vw] h-[60vw] max-w-[900px] max-h-[900px] rounded-full bg-[radial-gradient(circle,rgba(255,107,43,0.08)_0%,transparent_60%)] dark:bg-[radial-gradient(circle,rgba(255,107,43,0.04)_0%,transparent_60%)] blur-3xl opacity-60 animate-[spin_40s_linear_infinite_reverse] translate-x-1/4 -translate-y-1/4" />
            </div>

            <main className="relative z-10 flex-grow flex flex-col pb-24">
                {/* Hero Section */}
                <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 text-center pt-8 sm:pt-14 pb-12 sm:pb-16">
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.5 }}
                        className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-blue-50 dark:bg-blue-900/30 border border-blue-200/70 dark:border-blue-700/40 text-[12px] font-bold text-[var(--sbc-primary-600)] dark:text-blue-400 mb-5 shadow-sm"
                    >
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>Simple, Transparent Pricing</span>
                    </motion.div>

                    <motion.h1 
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.5, delay: 0.1 }}
                        className="text-3xl sm:text-5xl lg:text-6xl font-black tracking-tight text-slate-900 dark:text-white leading-[1.15]"
                    >
                        Pick the right plan for <br className="hidden sm:inline" />
                        <span className="text-transparent bg-clip-text bg-gradient-to-r from-[var(--sbc-primary-600)] via-blue-600 to-indigo-500 dark:from-blue-400 dark:to-indigo-300">
                            your file delivery needs.
                        </span>
                    </motion.h1>

                    <motion.p
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.5, delay: 0.2 }}
                        className="mt-4 sm:mt-6 text-sm sm:text-lg text-slate-600 dark:text-[#94A3B8] max-w-2xl mx-auto leading-relaxed"
                    >
                        Start completely free with 30 GB or upgrade for massive high-speed NVMe storage, custom branding, and team collaboration.
                    </motion.p>

                    {/* Billing Cycle Toggle */}
                    <motion.div 
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.5, delay: 0.3 }}
                        className="mt-8 sm:mt-10 inline-flex items-center gap-2 p-1 rounded-full bg-slate-200/70 dark:bg-zinc-800/80 border border-slate-300/50 dark:border-white/5"
                    >
                        <button
                            type="button"
                            onClick={() => setBillingCycle('monthly')}
                            className={`px-5 py-2 rounded-full text-xs sm:text-sm font-bold transition-all duration-200 ${
                                billingCycle === 'monthly'
                                    ? 'bg-white dark:bg-zinc-900 text-slate-900 dark:text-white shadow-md'
                                    : 'text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white'
                            }`}
                        >
                            Monthly Billing
                        </button>
                        <button
                            type="button"
                            onClick={() => setBillingCycle('yearly')}
                            className={`px-5 py-2 rounded-full text-xs sm:text-sm font-bold flex items-center gap-2 transition-all duration-200 ${
                                billingCycle === 'yearly'
                                    ? 'bg-white dark:bg-zinc-900 text-slate-900 dark:text-white shadow-md'
                                    : 'text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white'
                            }`}
                        >
                            <span>Annual Billing</span>
                            <span className="px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 text-[10px] font-extrabold uppercase tracking-wide">
                                Save 20%
                            </span>
                        </button>
                    </motion.div>
                </div>

                {/* Pricing Cards Grid (4 Packages) */}
                <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 w-full">
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 sm:gap-6 items-stretch">
                        {PLANS_DATA.map((plan, idx) => {
                            const isAnnual = billingCycle === 'yearly';
                            const displayPrice = plan.priceMonthly === null
                                ? 'Custom'
                                : plan.priceMonthly === 0
                                ? '$0'
                                : isAnnual
                                ? `$${plan.priceYearly}`
                                : `$${plan.priceMonthly}`;

                            return (
                                <motion.div
                                    key={plan.id}
                                    initial={{ opacity: 0, y: 30 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    transition={{ duration: 0.5, delay: idx * 0.1 }}
                                    className={`relative flex flex-col rounded-[26px] p-6 sm:p-7 transition-all duration-300 ${
                                        plan.popular
                                            ? 'bg-white dark:bg-[#161826] border-2 border-[var(--sbc-primary-600)] dark:border-[#3d52c7] shadow-[0_20px_50px_rgba(46,61,142,0.18)] dark:shadow-[0_20px_50px_rgba(46,61,142,0.35)] ring-4 ring-[var(--sbc-primary-600)]/10 scale-[1.02] lg:-translate-y-2'
                                            : 'bg-white/80 dark:bg-[#13151f]/80 backdrop-blur-sm border border-slate-200/80 dark:border-white/5 hover:border-slate-300 dark:hover:border-white/10 shadow-lg hover:shadow-xl'
                                    }`}
                                >
                                    {/* Popular / Plan Badge */}
                                    {plan.badge && (
                                        <div className="absolute -top-3.5 left-1/2 -translate-x-1/2">
                                            <span className={`px-3.5 py-1 rounded-full text-[11px] font-extrabold uppercase tracking-wider shadow-md ${
                                                plan.popular
                                                    ? 'bg-[var(--sbc-primary-600)] text-white'
                                                    : 'bg-slate-100 dark:bg-zinc-800 text-slate-700 dark:text-zinc-300 border border-slate-200 dark:border-white/5'
                                            }`}>
                                                {plan.badge}
                                            </span>
                                        </div>
                                    )}

                                    {/* Header */}
                                    <div className="mb-5 mt-1">
                                        <h3 className="text-xl font-black text-slate-900 dark:text-white">
                                            {plan.name}
                                        </h3>
                                        <p className="text-xs text-slate-500 dark:text-zinc-400 mt-1 min-h-[32px] leading-relaxed">
                                            {plan.tagline}
                                        </p>
                                    </div>

                                    {/* Storage Highlight Pill */}
                                    <div className="p-3 rounded-2xl bg-slate-100/90 dark:bg-zinc-800/90 border border-slate-200/80 dark:border-zinc-700/60 mb-5">
                                        <div className="flex items-center gap-2.5">
                                            <div className="w-8 h-8 rounded-xl bg-blue-50 dark:bg-blue-500/10 text-[var(--sbc-primary-600)] dark:text-blue-400 flex items-center justify-center shrink-0">
                                                <HardDrive className="w-4 h-4" />
                                            </div>
                                            <div className="text-left">
                                                <div className="text-base sm:text-lg font-black text-slate-900 dark:text-white leading-tight">
                                                    {plan.storage}
                                                </div>
                                                <div className="text-[10px] font-bold text-slate-500 dark:text-zinc-400 uppercase tracking-wider">
                                                    {plan.storageDetail}
                                                </div>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Pricing Display */}
                                    <div className="mb-6 pb-6 border-b border-slate-100 dark:border-white/5">
                                        <div className="flex items-baseline gap-1">
                                            <span className="text-4xl sm:text-5xl font-black tracking-tight text-slate-900 dark:text-white">
                                                {displayPrice}
                                            </span>
                                            {plan.priceMonthly !== null && (
                                                <span className="text-xs font-semibold text-slate-500 dark:text-zinc-400">
                                                    /month
                                                </span>
                                            )}
                                        </div>
                                        <div className="text-[11px] text-slate-400 dark:text-zinc-500 mt-1">
                                            {plan.priceMonthly === null ? (
                                                'Tailored pricing for high volume'
                                            ) : plan.priceMonthly === 0 ? (
                                                'No credit card required'
                                            ) : isAnnual ? (
                                                `Billed annually ($${plan.priceYearly * 12}/yr)`
                                            ) : (
                                                'Billed monthly, cancel anytime'
                                            )}
                                        </div>
                                    </div>

                                    {/* CTA Button */}
                                    <div className="mb-6">
                                        <SbcButton
                                            variant={plan.buttonVariant}
                                            size="md"
                                            fullWidth
                                            className={`!h-[46px] !text-[14px] !font-bold ${
                                                plan.popular ? '!shadow-lg' : ''
                                            }`}
                                            onClick={() => handlePlanAction(plan)}
                                        >
                                            {plan.buttonText}
                                            <ArrowRight className="w-4 h-4 ml-1" />
                                        </SbcButton>
                                    </div>

                                    {/* Features List */}
                                    <div className="flex-1 flex flex-col justify-start">
                                        <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-zinc-500 mb-3">
                                            What’s included:
                                        </p>
                                        <ul className="space-y-2.5">
                                            {plan.features.map((feat, fIdx) => (
                                                <li 
                                                    key={fIdx} 
                                                    className={`flex items-start gap-2.5 text-xs ${
                                                        feat.included 
                                                            ? 'text-slate-700 dark:text-zinc-300' 
                                                            : 'text-slate-400/60 dark:text-zinc-600 line-through'
                                                    }`}
                                                >
                                                    {feat.included ? (
                                                        <div className="w-4 h-4 rounded-full bg-emerald-100 dark:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0 mt-0.5">
                                                            <Check className="w-2.5 h-2.5 stroke-[3]" />
                                                        </div>
                                                    ) : (
                                                        <div className="w-4 h-4 rounded-full bg-slate-100 dark:bg-zinc-800 text-slate-400 dark:text-zinc-600 flex items-center justify-center shrink-0 mt-0.5">
                                                            <X className="w-2.5 h-2.5 stroke-[2.5]" />
                                                        </div>
                                                    )}
                                                    <span className="leading-snug">{feat.text}</span>
                                                </li>
                                            ))}
                                        </ul>
                                    </div>
                                </motion.div>
                            );
                        })}
                    </div>
                </div>

                {/* Feature Highlights Banner */}
                <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 mt-20 w-full">
                    <div className="rounded-[28px] bg-gradient-to-br from-white to-slate-50 dark:from-[#13151f] dark:to-[#0f1118] border border-slate-200/80 dark:border-white/5 p-8 sm:p-12 shadow-xl">
                        <div className="text-center max-w-2xl mx-auto mb-10">
                            <h3 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white">
                                Built for speed, privacy, and media professionals.
                            </h3>
                            <p className="text-sm text-slate-600 dark:text-zinc-400 mt-2">
                                Every SendByCloud plan includes our core platform guarantees.
                            </p>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                            <div className="flex flex-col items-start p-4 rounded-2xl bg-white dark:bg-zinc-800/50 border border-slate-100 dark:border-white/5">
                                <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-900/30 text-[var(--sbc-primary-600)] dark:text-blue-400 flex items-center justify-center mb-3">
                                    <Zap className="w-5 h-5" />
                                </div>
                                <h4 className="text-sm font-bold text-slate-900 dark:text-white mb-1">Blazing Speeds</h4>
                                <p className="text-xs text-slate-500 dark:text-zinc-400 leading-relaxed">
                                    Multi-threaded chunked uploads powered by high-speed global CDN networks.
                                </p>
                            </div>

                            <div className="flex flex-col items-start p-4 rounded-2xl bg-white dark:bg-zinc-800/50 border border-slate-100 dark:border-white/5">
                                <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mb-3">
                                    <Lock className="w-5 h-5" />
                                </div>
                                <h4 className="text-sm font-bold text-slate-900 dark:text-white mb-1">Security & Encryption</h4>
                                <p className="text-xs text-slate-500 dark:text-zinc-400 leading-relaxed">
                                    AES-256 data protection at rest and TLS 1.3 transit encryption with password control.
                                </p>
                            </div>

                            <div className="flex flex-col items-start p-4 rounded-2xl bg-white dark:bg-zinc-800/50 border border-slate-100 dark:border-white/5">
                                <div className="w-10 h-10 rounded-xl bg-purple-50 dark:bg-purple-900/30 text-purple-600 dark:text-purple-400 flex items-center justify-center mb-3">
                                    <FileCheck className="w-5 h-5" />
                                </div>
                                <h4 className="text-sm font-bold text-slate-900 dark:text-white mb-1">In-Browser Previews</h4>
                                <p className="text-xs text-slate-500 dark:text-zinc-400 leading-relaxed">
                                    Recipients can stream 4K video, listen to lossless audio, and read PDFs before downloading.
                                </p>
                            </div>

                            <div className="flex flex-col items-start p-4 rounded-2xl bg-white dark:bg-zinc-800/50 border border-slate-100 dark:border-white/5">
                                <div className="w-10 h-10 rounded-xl bg-amber-50 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400 flex items-center justify-center mb-3">
                                    <Users className="w-5 h-5" />
                                </div>
                                <h4 className="text-sm font-bold text-slate-900 dark:text-white mb-1">No Recipient Login</h4>
                                <p className="text-xs text-slate-500 dark:text-zinc-400 leading-relaxed">
                                    Clients download or preview in one click without signing up or installing applications.
                                </p>
                            </div>
                        </div>
                    </div>
                </div>

                {/* FAQ Section */}
                <div className="max-w-[840px] mx-auto px-4 sm:px-6 lg:px-8 mt-20 w-full">
                    <div className="text-center mb-10">
                        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-100 dark:bg-zinc-800 text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-zinc-400 mb-3">
                            <HelpCircle className="w-3.5 h-3.5" />
                            <span>Frequently Asked Questions</span>
                        </div>
                        <h3 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white">
                            Everything you need to know
                        </h3>
                    </div>

                    <div className="space-y-3">
                        {FAQ_DATA.map((faq, fIdx) => {
                            const isOpen = openFaqIndex === fIdx;
                            return (
                                <div
                                    key={fIdx}
                                    className="bg-white dark:bg-[#13151f] rounded-2xl border border-slate-200/80 dark:border-white/5 overflow-hidden transition-colors"
                                >
                                    <button
                                        type="button"
                                        onClick={() => toggleFaq(fIdx)}
                                        className="w-full px-5 sm:px-6 py-4 flex items-center justify-between text-left font-bold text-sm sm:text-base text-slate-900 dark:text-white hover:text-[var(--sbc-primary-600)] dark:hover:text-blue-400 transition-colors"
                                    >
                                        <span>{faq.q}</span>
                                        {isOpen ? (
                                            <ChevronUp className="w-4 h-4 text-slate-400 shrink-0 ml-3" />
                                        ) : (
                                            <ChevronDown className="w-4 h-4 text-slate-400 shrink-0 ml-3" />
                                        )}
                                    </button>
                                    <AnimatePresence>
                                        {isOpen && (
                                            <motion.div
                                                initial={{ height: 0, opacity: 0 }}
                                                animate={{ height: 'auto', opacity: 1 }}
                                                exit={{ height: 0, opacity: 0 }}
                                                transition={{ duration: 0.2 }}
                                                className="overflow-hidden"
                                            >
                                                <div className="px-5 sm:px-6 pb-4 pt-1 text-xs sm:text-sm text-slate-650 dark:text-zinc-400 leading-relaxed border-t border-slate-100 dark:border-white/5">
                                                    {faq.a}
                                                </div>
                                            </motion.div>
                                        )}
                                    </AnimatePresence>
                                </div>
                            );
                        })}
                    </div>
                </div>
            </main>

            {/* Checkout Modal */}
            <CheckoutModal
                isOpen={!!selectedPlanForCheckout}
                onClose={() => setSelectedPlanForCheckout(null)}
                selectedPlan={selectedPlanForCheckout}
                billingCycle={billingCycle}
            />

            <Footer />
        </div>
    );
};

export default PricingPage;
