import { blogIndexArticles } from './src/features/info/pages/blog/blogShared.js';

export const BLOG_PUBLISHED_DATE = '2026-10-04';
export const BLOG_PUBLISHED_LABEL = 'October 4, 2026';

export const KNOWN_BLOG_SLUGS = new Set([
  'how-to-send-files-too-large-for-email',
  'how-to-send-large-videos-without-losing-quality',
]);

const THUMB_BY_SLUG = {
  'how-to-send-files-too-large-for-email': {
    src: '/assets/blog/dark/send-files-too-large-for-email-dark-800.webp',
    alt: 'Send large files that are too large for email using a secure SendByCloud link',
  },
  'how-to-send-large-videos-without-losing-quality': {
    src: '/assets/blog/dark/send-large-videos-without-losing-quality-dark-800.webp',
    alt: 'Send and preview large videos without losing original video quality',
  },
};

export function getBlogIndexHtml() {
  const cards = blogIndexArticles
    .map(
      (a) => `
      <article class="flex flex-col group h-full">
        <a href="/blog/${a.slug}" class="block aspect-[16/9] w-full overflow-hidden rounded-[24px] border border-slate-200 dark:border-zinc-800/80 bg-slate-100 dark:bg-zinc-900 relative">
          <img src="${THUMB_BY_SLUG[a.slug].src}" alt="${THUMB_BY_SLUG[a.slug].alt}" width="1672" height="941" class="w-full h-full object-contain transition-transform duration-500 group-hover:scale-[1.03]" />
        </a>
        <div class="mt-6 flex flex-col flex-1 px-2">
          <div class="flex items-center gap-3 mb-3">
            <p class="text-xs font-bold tracking-[0.16em] uppercase text-[#2e3d8e] dark:text-blue-400 m-0">${a.category}</p>
          </div>
          <h2 class="text-[clamp(22px,2.5vw,28px)] font-bold tracking-tight leading-[1.25] text-slate-900 dark:text-white mb-3 mt-0">
            <a href="/blog/${a.slug}" class="hover:text-[#2e3d8e] dark:hover:text-blue-400 transition-colors">${a.title}</a>
          </h2>
          <p class="text-[16px] text-slate-600 dark:text-[#8b92b3] leading-[1.6] mb-5 m-0 line-clamp-3">${a.summary}</p>
          <div class="mt-auto flex items-center gap-2 text-[13px] font-medium text-slate-500 dark:text-zinc-500">
            <span>${a.readingTime}</span>
            <span aria-hidden="true">·</span>
            <time datetime="${BLOG_PUBLISHED_DATE}">${BLOG_PUBLISHED_LABEL}</time>
          </div>
        </div>
      </article>`
    )
    .join('\n');

  return `
    <div class="min-h-screen bg-slate-50 dark:bg-zinc-950 text-slate-900 dark:text-zinc-100 font-sans selection:bg-[#2e3d8e]/30 overflow-x-hidden pt-24">
      <div class="fixed top-[-20%] left-1/2 w-[900px] h-[900px] -translate-x-1/2 bg-[radial-gradient(circle,rgba(46,61,142,0.05)_0%,transparent_70%)] dark:bg-[radial-gradient(circle,rgba(255,255,255,0.03)_0%,transparent_70%)] pointer-events-none z-0 mix-blend-multiply dark:mix-blend-screen animate-pulse duration-[8000ms]"></div>
      <header class="relative z-10 pt-24 pb-20 md:pt-32 md:pb-28 px-5">
        <div class="max-w-[1000px] mx-auto text-center">
          <span class="block text-xs font-semibold tracking-[0.12em] uppercase text-slate-500 dark:text-white/60 mb-6">Practical file-delivery knowledge</span>
          <h1 class="text-[clamp(42px,7vw,84px)] font-bold tracking-tight leading-[1.05] text-slate-900 dark:text-white mb-6">Send files with clarity and confidence.</h1>
          <p class="text-base md:text-[19px] text-slate-600 dark:text-[#8b92b3] max-w-[620px] mx-auto leading-[1.65] mb-10">Useful, straightforward guides for delivering large files, protecting access and giving every project a more professional handoff.</p>
        </div>
      </header>
      <main class="relative z-10 max-w-[1160px] mx-auto px-5 pb-24 md:pb-[96px]">
        <section class="grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-6" aria-label="Latest guides">
          ${cards}
        </section>
      </main>
    </div>`;
}

