/**
 * After hydration, React 19 can leave hidden Suspense streaming shells (`div#S:0`)
 * in the DOM alongside the visible route. Remove those shells once hydration runs;
 * they are not shown to users and should not duplicate SEO landmarks.
 */
export function removeStaleSuspenseStreamingShells() {
  if (typeof document === 'undefined') {
    return;
  }

  document.querySelectorAll('div[hidden][id^="S:"]').forEach((node) => {
    node.remove();
  });
}
