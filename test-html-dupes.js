import fs from 'fs';
import path from 'path';

const htmlPath = path.resolve('dist/blog/how-to-send-files-too-large-for-email.html');
const html = fs.readFileSync(htmlPath, 'utf8');

const titleMatches = html.match(/<title[^>]*>.*?<\/title>/gi) || [];
const ogTitleMatches = html.match(/<meta[^>]*property="og:title"[^>]*>/gi) || [];

console.log('Title tags count:', titleMatches.length);
if (titleMatches.length > 0) console.log(titleMatches[0]);

console.log('OG:Title tags count:', ogTitleMatches.length);
if (ogTitleMatches.length > 0) console.log(ogTitleMatches[0]);
