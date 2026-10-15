const websiteRoot = (mode) => `/assets/website/${mode}`;
const blogRoot = (mode) => `/assets/blog/${mode}`;

export function build936Responsive(mode, baseName) {
  const root = websiteRoot(mode);
  return {
    src: `${root}/${baseName}-800.webp`,
    srcSet: `${root}/${baseName}-480.webp 480w, ${root}/${baseName}-800.webp 800w, ${root}/${baseName}.webp 936w`,
    sizes: '(max-width: 768px) 100vw, 50vw',
    width: 936,
    height: 600,
  };
}

export function build1536Responsive(mode, baseName) {
  const root = websiteRoot(mode);
  return {
    src: `${root}/${baseName}-1200.webp`,
    srcSet: `${root}/${baseName}-480.webp 480w, ${root}/${baseName}-800.webp 800w, ${root}/${baseName}-1200.webp 1200w, ${root}/${baseName}.webp 1536w`,
    sizes: '(max-width: 640px) 100vw, (max-width: 1024px) 90vw, 1200px',
    width: 1536,
    height: 1024,
  };
}

export function buildBlogResponsive(mode, baseName) {
  const root = blogRoot(mode);
  return {
    src: `${root}/${baseName}-1200.webp`,
    srcSet: `${root}/${baseName}-480.webp 480w, ${root}/${baseName}-800.webp 800w, ${root}/${baseName}-1200.webp 1200w, ${root}/${baseName}.webp 1672w`,
    sizes: '(max-width: 640px) 100vw, (max-width: 1024px) 90vw, 1160px',
    width: 1672,
    height: 941,
  };
}
