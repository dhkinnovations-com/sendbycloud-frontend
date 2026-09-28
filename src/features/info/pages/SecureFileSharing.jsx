import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Helmet } from 'react-helmet-async';
import { Link } from 'react-router-dom';
import { 
  ChevronDown, UploadCloud, Eye, Settings, Send, 
  Lock, Clock, Download, Trash2, 
  Briefcase, Timer, FileText, Image as ImageIcon,
  CheckCircle2
} from 'lucide-react';
import Footer from '../../../shared/components/Footer';

// Use placeholders/existing assets as assumed
import imgProfLight from '../../../assets/seo/secure-file-sharing-light.webp';
import imgProfDark from '../../../assets/seo/secure-file-sharing-dark.webp';
import imgVideoLight from '../../../assets/send-large-files-video-preview.webp';
import imgVideoDark from '../../../assets/send-large-files-video-preview-dark.webp';
import imgRecipLight from '../../../assets/send-large-files-recipient-experience.webp';
import imgRecipDark from '../../../assets/send-large-files-recipient-experience-dark.webp';

const FAQItem = ({ question, answer }) => {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <div className="border-b border-slate-200 dark:border-white/10">
      <button
        onClick={() => { 
          setIsOpen(!isOpen); 
          if (!isOpen && window.plausible) window.plausible('secure_page_faq_open'); 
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
        transition={{ duration: 0.3 }}
        className="overflow-hidden"
      >
        <div className="pb-6 text-slate-600 dark:text-[#8b92b3] leading-relaxed">
          {answer}
        </div>
      </motion.div>
    </div>
  );
};

const SecureFileSharing = () => {
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: { opacity: 1, transition: { staggerChildren: 0.1 } }
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.6, ease: [0.25, 0.46, 0.45, 0.94] } }
  };

  const scrollToSection = (id) => {
    const element = document.getElementById(id);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const breadcrumbJsonLd = {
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
        "name": "Secure File Sharing",
        "item": "https://www.sendbycloud.com/secure-file-sharing"
      }
    ]
  };

  const faqJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    "mainEntity": [
      {
        "@type": "Question",
        "name": "What is secure file sharing?",
        "acceptedAnswer": {
          "@type": "Answer",
          "text": "Secure file sharing uses appropriate access and availability controls when files are delivered online. With SendByCloud, available controls include password protection, link expiry, one-time download and automatic removal options."
        }
      },
      {
        "@type": "Question",
        "name": "Can I password-protect a SendByCloud delivery?",
        "acceptedAnswer": {
          "@type": "Answer",
          "text": "Yes. Selected delivery links can be protected with a password. For better handling, share the password separately from the delivery link."
        }
      },
      {
        "@type": "Question",
        "name": "Can a shared link expire?",
        "acceptedAnswer": {
          "@type": "Answer",
          "text": "Yes. SendByCloud supports link expiry according to the applicable plan and transfer rules, so the delivery does not need to remain active indefinitely."
        }
      },
      {
        "@type": "Question",
        "name": "What is a one-time download?",
        "acceptedAnswer": {
          "@type": "Answer",
          "text": "A one-time download limits the delivery to one successful download. After the permitted download event is completed, the link should no longer provide another download under that setting."
        }
      },
      {
        "@type": "Question",
        "name": "Can SendByCloud remove a file after download?",
        "acceptedAnswer": {
          "@type": "Answer",
          "text": "When automatic removal after download is enabled, the hosted file can be removed from SendByCloud after the permitted download is completed. This does not delete a copy already saved on the recipient's device."
        }
      },
      {
        "@type": "Question",
        "name": "Can recipients preview files before downloading?",
        "acceptedAnswer": {
          "@type": "Answer",
          "text": "Recipients can preview supported PDFs, images, videos, audio and compatible documents through the delivery page where browser preview is available."
        }
      },
      {
        "@type": "Question",
        "name": "Can I see whether a file was viewed or downloaded?",
        "acceptedAnswer": {
          "@type": "Answer",
          "text": "SendByCloud provides delivery-level activity for genuine recipient views and downloads, together with relevant transfer and expiry status."
        }
      },
      {
        "@type": "Question",
        "name": "Does SendByCloud completely prevent recipients from saving or copying a file?",
        "acceptedAnswer": {
          "@type": "Answer",
          "text": "Access controls can limit how a hosted delivery is opened or downloaded, but a recipient who legitimately receives a file may retain the downloaded copy. Choose the appropriate password, expiry and download settings for each delivery."
        }
      }
    ]
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-zinc-950 text-slate-900 dark:text-white font-sans selection:bg-[#2e3d8e]/30 overflow-x-hidden pt-24">
      <Helmet>
        <title>Secure File Sharing with Access Controls | SendByCloud</title>
        <meta name="description" content="Share files with password protection, link expiry, one-time downloads and automatic removal options. Keep delivery activity visible with SendByCloud." />
        <link rel="canonical" href="https://www.sendbycloud.com/secure-file-sharing" />
        <meta name="robots" content="index, follow" />
        <meta property="og:type" content="website" />
        <meta property="og:title" content="Secure File Sharing with Access Controls | SendByCloud" />
        <meta property="og:description" content="Share files with password protection, link expiry, one-time downloads and automatic removal options. Keep delivery activity visible with SendByCloud." />
        <meta property="og:url" content="https://www.sendbycloud.com/secure-file-sharing" />
        <meta property="og:image" content="https://www.sendbycloud.com/og-image.jpg" />
        <meta property="og:image:secure_url" content="https://www.sendbycloud.com/og-image.jpg" />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content="Secure File Sharing with Access Controls | SendByCloud" />
        <meta name="twitter:description" content="Share files with password protection, link expiry, one-time downloads and automatic removal options. Keep delivery activity visible with SendByCloud." />
        <meta name="twitter:image" content="https://www.sendbycloud.com/og-image.jpg" />
        <script type="application/ld+json">{JSON.stringify(breadcrumbJsonLd)}</script>
        <script type="application/ld+json">{JSON.stringify(faqJsonLd)}</script>
      </Helmet>

      {/* Ambient Glow */}
      <div className="fixed top-[-20%] left-1/2 w-[900px] h-[900px] -translate-x-1/2 bg-[radial-gradient(circle,rgba(46,61,142,0.05)_0%,transparent_70%)] dark:bg-[radial-gradient(circle,rgba(255,255,255,0.03)_0%,transparent_70%)] pointer-events-none z-0 mix-blend-multiply dark:mix-blend-screen animate-pulse duration-[8000ms]" />

      <main className="relative z-10">
        {/* Section 1 - Hero */}
        <section className="pt-24 pb-20 md:pt-32 md:pb-28 px-5">
          <motion.div initial="hidden" animate="visible" variants={containerVariants} className="max-w-[1000px] mx-auto text-center">
            <motion.span variants={itemVariants} className="block text-sm font-semibold tracking-wider uppercase text-slate-500 dark:text-[#8b92b3] mb-4">
              Secure File Sharing
            </motion.span>
            <motion.h1 variants={itemVariants} className="text-[clamp(42px,7vw,72px)] font-bold tracking-tight leading-[1.05] text-slate-900 dark:text-white mb-6">
              Control Who Can Access Your Shared Files — and for How Long
            </motion.h1>
            <motion.p variants={itemVariants} className="text-base md:text-[19px] text-slate-600 dark:text-[#8b92b3] max-w-[700px] mx-auto leading-[1.65] mb-10">
              Share important files through a professional delivery link with password protection, expiry settings, one-time download controls and visible delivery activity.
            </motion.p>
            
            <motion.div variants={itemVariants} className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-16">
              <Link onClick={() => { window.plausible && window.plausible('secure_page_primary_cta'); }} to="/" className="group relative overflow-hidden inline-flex items-center gap-2 px-8 py-4 bg-[#2e3d8e] hover:bg-[#1f295e] dark:bg-blue-600 dark:hover:bg-blue-700 text-white text-[16px] font-semibold rounded-xl transition-all hover:-translate-y-0.5">
                <span className="relative z-10 flex items-center gap-2">Start a Secure Transfer</span>
              </Link>
              <button onClick={() => { scrollToSection('how-it-works'); window.plausible && window.plausible('secure_page_secondary_cta'); }} className="inline-flex items-center px-8 py-4 border border-slate-300 dark:border-white/10 hover:border-blue-600 dark:hover:border-[#4f6ef7] text-slate-700 dark:text-[#8b92b3] hover:text-[#2e3d8e] dark:hover:text-white text-[16px] font-semibold rounded-xl transition-all bg-transparent">
                See How It Works
              </button>
            </motion.div>

            <motion.div variants={itemVariants} className="flex flex-wrap justify-center gap-x-8 gap-y-4 text-sm font-medium text-slate-600 dark:text-[#8b92b3]">
              <span className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-[#2e3d8e] dark:text-blue-400" /> Password protection</span>
              <span className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-[#2e3d8e] dark:text-blue-400" /> Link expiry</span>
              <span className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-[#2e3d8e] dark:text-blue-400" /> One-time download</span>
              <span className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-[#2e3d8e] dark:text-blue-400" /> Activity visibility</span>
            </motion.div>

            {/* Visual A Placeholder */}
            <motion.div variants={itemVariants} className="mt-16 rounded-2xl flex items-center justify-center overflow-hidden relative border border-slate-200 dark:border-white/10 shadow-lg dark:shadow-none bg-white dark:bg-zinc-900">
              <img src={imgProfLight} alt="SendByCloud Secure File Sharing interface" loading="eager" width="936" height="600" className="w-full h-auto object-cover block dark:hidden" />
              <img src={imgProfDark} alt="SendByCloud Secure File Sharing interface" loading="eager" width="936" height="600" className="w-full h-auto object-cover hidden dark:block" />
            </motion.div>
          </motion.div>
        </section>

        {/* Section 2 - Practical Control */}
        <section className="py-20 md:py-28 px-5 bg-white dark:bg-zinc-900/50">
          <motion.div initial="hidden" whileInView="visible" viewport={{ once: true, margin: "-100px" }} variants={containerVariants} className="max-w-[1000px] mx-auto text-center">
            <motion.div variants={itemVariants} className="mb-16">
              <h2 className="text-[clamp(26px,3.5vw,40px)] font-bold tracking-tight leading-[1.1] mb-6">
                Share Important Files with More Control
              </h2>
              <p className="text-[17px] text-slate-600 dark:text-[#8b92b3] max-w-[800px] mx-auto leading-relaxed">
                A shareable link is convenient, but important deliveries often need more than convenience. SendByCloud gives you practical controls over access duration, download availability and delivery activity, so you can choose settings that fit each transfer.
              </p>
            </motion.div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {[
                { title: "Protect access", desc: "Add a password before sharing the delivery link." },
                { title: "Set clear availability", desc: "Use expiry settings so a delivery does not remain active indefinitely." },
                { title: "Keep activity visible", desc: "See recipient view and download activity from the delivery workflow." }
              ].map((point, idx) => (
                <motion.div key={idx} variants={itemVariants} className="p-8 border border-slate-200 dark:border-white/10 rounded-2xl bg-slate-50 dark:bg-zinc-900/50">
                  <h3 className="text-xl font-bold mb-3">{point.title}</h3>
                  <p className="text-slate-600 dark:text-[#8b92b3]">{point.desc}</p>
                </motion.div>
              ))}
            </div>
          </motion.div>
        </section>

        {/* Section 3 - Access and Download Controls */}
        <section className="py-20 md:py-28 px-5">
          <motion.div initial="hidden" whileInView="visible" viewport={{ once: true, margin: "-100px" }} variants={containerVariants} className="max-w-[1000px] mx-auto">
            <motion.div variants={itemVariants} className="text-center mb-16">
              <h2 className="text-[clamp(26px,3.5vw,40px)] font-bold tracking-tight leading-[1.1]">
                Choose the Right Controls for Every Delivery
              </h2>
            </motion.div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <motion.div variants={itemVariants} className="p-8 border border-slate-200 dark:border-white/10 rounded-2xl bg-white dark:bg-zinc-900">
                <div className="w-12 h-12 rounded-full bg-[#2e3d8e]/10 text-[#2e3d8e] dark:bg-blue-400/10 dark:text-blue-400 flex items-center justify-center mb-6">
                  <Lock className="w-6 h-6" />
                </div>
                <h3 className="text-xl font-bold mb-3">Password Protection</h3>
                <p className="text-slate-600 dark:text-[#8b92b3] leading-relaxed">Add password protection to selected delivery links and share the password separately with the intended recipient.</p>
              </motion.div>

              <motion.div variants={itemVariants} className="p-8 border border-slate-200 dark:border-white/10 rounded-2xl bg-white dark:bg-zinc-900">
                <div className="w-12 h-12 rounded-full bg-[#2e3d8e]/10 text-[#2e3d8e] dark:bg-blue-400/10 dark:text-blue-400 flex items-center justify-center mb-6">
                  <Clock className="w-6 h-6" />
                </div>
                <h3 className="text-xl font-bold mb-3">Link Expiry</h3>
                <p className="text-slate-600 dark:text-[#8b92b3] leading-relaxed">Choose an expiry setting so access to the delivery ends according to the applicable transfer rules.</p>
              </motion.div>

              <motion.div variants={itemVariants} className="p-8 border border-slate-200 dark:border-white/10 rounded-2xl bg-white dark:bg-zinc-900">
                <div className="w-12 h-12 rounded-full bg-[#2e3d8e]/10 text-[#2e3d8e] dark:bg-blue-400/10 dark:text-blue-400 flex items-center justify-center mb-6">
                  <Download className="w-6 h-6" />
                </div>
                <h3 className="text-xl font-bold mb-3">One-Time Download</h3>
                <p className="text-slate-600 dark:text-[#8b92b3] leading-relaxed">Limit a delivery to one successful download when the file should only be retrieved once.</p>
              </motion.div>

              <motion.div variants={itemVariants} className="p-8 border border-slate-200 dark:border-white/10 rounded-2xl bg-white dark:bg-zinc-900">
                <div className="w-12 h-12 rounded-full bg-[#2e3d8e]/10 text-[#2e3d8e] dark:bg-blue-400/10 dark:text-blue-400 flex items-center justify-center mb-6">
                  <Trash2 className="w-6 h-6" />
                </div>
                <h3 className="text-xl font-bold mb-3">Automatic Removal After Download</h3>
                <p className="text-slate-600 dark:text-[#8b92b3] leading-relaxed">When enabled, the SendByCloud-hosted file can be removed automatically after the permitted download is completed.</p>
              </motion.div>
            </div>
            <motion.p variants={itemVariants} className="text-center text-sm text-slate-500 dark:text-[#8b92b3] mt-6">
              Learn more about our <Link to="/send-large-files" onClick={() => { window.plausible && window.plausible('secure_page_internal_link'); }} className="text-[#2e3d8e] dark:text-blue-400 hover:underline">secure file-sharing controls</Link>.
            </motion.p>
          </motion.div>
        </section>

        {/* Section 4 - How it Works */}
        <section id="how-it-works" className="py-20 md:py-28 px-5 bg-slate-100/50 dark:bg-zinc-900/30">
          <motion.div initial="hidden" whileInView="visible" viewport={{ once: true, margin: "-100px" }} variants={containerVariants} className="max-w-[1000px] mx-auto">
            <motion.div variants={itemVariants} className="text-center mb-16">
              <h2 className="text-[clamp(26px,3.5vw,40px)] font-bold tracking-tight leading-[1.1]">
                How Secure File Sharing Works
              </h2>
            </motion.div>
            
            <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
              {[
                { icon: <UploadCloud />, title: "1. Add Your Files", desc: "Upload the files you want to deliver or bring them in from a supported shared link." },
                { icon: <Eye />, title: "2. Review the Delivery", desc: "Preview supported files after upload and confirm that the correct content is ready before sharing." },
                { icon: <Settings />, title: "3. Choose Your Controls", desc: "Add password protection, select the appropriate expiry setting and enable one-time download or automatic removal when needed." },
                { icon: <Send />, title: "4. Share and Track", desc: "Send the delivery link to the recipient and keep genuine view and download activity visible from your SendByCloud account." }
              ].map((step, idx) => (
                <motion.div key={idx} variants={itemVariants} className="bg-white dark:bg-zinc-900 p-6 rounded-[20px] border border-slate-200 dark:border-white/10 text-center">
                  <div className="w-12 h-12 rounded-full bg-[#2e3d8e]/10 text-[#2e3d8e] dark:bg-blue-400/10 dark:text-blue-400 flex items-center justify-center mx-auto mb-4">
                    {step.icon}
                  </div>
                  <h3 className="text-xl font-bold mb-3">{step.title}</h3>
                  <p className="text-sm text-slate-600 dark:text-[#8b92b3] leading-relaxed">{step.desc}</p>
                </motion.div>
              ))}
            </div>
            
            {/* Visual B Placeholder */}
            <motion.div variants={itemVariants} className="mt-16 rounded-2xl flex items-center justify-center overflow-hidden relative border border-slate-200 dark:border-white/10 shadow-lg dark:shadow-none bg-white dark:bg-zinc-900 max-w-[800px] mx-auto">
              <img src={imgVideoLight} alt="Configure access and download controls for a SendByCloud delivery" loading="lazy" width="936" height="600" className="w-full h-auto object-cover block dark:hidden" />
              <img src={imgVideoDark} alt="Configure access and download controls for a SendByCloud delivery" loading="lazy" width="936" height="600" className="w-full h-auto object-cover hidden dark:block" />
            </motion.div>
          </motion.div>
        </section>

        {/* Section 5 & 6 - Preview and Activity */}
        <section className="py-20 md:py-28 px-5">
          <motion.div initial="hidden" whileInView="visible" viewport={{ once: true, margin: "-100px" }} variants={containerVariants} className="max-w-[1000px] mx-auto">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-16 items-center mb-24">
              <motion.div variants={itemVariants}>
                <h2 className="text-3xl font-bold mb-4">Let Recipients Preview Before Downloading</h2>
                <p className="text-[16px] text-slate-600 dark:text-[#8b92b3] leading-[1.8] mb-6">
                  Recipients can preview supported files from the delivery page before deciding whether to download. Supported PDFs, images, videos, audio and compatible documents can be reviewed through the browser experience where preview is available.
                </p>
                <p className="text-[16px] text-slate-600 dark:text-[#8b92b3] leading-[1.8]">
                  Preview makes it easier to identify the right file and gives the recipient a cleaner delivery experience without downloading every item first.
                </p>
              </motion.div>
              {/* Visual - Preview Placeholder */}
              <motion.div variants={itemVariants} className="rounded-2xl h-[300px] flex items-center justify-center overflow-hidden relative border border-slate-200 dark:border-zinc-800">
                 <img src={imgRecipLight} alt="Track recipient views and downloads in SendByCloud" loading="lazy" width="936" height="600" className="w-full h-full object-cover block dark:hidden" />
                 <img src={imgRecipDark} alt="Track recipient views and downloads in SendByCloud" loading="lazy" width="936" height="600" className="w-full h-full object-cover hidden dark:block" />
              </motion.div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-16 items-center">
              <motion.div variants={itemVariants} className="order-2 md:order-1 rounded-2xl p-8 bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 shadow-sm">
                <ul className="space-y-4">
                  {[
                    "Delivery viewed",
                    "File downloaded",
                    "One-time download completed",
                    "Delivery link expired",
                    "Automatic removal completed"
                  ].map((activity, idx) => (
                    <li key={idx} className="flex items-center gap-4 text-slate-700 dark:text-slate-300 font-medium">
                      <div className="w-8 h-8 rounded-full bg-[#2e3d8e]/10 text-[#2e3d8e] dark:bg-blue-400/10 dark:text-blue-400 flex items-center justify-center shrink-0">
                        <CheckCircle2 className="w-4 h-4" />
                      </div>
                      {activity}
                    </li>
                  ))}
                </ul>
              </motion.div>
              <motion.div variants={itemVariants} className="order-1 md:order-2">
                <h2 className="text-3xl font-bold mb-4">Know What Happens After You Share</h2>
                <p className="text-[16px] text-slate-600 dark:text-[#8b92b3] leading-[1.8]">
                  Keep important delivery activity visible instead of relying only on follow-up messages. SendByCloud can show genuine recipient views, downloads, transfer status and expiry status at the delivery level.
                </p>
              </motion.div>
            </div>
          </motion.div>
        </section>

        {/* Section 7 - Use Cases */}
        <section className="py-20 md:py-28 px-5 bg-white dark:bg-zinc-900/50">
          <motion.div initial="hidden" whileInView="visible" viewport={{ once: true, margin: "-100px" }} variants={containerVariants} className="max-w-[1000px] mx-auto">
            <motion.div variants={itemVariants} className="text-center mb-16">
              <h2 className="text-[clamp(26px,3.5vw,40px)] font-bold tracking-tight leading-[1.1]">
                Built for Files That Need Thoughtful Delivery
              </h2>
            </motion.div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {[
                { icon: <Briefcase />, title: "Client Deliverables", desc: "Deliver project files through a structured link with suitable access and expiry controls." },
                { icon: <Timer />, title: "Time-Sensitive Transfers", desc: "Use expiry settings when the delivery should remain available for a defined period." },
                { icon: <FileText />, title: "Important Documents", desc: "Add password protection and confirm the intended recipient before sharing important documents." },
                { icon: <ImageIcon />, title: "Media and Creative Files", desc: "Share videos, audio, images and supported documents through a professional preview and delivery experience." }
              ].map((usecase, idx) => (
                <motion.div key={idx} variants={itemVariants} className="p-8 border border-slate-200 dark:border-white/10 rounded-2xl bg-slate-50 dark:bg-zinc-900 flex flex-col md:flex-row gap-6 items-start">
                  <div className="w-12 h-12 rounded-xl bg-[#2e3d8e]/10 text-[#2e3d8e] dark:bg-blue-400/10 dark:text-blue-400 flex items-center justify-center shrink-0">
                    {usecase.icon}
                  </div>
                  <div>
                    <h3 className="text-xl font-bold mb-3">{usecase.title}</h3>
                    <p className="text-slate-600 dark:text-[#8b92b3] leading-relaxed">{usecase.desc}</p>
                  </div>
                </motion.div>
              ))}
            </div>
          </motion.div>
        </section>

        {/* Section 8 - Safe-Sharing Tips */}
        <section className="py-20 md:py-28 px-5">
          <motion.div initial="hidden" whileInView="visible" viewport={{ once: true, margin: "-100px" }} variants={containerVariants} className="max-w-[800px] mx-auto">
            <motion.div variants={itemVariants} className="text-center mb-16">
              <h2 className="text-[clamp(26px,3.5vw,40px)] font-bold tracking-tight leading-[1.1]">
                Simple Practices for Safer File Sharing
              </h2>
            </motion.div>

            <motion.div variants={itemVariants} className="bg-slate-50 dark:bg-zinc-900/50 rounded-3xl p-8 md:p-12 border border-slate-200 dark:border-white/10">
              <ul className="space-y-6">
                {[
                  "Confirm the recipient before sending the delivery link.",
                  "Share the delivery password through a separate communication channel.",
                  "Choose an expiry period that suits the purpose of the transfer.",
                  "Use one-time download when the file should only be retrieved once.",
                  "Review delivery activity and remove hosted files when they are no longer needed."
                ].map((tip, idx) => (
                  <li key={idx} className="flex gap-4 items-start">
                    <div className="w-6 h-6 rounded-full bg-[#2e3d8e]/20 text-[#2e3d8e] dark:bg-blue-400/20 dark:text-blue-400 flex items-center justify-center shrink-0 mt-0.5">
                      <span className="text-xs font-bold">{idx + 1}</span>
                    </div>
                    <p className="text-[16px] text-slate-700 dark:text-[#8b92b3] leading-relaxed">{tip}</p>
                  </li>
                ))}
              </ul>
            </motion.div>
          </motion.div>
        </section>

        {/* Section 9 - FAQ */}
        <section className="py-20 md:py-28 px-5 bg-slate-100/50 dark:bg-zinc-900/30">
          <motion.div initial="hidden" whileInView="visible" viewport={{ once: true, margin: "-100px" }} variants={containerVariants} className="max-w-[800px] mx-auto">
            <motion.div variants={itemVariants} className="text-center mb-16">
              <h2 className="text-[clamp(26px,3.5vw,40px)] font-bold tracking-tight leading-[1.1]">
                Secure File Sharing FAQs
              </h2>
            </motion.div>
            
            <motion.div variants={itemVariants} className="border-t border-slate-200 dark:border-white/10">
              <FAQItem 
                question="What is secure file sharing?" 
                answer="Secure file sharing uses appropriate access and availability controls when files are delivered online. With SendByCloud, available controls include password protection, link expiry, one-time download and automatic removal options."
              />
              <FAQItem 
                question="Can I password-protect a SendByCloud delivery?" 
                answer="Yes. Selected delivery links can be protected with a password. For better handling, share the password separately from the delivery link."
              />
              <FAQItem 
                question="Can a shared link expire?" 
                answer="Yes. SendByCloud supports link expiry according to the applicable plan and transfer rules, so the delivery does not need to remain active indefinitely."
              />
              <FAQItem 
                question="What is a one-time download?" 
                answer="A one-time download limits the delivery to one successful download. After the permitted download event is completed, the link should no longer provide another download under that setting."
              />
              <FAQItem 
                question="Can SendByCloud remove a file after download?" 
                answer="When automatic removal after download is enabled, the hosted file can be removed from SendByCloud after the permitted download is completed. This does not delete a copy already saved on the recipient's device."
              />
              <FAQItem 
                question="Can recipients preview files before downloading?" 
                answer="Recipients can preview supported PDFs, images, videos, audio and compatible documents through the delivery page where browser preview is available."
              />
              <FAQItem 
                question="Can I see whether a file was viewed or downloaded?" 
                answer="SendByCloud provides delivery-level activity for genuine recipient views and downloads, together with relevant transfer and expiry status."
              />
              <FAQItem 
                question="Does SendByCloud completely prevent recipients from saving or copying a file?" 
                answer="Access controls can limit how a hosted delivery is opened or downloaded, but a recipient who legitimately receives a file may retain the downloaded copy. Choose the appropriate password, expiry and download settings for each delivery."
              />
            </motion.div>
          </motion.div>
        </section>

        {/* Section 10 - Final CTA */}
        <section className="py-24 md:py-32 px-5 text-center">
          <motion.div initial="hidden" whileInView="visible" viewport={{ once: true, margin: "-100px" }} variants={containerVariants} className="max-w-[800px] mx-auto">
            <motion.h2 variants={itemVariants} className="text-[clamp(32px,5vw,48px)] font-bold tracking-tight leading-[1.05] mb-6">
              Send Important Files with the Controls You Need
            </motion.h2>
            <motion.p variants={itemVariants} className="text-[17px] text-slate-600 dark:text-[#8b92b3] leading-[1.8] mb-10 max-w-[600px] mx-auto">
              Create a professional delivery link, choose the appropriate protection settings and keep delivery activity visible with SendByCloud.
            </motion.p>
            <motion.div variants={itemVariants} className="flex justify-center">
              <Link onClick={() => { window.plausible && window.plausible('secure_page_final_cta'); }} to="/" className="group relative overflow-hidden inline-flex items-center gap-2 px-8 py-4 bg-[#2e3d8e] hover:bg-[#1f295e] dark:bg-blue-600 dark:hover:bg-blue-700 text-white text-[16px] font-semibold rounded-xl transition-all hover:-translate-y-0.5">
                <span className="relative z-10">Start a Secure Transfer</span>
              </Link>
            </motion.div>
          </motion.div>
        </section>
        {/* SEO Internal Links */}
        <section className="py-10 px-5 text-center bg-white dark:bg-zinc-950">
          <div className="max-w-[800px] mx-auto">
            <div className="flex flex-wrap justify-center gap-4 text-sm text-slate-500 dark:text-[#8b92b3]">
              <Link to="/send-large-files" className="hover:text-[#2e3d8e] dark:hover:text-blue-400 hover:underline">Send Large Files</Link>
              <span>|</span>
              <Link to="/send-large-video-files" className="hover:text-[#2e3d8e] dark:hover:text-blue-400 hover:underline">Send Large Video Files</Link>
              <span>|</span>
              <Link to="/audio-file-sharing" className="hover:text-[#2e3d8e] dark:hover:text-blue-400 hover:underline">Audio File Sharing</Link>
              <span>|</span>
              <Link to="/file-sharing-for-video-editors" className="hover:text-[#2e3d8e] dark:hover:text-blue-400 hover:underline">File Sharing for Video Editors</Link>
              <span>|</span>
              <Link to="/file-sharing-for-photographers" className="hover:text-[#2e3d8e] dark:hover:text-blue-400 hover:underline">File Sharing for Photographers</Link>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
};

export default SecureFileSharing;
