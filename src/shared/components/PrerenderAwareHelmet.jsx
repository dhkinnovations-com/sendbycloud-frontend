import React, { useLayoutEffect } from 'react';
import { stripPrerenderedDuplicateMetadata } from '../utils/stripPrerenderedDuplicateMetadata';

/**
 * Route-level metadata for prerendered pages. React 19 hoists document metadata from
 * children; strip SSR tags once before paint to avoid duplicate head entries after hydration.
 */
const PrerenderAwareHelmet = ({ children }) => {
  useLayoutEffect(() => {
    stripPrerenderedDuplicateMetadata();
  }, []);

  return <>{children}</>;
};

export default PrerenderAwareHelmet;
