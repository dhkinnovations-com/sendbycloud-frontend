import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Helmet } from 'react-helmet-async';
import { Link } from 'react-router-dom';
import { 
  ChevronDown, MonitorPlay, Film, Briefcase, Users, PlayCircle, Eye, Settings, Send, 
  Lock, Clock, Download, Activity, CheckCircle2, Layout, Image as ImageIcon, Video, FileText
} from 'lucide-react';
import Footer from '../../../shared/components/Footer';

// Use placeholders/existing assets as assumed
import imgProfLight from '../../../assets/send-large-files-professional-deliveries.webp';
import imgProfDark from '../../../assets/send-large-files-professional-deliveries-dark.webp';
import imgSeoLight from '../../../assets/seo/file-sharing-video-editors-light.webp';
import imgSeoDark from '../../../assets/seo/file-sharing-video-editors-dark.webp';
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
          if (!isOpen && window.plausible) window.plausible('video_editors_faq_open'); 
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

const VideoEditors = () => {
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
        <title>File Sharing for Video Editors | SendByCloud</title>
        <meta name="description" content="Deliver video projects to clients with browser preview, secure delivery controls, multiple-file links and visible recipient activity." />
        <link rel="canonical" href="https://www.sendbycloud.com/file-sharing-for-video-editors" />
        <meta name="robots" content="index, follow" />
        <meta property="og:title" content="File Sharing for Video Editors | SendByCloud" />
        <meta property="og:description" content="Deliver video projects to clients with browser preview, secure delivery controls, multiple-file links and visible recipient activity." />
        <meta property="og:url" content="https://www.sendbycloud.com/file-sharing-for-video-editors" />
        <meta name="twitter:title" content="File Sharing for Video Editors | SendByCloud" />
        <meta name="twitter:description" content="Deliver video projects to clients with browser preview, secure delivery controls, multiple-file links and visible recipient activity." />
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
                "name": "Video Editors",
                "item": "https://www.sendbycloud.com/file-sharing-for-video-editors"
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
                "name": "Can clients preview the video before downloading?",
                "acceptedAnswer": {
                  "@type": "Answer",
                  "text": "Yes. Supported video can be viewed through the browser delivery experience once preview processing is ready."
                }
              },
              {
                "@type": "Question",
                "name": "Can I include multiple exports in one delivery?",
                "acceptedAnswer": {
                  "@type": "Answer",
                  "text": "Yes. Multiple files can be grouped into one delivery link, subject to applicable transfer rules."
                }
              },
              {
                "@type": "Question",
                "name": "Can I include audio, artwork and documents?",
                "acceptedAnswer": {
                  "@type": "Answer",
                  "text": "Supported audio, images, PDFs and compatible documents can be included alongside the video files."
                }
              },
              {
                "@type": "Question",
                "name": "Can I track when a client views or downloads a file?",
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
              Built for Professional Video Delivery
            </motion.span>
            <motion.h1 variants={itemVariants} className="text-[clamp(42px,7vw,72px)] font-bold tracking-tight leading-[1.05] text-slate-900 dark:text-white mb-6">
              Professional File Sharing <em className="italic text-[#2e3d8e] font-semibold pr-2">for Video Editors</em>
            </motion.h1>
            <motion.p variants={itemVariants} className="text-base md:text-[19px] text-slate-600 dark:text-[#8b92b3] max-w-[620px] mx-auto leading-[1.65] mb-10">
              Deliver edits, exports and supporting project files through one professional link. Let clients preview supported video in the browser and keep delivery activity visible.
            </motion.p>
            <motion.div variants={itemVariants} className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <a href="/" onClick={() => window.plausible && window.plausible('video_editors_primary_cta')} className="group relative overflow-hidden inline-flex items-center gap-2 px-8 py-4 bg-[#2e3d8e] hover:bg-[#1f295e] dark:bg-blue-600 dark:hover:bg-blue-700 text-white text-[16px] font-semibold rounded-xl transition-all hover:-translate-y-0.5">
                <span className="relative z-10 flex items-center gap-2">Deliver a Video Project</span>
              </a>
              <Link to="/register" className="inline-flex items-center px-8 py-4 border border-slate-300 dark:border-white/10 hover:border-[#2e3d8e] dark:hover:border-blue-500 text-slate-700 dark:text-[#8b92b3] hover:text-[#2e3d8e] dark:hover:text-white text-[16px] font-semibold rounded-xl transition-all bg-transparent">
                Explore the Workflow
              </Link>
            </motion.div>
            <motion.div variants={itemVariants} className="mt-8 text-sm text-slate-500 dark:text-[#8b92b3] flex flex-wrap justify-center gap-4">
              <span className="flex items-center gap-1.5"><CheckCircle2 className="w-4 h-4 text-[#2e3d8e] dark:text-blue-400" /> Video preview</span>
              <span className="flex items-center gap-1.5"><CheckCircle2 className="w-4 h-4 text-[#2e3d8e] dark:text-blue-400" /> Multiple-file delivery</span>
              <span className="flex items-center gap-1.5"><CheckCircle2 className="w-4 h-4 text-[#2e3d8e] dark:text-blue-400" /> Access controls</span>
              <span className="flex items-center gap-1.5"><CheckCircle2 className="w-4 h-4 text-[#2e3d8e] dark:text-blue-400" /> Recipient activity</span>
            </motion.div>
            <motion.div variants={itemVariants} className="mt-16 rounded-2xl flex items-center justify-center overflow-hidden relative border border-slate-200 dark:border-white/10 shadow-lg dark:shadow-none bg-white dark:bg-zinc-900">
              <img src={imgSeoLight} alt="SendByCloud File Sharing for Video Editors interface" loading="eager" width="936" height="600" className="w-full h-auto object-cover block dark:hidden" />
              <img src={imgSeoDark} alt="SendByCloud File Sharing for Video Editors interface" loading="eager" width="936" height="600" className="w-full h-auto object-cover hidden dark:block" />
            </motion.div>
          </motion.div>
        </section>

        {/* 2. Intro */}
        <section className="py-20 md:py-28 px-5 bg-white dark:bg-zinc-900/50">
          <motion.div initial="hidden" whileInView="visible" viewport={{ once: true, margin: "-100px" }} variants={containerVariants} className="max-w-[1000px] mx-auto text-center">
            <motion.div variants={itemVariants} className="mb-12">
              <h2 className="text-[clamp(26px,3.5vw,40px)] font-bold tracking-tight leading-[1.1] mb-4">Keep the Complete Delivery in One Place</h2>
              <p className="text-[17px] text-slate-600 dark:text-[#8b92b3] max-w-[750px] mx-auto mb-6">
                Final delivery often includes more than one video. SendByCloud lets video editors group exports, alternate cuts, audio, images and supported documents into one organised delivery link.
              </p>
              <p className="text-[17px] text-slate-600 dark:text-[#8b92b3] max-w-[750px] mx-auto">
                Clients receive a structured recipient page instead of searching through multiple emails, messages and download links.
              </p>
            </motion.div>
          </motion.div>
        </section>

        {/* 3. Preview and Activity */}
        <section className="py-20 md:py-28 px-5">
          <motion.div initial="hidden" whileInView="visible" viewport={{ once: true, margin: "-100px" }} variants={containerVariants} className="max-w-[1000px] mx-auto">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-16 items-center mb-24">
              <motion.div variants={itemVariants}>
                <h2 className="text-3xl font-bold mb-4">Let Clients Preview Supported Video</h2>
                <p className="text-[16px] text-slate-600 dark:text-[#8b92b3] leading-[1.8]">
                  Supported video is processed for browser playback so the recipient can watch from the delivery page before downloading. This helps the client identify the correct file and understand the delivery before starting a large download.
                </p>
              </motion.div>
              <motion.div variants={itemVariants} className="rounded-2xl h-[300px] flex items-center justify-center overflow-hidden relative">
                <img src={imgVideoLight} alt="Video preview in the browser through a professional delivery link" loading="lazy" width="936" height="600" className="w-full h-full object-cover block dark:hidden" />
                <img src={imgVideoDark} alt="Video preview in the browser through a professional delivery link" loading="lazy" width="936" height="600" className="w-full h-full object-cover hidden dark:block" />
              </motion.div>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-16 items-center">
              <motion.div variants={itemVariants} className="order-2 md:order-1 rounded-2xl h-[300px] flex items-center justify-center overflow-hidden relative">
                <img src={imgRecipLight} alt="Delivery status and view/download activity tracking on SendByCloud" loading="lazy" width="936" height="600" className="w-full h-full object-cover block dark:hidden" />
                <img src={imgRecipDark} alt="Delivery status and view/download activity tracking on SendByCloud" loading="lazy" width="936" height="600" className="w-full h-full object-cover hidden dark:block" />
              </motion.div>
              <motion.div variants={itemVariants} className="order-1 md:order-2">
                <h2 className="text-3xl font-bold mb-4">Know When the Delivery Moves Forward</h2>
                <p className="text-[16px] text-slate-600 dark:text-[#8b92b3] leading-[1.8]">
                  View and download activity helps editors understand whether a delivery has been opened or retrieved. It provides useful delivery visibility without representing client approval or acceptance.
                </p>
              </motion.div>
            </div>
          </motion.div>
        </section>

        {/* 4. Workflow Grid */}
        <section className="py-20 md:py-28 px-5 bg-white dark:bg-zinc-900/50">
          <motion.div initial="hidden" whileInView="visible" viewport={{ once: true, margin: "-100px" }} variants={containerVariants} className="max-w-[1000px] mx-auto">
            <div className="text-center mb-16">
              <h2 className="text-[clamp(26px,3.5vw,40px)] font-bold tracking-tight leading-[1.1]">How the Delivery Workflow Works</h2>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-5 gap-8">
              {[
                { icon: <Video className="w-6 h-6" />, title: "Upload the project delivery", desc: "Add final videos and supporting files." },
                { icon: <PlayCircle className="w-6 h-6" />, title: "Wait for preview readiness", desc: "Supported video is prepared for browser playback." },
                { icon: <Eye className="w-6 h-6" />, title: "Check before sharing", desc: "Preview supported files and confirm the correct delivery." },
                { icon: <Lock className="w-6 h-6" />, title: "Protect and send", desc: "Choose appropriate password, expiry or download settings and share the link." },
                { icon: <Activity className="w-6 h-6" />, title: "Follow the activity", desc: "See genuine recipient view and download events." }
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
              <h2 className="text-[clamp(26px,3.5vw,40px)] font-bold tracking-tight leading-[1.1]">Delivery Controls for Client Work</h2>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {[
                { title: "Password-Protected Links", desc: "Add password protection to selected client deliveries." },
                { title: "Expiring Deliveries", desc: "Use expiry settings for projects that should remain available for a limited period." },
                { title: "One-Time Download", desc: "Use one-time download when the delivery should permit one successful retrieval." },
                { title: "Automatic Removal Option", desc: "When enabled, the SendByCloud-hosted file can be removed after the permitted download completes." }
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
              <h2 className="text-[clamp(26px,3.5vw,40px)] font-bold tracking-tight leading-[1.1]">Useful Across Video Workflows</h2>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {[
                { icon: <MonitorPlay className="w-5 h-5" />, title: "Freelance Editors", desc: "Deliver finished exports and supporting assets through a professional recipient page." },
                { icon: <Film className="w-5 h-5" />, title: "Production Companies", desc: "Share final cuts and production documents through a structured delivery link." },
                { icon: <Briefcase className="w-5 h-5" />, title: "Agencies", desc: "Deliver campaign videos and related creative files without splitting the handoff across messages." },
                { icon: <Users className="w-5 h-5" />, title: "Content Teams", desc: "Keep multiple exports organised in one delivery and retain visibility of genuine recipient activity." }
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
              <h2 className="text-[clamp(26px,3.5vw,40px)] font-bold tracking-tight leading-[1.1]">Video Editor Delivery FAQs</h2>
            </motion.div>
            <motion.div variants={itemVariants} className="border-t border-slate-200 dark:border-white/10">
              <FAQItem 
                question="Can clients preview the video before downloading?" 
                answer="Yes. Supported video can be viewed through the browser delivery experience once preview processing is ready." 
              />
              <FAQItem 
                question="Can I include multiple exports in one delivery?" 
                answer="Yes. Multiple files can be grouped into one delivery link, subject to applicable transfer rules." 
              />
              <FAQItem 
                question="Can I include audio, artwork and documents?" 
                answer="Supported audio, images, PDFs and compatible documents can be included alongside the video files." 
              />
              <FAQItem 
                question="Can I track when a client views or downloads a file?" 
                answer="SendByCloud provides delivery-level activity for genuine recipient views and downloads." 
              />
            </motion.div>
          </motion.div>
        </section>

        {/* 8. Final CTA */}
        <section className="py-24 md:py-32 px-5 text-center">
          <motion.div initial="hidden" whileInView="visible" viewport={{ once: true, margin: "-100px" }} variants={containerVariants} className="max-w-[800px] mx-auto">
            <motion.h2 variants={itemVariants} className="text-[clamp(32px,5vw,48px)] font-bold tracking-tight leading-[1.05] mb-6">
              Give Every Video Project a Professional Delivery
            </motion.h2>
            <motion.p variants={itemVariants} className="text-[17px] text-slate-600 dark:text-[#8b92b3] leading-[1.8] mb-10 max-w-[600px] mx-auto">
              Upload, preview, protect and deliver your video project through one clean client-facing link.
            </motion.p>
            <motion.div variants={itemVariants} className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <a href="/" onClick={() => window.plausible && window.plausible('video_editors_footer_cta')} className="group relative overflow-hidden inline-flex items-center gap-2 px-8 py-4 bg-[#2e3d8e] hover:bg-[#1f295e] dark:bg-blue-600 dark:hover:bg-blue-700 text-white text-[16px] font-semibold rounded-xl transition-all">
                <span className="relative z-10">Deliver a Video Project</span>
              </a>
            </motion.div>
          </motion.div>
        </section>
      </main>

      <Footer />
    </div>
  );
};

export default VideoEditors;
