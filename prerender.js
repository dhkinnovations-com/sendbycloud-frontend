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
    title: 'Send Large Files Online Securely | SendByCloud',
    description: 'Send large files and videos online with secure share links. Add password protection, expiry and download controls with SendByCloud.',
    canonical: 'https://www.sendbycloud.com/send-large-files',
    html: `\n      <div class="w-full min-h-screen relative font-sans transition-colors duration-300 dark:bg-zinc-950 bg-white"><nav class="global-navbar fixed top-0 left-0 right-0 z-50 h-12 px-4 md:h-auto md:px-8 md:py-2.5 transition-all duration-300 bg-white dark:bg-zinc-950 border-b border-gray-100 dark:border-zinc-900 md:bg-transparent md:border-none md:dark:bg-transparent md:dark:border-transparent"><div class="flex h-12 w-full items-center justify-between relative md:h-auto"><div class="relative z-[100] flex shrink-0 md:hidden"><button class="flex items-center justify-center w-9 h-9 transition-transform active:scale-90" aria-label="Toggle menu" aria-expanded="false"><svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-menu w-5 h-5 text-black/70 dark:text-white/70" aria-hidden="true"><path d="M4 5h16"></path><path d="M4 12h16"></path><path d="M4 19h16"></path></svg></button></div><a class="flex shrink-0 items-center justify-center hover:scale-[1.02] active:scale-95 z-10 absolute left-1/2 -translate-x-1/2 md:static md:translate-x-0 md:h-12 logo-shadow-dynamic" href="/" style="transition: transform 1.5s ease-in-out;"><img alt="Logo" class="h-[28px] w-auto object-contain transition-all dark:hidden" title="SendByCloud" src="data:image/svg+xml,%3csvg%20id='bright'%20xmlns='http://www.w3.org/2000/svg'%20xmlns:xlink='http://www.w3.org/1999/xlink'%20viewBox='0%200%20260%2068'%3e%3cdefs%3e%3cstyle%3e.cls-1{fill:url(%23linear-gradient);}.cls-2{fill:%23f16622;}.cls-3{fill:url(%23linear-gradient-2);}.cls-4{fill:%23fff;}.cls-5{fill:url(%23linear-gradient-3);}.cls-6{fill:url(%23linear-gradient-4);}.cls-7{fill:url(%23linear-gradient-5);}.cls-8{fill:url(%23linear-gradient-6);}%3c/style%3e%3clinearGradient%20id='linear-gradient'%20x1='7.22'%20y1='38.96'%20x2='101.42'%20y2='38.96'%20gradientUnits='userSpaceOnUse'%3e%3cstop%20offset='0'%20stop-color='%234858cc'/%3e%3cstop%20offset='0.23'%20stop-color='%233c4abf'/%3e%3cstop%20offset='0.66'%20stop-color='%231d269d'/%3e%3cstop%20offset='1'%20stop-color='%2300047e'/%3e%3c/linearGradient%3e%3clinearGradient%20id='linear-gradient-2'%20x1='85.44'%20y1='38.96'%20x2='162.11'%20y2='38.96'%20gradientUnits='userSpaceOnUse'%3e%3cstop%20offset='0'%20stop-color='%23ec4101'/%3e%3cstop%20offset='1'%20stop-color='%23f5b304'/%3e%3c/linearGradient%3e%3clinearGradient%20id='linear-gradient-3'%20x1='167.53'%20y1='20.19'%20x2='198.86'%20y2='20.19'%20xlink:href='%23linear-gradient'/%3e%3clinearGradient%20id='linear-gradient-4'%20x1='185.06'%20y1='20.24'%20x2='226.89'%20y2='20.24'%20xlink:href='%23linear-gradient'/%3e%3clinearGradient%20id='linear-gradient-5'%20x1='162.46'%20y1='48.22'%20x2='226.89'%20y2='48.22'%20xlink:href='%23linear-gradient'/%3e%3clinearGradient%20id='linear-gradient-6'%20x1='209.23'%20y1='28.38'%20x2='239.61'%20y2='28.38'%20xlink:href='%23linear-gradient'/%3e%3c/defs%3e%3cpath%20class='cls-1'%20d='M37.85,28.12a9.1,9.1,0,0,1,4.68-.92H88.27l13.15-12.74H46.13a43.46,43.46,0,0,0-11.5,1.32,22.12,22.12,0,0,0-7.77,3.69A14.33,14.33,0,0,0,22.45,25,17.41,17.41,0,0,0,21.08,32a10.38,10.38,0,0,0,4.06,8.57q4,3.22,12.79,3.22h28q4.83,0,4.83,2.94a3.57,3.57,0,0,1-1.45,3.14,8.23,8.23,0,0,1-4.68,1H23.85L7.22,63.46H61A42.81,42.81,0,0,0,72.6,62.1a21.58,21.58,0,0,0,7.81-3.8,14.53,14.53,0,0,0,4.41-5.83,19.12,19.12,0,0,0,1.38-7.32,9.3,9.3,0,0,0-4.33-8.31Q77.54,34,69.19,34H41.3c-3.27,0-4.9-.92-4.9-2.78A3.38,3.38,0,0,1,37.85,28.12Z'/%3e%3cpath%20class='cls-2'%20d='M198.9,30.07s20.36-7,34.1-17.41l-6.06-2.8,26-5.45-13.13,19.3-1.22-7.28S216.35,29.66,198.9,30.07Z'/%3e%3cpath%20class='cls-3'%20d='M159.17,34.23a12.49,12.49,0,0,0,2.13-3.58,12.7,12.7,0,0,0,.81-4.69,9.43,9.43,0,0,0-4.76-8.61q-4.75-2.9-13.19-2.89H105.5L92.19,27.2h50.19a6.65,6.65,0,0,1,2.75.55,2,2,0,0,1,1.2,2,3.16,3.16,0,0,1-1.55,3,7.34,7.34,0,0,1-3.56.84H98.09v0H92.4c.47,12.89-7,29.86-7,29.86h49.9A42.15,42.15,0,0,0,147.41,62a20.18,20.18,0,0,0,7.31-3.73,11.91,11.91,0,0,0,3.64-5.21,18.55,18.55,0,0,0,1-5.89,8.75,8.75,0,0,0-6.43-8.94,14.11,14.11,0,0,0,3.33-1.5A12.28,12.28,0,0,0,159.17,34.23Zm-17.1,15.61a7.37,7.37,0,0,1-4.33,1H108.26l1.23-6.74H139q4.49,0,4.48,2.79A3.42,3.42,0,0,1,142.07,49.84Z'/%3e%3cpolygon%20class='cls-4'%20points='197.89%2026.78%20203.32%2026.78%20203.18%2026.86%20197.89%2026.78'/%3e%3cpath%20class='cls-5'%20d='M198.86,13.62h-.7a44.12,44.12,0,0,0-13.74,1.89,35.62,35.62,0,0,0-11.29,5.66,28.94,28.94,0,0,0-5.6,5.62h17.53C188.19,22.18,193.26,15.88,198.86,13.62Z'/%3e%3cpath%20class='cls-6'%20d='M195.62,26.75l2.27,0,5.29.08.14-.08L226.89,14l-28-.42c-5.6,2.26-10.67,8.56-13.8,13.16h9Q194.84,26.74,195.62,26.75Z'/%3e%3cpath%20class='cls-7'%20d='M185.72,50.3a12.74,12.74,0,0,1-4-2.17,9.39,9.39,0,0,1-3.49-7.62A11.5,11.5,0,0,1,179.67,35,14.41,14.41,0,0,1,181.84,32H164.45a23.74,23.74,0,0,0-2,9.39,20.64,20.64,0,0,0,1.75,8.88,21,21,0,0,0,5.24,7.16,25.13,25.13,0,0,0,8.25,4.81,33.06,33.06,0,0,0,10.77,1.87l20.12.28a12.35,12.35,0,0,0,9-3.71l8.81-9-35.5-.52A17,17,0,0,1,185.72,50.3Z'/%3e%3cpolygon%20class='cls-8'%20points='228.98%2024.74%20223.44%2026.78%20209.23%2032.02%20232.29%2032.02%20237.56%2026.78%20239.61%2024.74%20228.98%2024.74'/%3e%3c/svg%3e"><img alt="Logo" class="h-[28px] w-auto object-contain transition-all hidden dark:block" title="SendByCloud" src="data:image/svg+xml,%3csvg%20xmlns='http://www.w3.org/2000/svg'%20viewBox='0%200%20260%2068'%3e%3cdefs%3e%3cstyle%3e.cls-1{fill:%23fff;}.cls-2{fill:%23f16622;}%3c/style%3e%3c/defs%3e%3cg%20id='Layer_2'%20data-name='Layer%202'%3e%3cpath%20class='cls-1'%20d='M37.85,28.12a9.1,9.1,0,0,1,4.68-.92H88.27l13.15-12.74H46.13a43.46,43.46,0,0,0-11.5,1.32,22.12,22.12,0,0,0-7.77,3.69A14.33,14.33,0,0,0,22.45,25,17.41,17.41,0,0,0,21.08,32a10.38,10.38,0,0,0,4.06,8.57q4,3.22,12.79,3.22h28q4.83,0,4.83,2.94a3.57,3.57,0,0,1-1.45,3.14,8.23,8.23,0,0,1-4.68,1H23.85L7.22,63.46H61A42.81,42.81,0,0,0,72.6,62.1a21.58,21.58,0,0,0,7.81-3.8,14.53,14.53,0,0,0,4.41-5.83,19.12,19.12,0,0,0,1.38-7.32,9.3,9.3,0,0,0-4.33-8.31Q77.54,34,69.19,34H41.3c-3.27,0-4.9-.92-4.9-2.78A3.38,3.38,0,0,1,37.85,28.12Z'/%3e%3cpath%20class='cls-2'%20d='M198.9,30.07s20.36-7,34.1-17.41l-6.06-2.8,26-5.45-13.13,19.3-1.22-7.28S216.35,29.66,198.9,30.07Z'/%3e%3cpath%20class='cls-1'%20d='M159.17,34.23a12.49,12.49,0,0,0,2.13-3.58,12.7,12.7,0,0,0,.81-4.69,9.43,9.43,0,0,0-4.76-8.61q-4.75-2.9-13.19-2.89H105.5L92.19,27.2h50.19a6.65,6.65,0,0,1,2.75.55,2,2,0,0,1,1.2,2,3.16,3.16,0,0,1-1.55,3,7.34,7.34,0,0,1-3.56.84H98.09v0H92.4c.47,12.89-7,29.86-7,29.86h49.9A42.15,42.15,0,0,0,147.41,62a20.18,20.18,0,0,0,7.31-3.73,11.91,11.91,0,0,0,3.64-5.21,18.55,18.55,0,0,0,1-5.89,8.75,8.75,0,0,0-6.43-8.94,14.11,14.11,0,0,0,3.33-1.5A12.28,12.28,0,0,0,159.17,34.23Zm-17.1,15.61a7.37,7.37,0,0,1-4.33,1H108.26l1.23-6.74H139q4.49,0,4.48,2.79A3.42,3.42,0,0,1,142.07,49.84Z'/%3e%3cpolygon%20class='cls-1'%20points='197.89%2026.78%20203.32%2026.78%20203.18%2026.86%20197.89%2026.78'/%3e%3cpath%20class='cls-1'%20d='M198.86,13.62h-.7a44.12,44.12,0,0,0-13.74,1.89,35.62,35.62,0,0,0-11.29,5.66,28.94,28.94,0,0,0-5.6,5.62h17.53C188.19,22.18,193.26,15.88,198.86,13.62Z'/%3e%3cpath%20class='cls-1'%20d='M195.62,26.75l2.27,0,5.29.08.14-.08L226.89,14l-28-.42c-5.6,2.26-10.67,8.56-13.8,13.16h9Q194.84,26.74,195.62,26.75Z'/%3e%3cpath%20class='cls-1'%20d='M185.72,50.3a12.74,12.74,0,0,1-4-2.17,9.39,9.39,0,0,1-3.49-7.62A11.5,11.5,0,0,1,179.67,35,14.41,14.41,0,0,1,181.84,32H164.45a23.74,23.74,0,0,0-2,9.39,20.64,20.64,0,0,0,1.75,8.88,21,21,0,0,0,5.24,7.16,25.13,25.13,0,0,0,8.25,4.81,33.06,33.06,0,0,0,10.77,1.87l20.12.28a12.35,12.35,0,0,0,9-3.71l8.81-9-35.5-.52A17,17,0,0,1,185.72,50.3Z'/%3e%3cpolygon%20class='cls-1'%20points='228.98%2024.74%20223.44%2026.78%20209.23%2032.02%20232.29%2032.02%20237.56%2026.78%20239.61%2024.74%20228.98%2024.74'/%3e%3c/g%3e%3c/svg%3e"></a><div class="flex items-center gap-2 lg:gap-4"><div class="hidden md:flex items-center h-12 bg-white dark:bg-zinc-900 rounded-full shadow-[0_8px_32px_rgba(0,0,0,0.08)] px-1.5 md:px-2 border border-gray-100 dark:border-zinc-800"><a class="flex items-center h-9 px-3 lg:px-5.5 rounded-full text-[12px] lg:text-[14px] font-bold whitespace-nowrap transition-all duration-200 text-[#334155] dark:text-gray-300 hover:text-[#2e3d8e] dark:hover:text-white hover:bg-gray-50/50 dark:hover:bg-white/5" href="/terms">Terms of service</a><a class="flex items-center h-9 px-3 lg:px-5.5 rounded-full text-[12px] lg:text-[14px] font-bold whitespace-nowrap transition-all duration-200 text-[#334155] dark:text-gray-300 hover:text-[#2e3d8e] dark:hover:text-white hover:bg-gray-50/50 dark:hover:bg-white/5" href="/about">About Us</a><a class="flex items-center h-9 px-3 lg:px-5.5 rounded-full text-[12px] lg:text-[14px] font-bold whitespace-nowrap transition-all duration-200 text-[#334155] dark:text-gray-300 hover:text-[#2e3d8e] dark:hover:text-white hover:bg-gray-50/50 dark:hover:bg-white/5" href="/contact">Contact Us</a></div><a class="flex md:hidden h-12 items-center text-[15px] font-bold leading-none text-zinc-900 dark:text-zinc-100 hover:opacity-70 transition-opacity" href="/login">Sign in</a><div class="hidden md:flex items-center h-12 bg-white dark:bg-zinc-900 rounded-full shadow-[0_8px_32px_rgba(0,0,0,0.08)] px-1.5 border border-gray-100 dark:border-zinc-800 gap-1"><a class="flex items-center h-9 px-3 lg:px-5.5 rounded-full text-[12px] lg:text-[14px] font-bold whitespace-nowrap transition-all duration-200 text-[#1e2a6a] dark:text-gray-300 hover:text-[#2e3d8e] dark:hover:text-white hover:bg-gray-50/50 dark:hover:bg-white/5" href="/login">Sign in</a><a class="flex items-center h-9 px-3 lg:px-5.5 rounded-full text-[12px] lg:text-[14px] font-bold whitespace-nowrap transition-all duration-200 text-white bg-[#2e3d8e] shadow-md" href="/register">Sign up</a></div></div></div></nav><div class="min-h-screen bg-slate-50 dark:bg-zinc-950 text-slate-900 dark:text-white font-sans selection:bg-[#2e3d8e]/30 overflow-x-hidden pt-24"><div class="fixed top-[-20%] left-1/2 w-[900px] h-[900px] -translate-x-1/2 bg-[radial-gradient(circle,rgba(46,61,142,0.05)_0%,transparent_70%)] dark:bg-[radial-gradient(circle,rgba(255,255,255,0.03)_0%,transparent_70%)] pointer-events-none z-0 mix-blend-multiply dark:mix-blend-screen animate-pulse duration-[8000ms]"></div><main class="relative z-10"><section class="pt-24 pb-20 md:pt-32 md:pb-28 px-5"><div class="max-w-[1000px] mx-auto text-center" style="opacity: 0;"><h1 class="text-[clamp(42px,7vw,72px)] font-bold tracking-tight leading-[1.05] text-slate-900 dark:text-white mb-6" style="opacity: 0; transform: translateY(11.3192px);">Send Large Files Online <em class="italic text-[#2e3d8e] font-semibold pr-2">with Confidence</em></h1><p class="text-base md:text-[19px] text-slate-600 dark:text-[#8b92b3] max-w-[620px] mx-auto leading-[1.65] mb-10" style="opacity: 0; transform: translateY(17.3216px);">Send and share large files securely with SendByCloud. Upload a single file up to 30 GB, or send multiple files together in transfers of up to 10 GB. Fast, professional, and built for your biggest projects.</p><div class="flex flex-col sm:flex-row items-center justify-center gap-4" style="opacity: 0; transform: translateY(20px);"><a class="group relative overflow-hidden inline-flex items-center gap-2 px-8 py-4 bg-[#2e3d8e] hover:bg-[#1f295e] dark:bg-blue-600 dark:hover:bg-blue-700 text-white text-[16px] font-semibold rounded-xl transition-all hover:-translate-y-0.5" href="/" style="height: 0px; opacity: 0;"><span class="relative z-10 flex items-center gap-2">Send Large Files</span></a></div></div></section><section class="py-20 md:py-28 px-5 bg-white dark:bg-zinc-900/50"><div class="max-w-[1000px] mx-auto text-center" style="opacity: 0;"><div class="mb-12" style="opacity: 0; transform: translateY(20px);"><h2 class="text-[clamp(26px,3.5vw,40px)] font-bold tracking-tight leading-[1.1] mb-4">Files too large for email?</h2><p class="text-[17px] text-slate-600 dark:text-[#8b92b3] max-w-[700px] mx-auto">Email attachments are usually limited to 25MB. When your video, presentation, or folder exceeds that limit, SendByCloud delivers it securely and professionally. Move beyond bounce-backs and file size errors.</p></div></div></section><section class="py-20 md:py-28 px-5"><div class="max-w-[1000px] mx-auto" style="opacity: 0;"><div class="text-center mb-16" style="opacity: 0; transform: translateY(20px);"><span class="block text-xs font-semibold tracking-[0.12em] uppercase text-slate-500 dark:text-white/60 mb-4">How It Works</span><h2 class="text-[clamp(26px,3.5vw,40px)] font-bold tracking-tight leading-[1.1]">Four simple steps to <em class="italic text-[#2e3d8e] font-semibold pr-1">send big files.</em></h2></div><div class="grid grid-cols-1 md:grid-cols-4 gap-8"><div class="bg-white dark:bg-zinc-900 p-6 rounded-[20px] border border-slate-200 dark:border-white/10 text-center" style="opacity: 0; transform: translateY(20px);"><div class="w-12 h-12 rounded-full bg-[#2e3d8e]/10 text-[#2e3d8e] dark:bg-blue-400/10 dark:text-blue-400 flex items-center justify-center mx-auto mb-4"><svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-cloud-upload" aria-hidden="true"><path d="M12 13v8"></path><path d="M4 14.899A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 2.5 8.242"></path><path d="m8 17 4-4 4 4"></path></svg></div><h3 class="text-xl font-bold mb-2">1. Upload</h3><p class="text-sm text-slate-600 dark:text-[#8b92b3]">Select your large files or folders.</p></div><div class="bg-white dark:bg-zinc-900 p-6 rounded-[20px] border border-slate-200 dark:border-white/10 text-center" style="opacity: 0; transform: translateY(20px);"><div class="w-12 h-12 rounded-full bg-[#2e3d8e]/10 text-[#2e3d8e] dark:bg-blue-400/10 dark:text-blue-400 flex items-center justify-center mx-auto mb-4"><svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-link" aria-hidden="true"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"></path><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"></path></svg></div><h3 class="text-xl font-bold mb-2">2. Choose Method</h3><p class="text-sm text-slate-600 dark:text-[#8b92b3]">Enter an email or generate a sharing link.</p></div><div class="bg-white dark:bg-zinc-900 p-6 rounded-[20px] border border-slate-200 dark:border-white/10 text-center" style="opacity: 0; transform: translateY(20px);"><div class="w-12 h-12 rounded-full bg-[#2e3d8e]/10 text-[#2e3d8e] dark:bg-blue-400/10 dark:text-blue-400 flex items-center justify-center mx-auto mb-4"><svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-send" aria-hidden="true"><path d="M14.536 21.686a.5.5 0 0 0 .937-.024l6.5-19a.496.496 0 0 0-.635-.635l-19 6.5a.5.5 0 0 0-.024.937l7.93 3.18a2 2 0 0 1 1.112 1.11z"></path><path d="m21.854 2.147-10.94 10.939"></path></svg></div><h3 class="text-xl font-bold mb-2">3. Transfer</h3><p class="text-sm text-slate-600 dark:text-[#8b92b3]">Click Transfer to securely upload your files.</p></div><div class="bg-white dark:bg-zinc-900 p-6 rounded-[20px] border border-slate-200 dark:border-white/10 text-center" style="opacity: 0; transform: translateY(20px);"><div class="w-12 h-12 rounded-full bg-[#2e3d8e]/10 text-[#2e3d8e] dark:bg-blue-400/10 dark:text-blue-400 flex items-center justify-center mx-auto mb-4"><svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-circle-check-big" aria-hidden="true"><path d="M21.801 10A10 10 0 1 1 17 3.335"></path><path d="m9 11 3 3L22 4"></path></svg></div><h3 class="text-xl font-bold mb-2">4. Deliver</h3><p class="text-sm text-slate-600 dark:text-[#8b92b3]">Your recipient gets a professional download page.</p></div></div><div class="mt-12 text-center" style="opacity: 0; transform: translateY(20px);"><a class="inline-flex items-center gap-2 px-8 py-4 bg-[#2e3d8e] hover:bg-[#1f295e] dark:bg-blue-600 dark:hover:bg-blue-700 text-white text-[16px] font-semibold rounded-xl transition-all" href="/">Upload and Share Your Files</a></div></div></section><section class="py-20 md:py-28 px-5 bg-white dark:bg-zinc-900/50"><div class="max-w-[1000px] mx-auto" style="opacity: 0;"><div class="text-center mb-16" style="opacity: 0; transform: translateY(20px);"><h2 class="text-[clamp(26px,3.5vw,40px)] font-bold tracking-tight leading-[1.1]">Powerful features for <em class="italic text-[#2e3d8e] font-semibold pr-1">large transfers.</em></h2></div><div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"><div class="p-6 border border-slate-200 dark:border-white/10 rounded-2xl" style="opacity: 0; transform: translateY(20px);"><h3 class="text-lg font-bold mb-2">Up to 30GB per file</h3><p class="text-sm text-slate-600 dark:text-[#8b92b3]">Send massive individual files without splitting them up.</p></div><div class="p-6 border border-slate-200 dark:border-white/10 rounded-2xl" style="opacity: 0; transform: translateY(20px);"><h3 class="text-lg font-bold mb-2">10GB multi-file transfers</h3><p class="text-sm text-slate-600 dark:text-[#8b92b3]">Send entire project directories in one go.</p></div><div class="p-6 border border-slate-200 dark:border-white/10 rounded-2xl" style="opacity: 0; transform: translateY(20px);"><h3 class="text-lg font-bold mb-2">Preview before sharing</h3><p class="text-sm text-slate-600 dark:text-[#8b92b3]">Preview supported files after upload and confirm the delivery before sharing the link.</p></div><div class="p-6 border border-slate-200 dark:border-white/10 rounded-2xl" style="opacity: 0; transform: translateY(20px);"><h3 class="text-lg font-bold mb-2">Password protection</h3><p class="text-sm text-slate-600 dark:text-[#8b92b3]">Keep your sensitive deliveries secure with custom passwords.</p></div><div class="p-6 border border-slate-200 dark:border-white/10 rounded-2xl" style="opacity: 0; transform: translateY(20px);"><h3 class="text-lg font-bold mb-2">Custom expiry</h3><p class="text-sm text-slate-600 dark:text-[#8b92b3]">Set links to expire when you want them to.</p></div><div class="p-6 border border-slate-200 dark:border-white/10 rounded-2xl" style="opacity: 0; transform: translateY(20px);"><h3 class="text-lg font-bold mb-2">Disable downloads</h3><p class="text-sm text-slate-600 dark:text-[#8b92b3]">Share supported files for online preview only.</p></div></div></div></section><section class="py-20 md:py-28 px-5"><div class="max-w-[1000px] mx-auto" style="opacity: 0;"><div class="grid grid-cols-1 md:grid-cols-2 gap-16 items-center mb-24"><div style="opacity: 0; transform: translateY(20px);"><h3 class="text-3xl font-bold mb-4">Built for Professional Deliveries</h3><p class="text-[16px] text-slate-600 dark:text-[#8b92b3] leading-[1.8] mb-6">Whether you're delivering final client assets, sending RAW photography, or sharing high-resolution design files, SendByCloud ensures your work arrives safely and looks great doing it.</p><a class="text-[#2e3d8e] dark:text-blue-400 font-semibold hover:underline" href="/register">Create a Free Account</a></div><div class="rounded-2xl h-[300px] flex items-center justify-center overflow-hidden relative" style="opacity: 0; transform: translateY(20px); height: 0px;"><img alt="Secure delivery of large creative project files through SendByCloud" loading="lazy" width="936" height="600" class="w-full h-full object-cover block dark:hidden" src="/assets/send-large-files-professional-deliveries-BVcvb2aH.webp"><img alt="Secure delivery of large creative project files through SendByCloud" loading="lazy" width="936" height="600" class="w-full h-full object-cover hidden dark:block" src="/assets/send-large-files-professional-deliveries-dark-BRsn6qOe.webp"></div></div><div class="grid grid-cols-1 md:grid-cols-2 gap-16 items-center mb-24"><div class="order-2 md:order-1 rounded-2xl h-[300px] flex items-center justify-center overflow-hidden relative" style="opacity: 0; transform: translateY(20px); height: 0px;"><img alt="Large video file delivered securely for online preview" loading="lazy" width="936" height="600" class="w-full h-full object-cover block dark:hidden" src="/assets/send-large-files-video-preview-C_7zee16.webp"><img alt="Large video file delivered securely for online preview" loading="lazy" width="936" height="600" class="w-full h-full object-cover hidden dark:block" src="/assets/send-large-files-video-preview-dark-D4Oqfz_s.webp"></div><div class="order-1 md:order-2" style="opacity: 0; transform: translateY(20px);"><h3 class="text-3xl font-bold mb-4">Large Video Delivery</h3><p class="text-[16px] text-slate-600 dark:text-[#8b92b3] leading-[1.8]">Video files are notoriously large. SendByCloud handles massive video files with ease. Supported video formats can even be previewed directly in the browser by your recipient, saving them from downloading huge files just to review them.</p></div></div><div class="grid grid-cols-1 md:grid-cols-2 gap-16 items-center"><div style="opacity: 0; transform: translateY(20px);"><h3 class="text-3xl font-bold mb-4">A Better Recipient Experience</h3><p class="text-[16px] text-slate-600 dark:text-[#8b92b3] leading-[1.8]">Your clients don't need an account to download the files you send. They get a clean, ad-free download page that focuses entirely on your work. It's fast, professional, and frictionless.</p></div><div class="rounded-2xl h-[300px] flex items-center justify-center overflow-hidden relative" style="opacity: 0; transform: translateY(20px); height: 0px;"><img alt="Secure recipient page with file previews and download controls" loading="lazy" width="936" height="600" class="w-full h-full object-cover block dark:hidden" src="/assets/send-large-files-recipient-experience-CDGoibpX.webp"><img alt="Secure recipient page with file previews and download controls" loading="lazy" width="936" height="600" class="w-full h-full object-cover hidden dark:block" src="/assets/send-large-files-recipient-experience-dark-Cb5JJmik.webp"></div></div></div></section><section class="py-20 md:py-28 px-5 bg-slate-100/50 dark:bg-zinc-900/30"><div class="max-w-[800px] mx-auto" style="opacity: 0;"><div class="text-center mb-16" style="opacity: 0; transform: translateY(20px);"><h2 class="text-[clamp(26px,3.5vw,40px)] font-bold tracking-tight leading-[1.1]">Frequently asked questions</h2></div><div class="border-t border-slate-200 dark:border-white/10" style="opacity: 0; transform: translateY(20px);"><div class="border-b border-slate-200 dark:border-white/10"><button class="w-full py-6 flex items-center justify-between text-left focus:outline-none" aria-expanded="false"><span class="text-lg font-semibold text-slate-900 dark:text-white pr-4">How can I send a file that is too large for email?</span><svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-chevron-down w-5 h-5 text-slate-500 dark:text-[#8b92b3] transition-transform duration-300 flex-shrink-0" aria-hidden="true"><path d="m6 9 6 6 6-6"></path></svg></button><div class="overflow-hidden" style="height: 0px; opacity: 0;"><div class="pb-6 text-slate-600 dark:text-[#8b92b3] leading-relaxed">Upload the file to SendByCloud, create a sharing link and send that link to your recipient. This avoids trying to attach the large file directly to an email.</div></div></div><div class="border-b border-slate-200 dark:border-white/10"><button class="w-full py-6 flex items-center justify-between text-left focus:outline-none" aria-expanded="false"><span class="text-lg font-semibold text-slate-900 dark:text-white pr-4">What size files can I send with SendByCloud?</span><svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-chevron-down w-5 h-5 text-slate-500 dark:text-[#8b92b3] transition-transform duration-300 flex-shrink-0" aria-hidden="true"><path d="m6 9 6 6 6-6"></path></svg></button><div class="overflow-hidden" style="height: 0px; opacity: 0;"><div class="pb-6 text-slate-600 dark:text-[#8b92b3] leading-relaxed">Guest use is currently available up to 7GB on a temporary basis. Registered free accounts currently receive 30GB of storage during the beta or introductory period. SendByCloud supports a single file up to 30GB and multiple-file transfers up to 10GB, subject to the applicable account limits.</div></div></div><div class="border-b border-slate-200 dark:border-white/10"><button class="w-full py-6 flex items-center justify-between text-left focus:outline-none" aria-expanded="false"><span class="text-lg font-semibold text-slate-900 dark:text-white pr-4">Can I preview my files before sharing them?</span><svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-chevron-down w-5 h-5 text-slate-500 dark:text-[#8b92b3] transition-transform duration-300 flex-shrink-0" aria-hidden="true"><path d="m6 9 6 6 6-6"></path></svg></button><div class="overflow-hidden" style="height: 0px; opacity: 0;"><div class="pb-6 text-slate-600 dark:text-[#8b92b3] leading-relaxed">Yes. Senders can preview supported content after upload and check the delivery before sharing the link. Recipients can also preview supported files before downloading.</div></div></div><div class="border-b border-slate-200 dark:border-white/10"><button class="w-full py-6 flex items-center justify-between text-left focus:outline-none" aria-expanded="false"><span class="text-lg font-semibold text-slate-900 dark:text-white pr-4">Can I send large video files?</span><svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-chevron-down w-5 h-5 text-slate-500 dark:text-[#8b92b3] transition-transform duration-300 flex-shrink-0" aria-hidden="true"><path d="m6 9 6 6 6-6"></path></svg></button><div class="overflow-hidden" style="height: 0px; opacity: 0;"><div class="pb-6 text-slate-600 dark:text-[#8b92b3] leading-relaxed">Yes. You can upload and share large video files through a transfer link. Supported videos can also be processed for online preview.</div></div></div><div class="border-b border-slate-200 dark:border-white/10"><button class="w-full py-6 flex items-center justify-between text-left focus:outline-none" aria-expanded="false"><span class="text-lg font-semibold text-slate-900 dark:text-white pr-4">Can I protect a large-file transfer with a password?</span><svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-chevron-down w-5 h-5 text-slate-500 dark:text-[#8b92b3] transition-transform duration-300 flex-shrink-0" aria-hidden="true"><path d="m6 9 6 6 6-6"></path></svg></button><div class="overflow-hidden" style="height: 0px; opacity: 0;"><div class="pb-6 text-slate-600 dark:text-[#8b92b3] leading-relaxed">Yes. Password protection can be added to a transfer so recipients must enter the correct password before accessing the shared files.</div></div></div><div class="border-b border-slate-200 dark:border-white/10"><button class="w-full py-6 flex items-center justify-between text-left focus:outline-none" aria-expanded="false"><span class="text-lg font-semibold text-slate-900 dark:text-white pr-4">Can a file-sharing link expire automatically?</span><svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-chevron-down w-5 h-5 text-slate-500 dark:text-[#8b92b3] transition-transform duration-300 flex-shrink-0" aria-hidden="true"><path d="m6 9 6 6 6-6"></path></svg></button><div class="overflow-hidden" style="height: 0px; opacity: 0;"><div class="pb-6 text-slate-600 dark:text-[#8b92b3] leading-relaxed">Yes. You can apply an expiry to a transfer so the link remains active only for the selected period.</div></div></div><div class="border-b border-slate-200 dark:border-white/10"><button class="w-full py-6 flex items-center justify-between text-left focus:outline-none" aria-expanded="false"><span class="text-lg font-semibold text-slate-900 dark:text-white pr-4">Can I allow only one download?</span><svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-chevron-down w-5 h-5 text-slate-500 dark:text-[#8b92b3] transition-transform duration-300 flex-shrink-0" aria-hidden="true"><path d="m6 9 6 6 6-6"></path></svg></button><div class="overflow-hidden" style="height: 0px; opacity: 0;"><div class="pb-6 text-slate-600 dark:text-[#8b92b3] leading-relaxed">Yes. The one-time download option can make the transfer unavailable after the permitted download has been used.</div></div></div><div class="border-b border-slate-200 dark:border-white/10"><button class="w-full py-6 flex items-center justify-between text-left focus:outline-none" aria-expanded="false"><span class="text-lg font-semibold text-slate-900 dark:text-white pr-4">Can I prevent recipients from downloading a shared file?</span><svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-chevron-down w-5 h-5 text-slate-500 dark:text-[#8b92b3] transition-transform duration-300 flex-shrink-0" aria-hidden="true"><path d="m6 9 6 6 6-6"></path></svg></button><div class="overflow-hidden" style="height: 0px; opacity: 0;"><div class="pb-6 text-slate-600 dark:text-[#8b92b3] leading-relaxed">Yes. For supported preview formats, you can disable the download option and share the file for online preview. This removes the normal download button, although it cannot prevent screen capture or every possible method of copying content.</div></div></div><div class="border-b border-slate-200 dark:border-white/10"><button class="w-full py-6 flex items-center justify-between text-left focus:outline-none" aria-expanded="false"><span class="text-lg font-semibold text-slate-900 dark:text-white pr-4">Does the recipient need a SendByCloud account?</span><svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-chevron-down w-5 h-5 text-slate-500 dark:text-[#8b92b3] transition-transform duration-300 flex-shrink-0" aria-hidden="true"><path d="m6 9 6 6 6-6"></path></svg></button><div class="overflow-hidden" style="height: 0px; opacity: 0;"><div class="pb-6 text-slate-600 dark:text-[#8b92b3] leading-relaxed">Recipients can access a shared transfer link without creating an account, subject to any password or access controls applied by the sender.</div></div></div><div class="border-b border-slate-200 dark:border-white/10"><button class="w-full py-6 flex items-center justify-between text-left focus:outline-none" aria-expanded="false"><span class="text-lg font-semibold text-slate-900 dark:text-white pr-4">Can I see whether a transfer was accessed?</span><svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-chevron-down w-5 h-5 text-slate-500 dark:text-[#8b92b3] transition-transform duration-300 flex-shrink-0" aria-hidden="true"><path d="m6 9 6 6 6-6"></path></svg></button><div class="overflow-hidden" style="height: 0px; opacity: 0;"><div class="pb-6 text-slate-600 dark:text-[#8b92b3] leading-relaxed">Registered users can use transfer analytics to review activity associated with their shared deliveries.</div></div></div></div></div></section><section class="py-24 md:py-32 px-5 text-center"><div class="max-w-[800px] mx-auto" style="opacity: 0;"><h2 class="text-[clamp(32px,5vw,48px)] font-bold tracking-tight leading-[1.05] mb-6" style="opacity: 0; transform: translateY(20px);">Start sending large files</h2><p class="text-[17px] text-slate-600 dark:text-[#8b92b3] leading-[1.8] mb-10 max-w-[600px] mx-auto" style="opacity: 0; transform: translateY(20px);">Move beyond email attachment limits and deliver your files through a secure, professional sharing link. Guest users can send files without registration, with temporary guest use currently available up to 7GB. Registered free users currently receive 30GB of storage during the beta or introductory period.</p><div class="flex flex-col sm:flex-row items-center justify-center gap-4" style="opacity: 0; transform: translateY(20px);"><a class="group relative overflow-hidden inline-flex items-center gap-2 px-8 py-4 bg-[#2e3d8e] hover:bg-[#1f295e] dark:bg-blue-600 dark:hover:bg-blue-700 text-white text-[16px] font-semibold rounded-xl transition-all" href="/" style="height: 0px; opacity: 0;"><span class="relative z-10">Send Your Files</span></a><a class="inline-flex items-center px-8 py-4 border border-slate-300 dark:border-white/10 hover:border-blue-600 dark:hover:border-[#4f6ef7] text-slate-700 dark:text-[#8b92b3] hover:text-[#2e3d8e] dark:hover:text-white text-[16px] font-semibold rounded-xl transition-all bg-transparent" href="/register">Create a Free Account</a></div></div></section></main><footer class="w-full mt-8 md:mt-12 pb-8 px-4 md:px-12 lg:px-20 mx-auto relative text-left"><div class="flex flex-col md:flex-row max-w-[1200px] mx-auto w-full bg-white dark:bg-[#0f111a] border border-slate-200 dark:border-[#1e2136] rounded-[32px] p-8 md:p-12 lg:p-16 shadow-[0_8px_30px_rgb(0,0,0,0.04)] dark:shadow-none"><div class="w-full md:w-1/2 flex flex-col md:pr-16"><div class="flex items-center gap-2 mb-3"><a class="flex shrink-0 hover:scale-[1.02] active:scale-95 transition-transform" href="/"><img alt="SendByCloud" class="h-[48px] w-auto object-contain dark:hidden" src="/assets/sbc-logo-white-3-CUqfX7cs.svg"><img alt="SendByCloud" class="h-[48px] w-auto object-contain hidden dark:block" src="/assets/sbc-logo-dark-3-D2cow1uz.svg"></a></div><p class="text-slate-500 dark:text-gray-400 text-[14px] font-medium leading-relaxed max-w-[320px]">A clean cloud delivery platform for sending large files, previewing work, and managing access with confidence.</p></div><div class="w-full md:w-1/2 flex flex-col sm:flex-row justify-end gap-10 sm:gap-12 lg:gap-20 mt-12 md:mt-0"><div class="flex flex-col gap-3"><h4 class="text-[11px] font-black uppercase tracking-widest text-slate-900 dark:text-white">Product</h4><ul class="flex flex-col gap-2"><li><a class="text-slate-500 hover:text-slate-900 dark:text-gray-400 dark:hover:text-white text-[13px] font-medium transition-colors" href="/send-large-files">Send Large Files</a></li><li><a class="text-slate-500 hover:text-slate-900 dark:text-gray-400 dark:hover:text-white text-[13px] font-medium transition-colors" href="/about">About Us</a></li><li><a class="text-slate-500 hover:text-slate-900 dark:text-gray-400 dark:hover:text-white text-[13px] font-medium transition-colors" href="/downloads">Downloads</a></li></ul></div><div class="flex flex-col gap-3"><h4 class="text-[11px] font-black uppercase tracking-widest text-slate-900 dark:text-white">Legal</h4><ul class="flex flex-col gap-2"><li><a class="text-slate-500 hover:text-slate-900 dark:text-gray-400 dark:hover:text-white text-[13px] font-medium transition-colors" href="/terms">Terms of Service</a></li><li><a class="text-slate-500 hover:text-slate-900 dark:text-gray-400 dark:hover:text-white text-[13px] font-medium transition-colors" href="/privacy">Privacy Policy</a></li><li><a class="text-slate-500 hover:text-slate-900 dark:text-gray-400 dark:hover:text-white text-[13px] font-medium transition-colors leading-snug inline-block" href="/acceptable-use">Acceptable Use &amp;<br>Fair Use Policy</a></li></ul></div><div class="flex flex-col gap-3"><h4 class="text-[11px] font-black uppercase tracking-widest text-slate-900 dark:text-white">Support</h4><ul class="flex flex-col gap-2"><li><button class="text-slate-500 hover:text-slate-900 dark:text-gray-400 dark:hover:text-white text-[13px] font-medium transition-colors text-left">Feedback</button></li><li><a class="text-slate-500 hover:text-slate-900 dark:text-gray-400 dark:hover:text-white text-[13px] font-medium transition-colors text-left" href="/contact">Contact Us</a></li></ul></div></div></div><div class="max-w-[1100px] mx-auto w-full mt-6 flex flex-col md:flex-row items-center justify-between gap-4 px-4"><p class="text-slate-400 dark:text-gray-500 text-[12px] font-medium">© 2026 SendByCloud. All rights reserved.</p></div><div class="hidden sm:flex fixed bottom-6 right-6 z-[200] flex-col items-end pointer-events-none"></div></footer></div><div class="fixed inset-0 z-[999] bg-black/20 dark:bg-black/50 backdrop-blur-[6px] pointer-events-auto" style="opacity: 0;"></div><div class="fixed bottom-0 left-0 right-0 z-[1000] p-4 sm:p-6 md:p-8 flex justify-center pointer-events-none" style="opacity: 0; transform: translateY(80px);"><div class="bg-white/95 dark:bg-[#121217]/95 backdrop-blur-xl w-full max-w-[1240px] rounded-[24px] sm:rounded-[32px] shadow-[0_12px_45px_rgba(0,0,0,0.08)] dark:shadow-[0_20px_60px_rgba(0,0,0,0.4)] p-4 sm:p-5 md:p-6 flex flex-col items-center justify-between gap-6 pointer-events-auto border border-gray-150/40 dark:border-white/5"><div class="flex flex-col lg:flex-row items-center justify-between w-full gap-6"><div class="flex items-center gap-4 flex-1 w-full lg:w-auto"><div class="w-12 h-12 rounded-full bg-white dark:bg-zinc-900 border border-gray-100 dark:border-white/10 shadow-[0_4px_12px_rgba(0,0,0,0.04)] flex items-center justify-center shrink-0"><svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-shield-check w-6 h-6 text-blue-600 dark:text-blue-500" aria-hidden="true"><path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"></path><path d="m9 12 2 2 4-4"></path></svg></div><div class="flex flex-col gap-0.5 text-left min-w-0"><h3 class="text-[15px] sm:text-[16px] font-black text-gray-900 dark:text-white tracking-tight leading-tight">We value your privacy</h3><p class="text-[12px] sm:text-[13px] text-gray-500 dark:text-zinc-400 font-bold leading-relaxed">We use cookies and similar technologies to enhance your experience, analyse site traffic, and support our services. Learn more in our <span class="text-blue-600 dark:text-blue-400 hover:underline font-extrabold cursor-pointer">Cookie Policy.</span></p></div></div><div class="flex flex-wrap items-center justify-start lg:justify-end gap-3 sm:gap-4 shrink-0 w-full lg:w-auto border-t lg:border-t-0 pt-4 lg:pt-0 border-gray-100 dark:border-white/5"><button class="px-6 h-11 bg-blue-600 hover:bg-blue-500 dark:bg-blue-600 dark:hover:bg-blue-500 text-white text-[13px] font-bold rounded-xl transition-all shadow-md shadow-blue-500/10 hover:scale-[1.02] active:scale-95">Accept All</button><button class="px-6 h-11 border border-blue-500/25 hover:border-blue-500 text-blue-600 dark:text-blue-450 text-[13px] font-bold rounded-xl hover:bg-blue-50/50 dark:hover:bg-blue-950/15 transition-all active:scale-95">Reject All</button></div></div></div></div></div>\n    `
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
  '/secure-file-sharing': {
    title: 'Secure File Sharing with Access Controls | SendByCloud',
    description: 'Share files with password protection, link expiry, one-time downloads and automatic removal options. Keep delivery activity visible with SendByCloud.',
    canonical: 'https://www.sendbycloud.com/secure-file-sharing',
    html: `
      <main class="min-h-screen pt-32 px-6">
        <h1 class="text-4xl font-bold">Control Who Can Access Your Shared Files — and for How Long</h1>
        <p>Share important files through a professional delivery link with password protection, expiry settings, one-time download controls and visible delivery activity.</p>
        <h2>Share Important Files with More Control</h2>
        <p>A shareable link is convenient, but important deliveries often need more than convenience. SendByCloud gives you practical controls over access duration, download availability and delivery activity, so you can choose settings that fit each transfer.</p>
        <h2>Choose the Right Controls for Every Delivery</h2>
        <h2>How Secure File Sharing Works</h2>
        <h2>Let Recipients Preview Before Downloading</h2>
        <h2>Know What Happens After You Share</h2>
        <h2>Built for Files That Need Thoughtful Delivery</h2>
        <h2>Simple Practices for Safer File Sharing</h2>
        <h2>Secure File Sharing FAQs</h2>
        <div>
          <h3>What is secure file sharing?</h3>
          <p>Secure file sharing uses appropriate access and availability controls when files are delivered online. With SendByCloud, available controls include password protection, link expiry, one-time download and automatic removal options.</p>
          <h3>Can I password-protect a SendByCloud delivery?</h3>
          <p>Yes. Selected delivery links can be protected with a password. For better handling, share the password separately from the delivery link.</p>
          <h3>Can a shared link expire?</h3>
          <p>Yes. SendByCloud supports link expiry according to the applicable plan and transfer rules, so the delivery does not need to remain active indefinitely.</p>
          <h3>What is a one-time download?</h3>
          <p>A one-time download limits the delivery to one successful download. After the permitted download event is completed, the link should no longer provide another download under that setting.</p>
          <h3>Can SendByCloud remove a file after download?</h3>
          <p>When automatic removal after download is enabled, the hosted file can be removed from SendByCloud after the permitted download is completed. This does not delete a copy already saved on the recipient's device.</p>
          <h3>Can recipients preview files before downloading?</h3>
          <p>Recipients can preview supported PDFs, images, videos, audio and compatible documents through the delivery page where browser preview is available.</p>
          <h3>Can I see whether a file was viewed or downloaded?</h3>
          <p>SendByCloud provides delivery-level activity for genuine recipient views and downloads, together with relevant transfer and expiry status.</p>
          <h3>Does SendByCloud completely prevent recipients from saving or copying a file?</h3>
          <p>Access controls can limit how a hosted delivery is opened or downloaded, but a recipient who legitimately receives a file may retain the downloaded copy. Choose the appropriate password, expiry and download settings for each delivery.</p>
        </div>
        <h2>Send Important Files with the Controls You Need</h2>
      </main>
    `
  },
  '/404': {
    title: 'Page Not Found - SendByCloud',
    description: '',
    canonical: 'https://www.sendbycloud.com/404',
    noindex: true,
    isAuth: true,
    html: ``
  },
  '/send-large-video-files': {
    title: 'Send Large Video Files Online | SendByCloud',
    description: 'Send large videos through professional delivery links. Let recipients preview before downloading, add access controls and track delivery activity.',
    canonical: 'https://www.sendbycloud.com/send-large-video-files',
    html: `
      <main class="min-h-screen pt-32 px-6">
        <h1 class="text-4xl font-bold">Send Large Video Files with Preview-Ready Delivery</h1>
        <p>Upload and deliver large video files through a clean share link. Let recipients watch supported videos in the browser before downloading and keep delivery activity visible.</p>
        <h2>Deliver Large Videos Without a Complicated Handoff</h2>
        <p>Video projects quickly become too large for email attachments and messaging apps. SendByCloud gives you one professional delivery link for the video and related project files, with preview, access controls and recipient activity in the same workflow.</p>
        <h2>Preview Supported Video in the Browser</h2>
        <p>Supported uploaded videos are processed for browser playback through HLS streaming. Once preview processing is ready, recipients can watch from the delivery page before choosing whether to download the original available file.</p>
        <h2>Send the Video and Supporting Files Together</h2>
        <p>Group multiple files into one organised delivery. Share the main video together with supported documents, images, audio or related project files through one clean link.</p>
        <h2>How Video Delivery Works</h2>
        <p>Upload or import, Wait for preview readiness, Review and protect, Share and track.</p>
        <h2>More Control Around Video Delivery</h2>
        <p>Password Protection, Link Expiry, One-Time Download, View and Download Activity.</p>
        <h2>Useful for Professional Video Work</h2>
        <p>Video Editors, Filmmakers and Production Teams, Agencies and Content Teams, Freelancers and Creators.</p>
        <h2>Video Delivery FAQs</h2>
        <p>Yes. Supported video can be processed for browser playback so recipients can watch through the delivery page before downloading.</p>
        <p>Multiple files can be grouped into one delivery link, subject to the applicable account and transfer rules.</p>
        <p>Selected delivery links can use password protection together with applicable expiry and download controls.</p>
        <p>SendByCloud provides delivery-level activity for genuine recipient views and downloads.</p>
      </main>
    `
  },
  '/audio-file-sharing': {
    title: 'Audio File Sharing with Online Preview | SendByCloud',
    description: 'Share audio files through a professional delivery link. Let recipients listen before downloading, add access controls and keep activity visible.',
    canonical: 'https://www.sendbycloud.com/audio-file-sharing',
    html: `
      <main class="min-h-screen pt-32 px-6">
        <h1 class="text-4xl font-bold">Share Audio Files That Recipients Can Preview Online</h1>
        <p>Upload and share audio files through a clean delivery link. Let recipients listen to supported audio in the browser before downloading and keep delivery activity visible.</p>
        <h2>Let Recipients Listen Before They Download</h2>
        <p>Audio projects are often shared through raw download links or scattered message attachments. SendByCloud presents supported audio on a dedicated delivery page where recipients can listen first and download when needed.</p>
        <h2>One Link for the Complete Audio Package</h2>
        <p>Group audio files with cover artwork, cue sheets, scripts, notes or other supported project files in one delivery. The recipient receives one clean link instead of a series of separate attachments.</p>
        <h2>Preview Supported Files Before Downloading</h2>
        <p>Alongside audio playback, recipients can preview supported images, PDFs, videos and compatible documents included in the same delivery. Preview availability depends on the file format and browser support.</p>
        <h2>How Audio File Sharing Works</h2>
        <p>Add your audio files, Review the delivery, Choose access controls, Deliver and track.</p>
        <h2>Control the Delivery</h2>
        <p>Password Protection, Link Expiry, One-Time Download, Activity Visibility.</p>
        <h2>Made for Audio Professionals and Creators</h2>
        <p>Musicians and Producers, Podcasters, Voice Artists, Sound Engineers and Agencies.</p>
        <h2>Audio Sharing FAQs</h2>
        <p>Yes. Supported audio can be previewed from the SendByCloud delivery page before the recipient chooses whether to download.</p>
        <p>Multiple files can be grouped into one delivery, subject to the applicable account and transfer rules.</p>
        <p>Yes. Supported images, PDFs and compatible files can be included with the audio files in one delivery.</p>
        <p>Selected delivery links can use password protection together with applicable expiry and download controls.</p>
        <p>SendByCloud provides delivery-level activity for genuine recipient views and downloads.</p>
      </main>
    `
  },
  '/file-sharing-for-video-editors': {
    title: 'File Sharing for Video Editors | SendByCloud',
    description: 'Deliver video projects to clients with browser preview, secure delivery controls, multiple-file links and visible recipient activity.',
    canonical: 'https://www.sendbycloud.com/file-sharing-for-video-editors',
    html: `
      <main class="min-h-screen pt-32 px-6">
        <h1 class="text-4xl font-bold">Professional File Sharing for Video Editors</h1>
        <p>Deliver edits, exports and supporting project files through one professional link. Let clients preview supported video in the browser and keep delivery activity visible.</p>
        <h2>Keep the Complete Delivery in One Place</h2>
        <p>Final delivery often includes more than one video. SendByCloud lets video editors group exports, alternate cuts, audio, images and supported documents into one organised delivery link.</p>
        <h2>Let Clients Preview Supported Video</h2>
        <p>Supported video is processed for browser playback so the recipient can watch from the delivery page before downloading. This helps the client identify the correct file and understand the delivery before starting a large download.</p>
        <h2>Know When the Delivery Moves Forward</h2>
        <p>View and download activity helps editors understand whether a delivery has been opened or retrieved. It provides useful delivery visibility without representing client approval or acceptance.</p>
        <h2>How the Delivery Workflow Works</h2>
        <p>Upload the project delivery, Wait for preview readiness, Check before sharing, Protect and send, Follow the activity.</p>
        <h2>Delivery Controls for Client Work</h2>
        <p>Password-Protected Links, Expiring Deliveries, One-Time Download, Automatic Removal Option.</p>
        <h2>Useful Across Video Workflows</h2>
        <p>Freelance Editors, Production Companies, Agencies, Content Teams.</p>
        <h2>Video Editor Delivery FAQs</h2>
        <p>Yes. Supported video can be viewed through the browser delivery experience once preview processing is ready.</p>
        <p>Yes. Multiple files can be grouped into one delivery link, subject to applicable transfer rules.</p>
        <p>Supported audio, images, PDFs and compatible documents can be included alongside the video files.</p>
        <p>SendByCloud provides delivery-level activity for genuine recipient views and downloads.</p>
      </main>
    `
  },
  '/file-sharing-for-photographers': {
    title: 'File Sharing for Photographers | SendByCloud',
    description: 'Deliver high-resolution photos and project files through clean share links with image preview, access controls and delivery tracking.',
    canonical: 'https://www.sendbycloud.com/file-sharing-for-photographers',
    html: `
      <main class="min-h-screen pt-32 px-6">
        <h1 class="text-4xl font-bold">Professional File Sharing for Photographers</h1>
        <p>Deliver photos and supporting project files through one clean link. Let clients preview supported images before downloading and keep delivery activity visible.</p>
        <h2>Move Beyond Scattered Attachments and Download Links</h2>
        <p>Photography deliveries can include many images, documents and supporting files. SendByCloud gives the complete handoff one organised destination instead of dividing it across separate emails or messages.</p>
        <h2>Preview Supported Images Before Downloading</h2>
        <p>Clients can view supported images from the delivery page before downloading. Preview helps the recipient identify the correct files and gives the delivery a more polished presentation.</p>
        <h2>Deliver More Than Photos</h2>
        <p>Include supported images together with PDFs, video, audio and compatible documents when the project requires a complete delivery package.</p>
        <h2>How Photo Delivery Works</h2>
        <p>Add the project files, Review the delivery, Choose controls, Send one link, Keep activity visible.</p>
        <h2>Controls for Professional Client Delivery</h2>
        <p>Password Protection, Link Expiry, One-Time Download, Delivery Activity.</p>
        <h2>Useful Across Photography Work</h2>
        <p>Commercial Photographers, Event Photographers, Product and Fashion Photographers, Freelancers and Studios.</p>
        <h2>Photography Delivery FAQs</h2>
        <p>Yes. Supported images can be viewed through the delivery page before downloading.</p>
        <p>Multiple files can be grouped into one delivery link, subject to applicable account and transfer rules.</p>
        <p>Selected delivery links can use password protection together with applicable expiry and download controls.</p>
        <p>Supported videos, PDFs, audio and compatible documents can be included in the same delivery.</p>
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
