import React, { useEffect } from 'react';
import { Helmet } from 'react-helmet-async';
import { Link } from 'react-router-dom';
import Footer from '../../../../shared/components/Footer';
import {
  BLOG_PUBLISHED_DATE,
  BLOG_PUBLISHED_LABEL,
  buildBlogPostingJsonLd,
} from './blogShared';
import { BlogBreadcrumbs,BlogFeaturedImage, blogContentClass } from './blogComponents';

const BlogArticleLayout = ({
  seoTitle,
  metaDescription,
  ogTitle,
  ogDescription,
  canonical,
  category,
  readingTime,
  headline,
  dek,
  featuredImage,
  toc = [],
  children,
  faqs,
  ctaTitle,
  ctaDescription,
}) => {
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  const shareImageUrl = featuredImage.socialOgUrl;

  const articleMeta = {
    headline,
    metaDescription,
    canonical,
    shareImageUrl,
  };

  const blogPostingJsonLd = buildBlogPostingJsonLd(articleMeta);

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-zinc-950 text-slate-900 dark:text-zinc-100 font-sans selection:bg-[#2e3d8e]/30 overflow-x-hidden pt-24">
      <Helmet>
        <title>{seoTitle}</title>
        <meta name="description" content={metaDescription} />
        <link rel="canonical" href={canonical} />
        <meta name="robots" content="index, follow" />
        <meta property="og:title" content={ogTitle} />
        <meta property="og:description" content={ogDescription} />
        <meta property="og:url" content={canonical} />
        <meta property="og:type" content="article" />
        <meta property="og:image" content={shareImageUrl} />
        <meta property="og:image:secure_url" content={shareImageUrl} />
        <meta property="og:image:type" content="image/webp" />
        <meta property="og:image:width" content={String(featuredImage.socialWidth)} />
        <meta property="og:image:height" content={String(featuredImage.socialHeight)} />
        <meta property="og:image:alt" content={featuredImage.socialOgAlt} />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content={ogTitle} />
        <meta name="twitter:description" content={ogDescription} />
        <meta name="twitter:image" content={shareImageUrl} />
        <meta property="article:published_time" content={BLOG_PUBLISHED_DATE} />
        <meta property="article:author" content="SendByCloud" />
        <script type="application/ld+json">{JSON.stringify(blogPostingJsonLd)}</script>
      </Helmet>

      <div className="fixed top-[-20%] left-1/2 w-[900px] h-[900px] -translate-x-1/2 bg-[radial-gradient(circle,rgba(46,61,142,0.05)_0%,transparent_70%)] dark:bg-[radial-gradient(circle,rgba(255,255,255,0.03)_0%,transparent_70%)] pointer-events-none z-0 mix-blend-multiply dark:mix-blend-screen animate-pulse duration-[8000ms]" />

      <header className="relative z-10 w-full max-w-[1000px] mx-auto px-5 pt-16 pb-12 md:pt-24 md:pb-16 flex flex-col items-center text-center">
        <BlogBreadcrumbs category={category} />
        <p className="text-[13px] font-extrabold tracking-[0.16em] uppercase text-[#2e3d8e] dark:text-blue-400 mb-4 mt-6">
          {category}
        </p>
        <h1 className="text-[clamp(40px,6vw,68px)] font-bold tracking-tight leading-[1.05] text-slate-900 dark:text-white max-w-[980px] mb-6">
          {headline}
        </h1>
        {dek && (
          <p className="text-base md:text-[19px] text-slate-600 dark:text-[#8b92b3] max-w-[620px] mx-auto leading-[1.65] mb-8">
            {dek}
          </p>
        )}
        <div className="flex flex-wrap justify-center gap-x-6 gap-y-2 text-sm text-slate-500 dark:text-zinc-400 mt-4">
          <span>By SendByCloud</span>
          <time dateTime={BLOG_PUBLISHED_DATE}>Published {BLOG_PUBLISHED_LABEL}</time>
          <span>{readingTime}</span>
        </div>
      </header>

      <BlogFeaturedImage image={featuredImage} />

      <main className="relative z-10 w-[min(calc(100%-40px),860px)] mx-auto pb-16">
        <article className={blogContentClass}>
          {children}

          {faqs?.length > 0 && (
            <div className="mb-16 mt-20 max-w-3xl mx-auto">
              <h2 id="faq" className="!text-3xl md:!text-4xl !font-bold text-center !mt-0 !mb-10">
                Frequently asked questions
              </h2>
              <div className="border-t border-slate-200 dark:border-zinc-800/80">
                {faqs.map((faq) => (
                  <details
                    key={faq.question}
                    className="group border-b border-slate-200 dark:border-zinc-800/80 overflow-hidden"
                  >
                    <summary className="cursor-pointer py-6 flex items-center justify-between text-lg font-bold text-slate-900 dark:text-white transition-colors list-none [&::-webkit-details-marker]:hidden">
                      <span className="pr-6">{faq.question}</span>
                      <span className="transform group-open:rotate-180 transition-transform duration-300 shrink-0">
                        <svg className="w-5 h-5 text-slate-500 dark:text-zinc-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                        </svg>
                      </span>
                    </summary>
                    <div className="pb-6 text-slate-600 dark:text-indigo-200/70 leading-relaxed pr-8">
                      <p className="m-0">{faq.answer}</p>
                    </div>
                  </details>
                ))}
              </div>
            </div>
          )}

          <div className="mt-16 p-8 md:p-10 rounded-[22px] bg-gradient-to-br from-[#1e3a5f] via-[#2e3d8e] to-[#1f295e] border border-[#2e3d8e]/40 text-white">
            <h2 className="!text-2xl !mt-0 !mb-3 !text-white">{ctaTitle}</h2>
            <p className="text-white/85 mb-8 max-w-lg">{ctaDescription}</p>
            <Link
              to="/"
              className="inline-flex items-center justify-center px-5 py-3 rounded-[10px] bg-[#2e3d8e] hover:bg-[#1f295e] dark:bg-blue-600 dark:hover:bg-blue-700 !text-white !no-underline hover:!text-white font-bold transition-colors shadow-md"
            >
              Start Sharing Free
            </Link>
          </div>
        </article>
      </main>

      <Footer />
    </div>
  );
};

export default BlogArticleLayout;
