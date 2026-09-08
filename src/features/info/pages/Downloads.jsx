import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { motion, useScroll, useTransform } from 'framer-motion';
import Footer from '../../../shared/components/Footer';

const Downloads = () => {
  const [searchParams] = useSearchParams();
  const osParam = searchParams.get('os');
  const [activeOS, setActiveOS] = useState('macOS');

  useEffect(() => {
    if (osParam === 'win') setActiveOS('Windows');
    else if (osParam === 'mac') setActiveOS('macOS');
    else if (osParam === 'linux') setActiveOS('Linux');
  }, [osParam]);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  const { scrollYProgress } = useScroll();
  const yBg = useTransform(scrollYProgress, [0, 1], ['0%', '50%']);

  const fadeUp = {
    hidden: { opacity: 0, y: 30 },
    visible: {
      opacity: 1,
      y: 0,
      transition: {
        duration: 0.8,
        ease: [0.21, 0.47, 0.32, 0.98]
      }
    }
  };

  const staggerContainer = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: { staggerChildren: 0.15 }
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#0a0a0e] text-slate-900 dark:text-white font-sans selection:bg-[#2e3d8e]/30 overflow-hidden pt-24">

      {/* Premium Animated Background */}
      <div className="fixed inset-0 pointer-events-none z-0 flex items-center justify-center overflow-hidden">
        <motion.div style={{ y: yBg }} className="absolute w-[80vw] h-[80vw] max-w-[1200px] max-h-[1200px] rounded-full bg-[radial-gradient(circle,rgba(79,110,247,0.15)_0%,transparent_60%)] dark:bg-[radial-gradient(circle,rgba(79,110,247,0.08)_0%,transparent_60%)] blur-3xl opacity-60 animate-[spin_60s_linear_infinite] mix-blend-screen" />
        <motion.div style={{ y: yBg }} className="absolute w-[60vw] h-[60vw] max-w-[900px] max-h-[900px] rounded-full bg-[radial-gradient(circle,rgba(255,107,43,0.1)_0%,transparent_60%)] dark:bg-[radial-gradient(circle,rgba(255,107,43,0.05)_0%,transparent_60%)] blur-3xl opacity-60 animate-[spin_40s_linear_infinite_reverse] mix-blend-screen translate-x-1/4 -translate-y-1/4" />
      </div>

      <main className="relative z-10 flex-grow flex flex-col pb-24">

        {/* HERO SECTION */}
        <section className="pt-20 md:pt-32 pb-16 px-5 max-w-[1200px] mx-auto w-full text-center">
          <motion.div initial="hidden" animate="visible" variants={staggerContainer} className="flex flex-col items-center">

            <motion.div variants={fadeUp} className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/50 dark:bg-white/5 border border-slate-200 dark:border-white/10 backdrop-blur-md mb-8 shadow-sm">
              <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></span>
              <span className="text-[12px] font-semibold tracking-widest uppercase text-slate-600 dark:text-slate-300">SendByCloud Desktop 2.0</span>
            </motion.div>

            <motion.h1 variants={fadeUp} className="text-[clamp(48px,8vw,100px)] font-extrabold tracking-tighter leading-[1.05] text-transparent bg-clip-text bg-gradient-to-br from-slate-900 via-slate-700 to-slate-900 dark:from-white dark:via-slate-200 dark:to-slate-500 mb-6 max-w-[900px]">
              Pro-level transfers.<br />
              <span className="italic font-medium text-[#2e3d8e] dark:text-[#6b85f8]">Native performance.</span>
            </motion.h1>

            <motion.p variants={fadeUp} className="text-[17px] md:text-[21px] text-slate-600 dark:text-slate-400 max-w-[640px] mx-auto leading-[1.6] mb-16">
              Bypass the browser. Our dedicated desktop app gives you uninterrupted background uploads, native OS notifications, and zero speed limits.
            </motion.p>

            {/* OS TABS & DOWNLOAD OPTIONS */}
            <motion.div variants={staggerContainer} className="w-full max-w-[700px] mx-auto flex flex-col items-center">

              {/* Tabs */}
              <motion.div variants={fadeUp} className="flex items-center gap-1 p-1.5 bg-[#18181b] rounded-full border border-[#2a2a2d] mb-12">
                <button
                  onClick={() => setActiveOS('macOS')}
                  className={`flex items-center gap-2.5 px-8 py-3 rounded-full text-[16px] font-bold transition-all ${activeOS === 'macOS' ? 'bg-white text-black shadow-md' : 'text-[#a1a1aa] hover:text-white'}`}
                >
                  <svg className="w-5 h-5 fill-current" viewBox="0 0 384 512">
                    <path d="M318.7 268.7c-.2-36.7 16.4-64.4 50-84.8-18.8-26.9-47.2-41.7-84.7-44.6-35.5-2.8-74.3 20.7-88.5 20.7-15 0-49.4-19.7-76.4-19.7C63.3 141.2 4 184.8 4 273.5q0 39.3 14.4 81.2c12.8 36.7 59 126.7 107.2 125.2 25.2-.6 43-17.9 75.8-17.9 31.8 0 48.3 17.9 76.4 17.9 48.6-.7 90.4-82.5 102.6-119.3-65.2-30.7-61.7-90-61.7-91.9zm-56.6-164.2c27.3-32.4 24.8-61.9 24-72.5-24.1 1.4-52 16.4-67.9 34.9-17.5 19.8-27.8 44.3-25.6 71.9 26.1 2 49.9-11.4 69.5-34.3z" />
                  </svg>
                  macOS
                </button>
                <button
                  onClick={() => setActiveOS('Windows')}
                  className={`flex items-center gap-2.5 px-8 py-3 rounded-full text-[16px] font-bold transition-all ${activeOS === 'Windows' ? 'bg-white text-black shadow-md' : 'text-[#a1a1aa] hover:text-white'}`}
                >
                  <svg className="w-5 h-5 fill-current" viewBox="0 0 448 512">
                    <path d="M0 93.7l183.6-25.3v177.4H0V93.7zm0 324.6l183.6 25.3V268.4H0v149.9zm203.8 28L448 480V268.4H203.8v177.9zm0-380.6v180.1H448V32L203.8 65.7z"/>
                  </svg>
                  Windows
                </button>
              </motion.div>

              {/* Download Content */}
              <motion.div
                key={activeOS}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4 }}
                className="w-full text-left"
              >
                <div className="flex items-center gap-4 mb-8">
                  <h2 className="text-[32px] font-bold text-white tracking-tight">SendByCloud 2.0</h2>
                  <span className="px-3 py-1.5 bg-[#1a2b4c] text-[#5e81f4] text-[13px] font-bold rounded-lg tracking-wide">v2.12.2</span>
                </div>

                {activeOS === 'macOS' && (
                  <>
                    <div className="flex flex-col sm:flex-row gap-4 mb-10">
                      <button className="flex-1 bg-white hover:bg-gray-100 text-black px-6 py-4 rounded-[16px] text-[16px] font-bold transition-all">
                        Download for Apple Silicon
                      </button>
                      <button className="flex-1 bg-[#18181b] hover:bg-[#27272a] border border-[#2a2a2d] text-white px-6 py-4 rounded-[16px] text-[16px] font-bold transition-all">
                        Download for Intel
                      </button>
                    </div>
                    <div>
                      <h4 className="text-[11px] font-bold text-white mb-2 uppercase tracking-widest">Minimum Requirements</h4>
                      <p className="text-[15px] text-[#a1a1aa]">macOS 12 (Monterey) or later (Apple Silicon or Intel)</p>
                    </div>
                  </>
                )}

                {activeOS === 'Windows' && (
                  <>
                    <div className="flex flex-col sm:flex-row gap-4 mb-10">
                      <button className="flex-1 bg-white hover:bg-gray-100 text-black px-6 py-4 rounded-[16px] text-[16px] font-bold transition-all">
                        Download for Windows (64-bit)
                      </button>
                    </div>
                    <div>
                      <h4 className="text-[11px] font-bold text-white mb-2 uppercase tracking-widest">Minimum Requirements</h4>
                      <p className="text-[15px] text-[#a1a1aa]">Windows 10 or later (64-bit)</p>
                    </div>
                  </>
                )}

              </motion.div>
            </motion.div>
          </motion.div>
        </section>

        {/* BENTO GRID FEATURES */}
        <section className="py-16 px-5 max-w-[1200px] mx-auto w-full">
          <motion.div initial="hidden" whileInView="visible" viewport={{ once: true, margin: "-100px" }} variants={staggerContainer} className="grid grid-cols-1 md:grid-cols-3 gap-6 auto-rows-[280px]">

            <motion.div variants={fadeUp} className="md:col-span-2 relative overflow-hidden rounded-[32px] bg-white/60 dark:bg-white/[0.02] border border-slate-200 dark:border-white/5 p-10 flex flex-col justify-between group">
              <div className="absolute top-0 right-0 w-64 h-64 bg-orange-400/10 dark:bg-orange-500/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/4 group-hover:bg-orange-400/20 transition-colors duration-700"></div>
              <div className="relative z-10">
                <div className="w-12 h-12 rounded-xl bg-orange-100 dark:bg-orange-500/20 text-orange-600 dark:text-orange-400 flex items-center justify-center mb-6">
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24"><path d="M13 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V9z" /><polyline points="13 2 13 9 20 9" /></svg>
                </div>
                <h3 className="text-[26px] font-bold text-slate-900 dark:text-white mb-3">Uninterrupted Uploads</h3>
                <p className="text-[16px] text-slate-600 dark:text-slate-400 max-w-[400px]">Send terabytes of files without keeping a browser tab open. It works silently in the background.</p>
              </div>
            </motion.div>

            <motion.div variants={fadeUp} className="relative overflow-hidden rounded-[32px] bg-white/60 dark:bg-white/[0.02] border border-slate-200 dark:border-white/5 p-10 flex flex-col justify-between group">
              <div className="absolute bottom-0 right-0 w-48 h-48 bg-blue-400/10 dark:bg-blue-500/10 rounded-full blur-3xl translate-y-1/4 translate-x-1/4 group-hover:bg-blue-400/20 transition-colors duration-700"></div>
              <div className="relative z-10">
                <div className="w-12 h-12 rounded-xl bg-blue-100 dark:bg-blue-500/20 text-[#2e3d8e] dark:text-blue-400 flex items-center justify-center mb-6">
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4" /><polyline points="17 8 12 3 7 8" /><line x1="12" y1="3" x2="12" y2="15" /></svg>
                </div>
                <h3 className="text-[22px] font-bold text-slate-900 dark:text-white mb-3">Drag & Drop</h3>
                <p className="text-[15px] text-slate-600 dark:text-slate-400">Instantly share directly from your OS file explorer.</p>
              </div>
            </motion.div>

            <motion.div variants={fadeUp} className="relative overflow-hidden rounded-[32px] bg-[#2e3d8e] dark:bg-[#1a2352] border border-[#3b4c9e] dark:border-blue-900/50 p-10 flex flex-col justify-between group md:col-span-3 lg:col-span-1">
              <div className="absolute top-0 left-0 w-full h-full bg-[radial-gradient(ellipse_at_top_right,rgba(255,255,255,0.1),transparent_50%)]"></div>
              <div className="relative z-10">
                <div className="w-12 h-12 rounded-xl bg-white/10 text-white flex items-center justify-center mb-6">
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24"><path d="M18 8A6 6 0 006 8c0 7-3 9-3 9h18s-3-2-3-9" /><path d="M13.73 21a2 2 0 01-3.46 0" /></svg>
                </div>
                <h3 className="text-[22px] font-bold text-white mb-3">Native Alerts</h3>
                <p className="text-[15px] text-blue-100">Get OS-level push notifications the second someone downloads your files.</p>
              </div>
            </motion.div>

            <motion.div variants={fadeUp} className="md:col-span-2 relative overflow-hidden rounded-[32px] bg-white/60 dark:bg-white/[0.02] border border-slate-200 dark:border-white/5 p-10 flex flex-col justify-center items-center text-center group">
              <h3 className="text-[24px] font-bold text-slate-900 dark:text-white mb-4">Ready for a smoother workflow?</h3>
              <p className="text-slate-600 dark:text-slate-400 mb-8 max-w-[400px]">Sign up for a free SendByCloud account to unlock all desktop features.</p>
              <button className="px-8 py-3.5 bg-slate-900 hover:bg-black dark:bg-white dark:hover:bg-slate-200 text-white dark:text-slate-900 text-[15px] font-semibold rounded-xl transition-transform hover:scale-105 active:scale-95 shadow-xl">
                Create Free Account
              </button>
            </motion.div>

          </motion.div>
        </section>

      </main>

      <Footer />
    </div>
  );
};

export default Downloads;
