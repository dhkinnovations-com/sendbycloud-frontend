/**
 * Removes SSR/prerender head tags before client metadata hoisting so title,
 * description, canonical and JSON-LD are not duplicated after hydration.
 */
export function stripPrerenderedDuplicateMetadata() {
  if (typeof document === 'undefined') {
    return;
  }

  document.querySelectorAll('head [data-rh="true"]').forEach((node) => node.remove());
  document
    .querySelectorAll('script[type="application/ld+json"][data-rh="true"]')
    .forEach((node) => node.remove());
}
