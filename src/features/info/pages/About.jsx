import { useEffect } from 'react';
import { motion } from 'framer-motion';
import Footer from '../../../shared/components/Footer';
import { Link } from 'react-router-dom';
import PrerenderAwareHelmet from '../../../shared/components/PrerenderAwareHelmet';

const About = () => {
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
      transition: { duration: 0.6, ease: [0.25, 0.46, 0.45, 0.94] }
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-zinc-950 text-slate-900 dark:text-white font-sans selection:bg-[var(--sbc-primary-600)]/30 overflow-x-hidden pt-24">
      <PrerenderAwareHelmet>
        <title>About SendByCloud | Professional File Delivery Platform</title>
        <meta name="description" content="Learn about SendByCloud, a professional file delivery platform for securely sharing large files with previews, access controls and delivery tracking." />
        <link rel="canonical" href="https://www.sendbycloud.com/about" />
        <meta property="og:title" content="About SendByCloud | Professional File Delivery Platform" />
        <meta property="og:description" content="Learn about SendByCloud, a professional file delivery platform for securely sharing large files with previews, access controls and delivery tracking." />
        <meta property="og:url" content="https://www.sendbycloud.com/about" />
        <meta name="twitter:title" content="About SendByCloud | Professional File Delivery Platform" />
        <meta name="twitter:description" content="Learn about SendByCloud, a professional file delivery platform for securely sharing large files with previews, access controls and delivery tracking." />
        <meta name="robots" content="index, follow" />
      </PrerenderAwareHelmet>

      {/* Background ambient glow for dark mode, subtle for light mode */}
      <div className="fixed top-[-20%] left-1/2 w-[900px] h-[900px] -translate-x-1/2 bg-[radial-gradient(circle,rgba(46,61,142,0.05)_0%,transparent_70%)] dark:bg-[radial-gradient(circle,rgba(255,255,255,0.03)_0%,transparent_70%)] pointer-events-none z-0 mix-blend-multiply dark:mix-blend-screen animate-pulse duration-[8000ms]" />

      <main className="relative z-10">
        {/* HERO */}
        <section className="pt-24 pb-20 md:pt-32 md:pb-28 px-5">
          <motion.div
            initial="hidden" animate="visible" variants={containerVariants}
            className="max-w-[1000px] mx-auto text-center"
          >
            <motion.span variants={itemVariants} className="block text-xs font-semibold tracking-[0.12em] uppercase text-slate-500 dark:text-white/60 mb-6">
              About SendByCloud
            </motion.span>

            <motion.h1 variants={itemVariants} className="text-[clamp(42px,7vw,84px)] font-bold tracking-tight leading-[1.05] text-slate-900 dark:text-white mb-6">
              Deliver files.<br /><em className="italic text-[#2e3d8e] font-semibold pr-2">Deliver work.</em>
            </motion.h1>

            <motion.p variants={itemVariants} className="text-base md:text-[19px] text-slate-600 dark:text-[#8b92b3] max-w-[620px] mx-auto leading-[1.65] mb-10">
              SendByCloud is a cloud delivery platform built for creators, freelancers, agencies, and teams — where every file is delivered with the same care that went into the work.
            </motion.p>

            <motion.div variants={itemVariants} className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <Link to="/" className="group relative overflow-hidden inline-flex items-center gap-2 px-7 py-3.5 bg-[var(--sbc-primary-600)] hover:bg-[var(--sbc-primary-700)] dark:bg-[var(--sbc-primary-600)] dark:hover:bg-[var(--sbc-primary-700)] text-white text-[15px] font-semibold rounded-xl transition-all hover:-translate-y-0.5">
                <span className="relative z-10 flex items-center gap-2">
                  Get started
                  <svg className="w-4 h-4 transition-transform group-hover:translate-x-1" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24"><line x1="5" y1="12" x2="19" y2="12" /><polyline points="12 5 19 12 12 19" /></svg>
                </span>
                <div className="absolute top-0 -left-[75%] w-1/2 h-full bg-gradient-to-r from-transparent via-white/25 to-transparent skew-x-[-20deg] transition-all duration-700 ease-out group-hover:left-[125%]" />
              </Link>
            </motion.div>
          </motion.div>
        </section>

        {/* OUR STORY */}
        <section className="py-20 md:py-28 px-5">
          <motion.div
            initial="hidden" whileInView="visible" viewport={{ once: true, margin: "-100px" }} variants={containerVariants}
            className="max-w-[1000px] mx-auto"
          >
            <motion.div variants={itemVariants} className="text-center mb-16">
              <span className="block text-xs font-semibold tracking-[0.12em] uppercase text-slate-500 dark:text-white/60 mb-4">Our story</span>
              <h2 className="text-[clamp(26px,3.5vw,40px)] font-bold tracking-tight leading-[1.1] text-slate-900 dark:text-white">Built around a <em className="italic text-[#2e3d8e] font-semibold pr-1">single belief.</em></h2>
            </motion.div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-12 md:gap-16 items-start">
              <motion.div variants={containerVariants} className="flex flex-col gap-6">
                <motion.p variants={itemVariants} className="text-[15.5px] text-slate-600 dark:text-[#8b92b3] leading-[1.9]">
                  Launched in 2026, we were built on a single belief: file delivery could be so much more than moving files from one place to another. We set out to create an experience where sending your work feels as considered and intentional as the work itself.
                </motion.p>
                <motion.p variants={itemVariants} className="text-[15.5px] text-slate-600 dark:text-[#8b92b3] leading-[1.9]">
                  From the very first version to where we are today, our guiding principle has stayed constant: make powerful cloud infrastructure feel human, accessible, and professional — for anyone who relies on us to move their work forward.
                </motion.p>
              </motion.div>

              <div>
                <motion.div variants={itemVariants} className="text-[clamp(18px,2.2vw,24px)] font-semibold tracking-tight leading-[1.35] text-slate-900 dark:text-white border-l-4 border-orange-500 dark:border-[#ff6b2b] pl-6 mb-10">
                  The delivery should be as strong<br />
                  <em className="italic text-slate-500 dark:text-[#8b92b3] font-normal">as the work it carries.</em>
                </motion.div>

                <motion.div variants={containerVariants} className="flex flex-col">
                  <motion.div variants={itemVariants} className="flex gap-5 items-baseline py-4 border-t border-b border-slate-200 dark:border-white/10">
                    <span className="text-[11px] font-semibold text-[#2e3d8e] dark:text-blue-400 min-w-[38px] tabular-nums tracking-wider uppercase">2026</span>
                    <span className="text-[13.5px] text-slate-600 dark:text-[#8b92b3] leading-[1.65]">SendByCloud launched as a dedicated file delivery platform — built to make sending and receiving work feel professional.</span>
                  </motion.div>
                  <motion.div variants={itemVariants} className="flex gap-5 items-baseline py-4 border-b border-slate-200 dark:border-white/10">
                    <span className="text-[11px] font-semibold text-[#2e3d8e] dark:text-blue-400 min-w-[38px] tabular-nums tracking-wider uppercase">Now</span>
                    <span className="text-[13.5px] text-slate-600 dark:text-[#8b92b3] leading-[1.65]">Every day, professionals use SendByCloud to send work they care about — from a single file to an entire project.</span>
                  </motion.div>
                  <motion.div variants={itemVariants} className="flex gap-5 items-baseline py-4 border-b border-slate-200 dark:border-white/10">
                    <span className="text-[11px] font-semibold text-[#2e3d8e] dark:text-blue-400 min-w-[38px] tabular-nums tracking-wider uppercase">Next</span>
                    <span className="text-[13.5px] text-slate-600 dark:text-[#8b92b3] leading-[1.65]">A complete platform where delivery, collaboration, and commerce all live in one place — for every professional, everywhere.</span>
                  </motion.div>
                </motion.div>
              </div>
            </div>
          </motion.div>
        </section>

        {/* MISSION + VISION */}
        <section className="py-20 md:py-28 px-5">
          <motion.div
            initial="hidden" whileInView="visible" viewport={{ once: true, margin: "-100px" }} variants={containerVariants}
            className="max-w-[1000px] mx-auto text-center"
          >
            <span className="block text-xs font-semibold tracking-[0.12em] uppercase text-slate-500 dark:text-white/60 mb-12">What drives us</span>

            <div className="grid grid-cols-1 md:grid-cols-[1fr_1px_1fr] gap-12 text-left">
              <motion.div variants={itemVariants}>
                <span className="block text-[12px] font-semibold tracking-[0.12em] uppercase text-slate-400 dark:text-white/60 mb-6">Mission</span>
                <p className="text-[clamp(19px,2vw,24px)] font-semibold tracking-tight leading-[1.3] text-slate-900 dark:text-white mb-4">Every piece of work has a story. Our mission is to make sure the <em className="italic text-[#2e3d8e] font-medium pr-1">delivery tells the right one.</em></p>
                <p className="text-[14.5px] text-slate-600 dark:text-[#8b92b3] leading-[1.85]">We handle the entire delivery experience — from how a file is shared to how it is received, so the work always arrives the way it deserves.</p>
              </motion.div>

              <div className="hidden md:block w-full h-full bg-slate-200 dark:bg-white/10" />

              <motion.div variants={itemVariants}>
                <span className="block text-[12px] font-semibold tracking-[0.12em] uppercase text-slate-400 dark:text-white/60 mb-6">Vision</span>
                <p className="text-[clamp(19px,2vw,24px)] font-semibold tracking-tight leading-[1.3] text-slate-900 dark:text-white mb-4">A platform every professional in the world <em className="italic text-[#2e3d8e] font-medium pr-1">can rely on.</em></p>
                <p className="text-[14.5px] text-slate-600 dark:text-[#8b92b3] leading-[1.85]">To grow into a platform that every professional in the world can depend on — from a solo creator in one city to an enterprise team spanning continents — making file delivery accessible to all.</p>
              </motion.div>
            </div>
          </motion.div>
        </section>

        {/* FIVE PILLARS */}
        <section className="py-20 md:py-28 px-5">
          <motion.div
            initial="hidden" whileInView="visible" viewport={{ once: true, margin: "-100px" }} variants={containerVariants}
            className="max-w-[1000px] mx-auto"
          >
            <motion.div variants={itemVariants} className="text-center mb-10">
              <span className="block text-xs font-semibold tracking-[0.12em] uppercase text-slate-500 dark:text-white/60 mb-4">What we built</span>
              <h2 className="text-[clamp(26px,3.5vw,40px)] font-bold tracking-tight leading-[1.1] text-slate-900 dark:text-white mb-2">Five pillars. <em className="italic text-[#2e3d8e] font-semibold pr-1">One platform.</em></h2>
              <p className="text-[15px] text-slate-600 dark:text-[#8b92b3] max-w-[460px] mx-auto">Each built to make the delivery as strong as the work.</p>
            </motion.div>

            <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-[1px] md:gap-[2px] bg-slate-200 dark:bg-white/10 border border-slate-200 dark:border-white/10 rounded-[20px] overflow-hidden">

              {/* Pillar 1 */}
              <motion.div variants={itemVariants} className="group relative bg-white dark:bg-zinc-900 p-6 lg:px-5 lg:py-6 hover:bg-slate-50 dark:hover:bg-zinc-800 transition-colors z-10 hover:z-20">
                <div className="w-10 h-10 rounded-md bg-[var(--sbc-primary-600)]/5 text-[#2e3d8e] dark:bg-blue-400/10 dark:text-blue-400 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform duration-300">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24"><polyline points="16 16 12 12 8 16" /><line x1="12" y1="12" x2="12" y2="21" /><path d="M20.39 18.39A5 5 0 0018 9h-1.26A8 8 0 103 16.3" /></svg>
                </div>
                <p className="text-[19px] font-bold text-slate-900 dark:text-white mb-2">Transfer</p>
                <p className="text-[15px] text-slate-600 dark:text-[#8b92b3] leading-[1.6]">Upload large files, folders, and links from anywhere and send them on their way.</p>
              </motion.div>

              {/* Pillar 2 */}
              <motion.div variants={itemVariants} className="group relative bg-white dark:bg-zinc-900 p-6 lg:px-5 lg:py-6 hover:bg-slate-50 dark:hover:bg-zinc-800 transition-colors z-10 hover:z-20">
                <div className="w-10 h-10 rounded-md bg-[var(--sbc-primary-600)]/5 text-[#2e3d8e] dark:bg-blue-400/10 dark:text-blue-400 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform duration-300">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" /><circle cx="12" cy="12" r="3" /></svg>
                </div>
                <p className="text-[19px] font-bold text-slate-900 dark:text-white mb-2">Preview &amp; Stream</p>
                <p className="text-[15px] text-slate-600 dark:text-[#8b92b3] leading-[1.6]">Preview supported files before downloading. Watch supported videos directly in the browser.</p>
              </motion.div>

              {/* Pillar 3 */}
              <motion.div variants={itemVariants} className="group relative bg-white dark:bg-zinc-900 p-6 lg:px-5 lg:py-6 hover:bg-slate-50 dark:hover:bg-zinc-800 transition-colors z-10 hover:z-20">
                <div className="w-10 h-10 rounded-md bg-[var(--sbc-primary-600)]/5 text-[#2e3d8e] dark:bg-blue-400/10 dark:text-blue-400 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform duration-300">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24"><path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z" /></svg>
                </div>
                <p className="text-[19px] font-bold text-slate-900 dark:text-white mb-2">Collaborate</p>
                <p className="text-[15px] text-slate-600 dark:text-[#8b92b3] leading-[1.6]">Timestamped video comments and feedback in one thread.</p>
                <span className="inline-block mt-3 px-2.5 py-1 text-[11px] font-medium text-orange-500 bg-orange-50 dark:text-[#ff6b2b] dark:bg-[rgba(255,107,43,0.12)] rounded-full">Coming soon</span>
              </motion.div>

              {/* Pillar 4 */}
              <motion.div variants={itemVariants} className="group relative bg-white dark:bg-zinc-900 p-6 lg:px-5 lg:py-6 hover:bg-slate-50 dark:hover:bg-zinc-800 transition-colors z-10 hover:z-20">
                <div className="w-10 h-10 rounded-md bg-[var(--sbc-primary-600)]/5 text-[#2e3d8e] dark:bg-blue-400/10 dark:text-blue-400 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform duration-300">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24"><line x1="18" y1="20" x2="18" y2="10" /><line x1="12" y1="20" x2="12" y2="4" /><line x1="6" y1="20" x2="6" y2="14" /></svg>
                </div>
                <p className="text-[19px] font-bold text-slate-900 dark:text-white mb-2">Track</p>
                <p className="text-[15px] text-slate-600 dark:text-[#8b92b3] leading-[1.6]">See recorded view and download activity for your deliveries.</p>
              </motion.div>

              {/* Pillar 5 */}
              <motion.div variants={itemVariants} className="group relative bg-white dark:bg-zinc-900 p-6 lg:px-5 lg:py-6 hover:bg-slate-50 dark:hover:bg-zinc-800 transition-colors z-10 hover:z-20 md:col-span-2 lg:col-span-1">
                <div className="w-10 h-10 rounded-md bg-orange-50 text-orange-500 dark:bg-[rgba(255,107,43,0.12)] dark:text-[#ff6b2b] flex items-center justify-center mb-4 group-hover:scale-110 transition-transform duration-300">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24"><line x1="12" y1="1" x2="12" y2="23" /><path d="M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6" /></svg>
                </div>
                <p className="text-[19px] font-bold text-slate-900 dark:text-white mb-2">Monetise</p>
                <p className="text-[15px] text-slate-600 dark:text-[#8b92b3] leading-[1.6]">Turn your files into income with pay-to-download.</p>
                <span className="inline-block mt-3 px-2.5 py-1 text-[11px] font-medium text-orange-500 bg-orange-50 dark:text-[#ff6b2b] dark:bg-[rgba(255,107,43,0.12)] rounded-full">Coming soon</span>
              </motion.div>

            </div>
          </motion.div>
        </section>

        {/* WHAT WE STAND FOR */}
        <section className="py-20 md:py-28 px-5">
          <motion.div
            initial="hidden" whileInView="visible" viewport={{ once: true, margin: "-100px" }} variants={containerVariants}
            className="max-w-[640px] mx-auto"
          >
            <motion.div variants={itemVariants} className="text-center mb-14">
              <h2 className="text-[clamp(26px,3.5vw,40px)] font-bold tracking-tight leading-[1.1] text-slate-900 dark:text-white mb-2.5">What we believe in.</h2>
              <p className="text-[15px] text-slate-600 dark:text-[#8b92b3] max-w-[460px] mx-auto">Every decision we make, every feature we build, starts with these.</p>
            </motion.div>

            <div className="flex flex-col">
              {[
                { num: "01", title: "Always Visible", desc: "Recipients always know what is coming. Every delivery is visible, understood, and expected." },
                { num: "02", title: "Built Around You", desc: "Password protection, expiry dates, one-time access — every share works exactly the way you set it up." },
                { num: "03", title: "Secure From the Start", desc: "Every upload, every link, and every delivery is protected." },
                { num: "04", title: "Delivered with Care", desc: "From the link to the landing, every delivery looks and feels professional." }
              ].map((item, idx) => (
                <motion.div key={item.num} variants={itemVariants} className={`group py-8 border-b border-slate-200 dark:border-white/10 transition-all duration-300 hover:pl-2 hover:border-slate-300 dark:hover:border-white/20 ${idx === 0 ? 'border-t' : ''}`}>
                  <div className="flex items-baseline gap-5 mb-2.5">
                    <span className="text-[11px] font-semibold text-[#2e3d8e] dark:text-blue-400 tabular-nums min-w-[22px] transition-transform duration-300 group-hover:scale-110 group-hover:text-orange-500 dark:group-hover:text-[#ff6b2b]">{item.num}</span>
                    <span className="text-[17px] font-semibold text-slate-900 dark:text-white">{item.title}</span>
                  </div>
                  <p className="text-[13.5px] text-slate-600 dark:text-[#8b92b3] leading-[1.8] pl-[42px]">{item.desc}</p>
                </motion.div>
              ))}
            </div>
          </motion.div>
        </section>

        {/* CLOSING */}
        <section className="py-32 md:py-36 px-5 text-center">
          <motion.div
            initial="hidden" whileInView="visible" viewport={{ once: true, margin: "-100px" }} variants={containerVariants}
            className="max-w-[1000px] mx-auto"
          >
            <motion.p variants={itemVariants} className="text-[clamp(30px,5vw,58px)] font-bold tracking-tight leading-[1.05] text-slate-900 dark:text-white mb-4">
              Every delivery,<br /><em className="italic text-[#2e3d8e] pr-2">done right.</em>
            </motion.p>
            <motion.p variants={itemVariants} className="text-[16px] text-slate-600 dark:text-[#8b92b3] max-w-[400px] mx-auto leading-[1.75] mb-11">
              Try it today and deliver your work better.
            </motion.p>

            <motion.div variants={itemVariants} className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <Link to="/" className="group relative overflow-hidden inline-flex items-center justify-center gap-2 px-7 py-3.5 bg-[var(--sbc-primary-600)] hover:bg-[var(--sbc-primary-700)] dark:bg-[var(--sbc-primary-600)] dark:hover:bg-[var(--sbc-primary-700)] text-white text-[14px] font-semibold rounded-xl transition-all hover:-translate-y-0.5 w-full sm:w-auto">
                <span className="relative z-10 flex items-center gap-2">
                  Start sending
                  <svg className="w-4 h-4 transition-transform group-hover:translate-x-1" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24"><line x1="5" y1="12" x2="19" y2="12" /><polyline points="12 5 19 12 12 19" /></svg>
                </span>
                <div className="absolute top-0 -left-[75%] w-1/2 h-full bg-gradient-to-r from-transparent via-white/25 to-transparent skew-x-[-20deg] transition-all duration-700 ease-out group-hover:left-[125%]" />
              </Link>
              {/* <Link className="inline-flex items-center justify-center px-7 py-3.5 border border-slate-300 dark:border-white/10 hover:border-blue-600 dark:hover:border-[#4f6ef7] text-slate-600 dark:text-[#8b92b3] hover:text-slate-900 dark:hover:text-white text-[14px] font-semibold rounded-xl transition-all hover:-translate-y-0.5 w-full sm:w-auto">
                Contact us
              </Link> */}
            </motion.div>
          </motion.div>
        </section>
      </main>

      <Footer />
    </div>
  );
};

export default About;
