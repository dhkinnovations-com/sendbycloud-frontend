import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import PrerenderAwareHelmet from '../../../shared/components/PrerenderAwareHelmet';
import { Link } from 'react-router-dom';
import { ChevronDown, UploadCloud, Link as LinkIcon, Send, CheckCircle } from 'lucide-react';
import Footer from '../../../shared/components/Footer';
import ResponsiveThemedImage from '../../../shared/components/ResponsiveThemedImage';
import { WEBP_936 } from '../../../shared/utils/websiteWebpAssets';

const FAQItem = ({ question, answer }) => {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <div className="border-b border-slate-200 dark:border-white/10">
      <button
        onClick={() => setIsOpen(!isOpen)}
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

const SendLargeFiles = () => {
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

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-zinc-950 text-slate-900 dark:text-white font-sans selection:bg-[var(--sbc-primary-600)]/30 overflow-x-hidden pt-24">
      <PrerenderAwareHelmet canonical="https://www.sendbycloud.com/send-large-files">
        <title>Send Large Files Online Free – Up to 30 GB | SendByCloud</title>
        <meta name="description" content="Send large files online for free. Share up to 7 GB without signing up or up to 30 GB with a registered free account. Create a secure link for easy sharing." />
        <meta property="og:title" content="Send Large Files Online Free – Up to 30 GB | SendByCloud" />
        <meta property="og:description" content="Send large files online for free. Share up to 7 GB without signing up or up to 30 GB with a registered free account. Create a secure link for easy sharing." />
        <meta property="og:url" content="https://www.sendbycloud.com/send-large-files" />
        <meta name="twitter:title" content="Send Large Files Online Free – Up to 30 GB | SendByCloud" />
        <meta name="twitter:description" content="Send large files online for free. Share up to 7 GB without signing up or up to 30 GB with a registered free account. Create a secure link for easy sharing." />
        <meta property="og:image" content="https://www.sendbycloud.com/assets/social/sendbycloud-blog-social-1200x630-light.png" />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta property="og:image:type" content="image/png" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:image" content="https://www.sendbycloud.com/assets/social/sendbycloud-blog-social-1200x630-light.png" />
        <link rel="canonical" href="https://www.sendbycloud.com/send-large-files" />
        <meta name="robots" content="index, follow" />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "BreadcrumbList",
            "itemListElement": [
              { "@type": "ListItem", "position": 1, "name": "Home", "item": "https://www.sendbycloud.com/" },
              { "@type": "ListItem", "position": 2, "name": "Send Large Files", "item": "https://www.sendbycloud.com/send-large-files" }
            ]
          }) }} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "FAQPage",
            "mainEntity": [
              {
                "@type": "Question",
                "name": "How can I send a file that is too large for email?",
                "acceptedAnswer": { "@type": "Answer", "text": "Upload the file to SendByCloud, create a sharing link and send that link to your recipient. This avoids trying to attach the large file directly to an email." }
              },
              {
                "@type": "Question",
                "name": "What size files can I send with SendByCloud?",
                "acceptedAnswer": { "@type": "Answer", "text": "Guest free transfers support up to 7GB with a 3-day expiry. Registered free transfers support up to 30GB with a 7-day expiry." }
              },
              {
                "@type": "Question",
                "name": "Can I preview my files before sharing them?",
                "acceptedAnswer": { "@type": "Answer", "text": "Yes. Senders can preview supported content after upload and check the delivery before sharing the link. Recipients can also preview supported files before downloading." }
              },
              {
                "@type": "Question",
                "name": "Can I send large video files?",
                "acceptedAnswer": { "@type": "Answer", "text": "Yes. You can upload and share large video files through a transfer link. Supported videos can also be processed for online preview." }
              },
              {
                "@type": "Question",
                "name": "Can I protect a large-file transfer with a password?",
                "acceptedAnswer": { "@type": "Answer", "text": "Yes. Password protection can be added to a transfer so recipients must enter the correct password before accessing the shared files." }
              },
              {
                "@type": "Question",
                "name": "Can a file-sharing link expire automatically?",
                "acceptedAnswer": { "@type": "Answer", "text": "Yes. You can apply an expiry to a transfer so the link remains active only for the selected period." }
              },
              {
                "@type": "Question",
                "name": "Can I allow only one download?",
                "acceptedAnswer": { "@type": "Answer", "text": "Yes. The one-time download option can make the transfer unavailable after the permitted download has been used." }
              },
              {
                "@type": "Question",
                "name": "Can I prevent recipients from downloading a shared file?",
                "acceptedAnswer": { "@type": "Answer", "text": "Yes. For supported preview formats, you can disable the download option and share the file for online preview. This removes the normal download button, although it cannot prevent screen capture or every possible method of copying content." }
              },
              {
                "@type": "Question",
                "name": "Does the recipient need a SendByCloud account?",
                "acceptedAnswer": { "@type": "Answer", "text": "Recipients can access a shared transfer link without creating an account, subject to any password or access controls applied by the sender." }
              },
              {
                "@type": "Question",
                "name": "Can I see whether a transfer was accessed?",
                "acceptedAnswer": { "@type": "Answer", "text": "Registered users can use transfer analytics to review activity associated with their shared deliveries." }
              }
            ]
          }) }} />
      </PrerenderAwareHelmet>

      {/* Ambient Glow */}
      <div className="fixed top-[-20%] left-1/2 w-[900px] h-[900px] -translate-x-1/2 bg-[radial-gradient(circle,rgba(46,61,142,0.05)_0%,transparent_70%)] dark:bg-[radial-gradient(circle,rgba(255,255,255,0.03)_0%,transparent_70%)] pointer-events-none z-0 mix-blend-multiply dark:mix-blend-screen animate-pulse duration-[8000ms]" />

      <main className="relative z-10">
        {/* 1. Hero Section */}
        <section className="pt-24 pb-20 md:pt-32 md:pb-28 px-5">
          <motion.div initial="hidden" animate="visible" variants={containerVariants} className="max-w-[1000px] mx-auto text-center">
            <motion.h1 variants={itemVariants} className="text-[clamp(42px,7vw,72px)] font-bold tracking-tight leading-[1.05] text-slate-900 dark:text-white mb-6">
              Send Large Files Online <em className="italic text-[#2e3d8e] font-semibold pr-2">with Confidence</em>
            </motion.h1>
            <motion.p variants={itemVariants} className="text-base md:text-[19px] text-slate-600 dark:text-[#8b92b3] max-w-[620px] mx-auto leading-[1.65] mb-10">
              Send large files online without email attachment limits. Share up to 7 GB for free as a guest, with a 3-day expiry, or up to 30 GB with a registered free account and a 7-day expiry.
            </motion.p>
            <motion.div variants={itemVariants} className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <Link to="/" className="group relative overflow-hidden inline-flex items-center gap-2 px-8 py-4 bg-[var(--sbc-primary-600)] hover:bg-[var(--sbc-primary-700)] dark:bg-[var(--sbc-primary-600)] dark:hover:bg-[var(--sbc-primary-700)] text-white text-[16px] font-semibold rounded-xl transition-all hover:-translate-y-0.5">
                <span className="relative z-10 flex items-center gap-2">Send Large Files</span>
              </Link>
            </motion.div>
          </motion.div>
        </section>

        {/* 2. Problem/Benefit Section */}
        <section className="py-20 md:py-28 px-5 bg-white dark:bg-zinc-900/50">
          <motion.div initial="hidden" whileInView="visible" viewport={{ once: true, margin: "-100px" }} variants={containerVariants} className="max-w-[1000px] mx-auto text-center">
            <motion.div variants={itemVariants} className="mb-12">
              <h2 className="text-[clamp(26px,3.5vw,40px)] font-bold tracking-tight leading-[1.1] mb-4">
                Files too large for email?
              </h2>
              <p className="text-[17px] text-slate-600 dark:text-[#8b92b3] max-w-[700px] mx-auto">
                Email attachments are usually limited to 25MB. When your video, presentation, or folder exceeds that limit, SendByCloud delivers it securely and professionally. Move beyond bounce-backs and file size errors.
              </p>
            </motion.div>
          </motion.div>
        </section>

        {/* 3. Four-step “How it works” section */}
        <section className="py-20 md:py-28 px-5">
          <motion.div initial="hidden" whileInView="visible" viewport={{ once: true, margin: "-100px" }} variants={containerVariants} className="max-w-[1000px] mx-auto">
            <motion.div variants={itemVariants} className="text-center mb-16">
              <span className="block text-xs font-semibold tracking-[0.12em] uppercase text-slate-500 dark:text-white/60 mb-4">How It Works</span>
              <h2 className="text-[clamp(26px,3.5vw,40px)] font-bold tracking-tight leading-[1.1]">Four simple steps to <em className="italic text-[#2e3d8e] font-semibold pr-1">send big files.</em></h2>
            </motion.div>
            
            <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
              {[
                { icon: <UploadCloud />, title: "1. Upload", desc: "Select your large files or folders." },
                { icon: <LinkIcon />, title: "2. Choose Method", desc: "Enter an email or generate a sharing link." },
                { icon: <Send />, title: "3. Transfer", desc: "Click Transfer to securely upload your files." },
                { icon: <CheckCircle />, title: "4. Deliver", desc: "Your recipient gets a professional download page." }
              ].map((step, idx) => (
                <motion.div key={idx} variants={itemVariants} className="bg-white dark:bg-zinc-900 p-6 rounded-[20px] border border-slate-200 dark:border-white/10 text-center">
                  <div className="w-12 h-12 rounded-full bg-[var(--sbc-primary-600)]/10 text-[#2e3d8e] dark:bg-blue-400/10 dark:text-blue-400 flex items-center justify-center mx-auto mb-4">
                    {step.icon}
                  </div>
                  <h3 className="text-xl font-bold mb-2">{step.title}</h3>
                  <p className="text-sm text-slate-600 dark:text-[#8b92b3]">{step.desc}</p>
                </motion.div>
              ))}
            </div>
            
            <motion.div variants={itemVariants} className="mt-12 text-center">
              <Link to="/" className="inline-flex items-center gap-2 px-8 py-4 bg-[var(--sbc-primary-600)] hover:bg-[var(--sbc-primary-700)] dark:bg-[var(--sbc-primary-600)] dark:hover:bg-[var(--sbc-primary-700)] text-white text-[16px] font-semibold rounded-xl transition-all">
                Upload and Share Your Files
              </Link>
            </motion.div>
          </motion.div>
        </section>

        {/* 4. Feature/control cards */}
        <section className="py-20 md:py-28 px-5 bg-white dark:bg-zinc-900/50">
          <motion.div initial="hidden" whileInView="visible" viewport={{ once: true, margin: "-100px" }} variants={containerVariants} className="max-w-[1000px] mx-auto">
            <motion.div variants={itemVariants} className="text-center mb-16">
              <h2 className="text-[clamp(26px,3.5vw,40px)] font-bold tracking-tight leading-[1.1]">Powerful features for <em className="italic text-[#2e3d8e] font-semibold pr-1">large transfers.</em></h2>
            </motion.div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[
                { title: "Guest free transfers up to 7GB", desc: "Create a guest delivery link with a three-day expiry." },
                { title: "Registered free transfers up to 30GB", desc: "Use a registered free delivery with a seven-day expiry." },
                { title: "Preview before sharing", desc: "Preview supported files after upload and confirm the delivery before sharing the link." },
                { title: "Password protection", desc: "Keep your sensitive deliveries secure with custom passwords." },
                { title: "Custom expiry", desc: "Set links to expire when you want them to." },
                { title: "Disable downloads", desc: "Share supported files for online preview only." }
              ].map((feature, idx) => (
                <motion.div key={idx} variants={itemVariants} className="p-6 border border-slate-200 dark:border-white/10 rounded-2xl">
                  <h3 className="text-lg font-bold mb-2">{feature.title}</h3>
                  <p className="text-sm text-slate-600 dark:text-[#8b92b3]">{feature.desc}</p>
                </motion.div>
              ))}
            </div>
            
            <motion.p variants={itemVariants} className="text-center text-sm text-slate-500 dark:text-[#8b92b3] mt-10">
              Learn more about our <Link to="/secure-file-sharing" onClick={() => { window.plausible && window.plausible('large_files_internal_link'); }} className="text-[#2e3d8e] dark:text-blue-400 hover:underline">secure file-sharing controls</Link> for your deliveries.
            </motion.p>
          </motion.div>
        </section>

        {/* 5. Professional use-cases & 6. Large-video delivery & 7. Recipient-experience */}
        <section className="py-20 md:py-28 px-5">
          <motion.div initial="hidden" whileInView="visible" viewport={{ once: true, margin: "-100px" }} variants={containerVariants} className="max-w-[1000px] mx-auto">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-16 items-center mb-24">
              <motion.div variants={itemVariants}>
                <h3 className="text-3xl font-bold mb-4">Built for Professional Deliveries</h3>
                <p className="text-[16px] text-slate-600 dark:text-[#8b92b3] leading-[1.8] mb-6">
                  Whether you're delivering final client assets, sending RAW photography, or sharing high-resolution design files, SendByCloud ensures your work arrives safely and looks great doing it. 
                </p>
                <Link to="/register" className="text-[#2e3d8e] dark:text-blue-400 font-semibold hover:underline">
                  Create a Free Account
                </Link>
              </motion.div>
              <motion.div variants={itemVariants} className="rounded-2xl h-[300px] flex items-center justify-center overflow-hidden relative">
                <ResponsiveThemedImage variant="936" lightBase={WEBP_936.professionalDeliveries.light} darkBase={WEBP_936.professionalDeliveries.dark} alt="Secure delivery of large creative project files through SendByCloud" lazy className="w-full h-full" />
              </motion.div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-16 items-center mb-24">
              <motion.div variants={itemVariants} className="order-2 md:order-1 rounded-2xl h-[300px] flex items-center justify-center overflow-hidden relative">
                <ResponsiveThemedImage variant="936" lightBase={WEBP_936.videoPreview.light} darkBase={WEBP_936.videoPreview.dark} alt="Large video file delivered securely for online preview" lazy className="w-full h-full" />
              </motion.div>
              <motion.div variants={itemVariants} className="order-1 md:order-2">
                <h3 className="text-3xl font-bold mb-4">Large Video Delivery</h3>
                <p className="text-[16px] text-slate-600 dark:text-[#8b92b3] leading-[1.8]">
                  Video files are notoriously large. SendByCloud handles massive video files with ease. Supported video formats can even be previewed directly in the browser by your recipient, saving them from downloading huge files just to review them.
                </p>
              </motion.div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-16 items-center">
              <motion.div variants={itemVariants}>
                <h3 className="text-3xl font-bold mb-4">A Better Recipient Experience</h3>
                <p className="text-[16px] text-slate-600 dark:text-[#8b92b3] leading-[1.8]">
                  Your clients don't need an account to download the files you send. They get a clean, ad-free download page that focuses entirely on your work. It's fast, professional, and frictionless.
                </p>
              </motion.div>
              <motion.div variants={itemVariants} className="rounded-2xl h-[300px] flex items-center justify-center overflow-hidden relative">
                <ResponsiveThemedImage variant="936" lightBase={WEBP_936.recipientExperience.light} darkBase={WEBP_936.recipientExperience.dark} alt="Secure recipient page with file previews and download controls" lazy className="w-full h-full" />
              </motion.div>
            </div>
          </motion.div>
        </section>

        {/* 9. FAQ accordion */}
        <section className="py-20 md:py-28 px-5 bg-slate-100/50 dark:bg-zinc-900/30">
          <motion.div initial="hidden" whileInView="visible" viewport={{ once: true, margin: "-100px" }} variants={containerVariants} className="max-w-[800px] mx-auto">
            <motion.div variants={itemVariants} className="text-center mb-16">
              <h2 className="text-[clamp(26px,3.5vw,40px)] font-bold tracking-tight leading-[1.1]">Frequently asked questions</h2>
            </motion.div>
            
            <motion.div variants={itemVariants} className="border-t border-slate-200 dark:border-white/10">
              <FAQItem 
                question="How can I send a file that is too large for email?" 
                answer="Upload the file to SendByCloud, create a sharing link and send that link to your recipient. This avoids trying to attach the large file directly to an email."
              />
              <FAQItem 
                question="What size files can I send with SendByCloud?" 
                answer="Guest free transfers support up to 7GB with a 3-day expiry. Registered free transfers support up to 30GB with a 7-day expiry."
              />
              <FAQItem 
                question="Can I preview my files before sharing them?" 
                answer="Yes. Senders can preview supported content after upload and check the delivery before sharing the link. Recipients can also preview supported files before downloading."
              />
              <FAQItem 
                question="Can I send large video files?" 
                answer="Yes. You can upload and share large video files through a transfer link. Supported videos can also be processed for online preview."
              />
              <FAQItem 
                question="Can I protect a large-file transfer with a password?" 
                answer="Yes. Password protection can be added to a transfer so recipients must enter the correct password before accessing the shared files."
              />
              <FAQItem 
                question="Can a file-sharing link expire automatically?" 
                answer="Yes. You can apply an expiry to a transfer so the link remains active only for the selected period."
              />
              <FAQItem 
                question="Can I allow only one download?" 
                answer="Yes. The one-time download option can make the transfer unavailable after the permitted download has been used."
              />
              <FAQItem 
                question="Can I prevent recipients from downloading a shared file?" 
                answer="Yes. For supported preview formats, you can disable the download option and share the file for online preview. This removes the normal download button, although it cannot prevent screen capture or every possible method of copying content."
              />
              <FAQItem 
                question="Does the recipient need a SendByCloud account?" 
                answer="Recipients can access a shared transfer link without creating an account, subject to any password or access controls applied by the sender."
              />
              <FAQItem 
                question="Can I see whether a transfer was accessed?" 
                answer="Registered users can use transfer analytics to review activity associated with their shared deliveries."
              />
            </motion.div>
          </motion.div>
        </section>

        {/* 8. Final CTA section */}
        <section className="py-24 md:py-32 px-5 text-center">
          <motion.div initial="hidden" whileInView="visible" viewport={{ once: true, margin: "-100px" }} variants={containerVariants} className="max-w-[800px] mx-auto">
            <motion.h2 variants={itemVariants} className="text-[clamp(32px,5vw,48px)] font-bold tracking-tight leading-[1.05] mb-6">
              Start sending large files
            </motion.h2>
            <motion.p variants={itemVariants} className="text-[17px] text-slate-600 dark:text-[#8b92b3] leading-[1.8] mb-10 max-w-[600px] mx-auto">
              Move beyond email attachment limits and deliver your files through a secure, professional sharing link. Guest free transfers support up to 7GB with a 3-day expiry, while registered free transfers support up to 30GB with a 7-day expiry.
            </motion.p>
            <motion.div variants={itemVariants} className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <Link to="/" className="group relative overflow-hidden inline-flex items-center gap-2 px-8 py-4 bg-[var(--sbc-primary-600)] hover:bg-[var(--sbc-primary-700)] dark:bg-[var(--sbc-primary-600)] dark:hover:bg-[var(--sbc-primary-700)] text-white text-[16px] font-semibold rounded-xl transition-all">
                <span className="relative z-10">Send Your Files</span>
              </Link>
              <Link to="/register" className="inline-flex items-center px-8 py-4 border border-slate-300 dark:border-white/10 hover:border-blue-600 dark:hover:border-[#4f6ef7] text-slate-700 dark:text-[#8b92b3] hover:text-[#2e3d8e] dark:hover:text-white text-[16px] font-semibold rounded-xl transition-all bg-transparent">
                Create a Free Account
              </Link>
            </motion.div>
          </motion.div>
        </section>
        {/* SEO Internal Links */}
        <section className="py-10 px-5 text-center bg-white dark:bg-zinc-950">
          <div className="max-w-[800px] mx-auto">
            <div className="flex flex-wrap justify-center gap-4 text-sm text-slate-500 dark:text-[#8b92b3]">
              <Link to="/secure-file-sharing" className="hover:text-[#2e3d8e] dark:hover:text-blue-400 hover:underline">Secure File Sharing</Link>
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

      {/* 10. Existing website footer */}
      <Footer />
    </div>
  );
};

export default SendLargeFiles;
