import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import puppeteer from 'puppeteer-core';
import chromium from '@sparticuz/chromium';
import express from 'express';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const routes = [
  '/',
  '/about',
  '/contact',
  '/terms',
  '/privacy',
  '/cookie-policy',
  '/acceptable-use',
  '/404'
];

const distDir = path.resolve(__dirname, 'dist');
const port = 3001;

async function prerender() {
  const app = express();
  
  // Serve static files from the dist directory
  app.use(express.static(distDir));

  // Fallback for SPA routing
  app.use((req, res) => {
    res.sendFile(path.join(distDir, 'index.html'));
  });

  const server = app.listen(port, () => {
    console.log(`Server running on http://localhost:${port} for prerendering`);
  });

  const isLocal = process.platform === 'darwin' || process.platform === 'win32';
  
  let executablePath;
  if (isLocal) {
    executablePath = process.platform === 'darwin' 
      ? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
      : 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
  } else {
    executablePath = await chromium.executablePath();
  }

  const browser = await puppeteer.launch({ 
    args: isLocal ? ['--no-sandbox'] : chromium.args,
    defaultViewport: chromium.defaultViewport,
    executablePath,
    headless: isLocal ? 'new' : chromium.headless,
  });
  const page = await browser.newPage();

  for (const route of routes) {
    console.log(`Prerendering route: ${route}`);
    
    // Navigate to the local server
    await page.goto(`http://localhost:${port}${route}`, { waitUntil: 'networkidle0' });
    
    // Wait an extra second to ensure React Helmet has injected the tags
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    // Get the HTML content
    const html = await page.content();
    
    // Determine file path
    let routePath;
    if (route === '/') {
      routePath = '/index.html';
    } else if (route === '/404') {
      routePath = '/404.html';
    } else {
      routePath = `${route}/index.html`;
    }
    const filePath = path.join(distDir, routePath);
    const dirPath = path.dirname(filePath);
    
    // Ensure directory exists
    if (!fs.existsSync(dirPath)) {
      fs.mkdirSync(dirPath, { recursive: true });
    }
    
    // Write the HTML to the dist folder
    fs.writeFileSync(filePath, html);
    console.log(`Saved ${filePath}`);
  }

  await browser.close();
  server.close();
  console.log('Prerendering completed.');
}

prerender().catch(err => {
  console.error('Prerendering failed:', err);
  process.exit(1);
});
