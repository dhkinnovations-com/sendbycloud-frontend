import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const distDir = path.resolve(__dirname, 'dist');
const indexPath = path.join(distDir, 'index.html');

if (!fs.existsSync(indexPath)) {
  console.error("No dist/index.html found. Did you run build first?");
  process.exit(1);
}

const baseHtml = fs.readFileSync(indexPath, 'utf-8');

const routes = {
  '/': {
    title: 'SendByCloud - Secure File Transfer',
    description: 'Send and share large files securely with SendByCloud. Get 30 GB of usable account storage, browser previews and controlled file-delivery links.',
    h1: 'Send Large Files Securely with SendByCloud',
    content: 'Send and share large files securely with SendByCloud. Get 30 GB of usable account storage, browser previews and controlled file-delivery links. Upload a single file up to 30 GB, or send multiple files together in transfers of up to 10 GB.',
    canonical: 'https://www.sendbycloud.com/'
  },
  '/about': {
    title: 'About Us | SendByCloud',
    description: 'Learn more about SendByCloud and our secure file transfer platform.',
    h1: 'About SendByCloud',
    content: 'SendByCloud is a secure file transfer platform built for speed and simplicity.',
    canonical: 'https://www.sendbycloud.com/about'
  },
  '/contact': {
    title: 'Contact Us | SendByCloud',
    description: 'Get in touch with the SendByCloud team.',
    h1: 'Contact SendByCloud',
    content: 'Get in touch with our team for support or business inquiries.',
    canonical: 'https://www.sendbycloud.com/contact'
  },
  '/terms': {
    title: 'Terms of Service | SendByCloud',
    description: 'SendByCloud Terms of Service.',
    h1: 'Terms of Service',
    content: 'Please read our terms of service carefully before using SendByCloud.',
    canonical: 'https://www.sendbycloud.com/terms'
  },
  '/privacy': {
    title: 'Privacy Policy | SendByCloud',
    description: 'SendByCloud Privacy Policy.',
    h1: 'Privacy Policy',
    content: 'Learn how SendByCloud protects your privacy and data.',
    canonical: 'https://www.sendbycloud.com/privacy'
  },
  '/acceptable-use': {
    title: 'Acceptable Use Policy | SendByCloud',
    description: 'SendByCloud Acceptable Use Policy.',
    h1: 'Acceptable Use Policy',
    content: 'Guidelines and acceptable use policies for the SendByCloud platform.',
    canonical: 'https://www.sendbycloud.com/acceptable-use'
  },
  '/cookie-policy': {
    title: 'Cookie Policy | SendByCloud',
    description: 'SendByCloud Cookie Policy.',
    h1: 'Cookie Policy',
    content: 'Information about how SendByCloud uses cookies.',
    canonical: 'https://www.sendbycloud.com/cookie-policy',
    noindex: true
  }
};

async function prerender() {
  console.log("Starting static SEO injection...");

  for (const [route, meta] of Object.entries(routes)) {
    console.log(`Processing route: ${route}`);
    
    // Inject metadata into <head>
    let html = baseHtml.replace(
      '<title>SendByCloud</title>',
      `<title>${meta.title}</title>
    <meta name="description" content="${meta.description}" />
    <meta property="og:title" content="${meta.title}" />
    <meta property="og:description" content="${meta.description}" />
    <meta property="og:url" content="${meta.canonical}" />
    <meta name="twitter:title" content="${meta.title}" />
    <meta name="twitter:description" content="${meta.description}" />
    <link rel="canonical" href="${meta.canonical}" />
    ${meta.noindex ? '<meta name="robots" content="noindex, follow" />' : ''}`
    );
    
    // For homepage, we also inject the structured data
    if (route === '/') {
        html = html.replace('</head>', `
    <script type="application/ld+json">
    {
      "@context": "https://schema.org",
      "@graph": [
          {
              "@type": "WebSite",
              "@id": "https://www.sendbycloud.com/#website",
              "url": "https://www.sendbycloud.com/",
              "name": "SendByCloud",
              "description": "${meta.description}"
          },
          {
              "@type": "Organization",
              "@id": "https://www.sendbycloud.com/#organization",
              "name": "SendByCloud",
              "url": "https://www.sendbycloud.com/",
              "logo": "https://www.sendbycloud.com/sbc-logo-dark1.svg"
          }
      ]
    }
    </script>
  </head>`);
    }

    // Inject content into <div id="root">
    html = html.replace(
      '<div id="root"></div>',
      `<div id="root"><h1 class="sr-only" style="display:none;">${meta.h1}</h1><p class="sr-only" style="display:none;">${meta.content}</p></div>`
    );

    // Determine output path
    let routePath = route === '/' ? '/index.html' : `${route}/index.html`;
    const filePath = path.join(distDir, routePath);
    const dirPath = path.dirname(filePath);
    
    // Create directory if not exists
    if (!fs.existsSync(dirPath)) {
      fs.mkdirSync(dirPath, { recursive: true });
    }
    
    // Write the injected HTML
    fs.writeFileSync(filePath, html);
    console.log(`Saved ${filePath}`);
  }

  console.log('Static SEO injection completed successfully.');
}

prerender().catch(err => {
  console.error('Prerendering failed:', err);
  process.exit(1);
});
