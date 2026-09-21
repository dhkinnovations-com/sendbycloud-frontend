import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import puppeteer from 'puppeteer';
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

  const userDataDir = path.join(__dirname, '.puppeteer-cache-' + Date.now());
  const browser = await puppeteer.launch({ 
    headless: 'new',
    userDataDir: userDataDir,
    args: ['--no-sandbox', '--disable-setuid-sandbox']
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
  try {
    fs.rmSync(userDataDir, { recursive: true, force: true });
  } catch (e) {
    console.error('Failed to remove temp dir', e);
  }
  console.log('Prerendering completed.');
}

prerender().catch(err => {
  console.error('Prerendering failed:', err);
  process.exit(1);
});
