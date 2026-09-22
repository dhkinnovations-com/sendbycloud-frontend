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
    canonical: 'https://www.sendbycloud.com/',
    isHome: true,
    html: `
      <main class="min-h-screen pt-32 px-6 text-center">
        <h1 class="text-4xl font-bold mb-4">Send Large Files Securely with SendByCloud</h1>
        <p class="text-lg text-gray-600 mb-8 max-w-2xl mx-auto">Send and share large files securely with SendByCloud. Get 30 GB of usable account storage, browser previews and controlled file-delivery links. Upload a single file up to 30 GB, or send multiple files together in transfers of up to 10 GB.</p>
        <div class="flex gap-4 justify-center">
          <a href="/register" class="bg-blue-600 text-white px-6 py-3 rounded-lg font-semibold">Get Started</a>
          <a href="/about" class="text-blue-600 hover:underline px-6 py-3">Learn More</a>
        </div>
      </main>
    `
  },
  '/about': {
    title: 'About Us | SendByCloud',
    description: 'Learn more about SendByCloud and our secure file transfer platform.',
    canonical: 'https://www.sendbycloud.com/about',
    html: `
      <main class="min-h-screen pt-32 px-6 text-center max-w-4xl mx-auto">
        <span class="block text-sm uppercase tracking-wider text-gray-500 mb-4">About SendByCloud</span>
        <h1 class="text-5xl font-bold mb-8">Deliver files. Deliver work.</h1>
        <p class="text-lg text-gray-600 mb-8 leading-relaxed">SendByCloud is a cloud delivery platform built for creators, freelancers, agencies, and teams — where every file is delivered with the same care that went into the work.</p>
        <div class="text-left mt-16">
          <h2 class="text-3xl font-bold mb-6">Our Mission</h2>
          <p class="text-gray-600 mb-8">Every piece of work has a story. Our mission is to make sure the delivery tells the right one. We handle the entire delivery experience — from how a file is shared to how it is received.</p>
          <a href="/contact" class="text-blue-600 hover:underline">Contact our team</a>
        </div>
      </main>
    `
  },
  '/send-large-files': {
    title: 'Send Large Files Free | Transfer Up to 30GB | SendByCloud',
    description: 'Send large files up to 30GB for free with SendByCloud. Securely share big files, videos, and folders that are too large for email attachments.',
    canonical: 'https://www.sendbycloud.com/send-large-files',
    html: `
      <main class="min-h-screen pt-32 px-6 text-center max-w-4xl mx-auto">
        <h1 class="text-5xl font-bold mb-8">Send Large Files Securely.</h1>
        <p class="text-lg text-gray-600 mb-8 leading-relaxed">Send and share large files securely with SendByCloud. Upload a single file up to 30 GB, or send multiple files together in transfers of up to 10 GB. Fast, professional, and built for your biggest projects.</p>
        <div class="flex gap-4 justify-center">
          <a href="/" class="bg-[#2e3d8e] text-white px-8 py-4 rounded-xl font-semibold">Send Large Files</a>
          <a href="/register" class="border border-slate-300 text-slate-700 px-8 py-4 rounded-xl font-semibold">Create a Free Account</a>
        </div>
      </main>
    `
  },
  '/contact': {
    title: 'Contact Us | SendByCloud',
    description: 'Get in touch with the SendByCloud team.',
    canonical: 'https://www.sendbycloud.com/contact',
    html: `
      <main class="min-h-screen pt-32 px-6 max-w-4xl mx-auto">
        <h1 class="text-4xl font-bold mb-6">Contact SendByCloud</h1>
        <p class="text-lg text-gray-600 mb-12">Get in touch with our team for support or business inquiries. We're here to help.</p>
        <div class="grid grid-cols-1 md:grid-cols-2 gap-12">
          <div>
            <h2 class="text-xl font-semibold mb-4">Support</h2>
            <p class="text-gray-600 mb-4">Need help with a transfer or your account?</p>
            <a href="mailto:support@sendbycloud.com" class="text-blue-600 hover:underline">support@sendbycloud.com</a>
          </div>
        </div>
      </main>
    `
  },
  '/terms': {
    title: 'Terms of Service | SendByCloud',
    description: 'SendByCloud Terms of Service.',
    canonical: 'https://www.sendbycloud.com/terms',
    html: `
      <main class="min-h-screen pt-32 px-6 max-w-4xl mx-auto text-left">
        <h1 class="text-4xl font-bold mb-8">Terms of Service</h1>
        <p class="text-gray-500 mb-8">Last updated: September 2026</p>
        <div class="prose max-w-none">
          <p class="mb-4">Welcome to SendByCloud. Please read our terms of service carefully before using the SendByCloud platform.</p>
          <h2 class="text-2xl font-semibold mt-8 mb-4">1. Acceptance of Terms</h2>
          <p class="mb-4">By accessing and using SendByCloud, you accept and agree to be bound by the terms and provision of this agreement.</p>
          <a href="/privacy" class="text-blue-600 hover:underline block mt-8">Read our Privacy Policy</a>
        </div>
      </main>
    `
  },
  '/privacy': {
    title: 'Privacy Policy | SendByCloud',
    description: 'SendByCloud Privacy Policy.',
    canonical: 'https://www.sendbycloud.com/privacy',
    html: `
      <main class="min-h-screen pt-32 px-6 max-w-4xl mx-auto text-left">
        <h1 class="text-4xl font-bold mb-8">Privacy Policy</h1>
        <p class="text-gray-500 mb-8">Last updated: September 2026</p>
        <div class="prose max-w-none">
          <p class="mb-4">At SendByCloud, we take your privacy seriously. This Privacy Policy explains how we collect, use, and protect your personal information.</p>
          <h2 class="text-2xl font-semibold mt-8 mb-4">Data Collection</h2>
          <p class="mb-4">We collect information necessary to provide our secure file transfer service.</p>
          <a href="/cookie-policy" class="text-blue-600 hover:underline block mt-8">Read our Cookie Policy</a>
        </div>
      </main>
    `
  },
  '/acceptable-use': {
    title: 'Acceptable Use Policy | SendByCloud',
    description: 'SendByCloud Acceptable Use Policy.',
    canonical: 'https://www.sendbycloud.com/acceptable-use',
    html: `
      <main class="min-h-screen pt-32 px-6 max-w-4xl mx-auto text-left">
        <h1 class="text-4xl font-bold mb-8">Acceptable Use Policy</h1>
        <div class="prose max-w-none">
          <p class="mb-4">This Acceptable Use Policy outlines the rules and guidelines for using the SendByCloud platform.</p>
          <h2 class="text-2xl font-semibold mt-8 mb-4">Prohibited Content</h2>
          <p class="mb-4">Users may not upload, share, or transmit illegal, malicious, or copyright-infringing material.</p>
        </div>
      </main>
    `
  },
  '/cookie-policy': {
    title: 'Cookie Policy | SendByCloud',
    description: 'SendByCloud Cookie Policy.',
    canonical: 'https://www.sendbycloud.com/cookie-policy',
    noindex: true,
    html: `
      <main class="min-h-screen pt-32 px-6 max-w-4xl mx-auto text-left">
        <h1 class="text-4xl font-bold mb-8">Cookie Policy</h1>
        <p class="text-gray-500 mb-8">This Cookie Policy was last reviewed on September 21, 2026.</p>
        <div class="prose max-w-none">
          <p class="mb-4">Information about how SendByCloud uses cookies to improve your experience.</p>
        </div>
      </main>
    `
  },
  // Authentication Routes
  '/login': {
    title: 'Sign In - SendByCloud',
    description: '',
    canonical: 'https://www.sendbycloud.com/login',
    noindex: true,
    isAuth: true,
    html: `
      <main class="min-h-screen flex items-center justify-center">
        <div class="text-center">
          <h1 class="text-3xl font-bold mb-4">Sign In to SendByCloud</h1>
          <a href="/register" class="text-blue-600 hover:underline block mt-4">Create an account</a>
          <a href="/forgot-password" class="text-blue-600 hover:underline block mt-2">Forgot password?</a>
        </div>
      </main>
    `
  },
  '/register': {
    title: 'Sign Up - SendByCloud',
    description: '',
    canonical: 'https://www.sendbycloud.com/register',
    noindex: true,
    isAuth: true,
    html: `
      <main class="min-h-screen flex items-center justify-center">
        <div class="text-center">
          <h1 class="text-3xl font-bold mb-4">Sign Up for SendByCloud</h1>
          <p class="text-gray-600 mb-8">Get 30 GB of usable account storage and fast transfers.</p>
          <a href="/login" class="text-blue-600 hover:underline block mt-4">Already have an account? Sign in</a>
        </div>
      </main>
    `
  },
  '/forgot-password': {
    title: 'Forgot Password - SendByCloud',
    description: '',
    canonical: 'https://www.sendbycloud.com/forgot-password',
    noindex: true,
    isAuth: true,
    html: `
      <main class="min-h-screen flex items-center justify-center">
        <div class="text-center">
          <h1 class="text-3xl font-bold mb-4">Reset Password</h1>
          <a href="/login" class="text-blue-600 hover:underline block mt-4">Back to Sign In</a>
        </div>
      </main>
    `
  },
  '/404': {
    title: 'Page Not Found - SendByCloud',
    description: '',
    canonical: 'https://www.sendbycloud.com/404',
    noindex: true,
    isAuth: true,
    html: `
      <main class="min-h-screen flex items-center justify-center">
        <div class="text-center">
          <h1 class="text-3xl font-bold mb-4">404 - Page Not Found</h1>
          <a href="/" class="text-blue-600 hover:underline block mt-4">Return Home</a>
        </div>
      </main>
    `
  }
};

