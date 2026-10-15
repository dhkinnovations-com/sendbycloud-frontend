import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import PrerenderAwareHelmet from '../../../shared/components/PrerenderAwareHelmet';
import { Link } from 'react-router-dom';
import { 
  ChevronDown, CheckCircle2, Clock, Download, Activity, AlertCircle, Calendar, Link as LinkIcon
} from 'lucide-react';
import Footer from '../../../shared/components/Footer';

import ResponsiveThemedImage from '../../../shared/components/ResponsiveThemedImage';
import { WEBP_936, WEBP_1536 } from '../../../shared/utils/websiteWebpAssets';

const FAQItem = ({ question, answer }) => {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <div className="border-b border-slate-200 dark:border-white/10">
      <button
        onClick={() => { 
          setIsOpen(!isOpen); 
          if (!isOpen && window.plausible) window.plausible('expiry_page_faq_open'); 
        }}
        className="w-full py-6 flex items-center justify-between text-left focus:outline-none"
        aria-expanded={isOpen}
      >
        <span className="text-lg font-semibold text-slate-900 dark:text-white pr-4">{question}</span>
        <ChevronDown
          className={`w-5 h-5 text-slate-500 dark:text-[#8b92b3] transition-transform duration-300 flex-shrink-0 ${
            isOpen ? 'rotate-180' : ''
          }`}
        />
      </button>
      <motion.div
        initial={false}
        animate={{ height: isOpen ? 'auto' : 0, opacity: isOpen ? 1 : 0 }}
        transition={{ duration: 0.3, ease: 'easeInOut' }}
        className="overflow-hidden"
      >
        <div className="pb-6 text-slate-600 dark:text-[#8b92b3] leading-relaxed">
          {answer}
        </div>
      </motion.div>
    </div>
  );
};

