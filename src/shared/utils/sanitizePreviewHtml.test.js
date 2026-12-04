import { describe, it, expect, beforeEach } from 'vitest';
import mammoth from 'mammoth';
import JSZip from 'jszip';
import {
    isAllowedHyperlinkHref,
    isAllowedImageSrc,
    sanitizeDocxPreviewHtml,
    sanitizePreviewHtml,
} from './sanitizePreviewHtml';

const TINY_PNG_BASE64 =
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';

describe('sanitizePreviewHtml URL helpers', () => {
    it('rejects javascript and obfuscated variants', () => {
        expect(isAllowedHyperlinkHref('javascript:alert(1)')).toBe(false);
        expect(isAllowedHyperlinkHref('JavaScript:alert(1)')).toBe(false);
        expect(isAllowedHyperlinkHref('java%09script:alert(1)')).toBe(false);
    });

    it('rejects vbscript and file URLs', () => {
        expect(isAllowedHyperlinkHref('vbscript:msgbox(1)')).toBe(false);
        expect(isAllowedHyperlinkHref('file:///etc/passwd')).toBe(false);
    });

    it('allows https, mailto and internal anchors', () => {
        expect(isAllowedHyperlinkHref('https://example.com/path')).toBe(true);
        expect(isAllowedHyperlinkHref('http://example.com')).toBe(true);
        expect(isAllowedHyperlinkHref('mailto:user@example.com')).toBe(true);
        expect(isAllowedHyperlinkHref('#section-1')).toBe(true);
    });

    it('rejects unsafe data URLs on links', () => {
        expect(isAllowedHyperlinkHref('data:text/html,<script>1</script>')).toBe(false);
    });

    it('allows only approved raster data URIs for images', () => {
        expect(isAllowedImageSrc(`data:image/png;base64,${TINY_PNG_BASE64}`)).toBe(true);
        expect(isAllowedImageSrc(`data:image/jpeg;base64,${TINY_PNG_BASE64}`)).toBe(true);
        expect(isAllowedImageSrc('data:image/svg+xml;base64,PHN2Zy8+')).toBe(false);
        expect(isAllowedImageSrc('data:text/html;base64,PHNjcmlwdD4=')).toBe(false);
        expect(isAllowedImageSrc('https://evil.example/x.png')).toBe(false);
    });
});

describe('sanitizePreviewHtml', () => {
    it('preserves safe document structure', () => {
        const input = `
            <h1>Title</h1>
            <p><strong>Bold</strong> and <em>italic</em></p>
            <ul><li>One</li><li>Two</li></ul>
            <table><tbody><tr><td>A</td><td>B</td></tr></tbody></table>
            <a href="https://example.com">Safe link</a>
        `;
        const out = sanitizePreviewHtml(input);
        expect(out).toContain('<h1>Title</h1>');
        expect(out).toContain('<strong>Bold</strong>');
        expect(out).toContain('<table>');
        expect(out).toContain('href="https://example.com"');
        expect(out).toContain('rel="noopener noreferrer"');
    });

    it('strips script tags and inline handlers', () => {
        const input =
            '<p onclick="alert(1)">Hi</p><script>alert(1)</script><iframe src="x"></iframe><svg></svg>';
        const out = sanitizePreviewHtml(input);
        expect(out.toLowerCase()).not.toContain('<script');
        expect(out.toLowerCase()).not.toContain('onclick');
        expect(out.toLowerCase()).not.toContain('<iframe');
        expect(out.toLowerCase()).not.toContain('<svg');
        expect(out).toContain('Hi');
    });

    it('removes javascript hyperlinks', () => {
        const out = sanitizePreviewHtml('<a href="javascript:alert(1)">Click</a>');
        expect(out).not.toContain('javascript:');
        expect(out).toContain('Click');
    });

    it('keeps valid embedded raster images', () => {
        const input = `<p><img src="data:image/png;base64,${TINY_PNG_BASE64}" alt="dot" /></p>`;
        const out = sanitizePreviewHtml(input);
        expect(out).toContain('data:image/png;base64,');
        expect(out).toContain('alt="dot"');
    });

    it('removes remote and SVG image sources', () => {
        const input =
            '<img src="https://evil.example/a.png" /><img src="data:image/svg+xml;base64,abc" />';
        const out = sanitizePreviewHtml(input);
        expect(out).not.toContain('https://evil.example');
        expect(out).not.toContain('image/svg+xml');
    });
});

describe('mammoth + sanitizer integration (synthetic DOCX)', () => {
    const contentTypes = `<?xml version="1.0" encoding="UTF-8"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
</Types>`;

    const packageRels = `<?xml version="1.0" encoding="UTF-8"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
</Relationships>`;

    async function docxToSanitizedHtml(documentXml, docRels = '') {
        const zip = new JSZip();
        zip.file('[Content_Types].xml', contentTypes);
        zip.file('_rels/.rels', packageRels);
        zip.file('word/document.xml', documentXml);
        if (docRels) {
            zip.file('word/_rels/document.xml.rels', docRels);
        }
        const buffer = await zip.generateAsync({ type: 'nodebuffer' });
        const { value } = await mammoth.convertToHtml({ buffer });
        return sanitizeDocxPreviewHtml(value || '');
    }

    it('neutralizes javascript hyperlinks from real mammoth conversion', async () => {
        const documentXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <w:body>
    <w:hyperlink r:id="rId1"><w:r><w:t>Click</w:t></w:r></w:hyperlink>
  </w:body>
</w:document>`;
        const docRels = `<?xml version="1.0" encoding="UTF-8"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/hyperlink" Target="javascript:alert(1)" TargetMode="External"/>
</Relationships>`;
        const out = await docxToSanitizedHtml(documentXml, docRels);
        expect(out).not.toContain('javascript:');
        expect(out).toContain('Click');
    });
});

describe('browser DOM regression (jsdom)', () => {
    beforeEach(() => {
        document.body.innerHTML = '';
    });

    it('sanitized malicious link has no executable javascript href when mounted', () => {
        const raw = '<a href="javascript:alert(1)">Click me</a>';
        const safe = sanitizePreviewHtml(raw);
        const container = document.createElement('div');
        container.innerHTML = safe;
        document.body.appendChild(container);

        const anchor = container.querySelector('a');
        if (anchor) {
            expect(anchor.getAttribute('href') || '').not.toMatch(/^javascript:/i);
        }
        expect(safe).not.toContain('javascript:');

        let scriptRan = false;
        const originalAlert = globalThis.alert;
        globalThis.alert = () => {
            scriptRan = true;
        };
        anchor?.click();
        globalThis.alert = originalAlert;
        expect(scriptRan).toBe(false);
    });
});