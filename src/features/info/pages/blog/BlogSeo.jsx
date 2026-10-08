import { useEffect } from 'react';
import { applyBlogHead } from './blogMetadata';
import { hasCompletePrerenderedSeoHead } from '../../../../shared/utils/prerenderedSeoHead';

/**
 * Owns blog document metadata on the client.
 * Renders nothing so React 19 cannot hoist a second head set beside prerendered tags.
 */
const BlogSeo = ({ meta }) => {
  useEffect(() => {
    if (hasCompletePrerenderedSeoHead(meta)) {
      return;
    }
    // Run only in useEffect so react-helmet-async has time to unmount the previous page's tags
    // during its own cleanup, preventing a DOMException crash.
    applyBlogHead(meta);
  }, [meta]);

  return null;
};

export default BlogSeo;