const ExpireAndOneTimeDownload = () => {
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: { opacity: 1, transition: { staggerChildren: 0.1 } }
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.6, ease: [0.16, 1, 0.3, 1] } }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-zinc-950 text-slate-900 dark:text-white font-sans selection:bg-[var(--sbc-primary-600)]/30 overflow-x-hidden pt-24">
      <PrerenderAwareHelmet canonical="https://www.sendbycloud.com/expire-and-one-time-download">
        <title>Expiring Links & One-Time Downloads | SendByCloud</title>
        <meta name="description" content="Share files using expiring delivery links and one-time download controls, with browser previews and recipient activity tracking." />
        <link rel="canonical" href="https://www.sendbycloud.com/expire-and-one-time-download" />
        <meta name="robots" content="index, follow" />
        <meta property="og:title" content="Expiring Links & One-Time Downloads | SendByCloud" />
        <meta property="og:description" content="Share files using expiring delivery links and one-time download controls, with browser previews and recipient activity tracking." />
        <meta property="og:url" content="https://www.sendbycloud.com/expire-and-one-time-download" />
        <meta name="twitter:title" content="Expiring Links & One-Time Downloads | SendByCloud" />
        <meta name="twitter:description" content="Share files using expiring delivery links and one-time download controls, with browser previews and recipient activity tracking." />
        <meta property="og:image" content="https://www.sendbycloud.com/assets/social/sendbycloud-blog-social-1200x630-light.png" />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta property="og:image:type" content="image/png" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:image" content="https://www.sendbycloud.com/assets/social/sendbycloud-blog-social-1200x630-light.png" />
        <script type="application/ld+json">
          {JSON.stringify({
            "@context": "https://schema.org",
            "@type": "BreadcrumbList",
            "itemListElement": [
              {
                "@type": "ListItem",
                "position": 1,
                "name": "Home",
                "item": "https://www.sendbycloud.com/"
              },
              {
                "@type": "ListItem",
                "position": 2,
                "name": "Expire and One-Time Download",
                "item": "https://www.sendbycloud.com/expire-and-one-time-download"
              }
            ]
          })}
        </script>
        <script type="application/ld+json">
          {JSON.stringify({
            "@context": "https://schema.org",
            "@type": "FAQPage",
            "mainEntity": [
              {
                "@type": "Question",
                "name": "What is an expiring delivery link?",
                "acceptedAnswer": {
                  "@type": "Answer",
                  "text": "An expiring delivery link is a transfer that automatically becomes unavailable after a specific time period, such as 3 or 7 days, ensuring files aren't left accessible online indefinitely."
                }
              },
              {
                "@type": "Question",
                "name": "How does a one-time download work?",
                "acceptedAnswer": {
                  "@type": "Answer",
                  "text": "When one-time download is enabled, the delivery link will immediately expire as soon as the files have been downloaded once by the recipient."
                }
              },
              {
                "@type": "Question",
                "name": "Can I use expiry and one-time download together?",
                "acceptedAnswer": {
                  "@type": "Answer",
                  "text": "Yes, you can configure a link to expire after a certain number of days, but also enforce a one-time download constraint so it expires even sooner if the file is downloaded."
                }
              },
              {
                "@type": "Question",
                "name": "What happens when a link expires?",
                "acceptedAnswer": {
                  "@type": "Answer",
                  "text": "Once a link expires or the one-time download limit is reached, recipients trying to access the link will see a message indicating the transfer is no longer available, and the files are securely deleted."
                }
              }
            ]
          })}
        </script>
      </PrerenderAwareHelmet>

      {/* Ambient Glow */}
      <div className="fixed top-[-20%] left-1/2 w-[900px] h-[900px] -translate-x-1/2 bg-[radial-gradient(circle,rgba(46,61,142,0.05)_0%,transparent_70%)] dark:bg-[radial-gradient(circle,rgba(255,255,255,0.03)_0%,transparent_70%)] pointer-events-none z-0 mix-blend-multiply dark:mix-blend-screen animate-pulse duration-[8000ms]" />

      <main className="relative z-10">
        {/* 1. Hero Section */}
        <section className="pt-24 pb-20 md:pt-32 md:pb-28 px-5">
          <motion.div initial="hidden" animate="visible" variants={containerVariants} className="max-w-[1000px] mx-auto text-center">
            <motion.span variants={itemVariants} className="block text-xs font-semibold tracking-[0.12em] uppercase text-slate-500 dark:text-white/60 mb-6">
              Time-Sensitive Deliveries
            </motion.span>
            <motion.h1 variants={itemVariants} className="text-[clamp(42px,7vw,72px)] font-bold tracking-tight leading-[1.05] text-slate-900 dark:text-white mb-6">
              Expiring Links & <em className="italic text-[#2e3d8e] font-semibold pr-2">One-Time Downloads</em>
            </motion.h1>
            <motion.p variants={itemVariants} className="text-base md:text-[19px] text-slate-600 dark:text-[#8b92b3] max-w-[620px] mx-auto leading-[1.65] mb-10">
              Control exactly how long your files are available. Set automatic expiry dates or limit access to a single download to ensure your files don't stay online forever. Guest free transfer: up to 7GB with 3-day expiry. Registered free transfer: up to 30GB with 7-day expiry.
            </motion.p>
            <motion.div variants={itemVariants} className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <a href="/" onClick={() => window.plausible && window.plausible('expiry_page_primary_cta')} className="group relative overflow-hidden inline-flex items-center gap-2 px-8 py-4 bg-[var(--sbc-primary-600)] hover:bg-[var(--sbc-primary-700)] dark:bg-[var(--sbc-primary-600)] dark:hover:bg-[var(--sbc-primary-700)] text-white text-[16px] font-semibold rounded-xl transition-all hover:-translate-y-0.5">
                <span className="relative z-10 flex items-center gap-2">Create a Controlled Delivery</span>
              </a>
            </motion.div>
            <motion.div variants={itemVariants} className="mt-8 text-sm text-slate-500 dark:text-[#8b92b3] flex flex-wrap justify-center gap-4">
              <span className="flex items-center gap-1.5"><CheckCircle2 className="w-4 h-4 text-[#2e3d8e] dark:text-blue-400" /> Automatic link expiration</span>
              <span className="flex items-center gap-1.5"><CheckCircle2 className="w-4 h-4 text-[#2e3d8e] dark:text-blue-400" /> Single-use downloads</span>
              <span className="flex items-center gap-1.5"><CheckCircle2 className="w-4 h-4 text-[#2e3d8e] dark:text-blue-400" /> Activity tracking</span>
            </motion.div>
          </motion.div>
        </section>

        {/* 2. Intro */}
        <section className="py-20 md:py-28 px-5 bg-white dark:bg-zinc-900/50">
          <motion.div initial="hidden" whileInView="visible" viewport={{ once: true, margin: "-100px" }} variants={containerVariants} className="max-w-[1000px] mx-auto text-center">
            <motion.div variants={itemVariants} className="mb-12">
              <h2 className="text-[clamp(26px,3.5vw,40px)] font-bold tracking-tight leading-[1.1] mb-4">Don't Leave Files Online Indefinitely</h2>
              <p className="text-[17px] text-slate-600 dark:text-[#8b92b3] max-w-[750px] mx-auto">
                Once a client has downloaded your work, there is often no need for the file to remain accessible on the internet. Expiring links and one-time downloads give you peace of mind by automatically restricting access when the transfer's purpose is complete.
              </p>
            </motion.div>
          </motion.div>
        </section>

        {/* 3. Features Breakdown */}
        <section className="py-20 md:py-28 px-5">
          <motion.div initial="hidden" whileInView="visible" viewport={{ once: true, margin: "-100px" }} variants={containerVariants} className="max-w-[1000px] mx-auto">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-16 items-center mb-24">
              <motion.div variants={itemVariants}>
                <h3 className="text-3xl font-bold mb-4 flex items-center gap-3"><Clock className="w-8 h-8 text-[#2e3d8e] dark:text-blue-400" /> Expiring Links</h3>
                <p className="text-[16px] text-slate-600 dark:text-[#8b92b3] leading-[1.8] mb-6">
                  Set a clear deadline for file access. Link expiry creates urgency for your recipients to review and download the assets, while ensuring your data is automatically cleaned up and removed from active access after the time limit (up to 7 days for registered users) passes.
                </p>
              </motion.div>
              <motion.div variants={itemVariants} className="rounded-2xl h-[300px] flex items-center justify-center overflow-hidden relative border border-slate-200 dark:border-white/10 bg-white dark:bg-zinc-900">
                <ResponsiveThemedImage variant="936" lightBase={WEBP_936.videoPreview.light} darkBase={WEBP_936.videoPreview.dark} alt="Setting expiry controls on a SendByCloud delivery" lazy className="w-full h-full" />
              </motion.div>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-16 items-center mb-24">
              <motion.div variants={itemVariants} className="order-2 md:order-1 rounded-2xl h-[300px] flex items-center justify-center overflow-hidden relative border border-slate-200 dark:border-white/10 bg-white dark:bg-zinc-900">
                <ResponsiveThemedImage variant="936" lightBase={WEBP_936.recipientExperience.light} darkBase={WEBP_936.recipientExperience.dark} alt="Recipient downloading files before link expiration" lazy className="w-full h-full" />
              </motion.div>
              <motion.div variants={itemVariants} className="order-1 md:order-2">
                <h3 className="text-3xl font-bold mb-4 flex items-center gap-3"><Download className="w-8 h-8 text-[#2e3d8e] dark:text-blue-400" /> One-Time Downloads</h3>
                <p className="text-[16px] text-slate-600 dark:text-[#8b92b3] leading-[1.8]">
                  For highly sensitive files or exclusive assets, limit the link to a single successful download. Once the recipient downloads the files, the link instantly self-destructs and becomes invalid for any subsequent attempts, effectively preventing unauthorized link forwarding.
                </p>
              </motion.div>
            </div>
          </motion.div>
        </section>

        {/* 4. Use Cases */}
        <section className="py-20 md:py-28 px-5 bg-slate-100/50 dark:bg-zinc-900/30">
          <motion.div initial="hidden" whileInView="visible" viewport={{ once: true, margin: "-100px" }} variants={containerVariants} className="max-w-[1000px] mx-auto">
            <div className="text-center mb-16">
              <h2 className="text-[clamp(26px,3.5vw,40px)] font-bold tracking-tight leading-[1.1]">When to Use These Controls</h2>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {[
                { icon: <Calendar className="w-6 h-6" />, title: "Time-Limited Promotions", desc: "Share early-access tracks, press kits, or exclusive campaign assets that should only be available for a few days." },
                { icon: <AlertCircle className="w-6 h-6" />, title: "Confidential Documents", desc: "Send contracts, legal documents, or financial records using a one-time download to prevent link sharing." },
                { icon: <Activity className="w-6 h-6" />, title: "Creating Urgency", desc: "Use expiring links to encourage clients to review and approve creative work promptly." }
              ].map((feature, idx) => (
                <motion.div key={idx} variants={itemVariants} className="bg-white dark:bg-zinc-900 p-6 rounded-[20px] border border-slate-200 dark:border-white/10 text-center">
                  <div className="w-12 h-12 rounded-full bg-[var(--sbc-primary-600)]/10 text-[#2e3d8e] dark:bg-blue-400/10 dark:text-blue-400 flex items-center justify-center mx-auto mb-4">
                    {feature.icon}
                  </div>
                  <h3 className="text-xl font-bold mb-2">{feature.title}</h3>
                  <p className="text-sm text-slate-600 dark:text-[#8b92b3]">{feature.desc}</p>
                </motion.div>
              ))}
            </div>
          </motion.div>
        </section>

        {/* 5. Recipient Experience & Tracking */}
        <section className="py-20 md:py-28 px-5">
          <motion.div initial="hidden" whileInView="visible" viewport={{ once: true, margin: "-100px" }} variants={containerVariants} className="max-w-[1000px] mx-auto">
            <div className="bg-white dark:bg-zinc-900 rounded-2xl p-8 md:p-12 border border-slate-200 dark:border-white/10 text-center">
              <h3 className="text-2xl font-bold mb-4">Clear Recipient Experience & Activity Tracking</h3>
              <p className="text-[16px] text-slate-600 dark:text-[#8b92b3] max-w-[700px] mx-auto mb-8">
                Recipients see exactly when a link is scheduled to expire or if it's limited to a single download, so there are no surprises. Meanwhile, you can track exactly when they viewed and downloaded the files before the link expired.
              </p>
              <div className="flex flex-wrap justify-center gap-4 text-sm font-semibold">
                <span className="px-4 py-2 bg-slate-100 dark:bg-zinc-800 rounded-lg">Browser Previews Included</span>
                <span className="px-4 py-2 bg-slate-100 dark:bg-zinc-800 rounded-lg">Real-Time Access Logs</span>
                <span className="px-4 py-2 bg-slate-100 dark:bg-zinc-800 rounded-lg">Combine with Passwords</span>
              </div>
            </div>
          </motion.div>
        </section>

        {/* 6. FAQ */}
        <section className="py-20 md:py-28 px-5 bg-slate-100/50 dark:bg-zinc-900/30">
          <motion.div initial="hidden" whileInView="visible" viewport={{ once: true, margin: "-100px" }} variants={containerVariants} className="max-w-[800px] mx-auto">
            <motion.div variants={itemVariants} className="text-center mb-16">
              <h2 className="text-[clamp(26px,3.5vw,40px)] font-bold tracking-tight leading-[1.1]">Expiry & Download FAQs</h2>
            </motion.div>
            <motion.div variants={itemVariants} className="border-t border-slate-200 dark:border-white/10">
              <FAQItem 
                question="What is an expiring delivery link?" 
                answer="An expiring delivery link is a transfer that automatically becomes unavailable after a specific time period, such as 3 or 7 days, ensuring files aren't left accessible online indefinitely." 
              />
              <FAQItem 
                question="How does a one-time download work?" 
                answer="When one-time download is enabled, the delivery link will immediately expire as soon as the files have been downloaded once by the recipient." 
              />
              <FAQItem 
                question="Can I use expiry and one-time download together?" 
                answer="Yes, you can configure a link to expire after a certain number of days, but also enforce a one-time download constraint so it expires even sooner if the file is downloaded." 
              />
              <FAQItem 
                question="What happens when a link expires?" 
                answer="Once a link expires or the one-time download limit is reached, recipients trying to access the link will see a message indicating the transfer is no longer available, and the files are securely deleted." 
              />
            </motion.div>
          </motion.div>
        </section>

        {/* 7. Final CTA */}
        <section className="py-24 md:py-32 px-5 text-center">
          <motion.div initial="hidden" whileInView="visible" viewport={{ once: true, margin: "-100px" }} variants={containerVariants} className="max-w-[800px] mx-auto">
            <motion.h2 variants={itemVariants} className="text-[clamp(32px,5vw,48px)] font-bold tracking-tight leading-[1.05] mb-6">
              Create a Controlled Delivery
            </motion.h2>
            <motion.p variants={itemVariants} className="text-[17px] text-slate-600 dark:text-[#8b92b3] leading-[1.8] mb-10 max-w-[600px] mx-auto">
              Ensure your files don't stay online forever. Set expiry limits or restrict downloads to a single use.
            </motion.p>
            <motion.div variants={itemVariants} className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <a href="/" onClick={() => window.plausible && window.plausible('expiry_page_footer_cta')} className="group relative overflow-hidden inline-flex items-center gap-2 px-8 py-4 bg-[var(--sbc-primary-600)] hover:bg-[var(--sbc-primary-700)] dark:bg-[var(--sbc-primary-600)] dark:hover:bg-[var(--sbc-primary-700)] text-white text-[16px] font-semibold rounded-xl transition-all">
                <span className="relative z-10">Create a Controlled Delivery</span>
              </a>
            </motion.div>
          </motion.div>
        </section>
      </main>

      <Footer />
    </div>
  );
};

export default ExpireAndOneTimeDownload;
