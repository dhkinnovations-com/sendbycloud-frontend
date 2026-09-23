import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Helmet } from 'react-helmet-async';
import { Link } from 'react-router-dom';
import { 
  ChevronDown, Film, Layers, PlayCircle, Eye, Settings, Send, 
  Lock, Clock, Download, Activity, Briefcase, Video, MonitorPlay, Edit3, CheckCircle2, UploadCloud
} from 'lucide-react';
import Footer from '../../../shared/components/Footer';

// Use placeholders/existing assets as assumed
import imgProfLight from '../../../assets/send-large-files-professional-deliveries.webp';
import imgProfDark from '../../../assets/send-large-files-professional-deliveries-dark.webp';
import imgSeoLight from '../../../assets/seo/send-large-video-files-light.webp';
import imgSeoDark from '../../../assets/seo/send-large-video-files-dark.webp';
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
          if (!isOpen && window.plausible) window.plausible('video_page_faq_open'); 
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

const SendLargeVideoFiles = () => {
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
        <title>Send Large Video Files Online | SendByCloud</title>
        <meta name="description" content="Send large videos through professional delivery links. Let recipients preview before downloading, add access controls and track delivery activity." />
        <link rel="canonical" href="https://www.sendbycloud.com/send-large-video-files" />
        <meta name="robots" content="index, follow" />
        <meta property="og:title" content="Send Large Video Files Online | SendByCloud" />
        <meta property="og:description" content="Send large videos through professional delivery links. Let recipients preview before downloading, add access controls and track delivery activity." />
        <meta property="og:url" content="https://www.sendbycloud.com/send-large-video-files" />
        <meta name="twitter:title" content="Send Large Video Files Online | SendByCloud" />
        <meta name="twitter:description" content="Send large videos through professional delivery links. Let recipients preview before downloading, add access controls and track delivery activity." />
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
                "name": "Send Large Video Files",
                "item": "https://www.sendbycloud.com/send-large-video-files"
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
                "name": "Can recipients preview a video before downloading?",
                "acceptedAnswer": {
                  "@type": "Answer",
                  "text": "Yes. Supported video can be processed for browser playback so recipients can watch through the delivery page before downloading."
                }
              },
              {
                "@type": "Question",
                "name": "Can I send multiple videos in one delivery?",
                "acceptedAnswer": {
                  "@type": "Answer",
                  "text": "Multiple files can be grouped into one delivery link, subject to the applicable account and transfer rules."
                }
              },
              {
                "@type": "Question",
                "name": "Can I protect a video delivery with a password?",
                "acceptedAnswer": {
                  "@type": "Answer",
                  "text": "Selected delivery links can use password protection together with applicable expiry and download controls."
                }
              },
              {
                "@type": "Question",
                "name": "Will I know when the video is viewed or downloaded?",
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
              Large Video File Delivery
            </motion.span>
            <motion.h1 variants={itemVariants} className="text-[clamp(42px,7vw,72px)] font-bold tracking-tight leading-[1.05] text-slate-900 dark:text-white mb-6">
              Send Large Video Files <em className="italic text-[#2e3d8e] font-semibold pr-2">with Preview-Ready Delivery</em>
            </motion.h1>
            <motion.p variants={itemVariants} className="text-base md:text-[19px] text-slate-600 dark:text-[#8b92b3] max-w-[620px] mx-auto leading-[1.65] mb-10">
              Upload and deliver large video files through a clean share link. Let recipients watch supported videos in the browser before downloading and keep delivery activity visible.
            </motion.p>
            <motion.div variants={itemVariants} className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <a href="/" onClick={() => window.plausible && window.plausible('video_page_primary_cta')} className="group relative overflow-hidden inline-flex items-center gap-2 px-8 py-4 bg-[#2e3d8e] hover:bg-[#1f295e] dark:bg-blue-600 dark:hover:bg-blue-700 text-white text-[16px] font-semibold rounded-xl transition-all hover:-translate-y-0.5">
                <span className="relative z-10 flex items-center gap-2">Send a Video</span>
              </a>
              <Link to="/register" className="inline-flex items-center px-8 py-4 border border-slate-300 dark:border-white/10 hover:border-[#2e3d8e] dark:hover:border-blue-500 text-slate-700 dark:text-[#8b92b3] hover:text-[#2e3d8e] dark:hover:text-white text-[16px] font-semibold rounded-xl transition-all bg-transparent">
                See the Video Workflow
              </Link>
            </motion.div>
            <motion.div variants={itemVariants} className="mt-8 text-sm text-slate-500 dark:text-[#8b92b3] flex flex-wrap justify-center gap-4">
              <span className="flex items-center gap-1.5"><CheckCircle2 className="w-4 h-4 text-[#2e3d8e] dark:text-blue-400" /> Browser video preview</span>
              <span className="flex items-center gap-1.5"><CheckCircle2 className="w-4 h-4 text-[#2e3d8e] dark:text-blue-400" /> Professional delivery link</span>
              <span className="flex items-center gap-1.5"><CheckCircle2 className="w-4 h-4 text-[#2e3d8e] dark:text-blue-400" /> Access controls</span>
              <span className="flex items-center gap-1.5"><CheckCircle2 className="w-4 h-4 text-[#2e3d8e] dark:text-blue-400" /> Activity tracking</span>
            </motion.div>
            <motion.div variants={itemVariants} className="mt-16 rounded-2xl flex items-center justify-center overflow-hidden relative border border-slate-200 dark:border-white/10 shadow-lg dark:shadow-none bg-white dark:bg-zinc-900">
              <img src={imgSeoLight} alt="SendByCloud Send Large Video Files interface" loading="eager" width="936" height="600" className="w-full h-auto object-cover block dark:hidden" />
              <img src={imgSeoDark} alt="SendByCloud Send Large Video Files interface" loading="eager" width="936" height="600" className="w-full h-auto object-cover hidden dark:block" />
            </motion.div>
          </motion.div>
        </section>

        {/* 2. Intro */}
        <section className="py-20 md:py-28 px-5 bg-white dark:bg-zinc-900/50">
          <motion.div initial="hidden" whileInView="visible" viewport={{ once: true, margin: "-100px" }} variants={containerVariants} className="max-w-[1000px] mx-auto text-center">
            <motion.div variants={itemVariants} className="mb-12">
              <h2 className="text-[clamp(26px,3.5vw,40px)] font-bold tracking-tight leading-[1.1] mb-4">Deliver Large Videos Without a Complicated Handoff</h2>
              <p className="text-[17px] text-slate-600 dark:text-[#8b92b3] max-w-[750px] mx-auto">
                Video projects quickly become too large for email attachments and messaging apps. SendByCloud gives you one professional delivery link for the video and related project files, with preview, access controls and recipient activity in the same workflow.
              </p>
            </motion.div>
          </motion.div>
        </section>

        {/* 3. Preview */}
        <section className="py-20 md:py-28 px-5">
          <motion.div initial="hidden" whileInView="visible" viewport={{ once: true, margin: "-100px" }} variants={containerVariants} className="max-w-[1000px] mx-auto">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-16 items-center mb-24">
              <motion.div variants={itemVariants}>
                <h2 className="text-3xl font-bold mb-4">Preview Supported Video in the Browser</h2>
                <p className="text-[16px] text-slate-600 dark:text-[#8b92b3] leading-[1.8] mb-6">
                  Supported uploaded videos are processed for browser playback through HLS streaming. Once preview processing is ready, recipients can watch from the delivery page before choosing whether to download the original available file.
                </p>
                <p className="text-[16px] text-slate-600 dark:text-[#8b92b3] leading-[1.8]">
                  This is useful when a recipient wants to identify a cut, confirm the correct file or review the material before starting a large download.
                </p>
              </motion.div>
              <motion.div variants={itemVariants} className="rounded-2xl h-[300px] flex items-center justify-center overflow-hidden relative">
                <img src={imgVideoLight} alt="Video playback and browser preview through SendByCloud delivery link" loading="lazy" width="936" height="600" className="w-full h-full object-cover block dark:hidden" />
                <img src={imgVideoDark} alt="Video playback and browser preview through SendByCloud delivery link" loading="lazy" width="936" height="600" className="w-full h-full object-cover hidden dark:block" />
              </motion.div>
            </div>
            
            {/* 4. One Link */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-16 items-center">
              <motion.div variants={itemVariants} className="order-2 md:order-1 rounded-2xl h-[300px] flex items-center justify-center overflow-hidden relative">
                <img src={imgProfLight} alt="Multiple files grouped securely in one SendByCloud delivery" loading="lazy" width="936" height="600" className="w-full h-full object-cover block dark:hidden" />
                <img src={imgProfDark} alt="Multiple files grouped securely in one SendByCloud delivery" loading="lazy" width="936" height="600" className="w-full h-full object-cover hidden dark:block" />
              </motion.div>
              <motion.div variants={itemVariants} className="order-1 md:order-2">
                <h2 className="text-3xl font-bold mb-4">Send the Video and Supporting Files Together</h2>
                <p className="text-[16px] text-slate-600 dark:text-[#8b92b3] leading-[1.8]">
                  Group multiple files into one organised delivery. Share the main video together with supported documents, images, audio or related project files through one clean link.
                </p>
              </motion.div>
            </div>
          </motion.div>
        </section>

        {/* 5. Workflow Grid */}
        <section className="py-20 md:py-28 px-5 bg-white dark:bg-zinc-900/50">
          <motion.div initial="hidden" whileInView="visible" viewport={{ once: true, margin: "-100px" }} variants={containerVariants} className="max-w-[1000px] mx-auto">
            <div className="text-center mb-16">
              <h2 className="text-[clamp(26px,3.5vw,40px)] font-bold tracking-tight leading-[1.1]">How Video Delivery Works</h2>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
              {[
                { icon: <UploadCloud className="w-6 h-6" />, title: "Upload or import", desc: "Add the video or bring it in from a supported shared link." },
                { icon: <PlayCircle className="w-6 h-6" />, title: "Wait for preview readiness", desc: "SendByCloud processes supported video for browser playback." },
                { icon: <Lock className="w-6 h-6" />, title: "Review and protect", desc: "Preview the delivery, then add password, expiry or download controls where appropriate." },
                { icon: <Send className="w-6 h-6" />, title: "Share and track", desc: "Send the delivery link and view genuine recipient activity." }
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

        {/* 6. Video Controls */}
        <section className="py-20 md:py-28 px-5">
          <motion.div initial="hidden" whileInView="visible" viewport={{ once: true, margin: "-100px" }} variants={containerVariants} className="max-w-[1000px] mx-auto">
            <div className="text-center mb-16">
              <h2 className="text-[clamp(26px,3.5vw,40px)] font-bold tracking-tight leading-[1.1]">More Control Around Video Delivery</h2>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {[
                { title: "Password Protection", desc: "Add a password to selected delivery links when the project requires controlled access." },
                { title: "Link Expiry", desc: "Choose an expiry setting for time-sensitive cuts and campaign materials." },
                { title: "One-Time Download", desc: "Limit the delivery to one successful download when that setting fits the handoff." },
                { title: "View and Download Activity", desc: "See genuine recipient views and downloads without relying only on follow-up messages." }
              ].map((feature, idx) => (
                <motion.div key={idx} variants={itemVariants} className="p-6 border border-slate-200 dark:border-white/10 rounded-2xl">
                  <h3 className="text-lg font-bold mb-2">{feature.title}</h3>
                  <p className="text-sm text-slate-600 dark:text-[#8b92b3]">{feature.desc}</p>
                </motion.div>
              ))}
            </div>
          </motion.div>
        </section>

        {/* 7. Professional Work */}
        <section className="py-20 md:py-28 px-5 bg-white dark:bg-zinc-900/50">
          <motion.div initial="hidden" whileInView="visible" viewport={{ once: true, margin: "-100px" }} variants={containerVariants} className="max-w-[1000px] mx-auto">
            <div className="text-center mb-16">
              <h2 className="text-[clamp(26px,3.5vw,40px)] font-bold tracking-tight leading-[1.1]">Useful for Professional Video Work</h2>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {[
                { icon: <MonitorPlay className="w-5 h-5" />, title: "Video Editors", desc: "Deliver cuts, exports and supporting assets through a professional preview link." },
                { icon: <Film className="w-5 h-5" />, title: "Filmmakers and Production Teams", desc: "Share large video material and related documents through one structured delivery." },
                { icon: <Briefcase className="w-5 h-5" />, title: "Agencies and Content Teams", desc: "Deliver campaign videos and creative assets in a cleaner client-facing format." },
                { icon: <Edit3 className="w-5 h-5" />, title: "Freelancers and Creators", desc: "Send finished videos and related files without splitting the project across multiple messages." }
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

        {/* 8. FAQ */}
        <section className="py-20 md:py-28 px-5 bg-slate-100/50 dark:bg-zinc-900/30">
          <motion.div initial="hidden" whileInView="visible" viewport={{ once: true, margin: "-100px" }} variants={containerVariants} className="max-w-[800px] mx-auto">
            <motion.div variants={itemVariants} className="text-center mb-16">
              <h2 className="text-[clamp(26px,3.5vw,40px)] font-bold tracking-tight leading-[1.1]">Video Delivery FAQs</h2>
            </motion.div>
            <motion.div variants={itemVariants} className="border-t border-slate-200 dark:border-white/10">
              <FAQItem 
                question="Can recipients preview a video before downloading?" 
                answer="Yes. Supported video can be processed for browser playback so recipients can watch through the delivery page before downloading." 
              />
              <FAQItem 
                question="Can I send multiple videos in one delivery?" 
                answer="Multiple files can be grouped into one delivery link, subject to the applicable account and transfer rules." 
              />
              <FAQItem 
                question="Can I protect a video delivery with a password?" 
                answer="Selected delivery links can use password protection together with applicable expiry and download controls." 
              />
              <FAQItem 
                question="Will I know when the video is viewed or downloaded?" 
                answer="SendByCloud provides delivery-level activity for genuine recipient views and downloads." 
              />
            </motion.div>
          </motion.div>
        </section>

        {/* 9. Final CTA */}
        <section className="py-24 md:py-32 px-5 text-center">
          <motion.div initial="hidden" whileInView="visible" viewport={{ once: true, margin: "-100px" }} variants={containerVariants} className="max-w-[800px] mx-auto">
            <motion.h2 variants={itemVariants} className="text-[clamp(32px,5vw,48px)] font-bold tracking-tight leading-[1.05] mb-6">
              Ready to Deliver Your Next Video?
            </motion.h2>
            <motion.p variants={itemVariants} className="text-[17px] text-slate-600 dark:text-[#8b92b3] leading-[1.8] mb-10 max-w-[600px] mx-auto">
              Create one professional delivery link with browser preview, access controls and visible recipient activity.
            </motion.p>
            <motion.div variants={itemVariants} className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <a href="/" onClick={() => window.plausible && window.plausible('video_page_footer_cta')} className="group relative overflow-hidden inline-flex items-center gap-2 px-8 py-4 bg-[#2e3d8e] hover:bg-[#1f295e] dark:bg-blue-600 dark:hover:bg-blue-700 text-white text-[16px] font-semibold rounded-xl transition-all">
                <span className="relative z-10">Send a Video</span>
              </a>
              <Link to="/register" className="inline-flex items-center px-8 py-4 border border-slate-300 dark:border-white/10 hover:border-blue-600 dark:hover:border-[#4f6ef7] text-slate-700 dark:text-[#8b92b3] hover:text-[#2e3d8e] dark:hover:text-white text-[16px] font-semibold rounded-xl transition-all bg-transparent">
                Create a Free Account
              </Link>
            </motion.div>
          </motion.div>
        </section>
      </main>

      <Footer />
    </div>
  );
};

export default SendLargeVideoFiles;
