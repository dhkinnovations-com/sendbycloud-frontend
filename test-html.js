import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
const __dirname = path.dirname(fileURLToPath(import.meta.url));

const filePath = path.join(__dirname, 'dist', 'blog', 'how-to-send-files-too-large-for-email.html');
const content = fs.readFileSync(filePath, 'utf-8');

const descriptionTags = content.match(/<meta[^>]*name="description"[^>]*>/gi);
console.log('Description tags in HTML:', descriptionTags);

const ogTags = content.match(/<meta[^>]*property="og:[^>]*>/gi);
console.log('OG tags in HTML:', ogTags.length);
