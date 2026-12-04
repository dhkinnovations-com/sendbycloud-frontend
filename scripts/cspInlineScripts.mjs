import { createHash } from 'node:crypto';

/**
 * CSP hashes for executable inline <script> blocks in an HTML string.
 * External scripts (src=) and data blocks such as JSON-LD are skipped: CSP does not
 * execute or block them.
 */
export function inlineScriptHashes(html) {
    const hashes = [];
    for (const match of html.matchAll(/<script(\s[^>]*)?>([\s\S]*?)<\/script>/gi)) {
        const attrs = match[1] || '';
        if (/\ssrc\s*=/i.test(attrs)) continue;
        const type = attrs.match(/\stype\s*=\s*["']?([^"'\s>]+)/i)?.[1]?.toLowerCase();
        if (type && !['module', 'text/javascript', 'application/javascript'].includes(type)) continue;
        hashes.push(`'sha256-${createHash('sha256').update(match[2], 'utf8').digest('base64')}'`);
    }
    return hashes;
}