const blogContentClass = 'text-[17px] md:text-[18px] leading-[1.7] text-slate-600 dark:text-zinc-300 [&_h2]:text-[clamp(26px,4vw,34px)] [&_h2]:font-bold [&_h2]:tracking-tight [&_h2]:text-slate-900 [&_h2]:dark:text-white [&_h2]:mt-14 [&_h2]:mb-4 [&_h2]:scroll-mt-[100px] [&_h3]:text-xl [&_h3]:font-bold [&_h3]:text-slate-900 [&_h3]:dark:text-white [&_h3]:mt-8 [&_h3]:mb-3 [&_ol]:list-decimal [&_ol]:pl-6 [&_ol]:space-y-2 [&_ul]:list-disc [&_ul]:pl-6 [&_ul]:space-y-2 [&_li]:my-2 [&_a]:text-[#2e3d8e] [&_a]:dark:text-blue-400 [&_a]:font-medium [&_a]:underline [&_a]:underline-offset-4 [&_p]:my-4';

export function getBlogArticleFilesHtml() {
  return `
    <div class="min-h-screen bg-slate-50 dark:bg-zinc-950 text-slate-900 dark:text-zinc-100 font-sans selection:bg-[#2e3d8e]/30 overflow-x-hidden pt-24">
      <div class="fixed top-[-20%] left-1/2 w-[900px] h-[900px] -translate-x-1/2 bg-[radial-gradient(circle,rgba(46,61,142,0.05)_0%,transparent_70%)] dark:bg-[radial-gradient(circle,rgba(255,255,255,0.03)_0%,transparent_70%)] pointer-events-none z-0 mix-blend-multiply dark:mix-blend-screen animate-pulse duration-[8000ms]"></div>
      
      <header class="relative z-10 w-full max-w-[1000px] mx-auto px-5 pt-16 pb-12 md:pt-24 md:pb-16 flex flex-col items-center text-center">
        <div class="text-[13px] text-slate-500 dark:text-zinc-400 mb-4">
          <a href="/" class="text-[#2e3d8e] dark:text-blue-400 hover:underline underline-offset-2">Home</a>
          <span class="mx-2 opacity-60">→</span>
          <a href="/blog" class="text-[#2e3d8e] dark:text-blue-400 hover:underline underline-offset-2">Blog</a>
          <span class="mx-2 opacity-60">→</span>
          <span>Large file sharing</span>
        </div>
        <p class="text-[13px] font-extrabold tracking-[0.16em] uppercase text-[#2e3d8e] dark:text-blue-400 mb-4 mt-6">Large file sharing</p>
        <h1 class="text-[clamp(40px,6vw,68px)] font-bold tracking-tight leading-[1.05] text-slate-900 dark:text-white max-w-[980px] mb-6">How to Send Files Too Large for Email</h1>
        <p class="text-base md:text-[19px] text-slate-600 dark:text-[#8b92b3] max-w-[620px] mx-auto leading-[1.65] mb-8">When an attachment exceeds an email provider's limit, a secure delivery link gives you a simpler and more professional way to send it.</p>
        <div class="flex flex-wrap justify-center gap-x-6 gap-y-2 text-sm text-slate-500 dark:text-zinc-400 mt-4">
          <span>By SendByCloud</span>
          <time datetime="${BLOG_PUBLISHED_DATE}">Published ${BLOG_PUBLISHED_LABEL}</time>
          <span>8 min read</span>
        </div>
      </header>

      <figure class="relative z-10 w-[min(calc(100%-40px),1160px)] mx-auto mb-12 md:mb-16">
        <div class="aspect-video w-full overflow-hidden rounded-[28px] border border-slate-200 dark:border-zinc-800/80 bg-slate-100 dark:bg-zinc-900 flex items-center justify-center">
          <img src="/assets/blog/light/send-files-too-large-for-email-light-1200.webp" srcset="/assets/blog/light/send-files-too-large-for-email-light-480.webp 480w, /assets/blog/light/send-files-too-large-for-email-light-800.webp 800w, /assets/blog/light/send-files-too-large-for-email-light-1200.webp 1200w, /assets/blog/light/send-files-too-large-for-email-light.webp 1672w" sizes="(max-width: 640px) 100vw, (max-width: 1024px) 90vw, 1160px" width="1672" height="941" class="w-full h-full max-h-full object-contain dark:hidden block" alt="Send large files that are too large for email using a secure SendByCloud link" fetchpriority="high" decoding="async">
          <img src="/assets/blog/dark/send-files-too-large-for-email-dark-1200.webp" srcset="/assets/blog/dark/send-files-too-large-for-email-dark-480.webp 480w, /assets/blog/dark/send-files-too-large-for-email-dark-800.webp 800w, /assets/blog/dark/send-files-too-large-for-email-dark-1200.webp 1200w, /assets/blog/dark/send-files-too-large-for-email-dark.webp 1672w" sizes="(max-width: 640px) 100vw, (max-width: 1024px) 90vw, 1160px" width="1672" height="941" class="w-full h-full max-h-full object-contain hidden dark:block" alt="Send large files that are too large for email using a secure SendByCloud link" fetchpriority="high" decoding="async">
        </div>
      </figure>

      <main class="relative z-10 w-[min(calc(100%-40px),860px)] mx-auto pb-16">
        <article class="${blogContentClass}">
          <p>Large files are part of everyday work: a video export, a high-resolution photo collection, a presentation, a design package or a project archive. Email is excellent for conversation, but attachments were built for smaller documents. Once a file crosses the provider's limit, the message may be rejected or the sender may be pushed towards an awkward workaround.</p>
          <p>A file-delivery link separates the message from the file itself. You upload the original files once, create a shareable link and send that link through email, messaging or your project-management tool. The recipient opens a clean delivery page, previews supported content and downloads the files.</p>
          <h2>Why large email attachments become difficult</h2>
          <p>Email systems apply attachment limits to keep mailboxes and delivery infrastructure manageable. Encoding can also make an attachment larger while it travels through email. Even when your own provider accepts the message, the recipient's provider may use a different limit.</p>
          <p>Breaking a project into several emails creates a second problem: files lose their context. Recipients have to collect different attachments, work out which version is current and confirm whether every part arrived.</p>
          <p>The practical shift: Send the conversation by email and deliver the files through one organised link.</p>
          <h2>What makes a file-delivery link better?</h2>
          <p>A well-designed delivery link gives the recipient one destination for the complete package. It can also add controls that ordinary attachments do not provide:</p>
          <ul>
            <li>Browser previews for supported file types</li>
            <li>Password protection for sensitive deliveries</li>
            <li>An expiry date for time-limited access</li>
            <li>A one-time download option for a controlled handoff</li>
            <li>Delivery activity that helps the sender understand what happened</li>
          </ul>
          <p>SendByCloud is built around this delivery workflow. Guests can upload up to 7 GB with three-day retention. Registered free users receive 30 GB of usable account storage, with files retained for seven days.</p>
          <h2>How to send large files with SendByCloud</h2>
          <ol>
            <li>Choose the files — Open SendByCloud and select the documents, videos, images, audio or project archives you want to deliver.</li>
            <li>Review the selection — Check filenames and sizes before starting the upload.</li>
            <li>Set the delivery controls — Choose a password, expiry date or one-time download when the delivery requires tighter access.</li>
            <li>Upload and create the link — Let the upload complete and copy the generated delivery link.</li>
            <li>Share the link — Add the link to your email or message with a short explanation of what the package contains.</li>
            <li>Follow the delivery — Use the available activity information to see how the delivery is progressing.</li>
          </ol>
          <p>Ready to deliver a large project? Visit <a href="/send-large-files">Send Large Files</a> for the complete SendByCloud workflow.</p>
          <h2>Choose the right access controls</h2>
          <h3>Password protection</h3>
          <p>A password adds a layer between the link and the files. It is useful for client work, internal documents and unreleased material.</p>
          <h3>Link expiry</h3>
          <p>Expiry is helpful when a link is intended for a specific review window or handoff period.</p>
          <h3>One-time download</h3>
          <p>A one-time download can support a tightly controlled delivery.</p>
          <p>Learn more about these options on the <a href="/secure-file-sharing">Secure File Sharing</a> page.</p>
          <h2>Tips for a professional delivery</h2>
          <ul>
            <li>Use descriptive filenames such as Client_Project_Final_2026-10-03.mov.</li>
            <li>Remove outdated drafts before uploading.</li>
            <li>Group supporting material into clearly named folders before creating an archive.</li>
            <li>Tell the recipient the total package size so they can choose a suitable connection.</li>
            <li>State the expiry date in the delivery message.</li>
            <li>Keep your message short and tell the recipient what action you need from them.</li>
          </ul>
          <div class="mt-16 pt-10 border-t border-slate-200 dark:border-zinc-800"><h2 class="text-2xl font-bold tracking-tight text-slate-900 dark:text-white mb-6">Related guides</h2><div class="flex flex-col gap-4"><a class="text-[#2e3d8e] dark:text-blue-400 font-medium hover:underline underline-offset-4 flex items-center gap-2" href="/send-large-files">How to send large files</a><a class="text-[#2e3d8e] dark:text-blue-400 font-medium hover:underline underline-offset-4 flex items-center gap-2" href="/password-protected-file-sharing">Password-protected file sharing</a><a class="text-[#2e3d8e] dark:text-blue-400 font-medium hover:underline underline-offset-4 flex items-center gap-2" href="/expire-and-one-time-download">Expiring and one-time downloads</a></div></div>
          <div class="mt-16 p-8 md:p-10 rounded-[22px] bg-gradient-to-br from-[#1e3a5f] via-[#2e3d8e] to-[#1f295e] border border-[#2e3d8e]/40 text-white"><h2 class="!text-2xl !mt-0 !mb-3 !text-white">Send the file, not the friction.</h2><p class="text-white/85 mb-8 max-w-lg">Create a clear delivery link with previews and practical access controls.</p><a class="inline-flex items-center justify-center px-5 py-3 rounded-[10px] bg-[#2e3d8e] hover:bg-[#1f295e] dark:bg-blue-600 dark:hover:bg-blue-700 !text-white !no-underline hover:!text-white font-bold transition-colors shadow-md" href="/">Start Sharing Free</a></div>
        </article>
      </main>
      <footer class="w-full mt-8 md:mt-12 pb-8 px-5 md:px-12 lg:px-20 mx-auto relative text-left"><div class="flex flex-col max-w-[1200px] mx-auto w-full bg-white dark:bg-[#0f111a] border border-slate-200 dark:border-[#1e2136] rounded-[32px] p-8 md:p-12 lg:p-16 shadow-[0_8px_30px_rgb(0,0,0,0.04)] dark:shadow-none"><div class="flex flex-col lg:flex-row w-full mb-8 lg:mb-12 gap-10 lg:gap-0"><div class="w-full lg:w-1/3 flex flex-col lg:pr-12"><div class="flex items-center gap-2 mb-3"><a class="flex shrink-0 hover:scale-[1.02] active:scale-95 transition-transform" href="/"><img alt="SendByCloud" class="h-[48px] w-auto object-contain dark:hidden" src="/assets/sbc-logo-white-3-CUqfX7cs.svg"><img alt="SendByCloud" class="h-[48px] w-auto object-contain hidden dark:block" src="/assets/sbc-logo-dark-3-D2cow1uz.svg"></a></div><p class="text-slate-500 dark:text-gray-400 text-[14px] font-medium leading-relaxed max-w-[260px]">A clean cloud delivery platform for sending large files, previewing work, and managing access with confidence.</p></div><div class="w-full lg:w-2/3 grid grid-cols-2 sm:grid-cols-4 gap-8 lg:gap-12 justify-items-start lg:justify-items-end"><div class="flex flex-col gap-3 w-full lg:max-w-[140px]"><h4 class="text-[11px] font-black uppercase tracking-widest text-slate-900 dark:text-white">Product</h4><ul class="flex flex-col gap-2"><li><a href="https://www.sendbycloud.com/send-large-files" class="text-slate-500 hover:text-slate-900 dark:text-gray-400 dark:hover:text-white text-[13px] font-medium transition-colors">Send Large Files</a></li><li><a href="https://www.sendbycloud.com/secure-file-sharing" class="text-slate-500 hover:text-slate-900 dark:text-gray-400 dark:hover:text-white text-[13px] font-medium transition-colors">Secure File Sharing</a></li><li><a href="https://www.sendbycloud.com/send-large-video-files" class="text-slate-500 hover:text-slate-900 dark:text-gray-400 dark:hover:text-white text-[13px] font-medium transition-colors">Send Large Video Files</a></li><li><a href="https://www.sendbycloud.com/video-file-sharing" class="text-slate-500 hover:text-slate-900 dark:text-gray-400 dark:hover:text-white text-[13px] font-medium transition-colors">Video File Sharing</a></li><li><a href="https://www.sendbycloud.com/password-protected-file-sharing" class="text-slate-500 hover:text-slate-900 dark:text-gray-400 dark:hover:text-white text-[13px] font-medium transition-colors">Password Protected File Sharing</a></li><li><a href="https://www.sendbycloud.com/expire-and-one-time-download" class="text-slate-500 hover:text-slate-900 dark:text-gray-400 dark:hover:text-white text-[13px] font-medium transition-colors">Expire and One Time Download</a></li><li><a href="https://www.sendbycloud.com/audio-file-sharing" class="text-slate-500 hover:text-slate-900 dark:text-gray-400 dark:hover:text-white text-[13px] font-medium transition-colors">Audio File Sharing</a></li></ul></div><div class="flex flex-col gap-3 w-full lg:max-w-[140px]"><h4 class="text-[11px] font-black uppercase tracking-widest text-slate-900 dark:text-white">Solutions</h4><ul class="flex flex-col gap-2"><li><a href="https://www.sendbycloud.com/file-sharing-for-video-editors" class="text-slate-500 hover:text-slate-900 dark:text-gray-400 dark:hover:text-white text-[13px] font-medium transition-colors">Video Editors</a></li><li><a href="https://www.sendbycloud.com/file-sharing-for-photographers" class="text-slate-500 hover:text-slate-900 dark:text-gray-400 dark:hover:text-white text-[13px] font-medium transition-colors">Photographers</a></li><li><a href="https://www.sendbycloud.com/file-sharing-for-agencies" class="text-slate-500 hover:text-slate-900 dark:text-gray-400 dark:hover:text-white text-[13px] font-medium transition-colors">Agencies</a></li></ul></div><div class="flex flex-col gap-3 w-full lg:max-w-[140px]"><h4 class="text-[11px] font-black uppercase tracking-widest text-slate-900 dark:text-white">Company</h4><ul class="flex flex-col gap-2"><li><a href="https://www.sendbycloud.com/blog" class="text-slate-500 hover:text-slate-900 dark:text-gray-400 dark:hover:text-white text-[13px] font-medium transition-colors">Blog</a></li><li><a href="https://www.sendbycloud.com/about" class="text-slate-500 hover:text-slate-900 dark:text-gray-400 dark:hover:text-white text-[13px] font-medium transition-colors">About Us</a></li><li><a href="https://www.sendbycloud.com/contact" class="text-slate-500 hover:text-slate-900 dark:text-gray-400 dark:hover:text-white text-[13px] font-medium transition-colors">Contact Us</a></li><li><button class="text-slate-500 hover:text-slate-900 dark:text-gray-400 dark:hover:text-white text-[13px] font-medium transition-colors text-left">Feedback</button></li></ul></div><div class="flex flex-col gap-3 w-full lg:max-w-[140px]"><h4 class="text-[11px] font-black uppercase tracking-widest text-slate-900 dark:text-white">Legal</h4><ul class="flex flex-col gap-2"><li><a href="https://www.sendbycloud.com/terms" class="text-slate-500 hover:text-slate-900 dark:text-gray-400 dark:hover:text-white text-[13px] font-medium transition-colors">Terms of Service</a></li><li><a href="https://www.sendbycloud.com/privacy" class="text-slate-500 hover:text-slate-900 dark:text-gray-400 dark:hover:text-white text-[13px] font-medium transition-colors">Privacy Policy</a></li><li><a href="https://www.sendbycloud.com/acceptable-use" class="text-slate-500 hover:text-slate-900 dark:text-gray-400 dark:hover:text-white text-[13px] font-medium transition-colors">Acceptable Use Policy</a></li><li><a href="https://www.sendbycloud.com/cookie-policy" class="text-slate-500 hover:text-slate-900 dark:text-gray-400 dark:hover:text-white text-[13px] font-medium transition-colors">Cookie Policy</a></li></ul></div></div></div><div class="w-full pt-8 border-t border-slate-200 dark:border-white/5 flex flex-col md:flex-row items-center justify-between gap-4"><p class="text-slate-400 dark:text-gray-500 text-[13px] font-medium">© 2026 SendByCloud. All rights reserved.</p></div></div><div class="hidden sm:flex fixed bottom-6 right-6 z-[200] flex-col items-end pointer-events-none"></div></footer>
    </div>`;
}

