import React, { useEffect } from 'react';
import { Helmet } from 'react-helmet-async';
import { Link } from 'react-router-dom';
import Footer from '../../../../shared/components/Footer';
import {
  BLOG_PUBLISHED_DATE,
  BLOG_PUBLISHED_LABEL,
  buildBlogPostingJsonLd,
} from './blogShared';
import { BlogBreadcrumbs, BlogToc, BlogFeaturedImage, blogContentClass } from './blogComponents';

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
    <div className="min-h-screen bg-slate-50 dark:bg-[#090e0d] text-slate-900 dark:text-[#f4f8f6] font-sans selection:bg-[#2e3d8e]/30 overflow-x-hidden pt-24">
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

      <div className="fixed top-[-20%] left-1/2 w-[900px] h-[900px] -translate-x-1/2 bg-[radial-gradient(circle,rgba(46,61,142,0.08)_0%,transparent_70%)] dark:bg-[radial-gradient(circle,rgba(46,61,142,0.15)_0%,transparent_70%)] pointer-events-none z-0" />

      <header className="relative z-10 w-full max-w-[1160px] mx-auto px-5 pt-10 pb-8 md:pt-14 md:pb-10">
        <BlogBreadcrumbs category={category} />
        <p className="text-[13px] font-extrabold tracking-[0.16em] uppercase text-[#2e3d8e] dark:text-blue-400 mb-4">
          {category}
        </p>
        <h1 className="text-[clamp(40px,6vw,68px)] font-bold tracking-[-0.055em] leading-[1.03] text-slate-900 dark:text-white max-w-[980px] mb-5">
          {headline}
        </h1>
        {dek && (
          <p className="text-[clamp(18px,2vw,22px)] text-slate-600 dark:text-[#a7b6b0] max-w-[720px] leading-relaxed m-0">
            {dek}
          </p>
        )}
        <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-slate-500 dark:text-[#a7b6b0] mt-7">
          <span>By SendByCloud</span>
          <time dateTime={BLOG_PUBLISHED_DATE}>Published {BLOG_PUBLISHED_LABEL}</time>
          <span>{readingTime}</span>
        </div>
      </header>

      <BlogFeaturedImage image={featuredImage} />

      <main className="relative z-10 w-[min(calc(100%-40px),1040px)] mx-auto pb-16 grid grid-cols-1 lg:grid-cols-[220px_minmax(0,760px)] gap-10 lg:gap-[60px] items-start">
        {toc.length > 0 && <BlogToc items={toc} />}
        <article className={blogContentClass}>
          {children}

          {faqs?.length > 0 && (
            <>
              <h2 id="faq" className="!mt-16">
                Frequently asked questions
              </h2>
              {faqs.map((faq) => (
                <section
                  key={faq.question}
                  className="border-t border-slate-200 dark:border-[#26342f] py-5 first-of-type:border-t-0"
                >
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white m-0 mb-2">{faq.question}</h3>
                  <p className="m-0">{faq.answer}</p>
                </section>
              ))}
            </>
          )}

          <div className="mt-16 p-8 md:p-10 rounded-[22px] bg-gradient-to-br from-[#1e3a5f] via-[#2e3d8e] to-[#1f295e] dark:from-[#173b2d] dark:via-[#101a16] dark:to-[#0d1311] border border-[#2e3d8e]/40 dark:border-[#3a6952] text-white">
            <h2 className="!text-2xl !mt-0 !mb-3 !text-white">{ctaTitle}</h2>
            <p className="text-white/85 mb-8 max-w-lg">{ctaDescription}</p>
            <Link
              to="/"
              className="inline-flex items-center justify-center px-5 py-3 rounded-[10px] bg-white text-[#1f295e] font-bold hover:bg-slate-100 transition-colors"
            >
              Start Sharing Free
            </Link>
          </div>
        </article>
      </main>

      <div className="relative z-10 border-t border-slate-200 dark:border-[#26342f] py-8 mt-4">
        <div className="w-[min(calc(100%-40px),1160px)] mx-auto flex flex-wrap justify-between gap-4 text-sm text-slate-500 dark:text-[#a7b6b0] px-5">
          <span>© 2026 SendByCloud</span>
          <Link to="/blog" className="text-[#2e3d8e] dark:text-blue-400 font-semibold hover:underline underline-offset-2">
            Explore more guides →
          </Link>
        </div>
      </div>

      <Footer />
    </div>
  );
};

export default BlogArticleLayout;
