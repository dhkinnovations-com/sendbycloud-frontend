import fs from 'fs';
import path from 'path';
import puppeteer from 'puppeteer';
import express from 'express';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

async function runTest() {
  const htmlPath = path.resolve('dist/blog/how-to-send-files-too-large-for-email.html');
  if (!fs.existsSync(htmlPath)) {
    console.error('File not found:', htmlPath);
    process.exit(1);
  }
  const html = fs.readFileSync(htmlPath, 'utf8');

  const rawFooterMatches = html.match(/<footer[^>]*>/gi) || [];
  const rawH1Matches = html.match(/<h1[^>]*>/gi) || [];
  const rawCanonicalMatches = html.match(/<link[^>]*rel="canonical"[^>]*>/gi) || [];

  console.log('--- RAW HTML COUNTS ---');
  console.log('Footer tags:', rawFooterMatches.length);
  console.log('H1 tags:', rawH1Matches.length);
  console.log('Canonical links:', rawCanonicalMatches.length);

  // Start express server to serve dist
  const app = express();
  app.use(express.static(path.join(__dirname, 'dist'), { extensions: ['html'] }));
  const server = app.listen(0);
  const port = server.address().port;

  console.log(`\n--- HYDRATED DOM COUNTS (via Puppeteer) ---`);
  const browser = await puppeteer.launch({ headless: 'new' });
  const page = await browser.newPage();
  
  page.on('console', msg => console.log('PAGE LOG:', msg.text()));
  page.on('pageerror', err => console.log('PAGE ERROR:', err.toString()));
  
  await page.goto(`http://localhost:${port}/blog/how-to-send-files-too-large-for-email`, { waitUntil: 'networkidle0' });

  // Wait a moment for any hydration or rendering to settle
  await new Promise(r => setTimeout(r, 2000));

  const hydratedCounts = await page.evaluate(() => {
    return {
      footer: document.querySelectorAll('footer').length,
      h1: document.querySelectorAll('h1').length,
      canonical: document.querySelectorAll('link[rel="canonical"]').length
    };
  });

  console.log('Footer tags:', hydratedCounts.footer);
  console.log('H1 tags:', hydratedCounts.h1);
  console.log('Canonical links:', hydratedCounts.canonical);

  await browser.close();
  server.close();

  // Assertions
  let failed = false;
  
  if (hydratedCounts.footer !== rawFooterMatches.length) {
    console.error(`\n❌ Footer count mismatch: raw=${rawFooterMatches.length}, hydrated=${hydratedCounts.footer}`);
    failed = true;
  }
  if (hydratedCounts.h1 !== rawH1Matches.length) {
    console.error(`\n❌ H1 count mismatch: raw=${rawH1Matches.length}, hydrated=${hydratedCounts.h1}`);
    failed = true;
  }
  if (hydratedCounts.canonical !== rawCanonicalMatches.length) {
    console.error(`\n❌ Canonical count mismatch: raw=${rawCanonicalMatches.length}, hydrated=${hydratedCounts.canonical}`);
    failed = true;
  }
  
  if (failed) {
    process.exit(1);
  } else {
    console.log('\n✅ All counts match. No hydration duplication detected.');
    process.exit(0);
  }
}

runTest().catch(console.error);
