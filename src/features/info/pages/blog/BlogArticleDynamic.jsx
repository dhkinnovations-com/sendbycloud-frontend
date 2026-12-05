import React, { useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import Footer from '../../../../shared/components/Footer';
import NotFound from '../../../../shared/pages/NotFound';
import { useGetPublishedBlogPostQuery } from '../../api/blogApi';
import { sanitizeBlogHtml } from '../../../../shared/utils/sanitizeBlogHtml';
import { blogContentClass } from './blogComponents';
import BlogSeo from './BlogSeo';
import { buildDynamicBlogSeoMeta } from './blogDynamicSeo';
import useBlogFunnelTracking from './useBlogFunnelTracking';

const BlogArticleDynamic = ({ slug }) => {
  const { data, isLoading, isError } = useGetPublishedBlogPostQuery(slug);

  const post = data?.data;

  const safeHtml = useMemo(
    () => (post?.contentHtml ? sanitizeBlogHtml(post.contentHtml) : ''),
    [post?.contentHtml],
  );

  const seoMeta = useMemo(
    () => (post ? buildDynamicBlogSeoMeta(post) : null),
    [post],
  );

  useBlogFunnelTracking({
    headline: post?.title || slug,
    slug: post?.slug || slug,
  });

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [slug]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-zinc-950 pt-32 px-5 text-center text-slate-600 dark:text-zinc-400">
        Loading article…
      </div>
    );
  }

  if (isError || !post) {
    return <NotFound />;
  }

  return (
    <>
      {seoMeta ? <BlogSeo meta={seoMeta} /> : null}
      <div className="min-h-screen bg-slate-50 dark:bg-zinc-950 text-slate-900 dark:text-zinc-100 font-sans selection:bg-[var(--sbc-primary-600)]/30 overflow-x-hidden pt-24">
        <div className="fixed top-[-20%] left-1/2 w-[900px] h-[900px] -translate-x-1/2 bg-[radial-gradient(circle,rgba(46,61,142,0.05)_0%,transparent_70%)] dark:bg-[radial-gradient(circle,rgba(255,255,255,0.03)_0%,transparent_70%)] pointer-events-none z-0 mix-blend-multiply dark:mix-blend-screen animate-pulse duration-[8000ms]" />

        <main className="relative z-10 w-[min(calc(100%-40px),900px)] mx-auto pb-16 pt-8 md:pt-12">
          <article
            className={blogContentClass}
            dangerouslySetInnerHTML={{ __html: safeHtml }}
          />

          <p className="mt-16 text-center text-sm text-slate-500 dark:text-zinc-500">
            <Link
              to="/blog"
              className="text-[#2e3d8e] dark:text-blue-400 font-medium hover:underline underline-offset-4"
            >
              ← Back to all guides
            </Link>
          </p>
        </main>

        <Footer />
      </div>
    </>
  );
};

export default BlogArticleDynamic;