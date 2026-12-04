import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');

function scopeCss(css, scope) {
  let out = '';
  let i = 0;
  while (i < css.length) {
    if (css[i] === '@') {
      const start = i;
      const brace = css.indexOf('{', i);
      if (brace === -1) break;
      let depth = 1;
      let j = brace + 1;
      while (j < css.length && depth) {
        if (css[j] === '{') depth++;
        if (css[j] === '}') depth--;
        j++;
      }
      const block = css.slice(start, j);
      if (block.startsWith('@media') || block.startsWith('@keyframes')) {
        const innerStart = block.indexOf('{') + 1;
        const innerEnd = block.lastIndexOf('}');
        const head = block.slice(0, innerStart);
        const inner = block.slice(innerStart, innerEnd);
        out += head + scopeCss(inner, scope) + '}';
      } else {
        out += block;
      }
      i = j;
      continue;
    }
    const brace = css.indexOf('{', i);
    if (brace === -1) {
      out += css.slice(i);
      break;
    }
    const selectors = css.slice(i, brace).trim();
    let depth = 1;
    let j = brace + 1;
    while (j < css.length && depth) {
      if (css[j] === '{') depth++;
      if (css[j] === '}') depth--;
      j++;
    }
    const body = css.slice(brace + 1, j - 1);
    if (!selectors) {
      out += css.slice(i, j);
    } else if (selectors.startsWith('@')) {
      out += css.slice(i, j);
    } else {
      const scoped = selectors
        .split(',')
        .map((s) => {
          s = s.trim();
          if (s === '*') return `${scope} *`;
          if (s === 'html') return 'html';
          if (s === 'body') return scope;
          if (s === 'button') return `${scope} button`;
          if (s === 'a') return `${scope} a`;
          return `${scope} ${s}`;
        })
        .join(', ');
      out += `${scoped}{${body}}`;
    }
    i = j;
  }
  return out;
}

function port(htmlRel, cssOutRel, scopeClass) {
  const htmlPath = path.join(root, htmlRel);
  const html = fs.readFileSync(htmlPath, 'utf8');
  const m = html.match(/<style>([\s\S]*?)<\/style>/);
  if (!m) throw new Error(`No style in ${htmlRel}`);
  let css = m[1];
  css = css.replace(/:root\s*\{/, `${scopeClass}{`);
  css = scopeCss(css, scopeClass);
  // Re-scope a few rules that start orphaned after minified @media blocks (e.g. `.timeline`, `.hero`)
  css = css.replace(
    /(?<=[};])\s*\.((?:hero|timeline|scene|security|end|foot)\b[^{]*)\{/g,
    (match, sel) => ` ${scopeClass} .${sel}{`
  );
  const outPath = path.join(root, cssOutRel);
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, `/* Scoped from ${path.basename(htmlRel)} */\n${css}`);
  console.log('wrote', cssOutRel, fs.statSync(outPath).size);
}

const jobs = [
  [
    'docs/Product Pages/1. Sendbycloud_send_large_files_product_content/sendbycloud_send_large_files_clean_visuals_preview.html',
    'src/features/info/pages/product/styles/sendLargeFiles.css',
    '.pl-page--send-large',
  ],
  [
    'docs/Product Pages/2. sendbycloud_secure_file_sharing_product/sendbycloud_secure_file_sharing_product_preview.html',
    'src/features/info/pages/product/styles/secureFileSharing.css',
    '.pl-page--secure',
  ],
  [
    'docs/Product Pages/3 sendbycloud_send_large_video_files_final_draft06/sendbycloud_video_distinct_theater.html',
    'src/features/info/pages/product/styles/sendLargeVideo.css',
    '.pl-page--video',
  ],
  [
    'docs/Product Pages/4. sendbycloud_file_preview_product_/sendbycloud_file_preview_product_page04.html',
    'src/features/info/pages/product/styles/filePreview.css',
    '.pl-page--preview',
  ],
];

for (const job of jobs) port(...job);