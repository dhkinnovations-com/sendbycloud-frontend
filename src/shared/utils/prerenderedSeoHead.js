/** True when build/prerender left a complete, matching SEO head for this canonical URL. */
export function hasCompletePrerenderedSeoHead(meta) {
  if (typeof document === 'undefined' || !meta?.canonical) {
    return false;
  }

  const canonicalNodes = document.querySelectorAll('link[rel="canonical"][data-rh="true"]');
  if (canonicalNodes.length !== 1 || canonicalNodes[0].getAttribute('href') !== meta.canonical) {
    return false;
  }

  const description = document.querySelector('meta[name="description"][data-rh="true"]');
  if (!description || description.getAttribute('content') !== meta.description) {
    return false;
  }

  const expectedLd = meta.structuredData
    ? (Array.isArray(meta.structuredData) ? meta.structuredData.length : 1)
    : 0;
  const ldCount = document.querySelectorAll('script[type="application/ld+json"][data-rh="true"]').length;
  if (ldCount !== expectedLd) {
    return false;
  }

  const title = document.querySelector('head title[data-rh="true"]');
  return Boolean(title && title.textContent === meta.title);
}
