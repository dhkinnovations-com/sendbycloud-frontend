import { useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { isPrerenderSsr } from '../utils/isPrerenderSsr';
import { hasCompletePrerenderedSeoHead } from '../utils/prerenderedSeoHead';

/**
 * Renders Helmet during SSR/build prerender. On the client, skips a second head
 * write when the prerendered canonical for this route is already in the document.
 */
const PrerenderAwareHelmet = ({ canonical, children, meta }) => {
  const [enabled] = useState(() => {
    if (typeof document === 'undefined' || isPrerenderSsr()) {
      return true;
    }
    if (meta && hasCompletePrerenderedSeoHead(meta)) {
      return false;
    }
    const existing = document.querySelector('link[rel="canonical"][data-rh="true"]');
    return !(existing && canonical && existing.getAttribute('href') === canonical);
  });

  if (!enabled) {
    return null;
  }

  return <Helmet>{children}</Helmet>;
};

export default PrerenderAwareHelmet;
