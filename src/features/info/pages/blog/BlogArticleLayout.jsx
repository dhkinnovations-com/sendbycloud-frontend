import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Helmet } from 'react-helmet-async';
import { Link } from 'react-router-dom';
import { ChevronDown } from 'lucide-react';
import Footer from '../../../../shared/components/Footer';
import {
  BLOG_PUBLISHED_DATE,
  BLOG_PUBLISHED_LABEL,
  OG_IMAGE,
  buildBlogPostingJsonLd,
} from './blogShared';

export const BlogFAQItem = ({ question, answer }) => {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <div className="border-b border-slate-200 dark:border-white/10">
      <button
        type="button"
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
        <div className="pb-6 text-slate-600 dark:text-[#8b92b3] leading-relaxed">{answer}</div>
      </motion.div>
    </div>
  );
};

const BlogArticleLayout = ({
  seoTitle,
  metaDescription,
  ogTitle,
  ogDescription,
  canonical,
  category,
  readingTime,
  headline,
  children,
  faqs,
  ctaTitle,
  ctaDescription,
}) => {
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  const articleMeta = {
    headline,
    metaDescription,
    canonical,
  };

  const blogPostingJsonLd = buildBlogPostingJsonLd(articleMeta);

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-zinc-950 text-slate-900 dark:text-white font-sans selection:bg-[#2e3d8e]/30 overflow-x-hidden pt-24">
      <Helmet>
        <title>{seoTitle}</title>
        <meta name="description" content={metaDescription} />
        <link rel="canonical" href={canonical} />
        <meta name="robots" content="index, follow" />
        <meta property="og:title" content={ogTitle} />
        <meta property="og:description" content={ogDescription} />
        <meta property="og:url" content={canonical} />
        <meta property="og:type" content="article" />
        <meta property="og:image" content={OG_IMAGE} />
        <meta property="og:image:secure_url" content={OG_IMAGE} />
        <meta property="og:image:type" content="image/jpeg" />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content={ogTitle} />
        <meta name="twitter:description" content={ogDescription} />
        <meta name="twitter:image" content={OG_IMAGE} />
        <meta property="article:published_time" content={BLOG_PUBLISHED_DATE} />
        <meta property="article:author" content="SendByCloud" />
        <script type="application/ld+json">{JSON.stringify(blogPostingJsonLd)}</script>
      </Helmet>

      <div className="fixed top-[-20%] left-1/2 w-[900px] h-[900px] -translate-x-1/2 bg-[radial-gradient(circle,rgba(46,61,142,0.05)_0%,transparent_70%)] dark:bg-[radial-gradient(circle,rgba(255,255,255,0.03)_0%,transparent_70%)] pointer-events-none z-0 mix-blend-multiply dark:mix-blend-screen animate-pulse duration-[8000ms]" />

      <main className="relative z-10">
        <article className="max-w-[760px] mx-auto px-5 pt-16 pb-8 md:pt-24">
          <p className="text-xs font-semibold tracking-[0.12em] uppercase text-slate-500 dark:text-white/60 mb-4">
            <Link to="/blog" className="hover:text-[#2e3d8e] dark:hover:text-blue-400 transition-colors">
              Guides
            </Link>
            <span className="mx-2 text-slate-300 dark:text-white/20">/</span>
            <span>{category}</span>
          </p>

          <h1 className="text-[clamp(32px,5vw,48px)] font-bold tracking-tight leading-[1.1] text-slate-900 dark:text-white mb-6">
            {headline}
          </h1>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-slate-500 dark:text-[#8b92b3] mb-10 pb-8 border-b border-slate-200 dark:border-white/10">
            <span>SendByCloud</span>
            <span aria-hidden="true">·</span>
            <time dateTime={BLOG_PUBLISHED_DATE}>{BLOG_PUBLISHED_LABEL}</time>
            <span aria-hidden="true">·</span>
            <span>{readingTime}</span>
          </div>

          <div className="prose-blog space-y-6 text-[17px] leading-[1.7] text-slate-700 dark:text-[#b4b9d0] [&_h2]:text-2xl [&_h2]:font-bold [&_h2]:text-slate-900 [&_h2]:dark:text-white [&_h2]:mt-12 [&_h2]:mb-4 [&_h3]:text-xl [&_h3]:font-bold [&_h3]:text-slate-900 [&_h3]:dark:text-white [&_h3]:mt-8 [&_h3]:mb-3 [&_ol]:list-decimal [&_ol]:pl-6 [&_ol]:space-y-3 [&_ul]:list-disc [&_ul]:pl-6 [&_ul]:space-y-2 [&_a]:text-[#2e3d8e] [&_a]:dark:text-blue-400 [&_a]:font-medium [&_a]:underline-offset-2 hover:[&_a]:underline">
            {children}
          </div>

          {faqs?.length > 0 && (
            <section className="mt-16 pt-8 border-t border-slate-200 dark:border-white/10">
              <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-6">Frequently asked questions</h2>
              <div className="border-t border-slate-200 dark:border-white/10">
                {faqs.map((faq) => (
                  <BlogFAQItem key={faq.question} question={faq.question} answer={faq.answer} />
                ))}
              </div>
            </section>
          )}

          <section className="mt-16 p-8 md:p-10 bg-white dark:bg-zinc-900/50 border border-slate-200 dark:border-white/10 rounded-2xl text-center">
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-3">{ctaTitle}</h2>
            <p className="text-slate-600 dark:text-[#8b92b3] mb-8 max-w-md mx-auto">{ctaDescription}</p>
            <Link
              to="/"
              className="inline-flex items-center justify-center px-8 py-4 bg-[#2e3d8e] hover:bg-[#1f295e] dark:bg-blue-600 dark:hover:bg-blue-700 text-white text-[16px] font-semibold rounded-xl transition-all hover:-translate-y-0.5"
            >
              Start Sharing Free
            </Link>
          </section>

          <p className="mt-10 text-center">
            <Link
              to="/blog"
              className="text-[#2e3d8e] dark:text-blue-400 font-medium hover:underline underline-offset-2"
            >
              Back to Guides
            </Link>
          </p>
        </article>
      </main>

      <Footer />
    </div>
  );
};

export default BlogArticleLayout;
