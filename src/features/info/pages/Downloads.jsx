import { useEffect, useState } from 'react';
import { Helmet } from 'react-helmet-async';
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
    <div className="min-h-screen bg-slate-50 dark:bg-[#0a0a0e] text-slate-900 dark:text-white font-sans selection:bg-[var(--sbc-primary-600)]/30 overflow-hidden pt-24">
      <Helmet>
        <title>Downloads | SendByCloud</title>
        <meta name="description" content="Download SendByCloud desktop apps." />
        <link rel="canonical" href="https://www.sendbycloud.com/downloads" />
        <meta name="robots" content="noindex, follow" />
      </Helmet>

      {/* Premium Animated Background */}
      <div className="fixed inset-0 pointer-events-none z-0 flex items-center justify-center overflow-hidden">
        <motion.div style={{ y: yBg }} className="absolute w-[80vw] h-[80vw] max-w-[1200px] max-h-[1200px] rounded-full bg-[radial-gradient(circle,rgba(79,110,247,0.15)_0%,transparent_60%)] dark:bg-[radial-gradient(circle,rgba(79,110,247,0.08)_0%,transparent_60%)] blur-3xl opacity-60 animate-[spin_60s_linear_infinite] mix-blend-screen" />
        <motion.div style={{ y: yBg }} className="absolute w-[60vw] h-[60vw] max-w-[900px] max-h-[900px] rounded-full bg-[radial-gradient(circle,rgba(255,107,43,0.1)_0%,transparent_60%)] dark:bg-[radial-gradient(circle,rgba(255,107,43,0.05)_0%,transparent_60%)] blur-3xl opacity-60 animate-[spin_40s_linear_infinite_reverse] mix-blend-screen translate-x-1/4 -translate-y-1/4" />
      </div>

      <main className="relative z-10 flex-grow flex flex-col pb-24">

        {/* HERO SECTION */}
        <section className="pt-20 md:pt-32 pb-16 px-5 max-w-[1200px] mx-auto w-full text-center">
          <motion.div initial="hidden" animate="visible" variants={staggerContainer} className="flex flex-col items-center">



            <motion.h1 variants={fadeUp} className="text-[32px] md:text-[44px] lg:text-[52px] font-extrabold tracking-tight leading-[1.15] text-transparent bg-clip-text bg-gradient-to-br from-slate-900 via-slate-700 to-slate-900 dark:from-white dark:via-slate-200 dark:to-slate-500 mb-5 max-w-[800px] mx-auto">
              A better way to<br />
              <span className="text-[#3b72f0] dark:text-[#6b85f8]">transfer large files.</span>
            </motion.h1>

            <motion.p variants={fadeUp} className="text-[16px] md:text-[18px] text-slate-600 dark:text-slate-400 max-w-[600px] mx-auto leading-[1.5] mb-12">
              Use the SendByCloud desktop app for smoother uploads, background transfers, and desktop notifications.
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
                className="w-full flex flex-col items-center text-center"
              >
                <div className="flex justify-center items-center gap-4 mb-8">
                  <h2 className="text-[32px] font-bold text-slate-900 dark:text-white tracking-tight">SendByCloud 2.0</h2>
                  <span className="px-3 py-1.5 bg-blue-100 text-blue-700 dark:bg-[#1a2b4c] dark:text-[#5e81f4] text-[13px] font-bold rounded-lg tracking-wide">v2.12.2</span>
                </div>

                {activeOS === 'macOS' && (
                  <>
                    <div className="w-full max-w-[420px] flex flex-col mb-10">
                      <a href="https://cdn.sendbycloud.com/Desktop-App/SendByCloud-1.3.3.dmg" className="w-full bg-white hover:bg-slate-50 text-slate-900 border border-slate-200 shadow-sm dark:border-none dark:shadow-none dark:bg-white dark:hover:bg-gray-100 dark:text-black px-6 py-4 rounded-2xl text-[16px] font-bold transition-all flex items-center justify-center gap-3">
                        <svg className="w-5 h-5 fill-current" viewBox="0 0 384 512">
                          <path d="M318.7 268.7c-.2-36.7 16.4-64.4 50-84.8-18.8-26.9-47.2-41.7-84.7-44.6-35.5-2.8-74.3 20.7-88.5 20.7-15 0-49.4-19.7-76.4-19.7C63.3 141.2 4 184.8 4 273.5q0 39.3 14.4 81.2c12.8 36.7 59 126.7 107.2 125.2 25.2-.6 43-17.9 75.8-17.9 31.8 0 48.3 17.9 76.4 17.9 48.6-.7 90.4-82.5 102.6-119.3-65.2-30.7-61.7-90-61.7-91.9zm-56.6-164.2c27.3-32.4 24.8-61.9 24-72.5-24.1 1.4-52 16.4-67.9 34.9-17.5 19.8-27.8 44.3-25.6 71.9 26.1 2 49.9-11.4 69.5-34.3z" />
                        </svg>
                        Download for Mac
                      </a>
                    </div>
                    <div className="flex flex-col items-center gap-1">
                      <h4 className="text-[11px] font-bold text-slate-500 dark:text-white mb-1 uppercase tracking-widest">Minimum Requirements</h4>
                      <p className="text-[15px] text-slate-600 dark:text-[#a1a1aa]">macOS 12 Monterey or later</p>
                      <p className="text-[15px] text-slate-600 dark:text-[#a1a1aa]">Compatible with Apple Silicon and Intel Macs</p>
                    </div>
                  </>
                )}

                {activeOS === 'Windows' && (
                  <>
                    <div className="w-full max-w-[420px] flex flex-col mb-10">
                      <a href="https://cdn.sendbycloud.com/Desktop-App/SendByCloud%20Setup%201.3.3.exe" className="w-full bg-white hover:bg-slate-50 text-slate-900 border border-slate-200 shadow-sm dark:border-none dark:shadow-none dark:bg-white dark:hover:bg-gray-100 dark:text-black px-6 py-4 rounded-2xl text-[16px] font-bold transition-all flex items-center justify-center gap-3">
                        <svg className="w-5 h-5 fill-current" viewBox="0 0 448 512">
                          <path d="M0 93.7l183.6-25.3v177.4H0V93.7zm0 324.6l183.6 25.3V268.4H0v149.9zm203.8 28L448 480V268.4H203.8v177.9zm0-380.6v180.1H448V32L203.8 65.7z"/>
                        </svg>
                        Download for Windows
                      </a>
                    </div>
                    <div className="flex flex-col items-center">
                      <h4 className="text-[11px] font-bold text-slate-500 dark:text-white mb-2 uppercase tracking-widest">Minimum Requirements</h4>
                      <p className="text-[15px] text-slate-600 dark:text-[#a1a1aa]">Windows 10 or later (64-bit)</p>
                    </div>
                  </>
                )}

              </motion.div>
            </motion.div>
          </motion.div>
        </section>

    

      </main>

      <Footer />
    </div>
  );
};

export default Downloads;
