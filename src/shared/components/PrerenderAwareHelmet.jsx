import React, { useEffect } from 'react';

/**
 * Ensures route-level metadata remains mounted after hydration.
 * Replaces react-helmet-async with React 19's native document metadata hoisting
 * to avoid hydration mismatches. Cleans up server tags once hydrated.
 */
const PrerenderAwareHelmet = ({ children }) => {
  useEffect(() => {
    // Clean up server-rendered tags that were marked with data-rh="true"
    // to prevent duplication, as React 19 will now natively hoist the client tags.
    if (typeof window !== 'undefined') {
      const serverTags = document.querySelectorAll('[data-rh="true"]');
      serverTags.forEach(tag => {
        if (tag.parentNode) tag.parentNode.removeChild(tag);
      });
    }
  }, []);

  return <>{children}</>;
};

export default PrerenderAwareHelmet;
