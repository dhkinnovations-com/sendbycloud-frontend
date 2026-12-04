/**
 * Edge-safe HTML → Markdown helpers for Accept: text/markdown negotiation.
 * No Node-only APIs — safe for Vercel Edge Middleware.
 */

const SKIP_HEADER = 'x-markdown-skip';

/** @param {string | null} accept */
export function prefersMarkdown(accept) {
  if (!accept) return false;
  const lower = accept.toLowerCase();
  if (!lower.includes('text/markdown')) return false;

  const mdMatch = lower.match(/text\/markdown\s*(?:;\s*q=([0-9.]+))?/);
  if (!mdMatch) return false;
  const mdQ = mdMatch[1] !== undefined ? Number(mdMatch[1]) : 1;
  if (!(mdQ > 0)) return false;

  const htmlMatch = lower.match(/text\/html\s*(?:;\s*q=([0-9.]+))?/);
  if (!htmlMatch) return true;
  const htmlQ = htmlMatch[1] !== undefined ? Number(htmlMatch[1]) : 1;
  return mdQ >= htmlQ;
}

/**
 * Cloudflare-style `.md` URLs → HTML pathname to convert.
 * `/index.md` → `/`, `/about.md` → `/about`, `/blog/foo.md` → `/blog/foo`
 * @returns {string | null} html pathname, or null if not a `.md` document URL
 */
export function resolveMarkdownDocumentPath(pathname) {
  const raw = String(pathname || '');
  if (!/\.md$/i.test(raw)) return null;
  let path = raw.replace(/\.md$/i, '');
  if (path.endsWith('/index')) path = path.slice(0, -'/index'.length);
  if (!path || path === '/') return '/';
  return path.replace(/\/+$/, '') || '/';
}

/** Paths that should never be converted (static assets / agent discovery files). */
export function shouldSkipMarkdownPath(pathname) {
  const path = pathname.replace(/\/+$/, '') || '/';
  if (path === '/llms.txt' || path === '/robots.txt' || path === '/sitemap.xml') return true;
  if (path.startsWith('/.well-known/')) return true;
  if (path.startsWith('/assets/')) return true;
  if (path.startsWith('/my-account')) return true;
  // Cloudflare-style page.md twins are markdown documents, not static assets.
  if (resolveMarkdownDocumentPath(path)) return false;
  // Files with extensions (except trailing .html rewrite targets handled as pages)
  const last = path.split('/').pop() || '';
  if (last.includes('.') && !last.endsWith('.html')) return true;
  return false;
}

/** Rewrite same-site page hrefs to `.md` twins (Cloudflare agent-nav style). */
export function toMarkdownHref(href, { siteOrigin = 'https://www.sendbycloud.com' } = {}) {
  const raw = String(href || '').trim();
  if (!raw || raw.startsWith('#') || raw.startsWith('mailto:') || raw.startsWith('tel:')) {
    return raw;
  }
  if (/^(javascript|data):/i.test(raw)) return raw;

  let url;
  try {
    url = new URL(raw, siteOrigin);
  } catch {
    return raw;
  }
  if (url.origin !== siteOrigin) return raw;
  if (url.pathname.startsWith('/.well-known/')) return raw;
  if (url.pathname === '/llms.txt' || url.pathname === '/robots.txt') return raw;
  if (/\.[a-z0-9]+$/i.test(url.pathname) && !/\.html?$/i.test(url.pathname)) {
    return raw;
  }

  let path = url.pathname.replace(/\/+$/, '') || '/';
  if (path.endsWith('.html')) path = path.slice(0, -5) || '/';
  const mdPath = path === '/' ? '/index.md' : `${path}.md`;
  return `${mdPath}${url.search}${url.hash}`;
}

export function estimateMarkdownTokens(text) {
  return Math.max(1, Math.ceil(String(text || '').length / 4));
}

function decodeEntities(value) {
  return String(value ?? '')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&#x27;/gi, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCharCode(parseInt(h, 16)));
}

