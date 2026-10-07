import puppeteer from 'puppeteer';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { spawn } from 'child_process';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const distDir = path.resolve(__dirname, 'dist');

const staticRoutes = [
  '/blog',
  '/blog/how-to-send-files-too-large-for-email',
  '/blog/how-to-send-large-videos-without-losing-quality',
  '/video-file-sharing',
  '/password-protected-file-sharing',
  '/expire-and-one-time-download'
];

async function prerender() {
  console.log("Starting Puppeteer-based prerendering for blog...");

  const server = spawn('npm', ['run', 'preview', '--', '--port', '4173'], {
    cwd: __dirname,
    stdio: 'ignore'
  });

  await new Promise(r => setTimeout(r, 4000));

  const browser = await puppeteer.launch({ headless: "new" });
  
  for (const route of staticRoutes) {
    console.log(`Prerendering ${route}`);
    const page = await browser.newPage();
    await page.goto(`http://localhost:4173${route}`, { waitUntil: 'networkidle0' });
    
    // Grab the full HTML
    const html = await page.evaluate(() => {
      return '<!DOCTYPE html>\n' + document.documentElement.outerHTML;
    });
    
    const routePath = route === '/' ? '/index.html' : `${route}.html`;
    const filePath = path.join(distDir, routePath);
    const dirPath = path.dirname(filePath);
    
    if (!fs.existsSync(dirPath)) {
      fs.mkdirSync(dirPath, { recursive: true });
    }
    
    fs.writeFileSync(filePath, html);
    console.log(`Saved ${filePath}`);
    await page.close();
  }

  await browser.close();
  server.kill();

  console.log('Prerendering completed successfully.');
}

prerender().catch(err => {
  console.error('Prerendering failed:', err);
  process.exit(1);
});
