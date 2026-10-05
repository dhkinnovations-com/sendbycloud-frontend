import { useEffect, useInsertionEffect, useLayoutEffect } from 'react';
import { applyBlogHead } from './blogMetadata';

const useIsomorphicLayoutEffect =
  typeof document !== 'undefined' ? useInsertionEffect : () => {};

/**
 * Owns blog document metadata on the client.
 * Renders nothing so React 19 cannot hoist a second head set beside prerendered tags.
 */
const BlogSeo = ({ meta }) => {
  useIsomorphicLayoutEffect(() => {
    applyBlogHead(meta);
  }, [meta]);

  useLayoutEffect(() => {
    applyBlogHead(meta);
  }, [meta]);

  useEffect(() => {
    applyBlogHead(meta);
  }, [meta]);

  return null;
};

export default BlogSeo;