function stripTags(html) {
  return decodeEntities(String(html || '').replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();
}

function extractAttr(tag, name) {
  const re = new RegExp(`${name}\\s*=\\s*["']([^"']*)["']`, 'i');
  const m = String(tag).match(re);
  return m ? decodeEntities(m[1]) : '';
}

function extractMeta(html, { name, property } = {}) {
  if (name) {
    const re = new RegExp(
      `<meta[^>]*name=["']${name}["'][^>]*content=["']([^"']*)["'][^>]*>|<meta[^>]*content=["']([^"']*)["'][^>]*name=["']${name}["'][^>]*>`,
      'i'
    );
    const m = html.match(re);
    return decodeEntities((m && (m[1] || m[2])) || '');
  }
  if (property) {
    const re = new RegExp(
      `<meta[^>]*property=["']${property}["'][^>]*content=["']([^"']*)["'][^>]*>|<meta[^>]*content=["']([^"']*)["'][^>]*property=["']${property}["'][^>]*>`,
      'i'
    );
    const m = html.match(re);
    return decodeEntities((m && (m[1] || m[2])) || '');
  }
  return '';
}

function extractJsonLdBlocks(html) {
  const blocks = [];
  const re = /<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
  let m;
  while ((m = re.exec(html)) !== null) {
    const raw = m[1].trim();
    if (raw) blocks.push(raw);
  }
  return blocks;
}

function preprocessHtml(html) {
  let out = String(html || '');
  out = out.replace(/<script[\s\S]*?<\/script>/gi, '');
  out = out.replace(/<style[\s\S]*?<\/style>/gi, '');
  out = out.replace(/<noscript[\s\S]*?<\/noscript>/gi, '');
  out = out.replace(/<svg[\s\S]*?<\/svg>/gi, '');
  out = out.replace(/<template[\s\S]*?<\/template>/gi, '');
  out = out.replace(/<!--[\s\S]*?-->/g, '');
  out = out.replace(/<nav[\s\S]*?<\/nav>/gi, '');
  out = out.replace(/<footer[\s\S]*?<\/footer>/gi, '');
  out = out.replace(/<header[\s\S]*?<\/header>/gi, '');
  // Prefer <main> when present
  const main = out.match(/<main\b[^>]*>([\s\S]*?)<\/main>/i);
  if (main) return main[1];
  const root = out.match(/<div[^>]*id=["']root["'][^>]*>([\s\S]*?)<\/div>\s*(?:<script|$)/i);
  if (root) return root[1];
  const body = out.match(/<body\b[^>]*>([\s\S]*?)<\/body>/i);
  if (body) return body[1];
  return out;
}

function convertFragment(html, { mdLinks = false, siteOrigin } = {}) {
  let out = String(html || '');

  // Headings
  out = out.replace(/<h([1-6])\b[^>]*>([\s\S]*?)<\/h\1>/gi, (_, level, inner) => {
    const text = stripTags(inner);
    return text ? `\n\n${'#'.repeat(Number(level))} ${text}\n\n` : '\n\n';
  });

  // Links (optionally rewritten to .md twins for Cloudflare-style agent navigation)
  out = out.replace(/<a\b([^>]*)>([\s\S]*?)<\/a>/gi, (full, attrs, inner) => {
    const href = extractAttr(attrs, 'href');
    const text = stripTags(inner) || href;
    if (!text) return '';
    if (!href || href.startsWith('javascript:')) return text;
    const linkHref = mdLinks ? toMarkdownHref(href, { siteOrigin }) : href;
    return `[${text}](${linkHref})`;
  });

  // Images (skip inline data URIs — they waste agent tokens)
  out = out.replace(/<img\b([^>]*)\/?>/gi, (_, attrs) => {
    const alt = extractAttr(attrs, 'alt') || 'image';
    const src = extractAttr(attrs, 'src');
    if (!src || /^data:/i.test(src)) return alt && alt !== 'image' ? ` ${alt} ` : '';
    return `\n\n![${alt}](${src})\n\n`;
  });

  // Lists
  out = out.replace(/<li\b[^>]*>([\s\S]*?)<\/li>/gi, (_, inner) => {
    const text = stripTags(inner);
    return text ? `\n- ${text}` : '';
  });
  out = out.replace(/<\/?ul\b[^>]*>/gi, '\n\n');
  out = out.replace(/<\/?ol\b[^>]*>/gi, '\n\n');

  // Paragraphs / breaks / emphasis
  out = out.replace(/<br\s*\/?>/gi, '\n');
  out = out.replace(/<strong\b[^>]*>([\s\S]*?)<\/strong>/gi, (_, inner) => `**${stripTags(inner)}**`);
  out = out.replace(/<b\b[^>]*>([\s\S]*?)<\/b>/gi, (_, inner) => `**${stripTags(inner)}**`);
  out = out.replace(/<em\b[^>]*>([\s\S]*?)<\/em>/gi, (_, inner) => `*${stripTags(inner)}*`);
  out = out.replace(/<i\b[^>]*>([\s\S]*?)<\/i>/gi, (_, inner) => `*${stripTags(inner)}*`);
  out = out.replace(/<p\b[^>]*>([\s\S]*?)<\/p>/gi, (_, inner) => {
    const text = stripTags(inner);
    return text ? `\n\n${text}\n\n` : '\n\n';
  });
  out = out.replace(/<blockquote\b[^>]*>([\s\S]*?)<\/blockquote>/gi, (_, inner) => {
    const text = stripTags(inner);
    return text ? `\n\n> ${text}\n\n` : '\n\n';
  });

  // Drop remaining tags without collapsing intentional markdown newlines.
  out = decodeEntities(out.replace(/<[^>]+>/g, ' '));
  out = out
    .replace(/[ \t]+\n/g, '\n')
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
  return out;
}

/**
 * Convert an HTML document into agent-friendly Markdown with YAML frontmatter.
 * @param {string} html
 * @param {{ pageUrl?: string, mdLinks?: boolean, siteOrigin?: string }} [opts]
 */
export function htmlToMarkdown(html, opts = {}) {
  const siteOrigin = opts.siteOrigin || 'https://www.sendbycloud.com';
  const title =
    stripTags((html.match(/<title[^>]*>([\s\S]*?)<\/title>/i) || [])[1] || '') ||
    extractMeta(html, { property: 'og:title' });
  const description =
    extractMeta(html, { name: 'description' }) ||
    extractMeta(html, { property: 'og:description' });
  const image =
    extractMeta(html, { property: 'og:image' }) ||
    extractMeta(html, { name: 'twitter:image' });

  const frontmatterLines = ['---'];
  if (title) frontmatterLines.push(`title: ${JSON.stringify(title)}`);
  if (description) frontmatterLines.push(`description: ${JSON.stringify(description)}`);
  if (image) frontmatterLines.push(`image: ${JSON.stringify(image)}`);
  if (opts.pageUrl) frontmatterLines.push(`url: ${JSON.stringify(opts.pageUrl)}`);
  frontmatterLines.push('---', '');

  const bodyHtml = preprocessHtml(html);
  let bodyMd = convertFragment(bodyHtml, {
    mdLinks: Boolean(opts.mdLinks),
    siteOrigin,
  });
  if (!bodyMd && title) {
    bodyMd = `# ${title}\n\n${description || ''}`.trim();
  }

  const jsonLd = extractJsonLdBlocks(html);
  let jsonLdBlock = '';
  if (jsonLd.length) {
    jsonLdBlock = `\n\n\`\`\`json\n${jsonLd.join('\n')}\n\`\`\`\n`;
  }

  let footer = '';
  if (opts.pageUrl) {
    footer = `\n\n---\n\n*This is a markdown version of [${opts.pageUrl}](${opts.pageUrl}) for AI/LLM consumption.*\n`;
  }

  const hasFrontmatter = frontmatterLines.length > 3; // --- + fields + ---
  const header = hasFrontmatter ? `${frontmatterLines.join('\n')}\n` : '';
  return `${header}${bodyMd}${jsonLdBlock}${footer}`.trim() + '\n';
}

export function markdownResponse(
  markdown,
  { status = 200, cacheControl, linkHeader, cdnNoStore = false } = {}
) {
  const body = String(markdown || '');
  const headers = {
    'Content-Type': 'text/markdown; charset=utf-8',
    'x-markdown-tokens': String(estimateMarkdownTokens(body)),
    Vary: 'Accept',
    'Cache-Control': cacheControl || 'public, max-age=0, must-revalidate',
  };
  if (linkHeader) {
    headers.Link = linkHeader;
  }
  // SEC-19: prevent CDN layers from overriding a private cache directive.
  if (cdnNoStore) {
    headers['CDN-Cache-Control'] = 'no-store';
    headers['Vercel-CDN-Cache-Control'] = 'no-store';
  }
  return new Response(body, { status, headers });
}

export { SKIP_HEADER };