async function prerender() {
  console.log("Starting static SEO injection...");

  for (const [route, meta] of Object.entries(routes)) {
    console.log(`Processing route: ${route}`);
    
    // Create base head block
    let headInject = `
    <title>${meta.title}</title>
    <link rel="canonical" href="${meta.canonical}" />
    ${meta.noindex ? '<meta name="robots" content="noindex, follow" />' : '<meta name="robots" content="index, follow" />'}`;

    // Add description and social tags if they exist (auth routes might not have them)
    if (meta.description) {
      headInject += `
    <meta name="description" content="${meta.description}" />
    <meta property="og:title" content="${meta.title}" />
    <meta property="og:description" content="${meta.description}" />
    <meta property="og:url" content="${meta.canonical}" />
    <meta name="twitter:title" content="${meta.title}" />
    <meta name="twitter:description" content="${meta.description}" />`;
    }

    // Add structured data for homepage only
    if (meta.isHome) {
      headInject += `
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
    </script>`;
    }

    // Replace the default title with our comprehensive head injection
    let html = baseHtml.replace('<title>SendByCloud</title>', headInject);
    
    // Strip out default generic tags from index.html if we are injecting auth routes 
    // to ensure NO homepage metadata remains. The regex removes the hardcoded tags in index.html
    if (meta.isAuth) {
      html = html.replace(/<meta name="description" content="[^"]*"\s*\/?>/g, '');
      html = html.replace(/<meta property="og:(title|description|url|image)[^>]*>/gi, '');
      html = html.replace(/<meta name="twitter:(title|description|image)[^>]*>/gi, '');
    }

    // Inject genuine semantic visible HTML content into <div id="root">
    html = html.replace(
      '<div id="root"></div>',
      `<div id="root">${meta.html}</div>`
    );

    // Determine output path
    let routePath;
    if (route === '/') routePath = '/index.html';
    else if (route === '/404') routePath = '/404.html';
    else routePath = `${route}/index.html`;
    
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
