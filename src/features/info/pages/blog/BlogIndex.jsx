import React, { useEffect } from 'react';
import { motion } from 'framer-motion';
import { Helmet } from 'react-helmet-async';
import { Link } from 'react-router-dom';
import Footer from '../../../../shared/components/Footer';
import {
  BLOG_PUBLISHED_DATE,
  BLOG_PUBLISHED_LABEL,
  blogCollectionJsonLd,
  blogIndexArticles,
} from './blogShared';
import { BLOG_INDEX_SOCIAL, BLOG_ARTICLE_IMAGES_BY_SLUG } from './blogImages';
import { BlogCardThumbnail } from './blogComponents';

const BlogIndex = () => {
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: { opacity: 1, transition: { staggerChildren: 0.08 } },
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 16 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.5, ease: [0.25, 0.46, 0.45, 0.94] } },
  };

  const indexOgImage = BLOG_INDEX_SOCIAL.socialOgUrl;

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-zinc-950 text-slate-900 dark:text-zinc-100 font-sans selection:bg-[#2e3d8e]/30 overflow-x-hidden pt-24">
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
        <meta property="og:image" content={indexOgImage} />
        <meta property="og:image:secure_url" content={indexOgImage} />
        <meta property="og:image:type" content="image/webp" />
        <meta property="og:image:width" content={String(BLOG_INDEX_SOCIAL.socialWidth)} />
        <meta property="og:image:height" content={String(BLOG_INDEX_SOCIAL.socialHeight)} />
        <meta property="og:image:alt" content={BLOG_INDEX_SOCIAL.socialOgAlt} />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:image" content={indexOgImage} />
        <script type="application/ld+json">{JSON.stringify(blogCollectionJsonLd)}</script>
      </Helmet>

      <div className="fixed top-[-20%] left-1/2 w-[900px] h-[900px] -translate-x-1/2 bg-[radial-gradient(circle,rgba(46,61,142,0.05)_0%,transparent_70%)] dark:bg-[radial-gradient(circle,rgba(255,255,255,0.03)_0%,transparent_70%)] pointer-events-none z-0 mix-blend-multiply dark:mix-blend-screen animate-pulse duration-[8000ms]" />

      <header className="relative z-10 pt-24 pb-20 md:pt-32 md:pb-28 px-5">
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
            Practical file-delivery knowledge
          </motion.span>
          <motion.h1
            variants={itemVariants}
            className="text-[clamp(42px,7vw,84px)] font-bold tracking-tight leading-[1.05] text-slate-900 dark:text-white mb-6"
          >
            Send files with clarity and confidence.
          </motion.h1>
          <motion.p
            variants={itemVariants}
            className="text-base md:text-[19px] text-slate-600 dark:text-[#8b92b3] max-w-[620px] mx-auto leading-[1.65] mb-10"
          >
            Useful, straightforward guides for delivering large files, protecting access and giving every project a more
            professional handoff.
          </motion.p>
        </motion.div>
      </header>

      <main className="relative z-10 max-w-[1160px] mx-auto px-5 pb-24 md:pb-[96px]">
        <motion.section
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: '-60px' }}
          variants={containerVariants}
          className="grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-6"
          aria-label="Latest guides"
        >
          {blogIndexArticles.map((article) => {
            const cardImage = BLOG_ARTICLE_IMAGES_BY_SLUG[article.slug];
            return (
              <motion.article
                key={article.slug}
                variants={itemVariants}
                className="group rounded-[22px] overflow-hidden border border-slate-200 dark:border-[#26342f] bg-white dark:bg-gradient-to-br dark:from-[#111816] dark:to-[#0d1311] transition-all duration-250 hover:-translate-y-1 hover:border-[#2e3d8e]/50 dark:hover:border-[#3f765d]/80 shadow-[0_8px_30px_rgb(0,0,0,0.04)] dark:shadow-none"
              >
                <Link
                  to={`/blog/${article.slug}`}
                  className="block h-full focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2e3d8e]"
                >
                  <BlogCardThumbnail image={cardImage} />
                  <div className="p-6 md:p-[26px]">
                    <div className="flex flex-wrap items-center gap-2 text-[13px] text-slate-500 dark:text-[#a7b6b0] mb-3">
                      <span className="text-[#2e3d8e] dark:text-blue-400 font-semibold">{article.category}</span>
                      <span aria-hidden>•</span>
                      <time dateTime={BLOG_PUBLISHED_DATE}>{BLOG_PUBLISHED_LABEL}</time>
                      <span aria-hidden>•</span>
                      <span>{article.readingTime}</span>
                    </div>
                    <h2 className="text-[clamp(22px,3vw,28px)] font-bold tracking-[-0.035em] leading-[1.2] text-slate-900 dark:text-white mb-3 group-hover:text-[#2e3d8e] dark:group-hover:text-blue-400 transition-colors">
                      {article.title}
                    </h2>
                    <p className="text-slate-600 dark:text-[#a7b6b0] text-[15px] leading-relaxed mb-5 m-0">
                      {article.summary}
                    </p>
                    <span className="text-[#2e3d8e] dark:text-blue-400 font-bold text-[15px]">Read the guide →</span>
                  </div>
                </Link>
              </motion.article>
            );
          })}
        </motion.section>
      </main>

      <Footer />
    </div>
  );
};

export default BlogIndex;
