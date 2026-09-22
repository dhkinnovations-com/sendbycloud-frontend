const fs = require('fs');
const path = require('path');

const pagesDir = path.join(__dirname, 'src', 'features', 'info', 'pages');

const pages = [
  { file: 'Contact.jsx', path: '/contact', title: 'Contact Us | SendByCloud', desc: 'Get in touch with the SendByCloud team.' },
  { file: 'Terms.jsx', path: '/terms', title: 'Terms of Service | SendByCloud', desc: 'SendByCloud Terms of Service.' },
  { file: 'SiteCookiesInfo.jsx', path: '/cookie-policy', title: 'Cookie Policy | SendByCloud', desc: 'SendByCloud Cookie Policy.' },
  { file: 'Downloads.jsx', path: '/downloads', title: 'Downloads | SendByCloud', desc: 'Download SendByCloud desktop apps.' },
  { file: 'AUP.jsx', path: '/acceptable-use', title: 'Acceptable Use Policy | SendByCloud', desc: 'SendByCloud Acceptable Use Policy.' },
  { file: 'Privacy.jsx', path: '/privacy', title: 'Privacy Policy | SendByCloud', desc: 'SendByCloud Privacy Policy.' },
  { file: 'SendLargeFiles.jsx', path: '/send-large-files', title: 'Send Large Files Free | Transfer Up to 30GB | SendByCloud', desc: 'Send large files up to 30GB for free with SendByCloud. Securely share big files, videos, and folders that are too large for email attachments.' }
];

pages.forEach(page => {
  const filePath = path.join(pagesDir, page.file);
  let content = fs.readFileSync(filePath, 'utf8');

  // Add import if not exists
  if (!content.includes('import { Helmet }')) {
    content = content.replace(/(import .* from 'react';?)/, `$1\nimport { Helmet } from 'react-helmet-async';`);
  }

  // Determine robots content based on page
  const robots = (page.path === '/downloads' || page.path === '/cookie-policy') ? 'noindex, follow' : 'index, follow';

  // Build helmet block
  const helmetBlock = `      <Helmet>
        <title>${page.title}</title>
        <meta name="description" content="${page.desc}" />
        <link rel="canonical" href="https://www.sendbycloud.com${page.path}" />
        <meta name="robots" content="${robots}" />
      </Helmet>`;

  // Inject helmet block after the first <div className="min-h-screen...
  if (!content.includes('<Helmet>')) {
    content = content.replace(/(<div className="min-h-screen[^>]*>)/, `$1\n${helmetBlock}`);
    fs.writeFileSync(filePath, content, 'utf8');
    console.log(`Updated ${page.file}`);
  }
});
