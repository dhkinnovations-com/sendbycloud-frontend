import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import PrerenderAwareHelmet from '../../../shared/components/PrerenderAwareHelmet';
import { Link } from 'react-router-dom';
import { 
  ChevronDown, Lock, Eye, CheckCircle2, Shield, Clock, FileKey, UserCheck, Activity, Send, Download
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
          if (!isOpen && window.plausible) window.plausible('password_page_faq_open'); 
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

const PasswordProtectedFileSharing = () => {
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
      <PrerenderAwareHelmet canonical="https://www.sendbycloud.com/password-protected-file-sharing">
        <title>Password Protected File Sharing | SendByCloud</title>
        <meta name="description" content="Share files using password-protected delivery links with browser previews, expiry controls, one-time downloads and activity tracking." />
        <link rel="canonical" href="https://www.sendbycloud.com/password-protected-file-sharing" />
        <meta name="robots" content="index, follow" />
        <meta property="og:title" content="Password Protected File Sharing | SendByCloud" />
        <meta property="og:description" content="Share files using password-protected delivery links with browser previews, expiry controls, one-time downloads and activity tracking." />
        <meta property="og:url" content="https://www.sendbycloud.com/password-protected-file-sharing" />
        <meta name="twitter:title" content="Password Protected File Sharing | SendByCloud" />
        <meta name="twitter:description" content="Share files using password-protected delivery links with browser previews, expiry controls, one-time downloads and activity tracking." />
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
                "name": "Password Protected File Sharing",
                "item": "https://www.sendbycloud.com/password-protected-file-sharing"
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
                "name": "Can I add a password to any file delivery?",
                "acceptedAnswer": {
                  "@type": "Answer",
                  "text": "Yes, you can apply a custom password to your delivery links to ensure only authorized recipients can view or download the files."
                }
              },
              {
                "@type": "Question",
                "name": "How does the recipient enter the password?",
                "acceptedAnswer": {
                  "@type": "Answer",
                  "text": "When a recipient opens the protected delivery link, they are prompted to enter the password before any file names, previews, or download options are revealed."
                }
              },
              {
                "@type": "Question",
                "name": "Can I combine password protection with other controls?",
                "acceptedAnswer": {
                  "@type": "Answer",
                  "text": "Yes, password protection can be used alongside expiry dates, one-time download restrictions, and view-only permissions."
                }
              },
              {
                "@type": "Question",
                "name": "Do recipients need an account to unlock the delivery?",
                "acceptedAnswer": {
                  "@type": "Answer",
                  "text": "No, recipients only need the correct password provided by the sender. They do not need to register for a SendByCloud account to access the files."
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
              Secure Delivery Links
            </motion.span>
            <motion.h1 variants={itemVariants} className="text-[clamp(42px,7vw,72px)] font-bold tracking-tight leading-[1.05] text-slate-900 dark:text-white mb-6">
              Password Protected <em className="italic text-[#2e3d8e] font-semibold pr-2">File Sharing</em>
            </motion.h1>
            <motion.p variants={itemVariants} className="text-base md:text-[19px] text-slate-600 dark:text-[#8b92b3] max-w-[620px] mx-auto leading-[1.65] mb-10">
              Keep your sensitive files safe. Add custom passwords to your delivery links so only authorized recipients can view and download your work. Guest free transfer: up to 7GB with 3-day expiry. Registered free transfer: up to 30GB with 7-day expiry.
            </motion.p>
            <motion.div variants={itemVariants} className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <a href="/" onClick={() => window.plausible && window.plausible('password_page_primary_cta')} className="group relative overflow-hidden inline-flex items-center gap-2 px-8 py-4 bg-[var(--sbc-primary-600)] hover:bg-[var(--sbc-primary-700)] dark:bg-[var(--sbc-primary-600)] dark:hover:bg-[var(--sbc-primary-700)] text-white text-[16px] font-semibold rounded-xl transition-all hover:-translate-y-0.5">
                <span className="relative z-10 flex items-center gap-2">Create a Protected Delivery</span>
              </a>
            </motion.div>
            <motion.div variants={itemVariants} className="mt-8 text-sm text-slate-500 dark:text-[#8b92b3] flex flex-wrap justify-center gap-4">
              <span className="flex items-center gap-1.5"><CheckCircle2 className="w-4 h-4 text-[#2e3d8e] dark:text-blue-400" /> End-to-end access control</span>
              <span className="flex items-center gap-1.5"><CheckCircle2 className="w-4 h-4 text-[#2e3d8e] dark:text-blue-400" /> Hidden file contents</span>
              <span className="flex items-center gap-1.5"><CheckCircle2 className="w-4 h-4 text-[#2e3d8e] dark:text-blue-400" /> Activity tracking</span>
            </motion.div>
          </motion.div>
        </section>

        {/* 2. Intro */}
        <section className="py-20 md:py-28 px-5 bg-white dark:bg-zinc-900/50">
          <motion.div initial="hidden" whileInView="visible" viewport={{ once: true, margin: "-100px" }} variants={containerVariants} className="max-w-[1000px] mx-auto text-center">
            <motion.div variants={itemVariants} className="mb-12">
              <h2 className="text-[clamp(26px,3.5vw,40px)] font-bold tracking-tight leading-[1.1] mb-4">Protect Your Sensitive Deliveries</h2>
              <p className="text-[17px] text-slate-600 dark:text-[#8b92b3] max-w-[750px] mx-auto">
                When sharing confidential client documents, unreleased creative work, or personal data, a public link isn't enough. Password protection ensures your files remain hidden from unauthorized viewers, giving you confidence when delivering important assets online.
              </p>
            </motion.div>
          </motion.div>
        </section>

        {/* 3. Features */}
        <section className="py-20 md:py-28 px-5">
          <motion.div initial="hidden" whileInView="visible" viewport={{ once: true, margin: "-100px" }} variants={containerVariants} className="max-w-[1000px] mx-auto">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-16 items-center mb-24">
              <motion.div variants={itemVariants}>
                <h3 className="text-3xl font-bold mb-4">How Recipients Unlock the Delivery</h3>
                <p className="text-[16px] text-slate-600 dark:text-[#8b92b3] leading-[1.8] mb-6">
                  When a recipient clicks your delivery link, they won't see file names, previews, or download options. Instead, they are presented with a secure prompt to enter the password. Only after successful authentication is the delivery content revealed.
                </p>
              </motion.div>
              <motion.div variants={itemVariants} className="rounded-2xl h-[300px] flex items-center justify-center overflow-hidden relative">
                <ResponsiveThemedImage variant="936" lightBase={WEBP_936.recipientExperience.light} darkBase={WEBP_936.recipientExperience.dark} alt="Recipient entering password to unlock secure file delivery" lazy className="w-full h-full" />
              </motion.div>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-16 items-center mb-24">
              <motion.div variants={itemVariants} className="order-2 md:order-1 rounded-2xl h-[300px] flex items-center justify-center overflow-hidden relative">
                <ResponsiveThemedImage variant="936" lightBase={WEBP_936.videoPreview.light} darkBase={WEBP_936.videoPreview.dark} alt="Secure file preview after successful password authentication" lazy className="w-full h-full" />
              </motion.div>
              <motion.div variants={itemVariants} className="order-1 md:order-2">
                <h3 className="text-3xl font-bold mb-4">Full Preview After Access</h3>
                <p className="text-[16px] text-slate-600 dark:text-[#8b92b3] leading-[1.8]">
                  Once authorized, recipients experience the full professional delivery interface. They can preview supported images, documents, and media directly in their browser before deciding to download the files.
                </p>
              </motion.div>
            </div>
          </motion.div>
        </section>

        {/* 4. Controls Grid */}
        <section className="py-20 md:py-28 px-5 bg-white dark:bg-zinc-900/50">
          <motion.div initial="hidden" whileInView="visible" viewport={{ once: true, margin: "-100px" }} variants={containerVariants} className="max-w-[1000px] mx-auto">
            <div className="text-center mb-16">
              <h2 className="text-[clamp(26px,3.5vw,40px)] font-bold tracking-tight leading-[1.1]">Combine Controls for Maximum Security</h2>
              <p className="text-[17px] text-slate-600 dark:text-[#8b92b3] max-w-[700px] mx-auto mt-4">Passwords are just the beginning. Layer additional security measures for complete control.</p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {[
                { icon: <Clock className="w-6 h-6" />, title: "Link Expiry", desc: "Set the link to expire automatically after a set period, ensuring files aren't available indefinitely." },
                { icon: <Download className="w-6 h-6" />, title: "One-Time Download", desc: "Restrict access so the files can only be downloaded once, preventing unauthorized sharing." },
                { icon: <Activity className="w-6 h-6" />, title: "Activity Tracking", desc: "Monitor exactly when your protected link was accessed and downloaded by the recipient." }
              ].map((feature, idx) => (
                <motion.div key={idx} variants={itemVariants} className="bg-slate-50 dark:bg-zinc-950 p-6 rounded-[20px] border border-slate-200 dark:border-white/10 text-center">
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

        {/* 5. Best Practices */}
        <section className="py-20 md:py-28 px-5">
          <motion.div initial="hidden" whileInView="visible" viewport={{ once: true, margin: "-100px" }} variants={containerVariants} className="max-w-[1000px] mx-auto">
            <div className="bg-slate-100 dark:bg-zinc-900 rounded-2xl p-8 md:p-12 border border-slate-200 dark:border-white/10">
              <div className="flex items-center gap-4 mb-6">
                <Shield className="w-8 h-8 text-[#2e3d8e] dark:text-blue-400" />
                <h3 className="text-2xl font-bold">Password Sharing Best Practices</h3>
              </div>
              <ul className="space-y-4 text-slate-600 dark:text-[#8b92b3]">
                <li className="flex gap-3"><CheckCircle2 className="w-5 h-5 text-green-500 flex-shrink-0 mt-0.5" /> <strong>Use a separate channel:</strong> Never send the password in the same message as the delivery link. If you email the link, text the password.</li>
                <li className="flex gap-3"><CheckCircle2 className="w-5 h-5 text-green-500 flex-shrink-0 mt-0.5" /> <strong>Create strong passwords:</strong> Avoid easily guessable passwords like "1234" or the client's name.</li>
                <li className="flex gap-3"><CheckCircle2 className="w-5 h-5 text-green-500 flex-shrink-0 mt-0.5" /> <strong>Use expiry dates:</strong> A leaked password is less damaging if the link has already expired.</li>
              </ul>
            </div>
          </motion.div>
        </section>

        {/* 6. FAQ */}
        <section className="py-20 md:py-28 px-5 bg-slate-100/50 dark:bg-zinc-900/30">
          <motion.div initial="hidden" whileInView="visible" viewport={{ once: true, margin: "-100px" }} variants={containerVariants} className="max-w-[800px] mx-auto">
            <motion.div variants={itemVariants} className="text-center mb-16">
              <h2 className="text-[clamp(26px,3.5vw,40px)] font-bold tracking-tight leading-[1.1]">Password Protection FAQs</h2>
            </motion.div>
            <motion.div variants={itemVariants} className="border-t border-slate-200 dark:border-white/10">
              <FAQItem 
                question="Can I add a password to any file delivery?" 
                answer="Yes, you can apply a custom password to your delivery links to ensure only authorized recipients can view or download the files." 
              />
              <FAQItem 
                question="How does the recipient enter the password?" 
                answer="When a recipient opens the protected delivery link, they are prompted to enter the password before any file names, previews, or download options are revealed." 
              />
              <FAQItem 
                question="Can I combine password protection with other controls?" 
                answer="Yes, password protection can be used alongside expiry dates, one-time download restrictions, and view-only permissions." 
              />
              <FAQItem 
                question="Do recipients need an account to unlock the delivery?" 
                answer="No, recipients only need the correct password provided by the sender. They do not need to register for a SendByCloud account to access the files." 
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
              Share your files securely with password protection, expiry limits, and real-time activity tracking.
            </motion.p>
            <motion.div variants={itemVariants} className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <a href="/" onClick={() => window.plausible && window.plausible('password_page_footer_cta')} className="group relative overflow-hidden inline-flex items-center gap-2 px-8 py-4 bg-[var(--sbc-primary-600)] hover:bg-[var(--sbc-primary-700)] dark:bg-[var(--sbc-primary-600)] dark:hover:bg-[var(--sbc-primary-700)] text-white text-[16px] font-semibold rounded-xl transition-all">
                <span className="relative z-10">Create a Protected Delivery</span>
              </a>
            </motion.div>
          </motion.div>
        </section>
      </main>

      <Footer />
    </div>
  );
};

export default PasswordProtectedFileSharing;
