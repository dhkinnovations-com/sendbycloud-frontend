import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import Footer from '../../../../shared/components/Footer';
import {
  BLOG_INDEX_CATEGORIES,
  blogIndexArticles,
  filterBlogIndexArticles,
} from './blogShared';
import { BLOG_ARTICLE_IMAGES_BY_SLUG } from './blogImages';
import { BlogIndexCard } from './blogComponents';
import { useGetPublishedBlogPostsQuery } from '../../api/blogApi';

const STATIC_BLOG_SLUGS = new Set(blogIndexArticles.map((article) => article.slug));

const containerVariants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { staggerChildren: 0.1 } },
};

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.6, ease: [0.25, 0.46, 0.45, 0.94] },
  },
};

const BlogIndex = () => {
  const [categoryIndex, setCategoryIndex] = useState(0);
  const { data: publishedResponse } = useGetPublishedBlogPostsQuery();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  const allArticles = useMemo(() => {
    const fromApi = (publishedResponse?.data || [])
      .filter((post) => post?.slug && !STATIC_BLOG_SLUGS.has(post.slug))
      .map((post) => ({
        slug: post.slug,
        category: post.category,
        title: post.title,
        summary: post.summary,
        readingTime: post.readingTime,
        featuredImage: post.featuredImage,
      }));

    return [...blogIndexArticles, ...fromApi];
  }, [publishedResponse]);

  const visibleArticles = useMemo(
    () => filterBlogIndexArticles(allArticles, categoryIndex),
    [allArticles, categoryIndex],
  );

  const sectionTitle =
    categoryIndex === 0 ? 'All articles' : BLOG_INDEX_CATEGORIES[categoryIndex].label;

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-zinc-950 text-slate-900 dark:text-white font-sans selection:bg-[var(--sbc-primary-600)]/30 overflow-x-hidden pt-24">
      <div className="fixed top-[-20%] left-1/2 w-[900px] h-[900px] -translate-x-1/2 bg-[radial-gradient(circle,rgba(46,61,142,0.05)_0%,transparent_70%)] dark:bg-[radial-gradient(circle,rgba(255,255,255,0.03)_0%,transparent_70%)] pointer-events-none z-0 mix-blend-multiply dark:mix-blend-screen animate-pulse duration-[8000ms]" />

      <main className="relative z-10">
        <section
          className="pt-16 pb-14 md:pt-24 md:pb-20 px-5"
          aria-labelledby="blog-index-heading"
        >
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
              SendByCloud Blog
            </motion.span>

            <motion.h1
              id="blog-index-heading"
              variants={itemVariants}
              className="text-[clamp(36px,6.5vw,72px)] font-bold tracking-tight leading-[1.05] text-slate-900 dark:text-white mb-6"
            >
              File sharing,
              <br />
              <em className="italic text-[#2e3d8e] font-semibold pr-2">made simpler.</em>
            </motion.h1>

            <motion.p
              variants={itemVariants}
              className="text-base md:text-[19px] text-slate-600 dark:text-[#8b92b3] max-w-[620px] mx-auto leading-[1.65] mb-10"
            >
              Practical guides, useful insights and better ways to share your files.
            </motion.p>

            <motion.div variants={itemVariants} className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <Link
                to="/"
                className="group relative overflow-hidden inline-flex items-center gap-2 px-7 py-3.5 bg-[var(--sbc-primary-600)] hover:bg-[var(--sbc-primary-700)] dark:bg-[var(--sbc-primary-600)] dark:hover:bg-[var(--sbc-primary-700)] text-white text-[15px] font-semibold rounded-xl transition-all hover:-translate-y-0.5"
              >
                <span className="relative z-10 flex items-center gap-2">
                  Send files
                  <svg
                    className="w-4 h-4 transition-transform group-hover:translate-x-1"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    viewBox="0 0 24 24"
                    aria-hidden
                  >
                    <line x1="5" y1="12" x2="19" y2="12" />
                    <polyline points="12 5 19 12 12 19" />
                  </svg>
                </span>
                <div className="absolute top-0 -left-[75%] w-1/2 h-full bg-gradient-to-r from-transparent via-white/25 to-transparent skew-x-[-20deg] transition-all duration-700 ease-out group-hover:left-[125%]" />
              </Link>
            </motion.div>
          </motion.div>
        </section>

        <div className="max-w-[1180px] mx-auto px-6 pb-14 md:pb-16">
        <div
          className="flex flex-wrap gap-2 border-b border-[#dfe6ef] pb-3.5 dark:border-zinc-800"
          role="tablist"
          aria-label="Filter articles by category"
        >
          {BLOG_INDEX_CATEGORIES.map((category, index) => {
            const isActive = index === categoryIndex;
            return (
              <button
                key={category.label}
                type="button"
                role="tab"
                aria-selected={isActive}
                className={`border-0 rounded-md px-[18px] py-2.5 text-sm font-semibold transition-colors ${
                  isActive
                    ? 'bg-[var(--sbc-primary-600)] text-white'
                    : 'bg-[#f3f6fa] text-inherit hover:bg-[#e8eef5] dark:bg-zinc-900 dark:hover:bg-zinc-800'
                }`}
                onClick={() => setCategoryIndex(index)}
              >
                {category.label}
              </button>
            );
          })}
        </div>

        <div className="mt-7 mb-[18px] flex items-center justify-between gap-4">
          <h2 className="m-0 text-2xl font-bold tracking-[-0.025em] text-slate-900 dark:text-white">
            {sectionTitle}
          </h2>
          <span className="shrink-0 text-[13px] text-[#697789] dark:text-zinc-500">
            {visibleArticles.length} {visibleArticles.length === 1 ? 'article' : 'articles'}
          </span>
        </div>

        <section
          className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3"
          aria-label="Blog articles"
        >
          {visibleArticles.map((article) => (
            <BlogIndexCard
              key={article.slug}
              article={article}
              image={article.featuredImage || BLOG_ARTICLE_IMAGES_BY_SLUG[article.slug]}
            />
          ))}
        </section>

        {visibleArticles.length === 0 ? (
          <p className="mt-8 text-sm text-[#6b7785] dark:text-zinc-500">
            No articles in this category yet. Check back soon or browse all articles.
          </p>
        ) : null}
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default BlogIndex;