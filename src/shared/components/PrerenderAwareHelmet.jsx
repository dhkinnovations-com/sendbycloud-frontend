import React, { useEffect } from 'react';

/**
 * Ensures route-level metadata remains mounted after hydration.
 * Replaces react-helmet-async with React 19's native document metadata hoisting
 * to avoid hydration mismatches. Cleans up server tags once hydrated.
 */
const PrerenderAwareHelmet = ({ children }) => {
  // React 19 natively hoists and deduplicates document metadata.
  // We no longer need manual cleanup of server tags.

  return <>{children}</>;
};

export default PrerenderAwareHelmet;
