import { describe, expect, it } from 'vitest';
import {
  prefersMarkdown,
  shouldSkipMarkdownPath,
  resolveMarkdownDocumentPath,
  toMarkdownHref,
  htmlToMarkdown,
  estimateMarkdownTokens,
} from './markdownNegotiation.js';

describe('prefersMarkdown', () => {
  it('detects agent Accept header used by isitagentready', () => {
    expect(
      prefersMarkdown('text/markdown, text/html;q=0.8, */*;q=0.5')
    ).toBe(true);
  });

  it('keeps HTML default for browsers', () => {
    expect(prefersMarkdown('text/html,application/xhtml+xml')).toBe(false);
    expect(prefersMarkdown(null)).toBe(false);
  });

  it('respects q=0 for markdown', () => {
    expect(prefersMarkdown('text/markdown;q=0, text/html')).toBe(false);
  });
});

describe('shouldSkipMarkdownPath', () => {
  it('skips discovery and asset paths', () => {
    expect(shouldSkipMarkdownPath('/llms.txt')).toBe(true);
    expect(shouldSkipMarkdownPath('/.well-known/ai-catalog.json')).toBe(true);
    expect(shouldSkipMarkdownPath('/assets/index.js')).toBe(true);
    expect(shouldSkipMarkdownPath('/my-account/uploads')).toBe(true);
  });

  it('allows public pages and .md twins', () => {
    expect(shouldSkipMarkdownPath('/')).toBe(false);
    expect(shouldSkipMarkdownPath('/about')).toBe(false);
    expect(shouldSkipMarkdownPath('/send-large-files')).toBe(false);
    expect(shouldSkipMarkdownPath('/about.md')).toBe(false);
    expect(shouldSkipMarkdownPath('/index.md')).toBe(false);
  });
});

describe('resolveMarkdownDocumentPath', () => {
  it('maps Cloudflare-style .md URLs to HTML paths', () => {
    expect(resolveMarkdownDocumentPath('/index.md')).toBe('/');
    expect(resolveMarkdownDocumentPath('/about.md')).toBe('/about');
    expect(resolveMarkdownDocumentPath('/blog/foo.md')).toBe('/blog/foo');
    expect(resolveMarkdownDocumentPath('/about')).toBeNull();
  });
});

describe('toMarkdownHref', () => {
  it('rewrites same-site page links to .md twins', () => {
    expect(toMarkdownHref('/about')).toBe('/about.md');
    expect(toMarkdownHref('https://www.sendbycloud.com/')).toBe('/index.md');
    expect(toMarkdownHref('https://example.com/x')).toBe('https://example.com/x');
  });
});

describe('htmlToMarkdown', () => {
  it('emits frontmatter and converts main content', () => {
    const html = `<!doctype html><html><head>
      <title>SendByCloud About</title>
      <meta name="description" content="About the platform" />
      <meta property="og:image" content="https://www.sendbycloud.com/og-image.jpg" />
      <script type="application/ld+json">{"@type":"Organization","name":"SendByCloud"}</script>
    </head><body>
      <nav>ignore me</nav>
      <main>
        <h1>About SendByCloud</h1>
        <p>We help you <a href="/send-large-files">send large files</a> securely.</p>
        <ul><li>Secure links</li><li>Browser preview</li></ul>
      </main>
      <footer>ignore footer</footer>
    </body></html>`;

    const md = htmlToMarkdown(html, { pageUrl: 'https://www.sendbycloud.com/about' });
    expect(md).toContain('title: "SendByCloud About"');
    expect(md).toContain('description: "About the platform"');
    expect(md).toContain('# About SendByCloud');
    expect(md).toContain('[send large files](/send-large-files)');
    expect(md).toContain('- Secure links');
    expect(md).toContain('```json');
    expect(md).toContain('markdown version of');
    expect(md.trimStart().startsWith('<')).toBe(false);
    expect(estimateMarkdownTokens(md)).toBeGreaterThan(10);

    const withMdLinks = htmlToMarkdown(html, {
      pageUrl: 'https://www.sendbycloud.com/about',
      mdLinks: true,
    });
    expect(withMdLinks).toContain('[send large files](/send-large-files.md)');
  });
});
