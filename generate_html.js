import puppeteer from 'puppeteer';
import fs from 'fs';
import { exec } from 'child_process';
import path from 'path';

async function main() {
  const server = exec('npm run preview -- --port 4173');
  
  // Wait for server to start
  await new Promise(r => setTimeout(r, 3000));
  
  const browser = await puppeteer.launch({ headless: "new" });
  const page = await browser.newPage();
  
  console.log("Navigating to /send-large-files");
  await page.goto('http://localhost:4173/send-large-files', { waitUntil: 'networkidle0' });
  
  // Ensure FAQ items are visually collapsed in initial HTML by injecting inline styles
  await page.evaluate(() => {
    // Add inline styles to FAQ content divs
    const faqAnswers = document.querySelectorAll('.overflow-hidden');
    faqAnswers.forEach(el => {
      el.style.height = '0px';
      el.style.opacity = '0';
    });
  });

  const rootHtml = await page.evaluate(() => {
    return document.getElementById('root').innerHTML;
  });
  
  await browser.close();
  server.kill();

  const prerenderPath = path.join(process.cwd(), 'prerender.js');
  let prerenderContent = fs.readFileSync(prerenderPath, 'utf8');

  // Replace title and description in prerender.js
  prerenderContent = prerenderContent.replace(
    /title: 'Send Large Files Free \| Transfer Up to 30GB \| SendByCloud',/,
    "title: 'Send Large Files Online Securely | SendByCloud',"
  );
  prerenderContent = prerenderContent.replace(
    /description: 'Send large files up to 30GB for free with SendByCloud. Securely share big files, videos, and folders that are too large for email attachments.',/,
    "description: 'Send large files and videos online with secure share links. Add password protection, expiry and download controls with SendByCloud.',"
  );

  // Replace html string for send-large-files
  const newHtmlStr = "canonical: 'https://www.sendbycloud.com/send-large-files',\n    html: `\\n      " + rootHtml.replace(/`/g, '\\`').replace(/\$/g, '\\$') + "\\n    ";
  prerenderContent = prerenderContent.replace(
    /canonical: 'https:\/\/www\.sendbycloud\.com\/send-large-files',\s*html: `[\s\S]*?(?=`\n  },)/,
    newHtmlStr
  );

  fs.writeFileSync(prerenderPath, prerenderContent);
  console.log("prerender.js updated successfully with rendered HTML.");
}

main().catch(console.error);