export function getBlogArticleVideosHtml() {
  return `
    <div class="min-h-screen bg-slate-50 dark:bg-zinc-950 text-slate-900 dark:text-zinc-100 font-sans selection:bg-[#2e3d8e]/30 overflow-x-hidden pt-24">
      <div class="fixed top-[-20%] left-1/2 w-[900px] h-[900px] -translate-x-1/2 bg-[radial-gradient(circle,rgba(46,61,142,0.05)_0%,transparent_70%)] dark:bg-[radial-gradient(circle,rgba(255,255,255,0.03)_0%,transparent_70%)] pointer-events-none z-0 mix-blend-multiply dark:mix-blend-screen animate-pulse duration-[8000ms]"></div>
      
      <header class="relative z-10 w-full max-w-[1000px] mx-auto px-5 pt-16 pb-12 md:pt-24 md:pb-16 flex flex-col items-center text-center">
        <div class="text-[13px] text-slate-500 dark:text-zinc-400 mb-4">
          <a href="/" class="text-[#2e3d8e] dark:text-blue-400 hover:underline underline-offset-2">Home</a>
          <span class="mx-2 opacity-60">→</span>
          <a href="/blog" class="text-[#2e3d8e] dark:text-blue-400 hover:underline underline-offset-2">Blog</a>
          <span class="mx-2 opacity-60">→</span>
          <span>Video delivery</span>
        </div>
        <p class="text-[13px] font-extrabold tracking-[0.16em] uppercase text-[#2e3d8e] dark:text-blue-400 mb-4 mt-6">Video delivery</p>
        <h1 class="text-[clamp(40px,6vw,68px)] font-bold tracking-tight leading-[1.05] text-slate-900 dark:text-white max-w-[980px] mb-6">How to Send Large Videos Without Losing Quality</h1>
        <p class="text-base md:text-[19px] text-slate-600 dark:text-[#8b92b3] max-w-[620px] mx-auto leading-[1.65] mb-8">Deliver the original video file while giving your client or collaborator a convenient browser preview before downloading.</p>
        <div class="flex flex-wrap justify-center gap-x-6 gap-y-2 text-sm text-slate-500 dark:text-zinc-400 mt-4">
          <span>By SendByCloud</span>
          <time datetime="${BLOG_PUBLISHED_DATE}">Published ${BLOG_PUBLISHED_LABEL}</time>
          <span>9 min read</span>
        </div>
      </header>

      <figure class="relative z-10 w-[min(calc(100%-40px),1160px)] mx-auto mb-12 md:mb-16">
        <div class="aspect-video w-full overflow-hidden rounded-[28px] border border-slate-200 dark:border-zinc-800/80 bg-slate-100 dark:bg-zinc-900 flex items-center justify-center">
          <img src="/assets/blog/light/send-large-videos-without-losing-quality-light-1200.webp" srcset="/assets/blog/light/send-large-videos-without-losing-quality-light-480.webp 480w, /assets/blog/light/send-large-videos-without-losing-quality-light-800.webp 800w, /assets/blog/light/send-large-videos-without-losing-quality-light-1200.webp 1200w, /assets/blog/light/send-large-videos-without-losing-quality-light.webp 1672w" sizes="(max-width: 640px) 100vw, (max-width: 1024px) 90vw, 1160px" width="1672" height="941" class="w-full h-full max-h-full object-contain dark:hidden block" alt="Send and preview large videos without losing original video quality" fetchpriority="high" decoding="async">
          <img src="/assets/blog/dark/send-large-videos-without-losing-quality-dark-1200.webp" srcset="/assets/blog/dark/send-large-videos-without-losing-quality-dark-480.webp 480w, /assets/blog/dark/send-large-videos-without-losing-quality-dark-800.webp 800w, /assets/blog/dark/send-large-videos-without-losing-quality-dark-1200.webp 1200w, /assets/blog/dark/send-large-videos-without-losing-quality-dark.webp 1672w" sizes="(max-width: 640px) 100vw, (max-width: 1024px) 90vw, 1160px" width="1672" height="941" class="w-full h-full max-h-full object-contain hidden dark:block" alt="Send and preview large videos without losing original video quality" fetchpriority="high" decoding="async">
        </div>
      </figure>

      <main class="relative z-10 w-[min(calc(100%-40px),860px)] mx-auto pb-16">
        <article class="${blogContentClass}">
          <p>A polished video can be several gigabytes—or far more—once it is exported at full resolution. Sending it through a channel designed for casual messaging may produce a smaller, more convenient copy, but that copy may not preserve the detail, bitrate or format your project requires.</p>
          <p>The simplest principle is this: upload the original file to a delivery platform, let the recipient preview it in the browser and provide the original file as the download. This keeps convenience and quality in the same workflow.</p>
          <h2>Where video quality can be lost</h2>
          <p>Many communication platforms optimise video for quick viewing. They may reduce resolution, lower bitrate, change the codec or strip part of the original metadata.</p>
          <p>Email brings a different limitation: the original video often exceeds attachment limits. Splitting an export into several pieces also creates friction for the recipient.</p>
          <p>Preview and download serve different jobs. A streaming-friendly browser preview helps someone review the video quickly. The original uploaded file remains the version they should download when full quality matters.</p>
          <h2>A better large-video workflow</h2>
          <p>Use one delivery page that clearly identifies the project and file. Your recipient should be able to open the link, confirm the content through a preview and download the original upload when ready.</p>
          <ul>
            <li>Client review and final delivery</li>
            <li>Video editors sending masters or proxies</li>
            <li>Production teams handing off footage</li>
            <li>Agencies delivering campaign assets</li>
            <li>Creators sharing long-form or high-resolution work</li>
          </ul>
          <h2>How to send a large video with SendByCloud</h2>
          <ol>
            <li>Export the correct master — Confirm the required resolution, codec, audio layout and filename before uploading.</li>
            <li>Upload the original video — Guests can upload up to 7 GB with three-day retention, while registered free users receive 30 GB of usable account storage with seven-day retention.</li>
            <li>Allow the preview to prepare — SendByCloud creates a streaming-friendly preview for supported video.</li>
            <li>Choose access controls — Add password protection, an expiry date or one-time download when the project calls for controlled access.</li>
            <li>Share the delivery link — Send the link with the project name, version, requested action and deadline.</li>
            <li>Monitor the handoff — Use available delivery activity to follow the handoff and time your follow-up appropriately.</li>
          </ol>
          <p>Explore the dedicated <a href="/send-large-video-files">Send Large Video Files</a> workflow for more details.</p>
          <h2>A practical workflow for video editors and agencies</h2>
          <p>For profession-specific guidance, visit <a href="/file-sharing-for-video-editors">File Sharing for Video Editors</a>.</p>
          <p>Review the available options on <a href="/secure-file-sharing">Secure File Sharing</a>.</p>
          <h2>Frequently asked questions</h2>
          <h3>Does the browser preview reduce the original video quality?</h3>
          <p>The preview may use a streaming-friendly version for browser playback. The recipient downloads the original file you uploaded, preserving that source for the final handoff.</p>
          <h3>Should I compress the video before uploading?</h3>
          <p>If the recipient needs the master, upload the approved original export. Create a smaller version only when it is genuinely part of your review or delivery plan.</p>
          <h3>Can I protect a video delivery with a password?</h3>
          <p>Yes. SendByCloud supports password protection along with expiry and one-time download controls.</p>
          <h3>What should I include in the delivery message?</h3>
          <p>Include the project name, version, file size, the action you need, the deadline and any expiry or password instructions.</p>
          <div class="mt-16 pt-10 border-t border-slate-200 dark:border-zinc-800"><h2 class="text-2xl font-bold tracking-tight text-slate-900 dark:text-white mb-6">Related guides</h2><div class="flex flex-col gap-4"><a class="text-[#2e3d8e] dark:text-blue-400 font-medium hover:underline underline-offset-4 flex items-center gap-2" href="/send-large-video-files">How to send large videos</a><a class="text-[#2e3d8e] dark:text-blue-400 font-medium hover:underline underline-offset-4 flex items-center gap-2" href="/video-file-sharing">Video file sharing</a><a class="text-[#2e3d8e] dark:text-blue-400 font-medium hover:underline underline-offset-4 flex items-center gap-2" href="/file-sharing-for-video-editors">File sharing for video editors</a></div></div>
          <div class="mt-16 p-8 md:p-10 rounded-[22px] bg-gradient-to-br from-[#1e3a5f] via-[#2e3d8e] to-[#1f295e] border border-[#2e3d8e]/40 text-white"><h2 class="!text-2xl !mt-0 !mb-3 !text-white">Send the video, keep the quality.</h2><p class="text-white/85 mb-8 max-w-lg">Deliver the original export while giving your recipient a convenient browser preview.</p><a class="inline-flex items-center justify-center px-5 py-3 rounded-[10px] bg-[#2e3d8e] hover:bg-[#1f295e] dark:bg-blue-600 dark:hover:bg-blue-700 !text-white !no-underline hover:!text-white font-bold transition-colors shadow-md" href="/">Start Sharing Free</a></div>
        </article>
      </main>
      <footer class="w-full mt-8 md:mt-12 pb-8 px-5 md:px-12 lg:px-20 mx-auto relative text-left"><div class="flex flex-col max-w-[1200px] mx-auto w-full bg-white dark:bg-[#0f111a] border border-slate-200 dark:border-[#1e2136] rounded-[32px] p-8 md:p-12 lg:p-16 shadow-[0_8px_30px_rgb(0,0,0,0.04)] dark:shadow-none"><div class="flex flex-col lg:flex-row w-full mb-8 lg:mb-12 gap-10 lg:gap-0"><div class="w-full lg:w-1/3 flex flex-col lg:pr-12"><div class="flex items-center gap-2 mb-3"><a class="flex shrink-0 hover:scale-[1.02] active:scale-95 transition-transform" href="/"><img alt="SendByCloud" class="h-[48px] w-auto object-contain dark:hidden" src="/assets/sbc-logo-white-3-CUqfX7cs.svg"><img alt="SendByCloud" class="h-[48px] w-auto object-contain hidden dark:block" src="/assets/sbc-logo-dark-3-D2cow1uz.svg"></a></div><p class="text-slate-500 dark:text-gray-400 text-[14px] font-medium leading-relaxed max-w-[260px]">A clean cloud delivery platform for sending large files, previewing work, and managing access with confidence.</p></div><div class="w-full lg:w-2/3 grid grid-cols-2 sm:grid-cols-4 gap-8 lg:gap-12 justify-items-start lg:justify-items-end"><div class="flex flex-col gap-3 w-full lg:max-w-[140px]"><h4 class="text-[11px] font-black uppercase tracking-widest text-slate-900 dark:text-white">Product</h4><ul class="flex flex-col gap-2"><li><a href="https://www.sendbycloud.com/send-large-files" class="text-slate-500 hover:text-slate-900 dark:text-gray-400 dark:hover:text-white text-[13px] font-medium transition-colors">Send Large Files</a></li><li><a href="https://www.sendbycloud.com/secure-file-sharing" class="text-slate-500 hover:text-slate-900 dark:text-gray-400 dark:hover:text-white text-[13px] font-medium transition-colors">Secure File Sharing</a></li><li><a href="https://www.sendbycloud.com/send-large-video-files" class="text-slate-500 hover:text-slate-900 dark:text-gray-400 dark:hover:text-white text-[13px] font-medium transition-colors">Send Large Video Files</a></li><li><a href="https://www.sendbycloud.com/video-file-sharing" class="text-slate-500 hover:text-slate-900 dark:text-gray-400 dark:hover:text-white text-[13px] font-medium transition-colors">Video File Sharing</a></li><li><a href="https://www.sendbycloud.com/password-protected-file-sharing" class="text-slate-500 hover:text-slate-900 dark:text-gray-400 dark:hover:text-white text-[13px] font-medium transition-colors">Password Protected File Sharing</a></li><li><a href="https://www.sendbycloud.com/expire-and-one-time-download" class="text-slate-500 hover:text-slate-900 dark:text-gray-400 dark:hover:text-white text-[13px] font-medium transition-colors">Expire and One Time Download</a></li><li><a href="https://www.sendbycloud.com/audio-file-sharing" class="text-slate-500 hover:text-slate-900 dark:text-gray-400 dark:hover:text-white text-[13px] font-medium transition-colors">Audio File Sharing</a></li></ul></div><div class="flex flex-col gap-3 w-full lg:max-w-[140px]"><h4 class="text-[11px] font-black uppercase tracking-widest text-slate-900 dark:text-white">Solutions</h4><ul class="flex flex-col gap-2"><li><a href="https://www.sendbycloud.com/file-sharing-for-video-editors" class="text-slate-500 hover:text-slate-900 dark:text-gray-400 dark:hover:text-white text-[13px] font-medium transition-colors">Video Editors</a></li><li><a href="https://www.sendbycloud.com/file-sharing-for-photographers" class="text-slate-500 hover:text-slate-900 dark:text-gray-400 dark:hover:text-white text-[13px] font-medium transition-colors">Photographers</a></li><li><a href="https://www.sendbycloud.com/file-sharing-for-agencies" class="text-slate-500 hover:text-slate-900 dark:text-gray-400 dark:hover:text-white text-[13px] font-medium transition-colors">Agencies</a></li></ul></div><div class="flex flex-col gap-3 w-full lg:max-w-[140px]"><h4 class="text-[11px] font-black uppercase tracking-widest text-slate-900 dark:text-white">Company</h4><ul class="flex flex-col gap-2"><li><a href="https://www.sendbycloud.com/blog" class="text-slate-500 hover:text-slate-900 dark:text-gray-400 dark:hover:text-white text-[13px] font-medium transition-colors">Blog</a></li><li><a href="https://www.sendbycloud.com/about" class="text-slate-500 hover:text-slate-900 dark:text-gray-400 dark:hover:text-white text-[13px] font-medium transition-colors">About Us</a></li><li><a href="https://www.sendbycloud.com/contact" class="text-slate-500 hover:text-slate-900 dark:text-gray-400 dark:hover:text-white text-[13px] font-medium transition-colors">Contact Us</a></li><li><button class="text-slate-500 hover:text-slate-900 dark:text-gray-400 dark:hover:text-white text-[13px] font-medium transition-colors text-left">Feedback</button></li></ul></div><div class="flex flex-col gap-3 w-full lg:max-w-[140px]"><h4 class="text-[11px] font-black uppercase tracking-widest text-slate-900 dark:text-white">Legal</h4><ul class="flex flex-col gap-2"><li><a href="https://www.sendbycloud.com/terms" class="text-slate-500 hover:text-slate-900 dark:text-gray-400 dark:hover:text-white text-[13px] font-medium transition-colors">Terms of Service</a></li><li><a href="https://www.sendbycloud.com/privacy" class="text-slate-500 hover:text-slate-900 dark:text-gray-400 dark:hover:text-white text-[13px] font-medium transition-colors">Privacy Policy</a></li><li><a href="https://www.sendbycloud.com/acceptable-use" class="text-slate-500 hover:text-slate-900 dark:text-gray-400 dark:hover:text-white text-[13px] font-medium transition-colors">Acceptable Use Policy</a></li><li><a href="https://www.sendbycloud.com/cookie-policy" class="text-slate-500 hover:text-slate-900 dark:text-gray-400 dark:hover:text-white text-[13px] font-medium transition-colors">Cookie Policy</a></li></ul></div></div></div><div class="w-full pt-8 border-t border-slate-200 dark:border-white/5 flex flex-col md:flex-row items-center justify-between gap-4"><p class="text-slate-400 dark:text-gray-500 text-[13px] font-medium">© 2026 SendByCloud. All rights reserved.</p></div></div><div class="hidden sm:flex fixed bottom-6 right-6 z-[200] flex-col items-end pointer-events-none"></div></footer>
    </div>`;
}
