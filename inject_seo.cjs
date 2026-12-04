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
  { file: 'SendLargeFiles.jsx', path: '/send-large-files', title: 'Send Large Files Online Free – Up to 30 GB | SendByCloud', desc: 'Send large files online for free. Share up to 7 GB without signing up or up to 30 GB with a registered free account. Create a secure link for easy sharing.' },
  { file: 'SecureFileSharing.jsx', path: '/secure-file-sharing', title: 'Secure File Sharing with Access Controls | SendByCloud', desc: 'Share files with password protection, link expiry, one-time downloads and automatic removal options. Keep delivery activity visible with SendByCloud.' },
  { file: 'SendLargeVideoFiles.jsx', path: '/send-large-video-files', title: 'Send Large Video Files Online | SendByCloud', desc: 'Send large video files online with secure links and browser previews. Recipients can preview supported videos before downloading the original file.' },
  { file: 'FilePreview.jsx', path: '/file-preview', title: 'Preview Files Online Before You Share | SendByCloud', desc: 'Preview supported videos, images, audio, PDFs and documents in your browser before sharing or downloading.' },
  { file: 'AudioFileSharing.jsx', path: '/audio-file-sharing', title: 'Audio File Sharing with Online Preview | SendByCloud', desc: 'Share audio files through a professional delivery link. Let recipients listen before downloading, add access controls and keep activity visible.' },
  { file: 'VideoEditors.jsx', path: '/file-sharing-for-video-editors', title: 'File Sharing for Video Editors | SendByCloud', desc: 'Deliver video projects to clients with browser preview, secure delivery controls, multiple-file links and visible recipient activity.' },
  { file: 'Photographers.jsx', path: '/file-sharing-for-photographers', title: 'File Sharing for Photographers | SendByCloud', desc: 'Deliver high-resolution photos and project files through clean share links with image preview, access controls and delivery tracking.' }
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
