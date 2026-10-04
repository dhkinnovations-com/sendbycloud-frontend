import React, { useEffect } from 'react';
import { motion } from 'framer-motion';
import { Helmet } from 'react-helmet-async';
import { Link } from 'react-router-dom';
import Footer from '../../../../shared/components/Footer';
import {
  BLOG_PUBLISHED_DATE,
  BLOG_PUBLISHED_LABEL,
  OG_IMAGE,
  blogCollectionJsonLd,
  blogIndexArticles,
} from './blogShared';

const BlogIndex = () => {
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: { opacity: 1, transition: { staggerChildren: 0.1 } },
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.6, ease: [0.25, 0.46, 0.45, 0.94] } },
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-zinc-950 text-slate-900 dark:text-white font-sans selection:bg-[#2e3d8e]/30 overflow-x-hidden pt-24">
      <Helmet>
        <title>File Sharing Guides &amp; Resources | SendByCloud</title>
        <meta
          name="description"
          content="Practical guides for sending large files, sharing videos, protecting delivery links and delivering creative work online."
        />
        <link rel="canonical" href="https://www.sendbycloud.com/blog" />
        <meta name="robots" content="index, follow" />
        <meta property="og:title" content="File Sharing Guides &amp; Resources | SendByCloud" />
        <meta
          property="og:description"
          content="Practical guides for sending large files, sharing videos, protecting delivery links and delivering creative work online."
        />
        <meta property="og:url" content="https://www.sendbycloud.com/blog" />
        <meta property="og:type" content="website" />
        <meta property="og:image" content={OG_IMAGE} />
        <meta property="og:image:secure_url" content={OG_IMAGE} />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:image" content={OG_IMAGE} />
        <script type="application/ld+json">{JSON.stringify(blogCollectionJsonLd)}</script>
      </Helmet>

      <div className="fixed top-[-20%] left-1/2 w-[900px] h-[900px] -translate-x-1/2 bg-[radial-gradient(circle,rgba(46,61,142,0.05)_0%,transparent_70%)] dark:bg-[radial-gradient(circle,rgba(255,255,255,0.03)_0%,transparent_70%)] pointer-events-none z-0 mix-blend-multiply dark:mix-blend-screen animate-pulse duration-[8000ms]" />

      <main className="relative z-10">
        <section className="pt-24 pb-12 md:pt-32 md:pb-16 px-5">
          <motion.div
            initial="hidden"
            animate="visible"
            variants={containerVariants}
            className="max-w-[1000px] mx-auto text-center"
          >
            <motion.span
              variants={itemVariants}
              className="block text-xs font-semibold tracking-[0.12em] uppercase text-slate-500 dark:text-white/60 mb-6"
            >
              Guides
            </motion.span>
            <motion.h1
              variants={itemVariants}
              className="text-[clamp(36px,6vw,56px)] font-bold tracking-tight leading-[1.08] text-slate-900 dark:text-white mb-6"
            >
              Send files with clarity and confidence.
            </motion.h1>
            <motion.p
              variants={itemVariants}
              className="text-base md:text-[19px] text-slate-600 dark:text-[#8b92b3] max-w-[640px] mx-auto leading-[1.65]"
            >
              Useful, straightforward guides for delivering large files, protecting access and giving every project a more
              professional handoff.
            </motion.p>
          </motion.div>
        </section>

        <section className="pb-24 md:pb-32 px-5">
          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: '-80px' }}
            variants={containerVariants}
            className="max-w-[1000px] mx-auto grid grid-cols-1 md:grid-cols-2 gap-6"
          >
            {blogIndexArticles.map((article) => (
              <motion.article
                key={article.slug}
                variants={itemVariants}
                className="group flex flex-col h-full p-8 bg-white dark:bg-[#0f111a] border border-slate-200 dark:border-[#1e2136] rounded-2xl shadow-[0_8px_30px_rgb(0,0,0,0.04)] dark:shadow-none hover:border-[#2e3d8e]/30 dark:hover:border-blue-500/30 transition-colors"
              >
                <p className="text-[11px] font-black uppercase tracking-widest text-[#2e3d8e] dark:text-blue-400 mb-3">
                  {article.category}
                </p>
                <h2 className="text-xl font-bold text-slate-900 dark:text-white mb-3 group-hover:text-[#2e3d8e] dark:group-hover:text-blue-400 transition-colors">
                  <Link to={`/blog/${article.slug}`} className="focus:outline-none focus-visible:underline">
                    {article.title}
                  </Link>
                </h2>
                <p className="text-slate-600 dark:text-[#8b92b3] text-[15px] leading-relaxed flex-1 mb-6">
                  {article.summary}
                </p>
                <div className="flex items-center justify-between gap-4 pt-4 border-t border-slate-100 dark:border-white/5">
                  <span className="text-sm text-slate-500 dark:text-[#8b92b3]">{article.readingTime}</span>
                  <time dateTime={BLOG_PUBLISHED_DATE} className="text-sm text-slate-500 dark:text-[#8b92b3]">
                    {BLOG_PUBLISHED_LABEL}
                  </time>
                </div>
              </motion.article>
            ))}
          </motion.div>
        </section>
      </main>

      <Footer />
    </div>
  );
};

export default BlogIndex;
