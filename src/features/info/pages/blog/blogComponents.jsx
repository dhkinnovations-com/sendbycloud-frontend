import { Link } from 'react-router-dom';
import ResponsiveThemedImage from '../../../../shared/components/ResponsiveThemedImage';

export const BlogResponsiveImage = ({ image, priority = false, lazy = false, className = 'w-full h-full' }) => (
  <ResponsiveThemedImage
    variant="blog"
    lightBase={image.lightBase}
    darkBase={image.darkBase}
    alt={image.alt}
    priority={priority}
    lazy={lazy}
    objectFit="contain"
    className={className}
    forceLight={image.forceLight !== false}
  />
);

export const BlogFeaturedImage = ({ image }) => {
  if (!image) return null;

  const url = image.url || image.src;
  return (
    <figure className="relative z-10 w-[min(calc(100%-40px),1160px)] mx-auto mb-12 md:mb-16">
      <div className="aspect-video w-full overflow-hidden rounded-[28px] border border-slate-200 dark:border-zinc-800/80 bg-slate-100 dark:bg-zinc-900 flex items-center justify-center">
        {url ? (
          <img
            src={url}
            alt={image.alt || ''}
            className="w-full h-full max-h-full object-contain"
            loading="eager"
            decoding="async"
            fetchPriority="high"
          />
        ) : (
          <BlogResponsiveImage image={image} priority className="w-full h-full max-h-full" />
        )}
      </div>
    </figure>
  );
};

export const BlogCardThumbnail = ({ image }) => {
  if (!image) {
    return (
      <div className="aspect-video w-full overflow-hidden border-b border-slate-200/80 dark:border-zinc-800/80 bg-slate-100 dark:bg-zinc-900" />
    );
  }

  const url = image.url || image.src;
  return (
    <div className="aspect-video w-full overflow-hidden border-b border-slate-200/80 dark:border-zinc-800/80 bg-slate-100 dark:bg-zinc-900 flex items-center justify-center">
      {url ? (
        <img
          src={url}
          alt={image.alt || ''}
          className="w-full h-full max-h-full object-contain"
          loading="lazy"
          decoding="async"
        />
      ) : (
        <BlogResponsiveImage image={image} lazy className="w-full h-full max-h-full" />
      )}
    </div>
  );
};

export const BlogCallout = ({ children }) => (
  <div className="blog-callout my-8 p-6 rounded-2xl bg-slate-100 dark:bg-zinc-900/50 border border-slate-200 dark:border-zinc-800/80 text-slate-700 dark:text-zinc-300 [&_strong]:text-[#2e3d8e] dark:[&_strong]:text-blue-400">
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
      className="absolute left-0 top-1 w-9 h-9 rounded-[11px] grid place-items-center bg-[var(--sbc-primary-600)] dark:bg-[var(--sbc-primary-600)] text-white text-sm font-extrabold"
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

export const BlogToc = ({ items }) => (
  <aside className="lg:sticky lg:top-[100px] border-l border-slate-200 dark:border-zinc-800/80 pl-5 text-sm text-slate-500 dark:text-zinc-400 mb-10 lg:mb-0">
    <strong className="block text-slate-900 dark:text-white mb-3 text-sm font-bold">In this guide</strong>
    <nav aria-label="Table of contents">
      {items.map((item) => (
        <a
          key={item.id}
          href={`#${item.id}`}
          className="block my-2 text-slate-600 dark:text-zinc-400 hover:text-[#2e3d8e] dark:hover:text-blue-400 transition-colors"
        >
          {item.label}
        </a>
      ))}
    </nav>
  </aside>
);

export const BlogBreadcrumbs = ({ category }) => (
  <div className="text-[13px] text-slate-500 dark:text-zinc-400 mb-4">
    <Link to="/" className="text-[#2e3d8e] dark:text-blue-400 hover:underline underline-offset-2">
      Home
    </Link>
    <span className="mx-2 opacity-60">→</span>
    <Link to="/blog" className="text-[#2e3d8e] dark:text-blue-400 hover:underline underline-offset-2">
      Blog
    </Link>
    <span className="mx-2 opacity-60">→</span>
    <span>{category}</span>
  </div>
);

export const blogContentClass =
  'text-[17px] md:text-[18px] leading-[1.7] text-slate-600 dark:text-zinc-300 [&_h2]:text-[clamp(26px,4vw,34px)] [&_h2]:font-bold [&_h2]:tracking-tight [&_h2]:text-slate-900 [&_h2]:dark:text-white [&_h2]:mt-14 [&_h2]:mb-4 [&_h2]:scroll-mt-[100px] [&_h3]:text-xl [&_h3]:font-bold [&_h3]:text-slate-900 [&_h3]:dark:text-white [&_h3]:mt-8 [&_h3]:mb-3 [&_ol]:list-decimal [&_ol]:pl-6 [&_ol]:space-y-2 [&_ul]:list-disc [&_ul]:pl-6 [&_ul]:space-y-2 [&_li]:my-2 [&_a]:text-[#2e3d8e] [&_a]:dark:text-blue-400 [&_a]:font-medium [&_a]:underline [&_a]:underline-offset-4 [&_p]:my-4 [&_.blog-callout]:my-8 [&_.blog-callout]:p-6 [&_.blog-callout]:rounded-2xl [&_.blog-callout]:bg-slate-100 dark:[&_.blog-callout]:bg-zinc-900/50 [&_.blog-callout]:border [&_.blog-callout]:border-slate-200 dark:[&_.blog-callout]:border-zinc-800/80 [&_.blog-callout]:text-slate-700 dark:[&_.blog-callout]:text-zinc-300 [&_.blog-callout_strong]:text-[#2e3d8e] dark:[&_.blog-callout_strong]:text-blue-400 [&_table]:w-full [&_table]:min-w-[640px] [&_table]:text-left [&_table]:text-[15px] [&_th]:px-4 [&_th]:py-3 [&_th]:font-bold [&_td]:px-4 [&_td]:py-3';

export const BlogRelatedGuides = ({ links }) => (
  <div className="mt-16 pt-10 border-t border-slate-200 dark:border-zinc-800">
    <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white mb-6">Related guides</h2>
    <div className="flex flex-col gap-4">
      {links.map((link, idx) => (
        <Link 
          key={idx} 
          to={link.to} 
          className="text-[#2e3d8e] dark:text-blue-400 font-medium hover:underline underline-offset-4 flex items-center gap-2"
        >
          {link.label}
        </Link>
      ))}
    </div>
  </div>
);
