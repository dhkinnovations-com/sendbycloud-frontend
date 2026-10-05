import { useLocation } from 'react-router-dom';
import BlogSeo from './BlogSeo';
import { getBlogSeoForPathname } from './blogMetadata';

/** One blog SEO owner for index + article routes (prerender + hydration). */
const BlogRouteSeo = () => {
  const { pathname } = useLocation();
  const meta = getBlogSeoForPathname(pathname);
  if (!meta) return null;
  return <BlogSeo meta={meta} />;
};

export default BlogRouteSeo;
