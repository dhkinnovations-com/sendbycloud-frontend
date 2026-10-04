import React from 'react';
import { Link } from 'react-router-dom';

/** Abstract card / hero visual (reference layout, brand colours — no product mock UI). */
export const BlogVisualBanner = ({ icon, className = '' }) => (
  <div
    className={`relative overflow-hidden flex items-center justify-center border border-slate-200 dark:border-[#26342f] ${className}`}
    style={{
      background:
        'radial-gradient(circle at 70% 30%, rgba(46, 61, 142, 0.28), transparent 28%), linear-gradient(135deg, #1e293b 0%, #0f172a 45%, #090e0d 100%)',
    }}
  >
    <div
      className="absolute w-[55%] h-[42%] rounded-[18px] border border-[#2e3d8e]/35 bg-[#0f111a]/55 -translate-x-[14%] -translate-y-[8%] -rotate-[5deg]"
      aria-hidden
    />
    <div
      className="absolute w-[48%] h-[36%] rounded-[18px] border border-[#2e3d8e]/30 bg-[#0f111a]/45 translate-x-[25%] translate-y-[19%] rotate-[6deg]"
      aria-hidden
    />
    <span
      className="relative z-[2] w-[74px] h-[74px] rounded-[22px] grid place-items-center bg-[#2e3d8e] dark:bg-blue-600 text-white text-[32px] font-black shadow-[0_18px_60px_rgba(46,61,142,0.35)]"
      aria-hidden
    >
      {icon}
    </span>
  </div>
);

export const BlogCallout = ({ children }) => (
  <div className="my-8 p-6 rounded-2xl bg-slate-100 dark:bg-[#17211e] border border-slate-200 dark:border-[#355745]/60 text-slate-700 dark:text-[#c5d0cc] [&_strong]:text-[#2e3d8e] dark:[&_strong]:text-blue-400">
    {children}
  </div>
);

export const BlogSteps = ({ children }) => (
  <div className="my-6 space-y-2 [&_.blog-step]:relative [&_.blog-step]:pl-[58px] [&_.blog-step]:pb-6">
    {children}
  </div>
);

export const BlogStep = ({ stepNumber, title, children }) => (
    <section className="blog-step">
      <span
        className="absolute left-0 top-1 w-9 h-9 rounded-[11px] grid place-items-center bg-[#2e3d8e] dark:bg-blue-600 text-white text-sm font-extrabold"
        aria-hidden
      >
        {stepNumber}
      </span>
      <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-2 mt-0">{title}</h3>
      <p className="m-0">{children}</p>
    </section>
);

export const BlogStepList = ({ steps }) => (
  <BlogSteps>
    {steps.map((s, index) => (
      <BlogStep key={s.title} stepNumber={index + 1} title={s.title}>
        {s.body}
      </BlogStep>
    ))}
  </BlogSteps>
);

export const BlogStaticFaq = ({ question, answer }) => (
  <section className="border-t border-slate-200 dark:border-[#26342f] py-5 first:border-t-0">
    <h3 className="text-lg font-bold text-slate-900 dark:text-white m-0 mb-2">{question}</h3>
    <p className="m-0 text-slate-600 dark:text-[#c5d0cc]">{answer}</p>
  </section>
);

export const BlogToc = ({ items }) => (
  <aside className="lg:sticky lg:top-[100px] border-l border-slate-200 dark:border-[#26342f] pl-5 text-sm text-slate-500 dark:text-[#a7b6b0] mb-10 lg:mb-0">
    <strong className="block text-slate-900 dark:text-white mb-3 text-sm font-bold">In this guide</strong>
    <nav aria-label="Table of contents">
      {items.map((item) => (
        <a
          key={item.id}
          href={`#${item.id}`}
          className="block my-2 text-slate-600 dark:text-[#a7b6b0] hover:text-[#2e3d8e] dark:hover:text-blue-400 transition-colors"
        >
          {item.label}
        </a>
      ))}
    </nav>
  </aside>
);

export const BlogBreadcrumbs = ({ category }) => (
  <div className="text-[13px] text-slate-500 dark:text-[#a7b6b0] mb-4">
    <Link to="/" className="text-[#2e3d8e] dark:text-blue-400 hover:underline underline-offset-2">
      Home
    </Link>
    <span className="mx-2 opacity-60">→</span>
    <Link to="/blog" className="text-[#2e3d8e] dark:text-blue-400 hover:underline underline-offset-2">
      Guides
    </Link>
    <span className="mx-2 opacity-60">→</span>
    <span>{category}</span>
  </div>
);

export const blogContentClass =
  'text-[17px] md:text-[18px] leading-[1.7] text-slate-600 dark:text-[#c5d0cc] [&_h2]:text-[clamp(26px,4vw,34px)] [&_h2]:font-bold [&_h2]:tracking-tight [&_h2]:text-slate-900 [&_h2]:dark:text-white [&_h2]:mt-14 [&_h2]:mb-4 [&_h2]:scroll-mt-[100px] [&_h3]:text-xl [&_h3]:font-bold [&_h3]:text-slate-900 [&_h3]:dark:text-white [&_h3]:mt-8 [&_h3]:mb-3 [&_ol]:list-decimal [&_ol]:pl-6 [&_ol]:space-y-2 [&_ul]:list-disc [&_ul]:pl-6 [&_ul]:space-y-2 [&_li]:my-2 [&_a]:text-[#2e3d8e] [&_a]:dark:text-blue-400 [&_a]:font-medium [&_a]:underline [&_a]:underline-offset-4 [&_p]:my-4';
