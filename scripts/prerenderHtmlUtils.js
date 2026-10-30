/** Move SEO tags emitted in the SSR app tree into head HTML and return clean body markup. */
export function markManagedHeadTags(html) {
  return String(html ?? '')
    .replace(/<title(?![^>]*data-rh)/gi, '<title data-rh="true"')
    .replace(/<meta(?![^>]*data-rh)/gi, '<meta data-rh="true"')
    .replace(/<link(?![^>]*data-rh)/gi, '<link data-rh="true"')
    .replace(
      /<script(?![^>]*data-rh)([^>]*type="application\/ld\+json")/gi,
      '<script data-rh="true"$1'
    );
}

export function partitionSeoTagsFromAppHtml(html) {
  const headParts = [];
  let body = String(html ?? '');

  const pull = (pattern) => {
    body = body.replace(pattern, (match) => {
      headParts.push(match);
      return '';
    });
  };

  pull(/<title[^>]*>[\s\S]*?<\/title>/gi);
  pull(/<meta[^>]*>/gi);
  pull(/<link[^>]*rel="canonical"[^>]*>/gi);
  pull(/<script[^>]*type="application\/ld\+json"[^>]*>[\s\S]*?<\/script>/gi);
  body = body
    .replace(/<!--\$![\s\S]*?-->/g, '')
    .replace(/<!--\/\$-->/g, '')
    // React 19 streaming bootstrap left in body when using renderToReadableStream
    .replace(/<script>\$RB=[\s\S]*?<\/script>/g, '')
    .replace(/<script>requestAnimationFrame\(function\(\)\{\$RT=performance\.now\(\)\}\);?<\/script>/g, '')
    .replace(/<\/div><script>\$RB=[\s\S]*$/g, '</div>');

  return { headParts, body };
}

/** @deprecated use partitionSeoTagsFromAppHtml */
export function stripHeadTagsFromAppHtml(html) {
  return partitionSeoTagsFromAppHtml(html).body;
}

export const OBSOLETE_PUBLIC_COPY_PATTERNS = [
  /single file up to 30\s*GB/i,
  /single file 30\s*GB/i,
  /multiple files together in transfers of up to 10\s*GB/i,
  /10\s*GB multiple-file transfer/i,
];

export function assertNoObsoletePublicCopy(html, route) {
  for (const pattern of OBSOLETE_PUBLIC_COPY_PATTERNS) {
    if (pattern.test(html)) {
      throw new Error(`Obsolete public copy matched ${pattern} on ${route}`);
    }
  }
}

export function countMatches(html, pattern) {
  return (html.match(pattern) || []).length;
}

export function assertRouteShellCounts(html, route, expected) {
  const counts = {
    title: countMatches(html, /<title\b/gi),
    canonical: countMatches(html, /<link[^>]*rel="canonical"/gi),
    description: countMatches(html, /<meta[^>]*name="description"/gi),
    h1: countMatches(html, /<h1\b/gi),
    main: countMatches(html, /<main\b/gi),
    footer: countMatches(html, /<footer\b/gi),
    breadcrumbList: countMatches(html, /"@type"\s*:\s*"BreadcrumbList"/g),
    faqPage: countMatches(html, /"@type"\s*:\s*"FAQPage"/g),
    clientRenderFallback: countMatches(html, /Switched to client rendering/gi),
  };

  for (const [key, wanted] of Object.entries(expected)) {
    if (counts[key] !== wanted) {
      throw new Error(
        `Prerender check failed for ${route}: ${key}=${counts[key]} (expected ${wanted})`
      );
    }
  }
}
