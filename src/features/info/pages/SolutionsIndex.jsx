import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import PrerenderAwareHelmet from '../../../shared/components/PrerenderAwareHelmet';
import Footer from '../../../shared/components/Footer';
import { FILTER_ALL, SOLUTION_PAGES } from '../solutions/solutionsCatalog';
import SolutionsRoleRow from '../solutions/components/SolutionsRoleRow';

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

const SolutionsIndex = () => {
  const [filter, setFilter] = useState(FILTER_ALL);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  const visiblePages = useMemo(() => {
    if (filter === FILTER_ALL) return SOLUTION_PAGES;
    return SOLUTION_PAGES.filter((page) => page.name === filter);
  }, [filter]);

  const mainHeading = filter === FILTER_ALL ? 'All solutions' : filter;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-zinc-950 dark:text-white font-sans selection:bg-[var(--sbc-primary-600)]/30 overflow-x-hidden pt-24">
      <PrerenderAwareHelmet canonical="https://www.sendbycloud.com/solutions">
        <title>Solutions | SendByCloud</title>
        <meta
          name="description"
          content="File-sharing solutions for video editors, photographers and agencies — preview, access controls and delivery links built for client handoff."
        />
        <link rel="canonical" href="https://www.sendbycloud.com/solutions" />
        <meta name="robots" content="index, follow" />
        <meta property="og:title" content="Solutions | SendByCloud" />
        <meta
          property="og:description"
          content="File-sharing solutions for video editors, photographers and agencies — preview, access controls and delivery links built for client handoff."
        />
        <meta property="og:url" content="https://www.sendbycloud.com/solutions" />
        <meta name="twitter:title" content="Solutions | SendByCloud" />
        <meta
          name="twitter:description"
          content="File-sharing solutions for video editors, photographers and agencies — preview, access controls and delivery links built for client handoff."
        />
        <script type="application/ld+json">
          {JSON.stringify({
            '@context': 'https://schema.org',
            '@type': 'BreadcrumbList',
            itemListElement: [
              {
                '@type': 'ListItem',
                position: 1,
                name: 'Home',
                item: 'https://www.sendbycloud.com/',
              },
              {
                '@type': 'ListItem',
                position: 2,
                name: 'Solutions',
                item: 'https://www.sendbycloud.com/solutions',
              },
            ],
          })}
        </script>
      </PrerenderAwareHelmet>

      <div className="fixed top-[-20%] left-1/2 w-[900px] h-[900px] -translate-x-1/2 bg-[radial-gradient(circle,rgba(46,61,142,0.05)_0%,transparent_70%)] dark:bg-[radial-gradient(circle,rgba(255,255,255,0.03)_0%,transparent_70%)] pointer-events-none z-0 mix-blend-multiply dark:mix-blend-screen animate-pulse duration-[8000ms]" />

      <main className="relative z-10">
        <section
          className="pt-16 pb-14 md:pt-24 md:pb-20 px-5"
          aria-labelledby="solutions-index-heading"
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
              SendByCloud Solutions
            </motion.span>

            <motion.h1
              id="solutions-index-heading"
              variants={itemVariants}
              className="text-[clamp(36px,6.5vw,72px)] font-bold tracking-tight leading-[1.05] text-slate-900 dark:text-white mb-6"
            >
              File sharing for
              <br />
              <em className="italic text-[#2e3d8e] font-semibold pr-2">the way you work.</em>
            </motion.h1>

            <motion.p
              variants={itemVariants}
              className="text-base md:text-[19px] text-slate-600 dark:text-[#8b92b3] max-w-[620px] mx-auto leading-[1.65] mb-10"
            >
              Browse solution pages for video editors, photographers and agencies.
            </motion.p>

            <motion.div variants={itemVariants} className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <Link
                to="/"
                className="group relative overflow-hidden inline-flex items-center gap-2 px-7 py-3.5 bg-[var(--sbc-primary-600)] hover:bg-[var(--sbc-primary-700)] dark:bg-[var(--sbc-primary-600)] dark:hover:bg-[var(--sbc-primary-700)] text-white text-[15px] font-semibold rounded-xl transition-all hover:-translate-y-0.5"
              >
                <span className="relative z-10 flex items-center gap-2">
                  Get started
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

        <div className="mx-auto max-w-[1160px] px-7 py-9 md:py-10">
        <div className="grid gap-8 lg:grid-cols-[245px_1fr] lg:gap-9">
          <aside className="lg:border-r lg:border-slate-200 lg:pr-5 dark:lg:border-white/10">
            <p className="mb-3 text-[11px] font-black uppercase tracking-widest text-slate-900 dark:text-white">
              Solutions
            </p>
            <CategoryNav filter={filter} onSelect={setFilter} />
          </aside>

          <section className="min-w-0">
            <h2 className="mb-5 text-[27px] font-bold tracking-tight text-slate-900 dark:text-white">
              {mainHeading}
            </h2>

            <div className="flex flex-col">
              {visiblePages.map((page) => (
                <SolutionsRoleRow
                  key={page.id}
                  symbol={page.symbol}
                  name={page.name}
                  tagline={page.tagline}
                  path={page.path}
                />
              ))}
            </div>
          </section>
        </div>
        </div>
      </main>

      <Footer />
    </div>
  );
};

function CategoryNav({ filter, onSelect }) {
  const options = [FILTER_ALL, ...SOLUTION_PAGES.map((page) => page.name)];

  return (
    <nav
      className="flex flex-col gap-0.5"
      aria-label="Solutions"
    >
      {options.map((label) => {
        const selected = filter === label;
        return (
          <button
            key={label}
            type="button"
            onClick={() => onSelect(label)}
            className={`rounded-lg px-0 py-2 text-left text-[13px] font-medium transition lg:px-3 ${
              selected
                ? 'text-slate-900 dark:text-white'
                : 'text-slate-500 hover:text-slate-900 dark:text-gray-400 dark:hover:text-white'
            }`}
          >
            {label}
          </button>
        );
      })}
    </nav>
  );
}

export default SolutionsIndex;