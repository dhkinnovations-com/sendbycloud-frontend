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

/** Find index of closing </div> for the div that opens at openTagEnd (content start). */
function findMatchingCloseDiv(html, contentStart) {
  let depth = 1;
  let i = contentStart;
  while (i < html.length) {
    const nextOpen = html.indexOf('<div', i);
    const nextClose = html.indexOf('</div>', i);
    if (nextClose === -1) {
      return -1;
    }
    if (nextOpen !== -1 && nextOpen < nextClose) {
      depth += 1;
      i = nextOpen + 4;
    } else {
      depth -= 1;
      if (depth === 0) {
        return nextClose;
      }
      i = nextClose + 6;
    }
  }
  return -1;
}

/**
 * React 19 Suspense streaming leaves a visible fallback plus `<div hidden id="S:N">`
 * resolved content. For static prerender HTML, unwrap the hidden shell and drop the
 * loading fallback so crawlers and hydrateRoot see one flat route body.
 */
export function normalizeSuspenseStreamingHtml(html) {
  let body = String(html ?? '');

  body = body.replace(
    /<div\b[^>]*\baria-busy="true"[^>]*\baria-label="Loading"[^>]*>[\s\S]*?<\/div>/gi,
    ''
  );

  let guard = 0;
  while (guard++ < 24) {
    const openMatch = body.match(/<div\b[^>]*\bhidden\b[^>]*\bid="S:\d+"[^>]*>/i);
    if (!openMatch || openMatch.index == null) {
      break;
    }
    const startIdx = openMatch.index;
    const openTag = openMatch[0];
    const contentStart = startIdx + openTag.length;
    const closeIdx = findMatchingCloseDiv(body, contentStart);
    if (closeIdx === -1) {
      break;
    }
    const inner = body.slice(contentStart, closeIdx);
    body = body.slice(0, startIdx) + inner + body.slice(closeIdx + 6);
  }

  return body;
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

  body = normalizeSuspenseStreamingHtml(body);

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
    suspenseHiddenShell: countMatches(html, /<div hidden id="S:\d+"/g),
    routeLoadingFallback: countMatches(html, /aria-busy="true"[^>]*aria-label="Loading"/g),
  };

  for (const [key, wanted] of Object.entries(expected)) {
    if (counts[key] !== wanted) {
      throw new Error(
        `Prerender check failed for ${route}: ${key}=${counts[key]} (expected ${wanted})`
      );
    }
  }
}
