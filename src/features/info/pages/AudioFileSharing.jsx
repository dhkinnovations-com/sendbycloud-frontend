import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Helmet } from 'react-helmet-async';
import { Link } from 'react-router-dom';
import { 
  ChevronDown, Headphones, Mic, Layers, Volume2, Eye, Settings, Send, 
  Lock, Clock, Download, Activity, Briefcase, Music, CheckCircle2
} from 'lucide-react';
import Footer from '../../../shared/components/Footer';

// Use placeholders/existing assets as assumed
import imgProfLight from '../../../assets/send-large-files-professional-deliveries.webp';
import imgProfDark from '../../../assets/send-large-files-professional-deliveries-dark.webp';
import imgSeoLight from '../../../assets/seo/audio-file-sharing-light.webp';
import imgSeoDark from '../../../assets/seo/audio-file-sharing-dark.webp';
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
          if (!isOpen && window.plausible) window.plausible('audio_page_faq_open'); 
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

const AudioFileSharing = () => {
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: { staggerChildren: 0.1 }
    }
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: {
      opacity: 1,
      y: 0,
      transition: { duration: 0.6, ease: [0.16, 1, 0.3, 1] }
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-zinc-950 text-slate-900 dark:text-white font-sans selection:bg-[#2e3d8e]/30 overflow-x-hidden pt-24">
      <Helmet>
        <title>Audio File Sharing with Online Preview | SendByCloud</title>
        <meta name="description" content="Share audio files through a professional delivery link. Let recipients listen before downloading, add access controls and keep activity visible." />
        <link rel="canonical" href="https://www.sendbycloud.com/audio-file-sharing" />
        <meta name="robots" content="index, follow" />
        <meta property="og:title" content="Audio File Sharing with Online Preview | SendByCloud" />
        <meta property="og:description" content="Share audio files through a professional delivery link. Let recipients listen before downloading, add access controls and keep activity visible." />
        <meta property="og:url" content="https://www.sendbycloud.com/audio-file-sharing" />
        <meta name="twitter:title" content="Audio File Sharing with Online Preview | SendByCloud" />
        <meta name="twitter:description" content="Share audio files through a professional delivery link. Let recipients listen before downloading, add access controls and keep activity visible." />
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
                "name": "Audio File Sharing",
                "item": "https://www.sendbycloud.com/audio-file-sharing"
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
                "name": "Can recipients listen before downloading?",
                "acceptedAnswer": {
                  "@type": "Answer",
                  "text": "Yes. Supported audio can be previewed from the SendByCloud delivery page before the recipient chooses whether to download."
                }
              },
              {
                "@type": "Question",
                "name": "Can I send several audio files using one link?",
                "acceptedAnswer": {
                  "@type": "Answer",
                  "text": "Multiple files can be grouped into one delivery, subject to the applicable account and transfer rules."
                }
              },
              {
                "@type": "Question",
                "name": "Can I add artwork or documents to the same delivery?",
                "acceptedAnswer": {
                  "@type": "Answer",
                  "text": "Yes. Supported images, PDFs and compatible files can be included with the audio files in one delivery."
                }
              },
              {
                "@type": "Question",
                "name": "Can I password-protect the audio link?",
                "acceptedAnswer": {
                  "@type": "Answer",
                  "text": "Selected delivery links can use password protection together with applicable expiry and download controls."
                }
              },
              {
                "@type": "Question",
                "name": "Can I see when an audio delivery is opened or downloaded?",
                "acceptedAnswer": {
                  "@type": "Answer",
                  "text": "SendByCloud provides delivery-level activity for genuine recipient views and downloads."
                }
              }
            ]
          })}
        </script>
      </Helmet>

      {/* Background Effect */}
      <div className="fixed top-[-20%] left-1/2 w-[900px] h-[900px] -translate-x-1/2 bg-[radial-gradient(circle,rgba(46,61,142,0.05)_0%,transparent_70%)] dark:bg-[radial-gradient(circle,rgba(255,255,255,0.03)_0%,transparent_70%)] pointer-events-none z-0 mix-blend-multiply dark:mix-blend-screen animate-pulse duration-[8000ms]" />

      <main className="relative z-10">
        {/* 1. Hero */}
        <section className="pt-24 pb-20 md:pt-32 md:pb-28 px-5">
          <motion.div initial="hidden" animate="visible" variants={containerVariants} className="max-w-[1000px] mx-auto text-center">
            <motion.span variants={itemVariants} className="block text-xs font-semibold tracking-[0.12em] uppercase text-slate-500 dark:text-white/60 mb-6">
              Professional Audio File Delivery
            </motion.span>
            <motion.h1 variants={itemVariants} className="text-[clamp(42px,7vw,72px)] font-bold tracking-tight leading-[1.05] text-slate-900 dark:text-white mb-6">
              Share Audio Files That Recipients <em className="italic text-[#2e3d8e] font-semibold pr-2">Can Preview Online</em>
            </motion.h1>
            <motion.p variants={itemVariants} className="text-base md:text-[19px] text-slate-600 dark:text-[#8b92b3] max-w-[620px] mx-auto leading-[1.65] mb-10">
              Upload and share audio files through a clean delivery link. Let recipients listen to supported audio in the browser before downloading and keep delivery activity visible.
            </motion.p>
            <motion.div variants={itemVariants} className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <a href="/" onClick={() => window.plausible && window.plausible('audio_page_primary_cta')} className="group relative overflow-hidden inline-flex items-center gap-2 px-8 py-4 bg-[#2e3d8e] hover:bg-[#1f295e] dark:bg-blue-600 dark:hover:bg-blue-700 text-white text-[16px] font-semibold rounded-xl transition-all hover:-translate-y-0.5">
                <span className="relative z-10 flex items-center gap-2">Share an Audio File</span>
              </a>
              <Link to="/register" className="inline-flex items-center px-8 py-4 border border-slate-300 dark:border-white/10 hover:border-[#2e3d8e] dark:hover:border-blue-500 text-slate-700 dark:text-[#8b92b3] hover:text-[#2e3d8e] dark:hover:text-white text-[16px] font-semibold rounded-xl transition-all bg-transparent">
                See How It Works
              </Link>
            </motion.div>
            <motion.div variants={itemVariants} className="mt-8 text-sm text-slate-500 dark:text-[#8b92b3] flex flex-wrap justify-center gap-4">
              <span className="flex items-center gap-1.5"><CheckCircle2 className="w-4 h-4 text-[#2e3d8e] dark:text-blue-400" /> Browser audio preview</span>
              <span className="flex items-center gap-1.5"><CheckCircle2 className="w-4 h-4 text-[#2e3d8e] dark:text-blue-400" /> Multiple files per delivery</span>
              <span className="flex items-center gap-1.5"><CheckCircle2 className="w-4 h-4 text-[#2e3d8e] dark:text-blue-400" /> Access controls</span>
              <span className="flex items-center gap-1.5"><CheckCircle2 className="w-4 h-4 text-[#2e3d8e] dark:text-blue-400" /> Activity tracking</span>
            </motion.div>
            <motion.div variants={itemVariants} className="mt-16 rounded-2xl flex items-center justify-center overflow-hidden relative border border-slate-200 dark:border-white/10 shadow-lg dark:shadow-none bg-white dark:bg-zinc-900">
              <img src={imgSeoLight} alt="SendByCloud Audio File Sharing interface" loading="eager" width="936" height="600" className="w-full h-auto object-cover block dark:hidden" />
              <img src={imgSeoDark} alt="SendByCloud Audio File Sharing interface" loading="eager" width="936" height="600" className="w-full h-auto object-cover hidden dark:block" />
            </motion.div>
          </motion.div>
        </section>

        {/* 2. Intro */}
        <section className="py-20 md:py-28 px-5 bg-white dark:bg-zinc-900/50">
          <motion.div initial="hidden" whileInView="visible" viewport={{ once: true, margin: "-100px" }} variants={containerVariants} className="max-w-[1000px] mx-auto text-center">
            <motion.div variants={itemVariants} className="mb-12">
              <h2 className="text-[clamp(26px,3.5vw,40px)] font-bold tracking-tight leading-[1.1] mb-4">Let Recipients Listen Before They Download</h2>
              <p className="text-[17px] text-slate-600 dark:text-[#8b92b3] max-w-[750px] mx-auto">
                Audio projects are often shared through raw download links or scattered message attachments. SendByCloud presents supported audio on a dedicated delivery page where recipients can listen first and download when needed.
              </p>
            </motion.div>
          </motion.div>
        </section>

        {/* 3. Package & Preview */}
        <section className="py-20 md:py-28 px-5">
          <motion.div initial="hidden" whileInView="visible" viewport={{ once: true, margin: "-100px" }} variants={containerVariants} className="max-w-[1000px] mx-auto">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-16 items-center mb-24">
              <motion.div variants={itemVariants}>
                <h2 className="text-3xl font-bold mb-4">One Link for the Complete Audio Package</h2>
                <p className="text-[16px] text-slate-600 dark:text-[#8b92b3] leading-[1.8]">
                  Group audio files with cover artwork, cue sheets, scripts, notes or other supported project files in one delivery. The recipient receives one clean link instead of a series of separate attachments.
                </p>
              </motion.div>
              <motion.div variants={itemVariants} className="rounded-2xl h-[300px] flex items-center justify-center overflow-hidden relative">
                <img src={imgProfLight} alt="Audio files and cover artwork grouped in one professional SendByCloud delivery link" loading="lazy" width="936" height="600" className="w-full h-full object-cover block dark:hidden" />
                <img src={imgProfDark} alt="Audio files and cover artwork grouped in one professional SendByCloud delivery link" loading="lazy" width="936" height="600" className="w-full h-full object-cover hidden dark:block" />
              </motion.div>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-16 items-center">
              <motion.div variants={itemVariants} className="order-2 md:order-1 rounded-2xl h-[300px] flex items-center justify-center overflow-hidden relative">
                <img src={imgRecipLight} alt="Recipients listening to an audio preview through the SendByCloud delivery page" loading="lazy" width="936" height="600" className="w-full h-full object-cover block dark:hidden" />
                <img src={imgRecipDark} alt="Recipients listening to an audio preview through the SendByCloud delivery page" loading="lazy" width="936" height="600" className="w-full h-full object-cover hidden dark:block" />
              </motion.div>
              <motion.div variants={itemVariants} className="order-1 md:order-2">
                <h2 className="text-3xl font-bold mb-4">Preview Supported Files Before Downloading</h2>
                <p className="text-[16px] text-slate-600 dark:text-[#8b92b3] leading-[1.8]">
                  Alongside audio playback, recipients can preview supported images, PDFs, videos and compatible documents included in the same delivery. Preview availability depends on the file format and browser support.
                </p>
              </motion.div>
            </div>
          </motion.div>
        </section>

        {/* 4. Workflow Grid */}
        <section className="py-20 md:py-28 px-5 bg-white dark:bg-zinc-900/50">
          <motion.div initial="hidden" whileInView="visible" viewport={{ once: true, margin: "-100px" }} variants={containerVariants} className="max-w-[1000px] mx-auto">
            <div className="text-center mb-16">
              <h2 className="text-[clamp(26px,3.5vw,40px)] font-bold tracking-tight leading-[1.1]">How Audio File Sharing Works</h2>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
              {[
                { icon: <Music className="w-6 h-6" />, title: "Add your audio files", desc: "Upload supported audio or import from a supported shared link." },
                { icon: <Volume2 className="w-6 h-6" />, title: "Review the delivery", desc: "Listen to the available preview and confirm the correct files before sharing." },
                { icon: <Lock className="w-6 h-6" />, title: "Choose access controls", desc: "Add password protection, expiry or download controls when appropriate." },
                { icon: <Send className="w-6 h-6" />, title: "Deliver and track", desc: "Send the link and keep genuine view and download activity visible." }
              ].map((step, idx) => (
                <motion.div key={idx} variants={itemVariants} className="bg-slate-50 dark:bg-zinc-950 p-6 rounded-[20px] border border-slate-200 dark:border-white/10 text-center">
                  <div className="w-12 h-12 rounded-full bg-[#2e3d8e]/10 text-[#2e3d8e] dark:bg-blue-400/10 dark:text-blue-400 flex items-center justify-center mx-auto mb-4">
                    {step.icon}
                  </div>
                  <h3 className="text-xl font-bold mb-2">{step.title}</h3>
                  <p className="text-sm text-slate-600 dark:text-[#8b92b3]">{step.desc}</p>
                </motion.div>
              ))}
            </div>
          </motion.div>
        </section>

        {/* 5. Controls */}
        <section className="py-20 md:py-28 px-5">
          <motion.div initial="hidden" whileInView="visible" viewport={{ once: true, margin: "-100px" }} variants={containerVariants} className="max-w-[1000px] mx-auto">
            <div className="text-center mb-16">
              <h2 className="text-[clamp(26px,3.5vw,40px)] font-bold tracking-tight leading-[1.1]">Control the Delivery</h2>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {[
                { title: "Password Protection", desc: "Protect selected audio delivery links with a password." },
                { title: "Link Expiry", desc: "Set an appropriate availability period for time-sensitive audio deliveries." },
                { title: "One-Time Download", desc: "Limit a delivery to one successful download when the project requires it." },
                { title: "Activity Visibility", desc: "See genuine recipient view and download activity from the delivery workflow." }
              ].map((feature, idx) => (
                <motion.div key={idx} variants={itemVariants} className="p-6 border border-slate-200 dark:border-white/10 rounded-2xl">
                  <h3 className="text-lg font-bold mb-2">{feature.title}</h3>
                  <p className="text-sm text-slate-600 dark:text-[#8b92b3]">{feature.desc}</p>
                </motion.div>
              ))}
            </div>
          </motion.div>
        </section>

        {/* 6. Audiences */}
        <section className="py-20 md:py-28 px-5 bg-white dark:bg-zinc-900/50">
          <motion.div initial="hidden" whileInView="visible" viewport={{ once: true, margin: "-100px" }} variants={containerVariants} className="max-w-[1000px] mx-auto">
            <div className="text-center mb-16">
              <h2 className="text-[clamp(26px,3.5vw,40px)] font-bold tracking-tight leading-[1.1]">Made for Audio Professionals and Creators</h2>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {[
                { icon: <Music className="w-5 h-5" />, title: "Musicians and Producers", desc: "Deliver mixes, masters and related assets through one professional link." },
                { icon: <Headphones className="w-5 h-5" />, title: "Podcasters", desc: "Share episodes, edits, trailers and supporting documents in one organised delivery." },
                { icon: <Mic className="w-5 h-5" />, title: "Voice Artists", desc: "Send voice recordings, alternate takes and scripts through a cleaner recipient experience." },
                { icon: <Activity className="w-5 h-5" />, title: "Sound Engineers and Agencies", desc: "Deliver audio exports and related creative files while keeping the transfer status visible." }
              ].map((audience, idx) => (
                <motion.div key={idx} variants={itemVariants} className="p-6">
                  <div className="w-10 h-10 rounded-full bg-slate-100 dark:bg-zinc-800 text-slate-600 dark:text-gray-300 flex items-center justify-center mb-4">
                    {audience.icon}
                  </div>
                  <h3 className="text-lg font-bold mb-2">{audience.title}</h3>
                  <p className="text-sm text-slate-600 dark:text-[#8b92b3]">{audience.desc}</p>
                </motion.div>
              ))}
            </div>
          </motion.div>
        </section>

        {/* 7. FAQ */}
        <section className="py-20 md:py-28 px-5 bg-slate-100/50 dark:bg-zinc-900/30">
          <motion.div initial="hidden" whileInView="visible" viewport={{ once: true, margin: "-100px" }} variants={containerVariants} className="max-w-[800px] mx-auto">
            <motion.div variants={itemVariants} className="text-center mb-16">
              <h2 className="text-[clamp(26px,3.5vw,40px)] font-bold tracking-tight leading-[1.1]">Audio Sharing FAQs</h2>
            </motion.div>
            <motion.div variants={itemVariants} className="border-t border-slate-200 dark:border-white/10">
              <FAQItem 
                question="Can recipients listen before downloading?" 
                answer="Yes. Supported audio can be previewed from the SendByCloud delivery page before the recipient chooses whether to download." 
              />
              <FAQItem 
                question="Can I send several audio files using one link?" 
                answer="Multiple files can be grouped into one delivery, subject to the applicable account and transfer rules." 
              />
              <FAQItem 
                question="Can I add artwork or documents to the same delivery?" 
                answer="Yes. Supported images, PDFs and compatible files can be included with the audio files in one delivery." 
              />
              <FAQItem 
                question="Can I password-protect the audio link?" 
                answer="Selected delivery links can use password protection together with applicable expiry and download controls." 
              />
              <FAQItem 
                question="Can I see when an audio delivery is opened or downloaded?" 
                answer="SendByCloud provides delivery-level activity for genuine recipient views and downloads." 
              />
            </motion.div>
          </motion.div>
        </section>

        {/* 8. Final CTA */}
        <section className="py-24 md:py-32 px-5 text-center">
          <motion.div initial="hidden" whileInView="visible" viewport={{ once: true, margin: "-100px" }} variants={containerVariants} className="max-w-[800px] mx-auto">
            <motion.h2 variants={itemVariants} className="text-[clamp(32px,5vw,48px)] font-bold tracking-tight leading-[1.05] mb-6">
              Share Your Audio Through One Professional Link
            </motion.h2>
            <motion.p variants={itemVariants} className="text-[17px] text-slate-600 dark:text-[#8b92b3] leading-[1.8] mb-10 max-w-[600px] mx-auto">
              Let recipients listen first, download when needed and receive the complete audio package through a cleaner delivery experience.
            </motion.p>
            <motion.div variants={itemVariants} className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <a href="/" onClick={() => window.plausible && window.plausible('audio_page_footer_cta')} className="group relative overflow-hidden inline-flex items-center gap-2 px-8 py-4 bg-[#2e3d8e] hover:bg-[#1f295e] dark:bg-blue-600 dark:hover:bg-blue-700 text-white text-[16px] font-semibold rounded-xl transition-all">
                <span className="relative z-10">Share an Audio File</span>
              </a>
            </motion.div>
          </motion.div>
        </section>
      </main>

      <Footer />
    </div>
  );
};

export default AudioFileSharing;
