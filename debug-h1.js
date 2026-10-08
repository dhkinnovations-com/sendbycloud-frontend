import puppeteer from 'puppeteer';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

async function debug() {
  const app = express();
  app.use(express.static(path.join(__dirname, 'dist'), { extensions: ['html'] }));
  const server = app.listen(0);
  const port = server.address().port;

  const browser = await puppeteer.launch({ headless: 'new' });
  const page = await browser.newPage();
  
  await page.goto(`http://localhost:${port}/blog/how-to-send-files-too-large-for-email`, { waitUntil: 'networkidle0' });
  await new Promise(r => setTimeout(r, 3000));

  const { footer, related } = await page.evaluate(() => {
    return {
      footer: document.querySelector('footer').outerHTML,
      related: Array.from(document.querySelectorAll('h2')).find(h => h.textContent === 'Related guides')?.parentElement?.outerHTML || ''
    };
  });
  
  fs.writeFileSync('footer-static.html', footer);
  fs.writeFileSync('related-static.html', related);
  console.log('done');

  await browser.close();
  server.close();
}
debug();
