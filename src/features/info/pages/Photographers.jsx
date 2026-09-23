import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Helmet } from 'react-helmet-async';
import { Link } from 'react-router-dom';
import { 
  ChevronDown, Camera, Image as ImageIcon, Layers, Eye, Settings, Send, 
  Lock, Clock, Download, Activity, Briefcase, FileText, CheckCircle2, User, Users
} from 'lucide-react';
import Footer from '../../../shared/components/Footer';

// Use placeholders/existing assets as assumed
import imgProfLight from '../../../assets/send-large-files-professional-deliveries.webp';
import imgProfDark from '../../../assets/send-large-files-professional-deliveries-dark.webp';
import imgSeoLight from '../../../assets/seo/file-sharing-photographers-light.webp';
import imgSeoDark from '../../../assets/seo/file-sharing-photographers-dark.webp';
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
          if (!isOpen && window.plausible) window.plausible('photographers_faq_open'); 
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

const Photographers = () => {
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
        <title>File Sharing for Photographers | SendByCloud</title>
        <meta name="description" content="Deliver high-resolution photos and project files through clean share links with image preview, access controls and delivery tracking." />
        <link rel="canonical" href="https://www.sendbycloud.com/file-sharing-for-photographers" />
        <meta name="robots" content="index, follow" />
        <meta property="og:title" content="File Sharing for Photographers | SendByCloud" />
        <meta property="og:description" content="Deliver high-resolution photos and project files through clean share links with image preview, access controls and delivery tracking." />
        <meta property="og:url" content="https://www.sendbycloud.com/file-sharing-for-photographers" />
        <meta name="twitter:title" content="File Sharing for Photographers | SendByCloud" />
        <meta name="twitter:description" content="Deliver high-resolution photos and project files through clean share links with image preview, access controls and delivery tracking." />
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
                "name": "Photographers",
                "item": "https://www.sendbycloud.com/file-sharing-for-photographers"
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
                "name": "Can clients preview photos before downloading?",
                "acceptedAnswer": {
                  "@type": "Answer",
                  "text": "Yes. Supported images can be viewed through the delivery page before downloading."
                }
              },
              {
                "@type": "Question",
                "name": "Can I send multiple photos using one link?",
                "acceptedAnswer": {
                  "@type": "Answer",
                  "text": "Multiple files can be grouped into one delivery link, subject to applicable account and transfer rules."
                }
              },
              {
                "@type": "Question",
                "name": "Can I password-protect a photo delivery?",
                "acceptedAnswer": {
                  "@type": "Answer",
                  "text": "Selected delivery links can use password protection together with applicable expiry and download controls."
                }
              },
              {
                "@type": "Question",
                "name": "Can I include video and documents with the photos?",
                "acceptedAnswer": {
                  "@type": "Answer",
                  "text": "Supported videos, PDFs, audio and compatible documents can be included in the same delivery."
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
              Professional Photo Delivery
            </motion.span>
            <motion.h1 variants={itemVariants} className="text-[clamp(42px,7vw,72px)] font-bold tracking-tight leading-[1.05] text-slate-900 dark:text-white mb-6">
              Professional File Sharing <em className="italic text-[#2e3d8e] font-semibold pr-2">for Photographers</em>
            </motion.h1>
            <motion.p variants={itemVariants} className="text-base md:text-[19px] text-slate-600 dark:text-[#8b92b3] max-w-[620px] mx-auto leading-[1.65] mb-10">
              Deliver photos and supporting project files through one clean link. Let clients preview supported images before downloading and keep delivery activity visible.
            </motion.p>
            <motion.div variants={itemVariants} className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <a href="/" onClick={() => window.plausible && window.plausible('photographers_primary_cta')} className="group relative overflow-hidden inline-flex items-center gap-2 px-8 py-4 bg-[#2e3d8e] hover:bg-[#1f295e] dark:bg-blue-600 dark:hover:bg-blue-700 text-white text-[16px] font-semibold rounded-xl transition-all hover:-translate-y-0.5">
                <span className="relative z-10 flex items-center gap-2">Deliver Your Photos</span>
              </a>
              <Link to="/register" className="inline-flex items-center px-8 py-4 border border-slate-300 dark:border-white/10 hover:border-[#2e3d8e] dark:hover:border-blue-500 text-slate-700 dark:text-[#8b92b3] hover:text-[#2e3d8e] dark:hover:text-white text-[16px] font-semibold rounded-xl transition-all bg-transparent">
                See the Delivery Workflow
              </Link>
            </motion.div>
            <motion.div variants={itemVariants} className="mt-8 text-sm text-slate-500 dark:text-[#8b92b3] flex flex-wrap justify-center gap-4">
              <span className="flex items-center gap-1.5"><CheckCircle2 className="w-4 h-4 text-[#2e3d8e] dark:text-blue-400" /> Image preview</span>
              <span className="flex items-center gap-1.5"><CheckCircle2 className="w-4 h-4 text-[#2e3d8e] dark:text-blue-400" /> Multiple-file delivery</span>
              <span className="flex items-center gap-1.5"><CheckCircle2 className="w-4 h-4 text-[#2e3d8e] dark:text-blue-400" /> Access controls</span>
              <span className="flex items-center gap-1.5"><CheckCircle2 className="w-4 h-4 text-[#2e3d8e] dark:text-blue-400" /> Activity tracking</span>
            </motion.div>
            <motion.div variants={itemVariants} className="mt-16 rounded-2xl flex items-center justify-center overflow-hidden relative border border-slate-200 dark:border-white/10 shadow-lg dark:shadow-none bg-white dark:bg-zinc-900">
              <img src={imgSeoLight} alt="SendByCloud File Sharing for Photographers interface" loading="eager" width="936" height="600" className="w-full h-auto object-cover block dark:hidden" />
              <img src={imgSeoDark} alt="SendByCloud File Sharing for Photographers interface" loading="eager" width="936" height="600" className="w-full h-auto object-cover hidden dark:block" />
            </motion.div>
          </motion.div>
        </section>

        {/* 2. Intro */}
        <section className="py-20 md:py-28 px-5 bg-white dark:bg-zinc-900/50">
          <motion.div initial="hidden" whileInView="visible" viewport={{ once: true, margin: "-100px" }} variants={containerVariants} className="max-w-[1000px] mx-auto text-center">
            <motion.div variants={itemVariants} className="mb-12">
              <h2 className="text-[clamp(26px,3.5vw,40px)] font-bold tracking-tight leading-[1.1] mb-4">Move Beyond Scattered Attachments and Download Links</h2>
              <p className="text-[17px] text-slate-600 dark:text-[#8b92b3] max-w-[750px] mx-auto">
                Photography deliveries can include many images, documents and supporting files. SendByCloud gives the complete handoff one organised destination instead of dividing it across separate emails or messages.
              </p>
            </motion.div>
          </motion.div>
        </section>

        {/* 3. Preview and Activity */}
        <section className="py-20 md:py-28 px-5">
          <motion.div initial="hidden" whileInView="visible" viewport={{ once: true, margin: "-100px" }} variants={containerVariants} className="max-w-[1000px] mx-auto">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-16 items-center mb-24">
              <motion.div variants={itemVariants}>
                <h2 className="text-3xl font-bold mb-4">Preview Supported Images Before Downloading</h2>
                <p className="text-[16px] text-slate-600 dark:text-[#8b92b3] leading-[1.8]">
                  Clients can view supported images from the delivery page before downloading. Preview helps the recipient identify the correct files and gives the delivery a more polished presentation.
                </p>
              </motion.div>
              <motion.div variants={itemVariants} className="rounded-2xl h-[300px] flex items-center justify-center overflow-hidden relative">
                <img src={imgRecipLight} alt="Image preview in the browser through a professional SendByCloud link" loading="lazy" width="936" height="600" className="w-full h-full object-cover block dark:hidden" />
                <img src={imgRecipDark} alt="Image preview in the browser through a professional SendByCloud link" loading="lazy" width="936" height="600" className="w-full h-full object-cover hidden dark:block" />
              </motion.div>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-16 items-center">
              <motion.div variants={itemVariants} className="order-2 md:order-1 rounded-2xl h-[300px] flex items-center justify-center overflow-hidden relative">
                <img src={imgProfLight} alt="Multiple images and documents grouped securely in one delivery package" loading="lazy" width="936" height="600" className="w-full h-full object-cover block dark:hidden" />
                <img src={imgProfDark} alt="Multiple images and documents grouped securely in one delivery package" loading="lazy" width="936" height="600" className="w-full h-full object-cover hidden dark:block" />
              </motion.div>
              <motion.div variants={itemVariants} className="order-1 md:order-2">
                <h2 className="text-3xl font-bold mb-4">Deliver More Than Photos</h2>
                <p className="text-[16px] text-slate-600 dark:text-[#8b92b3] leading-[1.8] mb-4">
                  Include supported images together with PDFs, video, audio and compatible documents when the project requires a complete delivery package.
                </p>
                <ul className="text-[15px] text-slate-600 dark:text-[#8b92b3] space-y-2">
                  <li className="flex items-start gap-2"><div className="mt-1 w-1.5 h-1.5 rounded-full bg-[#2e3d8e] dark:bg-blue-400 shrink-0"></div>Final photo selections prepared for delivery</li>
                  <li className="flex items-start gap-2"><div className="mt-1 w-1.5 h-1.5 rounded-full bg-[#2e3d8e] dark:bg-blue-400 shrink-0"></div>Supporting usage notes</li>
                  <li className="flex items-start gap-2"><div className="mt-1 w-1.5 h-1.5 rounded-full bg-[#2e3d8e] dark:bg-blue-400 shrink-0"></div>PDFs and project documents</li>
                  <li className="flex items-start gap-2"><div className="mt-1 w-1.5 h-1.5 rounded-full bg-[#2e3d8e] dark:bg-blue-400 shrink-0"></div>Behind-the-scenes video</li>
                  <li className="flex items-start gap-2"><div className="mt-1 w-1.5 h-1.5 rounded-full bg-[#2e3d8e] dark:bg-blue-400 shrink-0"></div>Audio or campaign assets</li>
                </ul>
              </motion.div>
            </div>
          </motion.div>
        </section>

        {/* 4. Workflow Grid */}
        <section className="py-20 md:py-28 px-5 bg-white dark:bg-zinc-900/50">
          <motion.div initial="hidden" whileInView="visible" viewport={{ once: true, margin: "-100px" }} variants={containerVariants} className="max-w-[1000px] mx-auto">
            <div className="text-center mb-16">
              <h2 className="text-[clamp(26px,3.5vw,40px)] font-bold tracking-tight leading-[1.1]">How Photo Delivery Works</h2>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-5 gap-8">
              {[
                { icon: <ImageIcon className="w-6 h-6" />, title: "Add the project files", desc: "Upload photos and related supported files." },
                { icon: <Eye className="w-6 h-6" />, title: "Review the delivery", desc: "Preview supported images after upload and confirm the correct files." },
                { icon: <Settings className="w-6 h-6" />, title: "Choose controls", desc: "Add password protection, expiry or download controls where appropriate." },
                { icon: <Send className="w-6 h-6" />, title: "Send one link", desc: "Give the client one professional delivery page." },
                { icon: <Activity className="w-6 h-6" />, title: "Keep activity visible", desc: "See genuine recipient views and downloads." }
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
              <h2 className="text-[clamp(26px,3.5vw,40px)] font-bold tracking-tight leading-[1.1]">Controls for Professional Client Delivery</h2>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {[
                { title: "Password Protection", desc: "Add password protection to selected client delivery links." },
                { title: "Link Expiry", desc: "Choose an expiry setting appropriate to the project handoff." },
                { title: "One-Time Download", desc: "Limit the delivery to one successful download when the project requires it." },
                { title: "Delivery Activity", desc: "See genuine recipient views and downloads without relying only on follow-up messages." }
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
              <h2 className="text-[clamp(26px,3.5vw,40px)] font-bold tracking-tight leading-[1.1]">Useful Across Photography Work</h2>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {[
                { icon: <Briefcase className="w-5 h-5" />, title: "Commercial Photographers", desc: "Deliver campaign images and supporting files through a professional link." },
                { icon: <Users className="w-5 h-5" />, title: "Event Photographers", desc: "Organise the client handoff through one delivery instead of multiple message attachments." },
                { icon: <Camera className="w-5 h-5" />, title: "Product and Fashion Photographers", desc: "Share final images and related campaign assets through a cleaner recipient experience." },
                { icon: <User className="w-5 h-5" />, title: "Freelancers and Studios", desc: "Deliver complete project files while keeping recipient activity visible." }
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
              <h2 className="text-[clamp(26px,3.5vw,40px)] font-bold tracking-tight leading-[1.1]">Photography Delivery FAQs</h2>
            </motion.div>
            <motion.div variants={itemVariants} className="border-t border-slate-200 dark:border-white/10">
              <FAQItem 
                question="Can clients preview photos before downloading?" 
                answer="Yes. Supported images can be viewed through the delivery page before downloading." 
              />
              <FAQItem 
                question="Can I send multiple photos using one link?" 
                answer="Multiple files can be grouped into one delivery link, subject to applicable account and transfer rules." 
              />
              <FAQItem 
                question="Can I password-protect a photo delivery?" 
                answer="Selected delivery links can use password protection together with applicable expiry and download controls." 
              />
              <FAQItem 
                question="Can I include video and documents with the photos?" 
                answer="Supported videos, PDFs, audio and compatible documents can be included in the same delivery." 
              />
            </motion.div>
          </motion.div>
        </section>

        {/* 8. Final CTA */}
        <section className="py-24 md:py-32 px-5 text-center">
          <motion.div initial="hidden" whileInView="visible" viewport={{ once: true, margin: "-100px" }} variants={containerVariants} className="max-w-[800px] mx-auto">
            <motion.h2 variants={itemVariants} className="text-[clamp(32px,5vw,48px)] font-bold tracking-tight leading-[1.05] mb-6">
              Deliver Your Next Photo Project Professionally
            </motion.h2>
            <motion.p variants={itemVariants} className="text-[17px] text-slate-600 dark:text-[#8b92b3] leading-[1.8] mb-10 max-w-[600px] mx-auto">
              Give clients one clean link to preview supported images, download project files and receive the complete delivery.
            </motion.p>
            <motion.div variants={itemVariants} className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <a href="/" onClick={() => window.plausible && window.plausible('photographers_footer_cta')} className="group relative overflow-hidden inline-flex items-center gap-2 px-8 py-4 bg-[#2e3d8e] hover:bg-[#1f295e] dark:bg-blue-600 dark:hover:bg-blue-700 text-white text-[16px] font-semibold rounded-xl transition-all">
                <span className="relative z-10">Deliver Your Photos</span>
              </a>
            </motion.div>
          </motion.div>
        </section>
      </main>

      <Footer />
    </div>
  );
};

export default Photographers;
