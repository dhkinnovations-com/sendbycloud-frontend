/**
 * Static HTML injected into #root at build time for blog SEO (View Page Source).
 * Keep in sync with React article components under src/features/info/pages/blog/.
 */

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
    <article>
      <img src="${THUMB_BY_SLUG[a.slug].src}" alt="${THUMB_BY_SLUG[a.slug].alt}" width="1672" height="941" />
      <p>${a.category}</p>
      <h2><a href="/blog/${a.slug}">${a.title}</a></h2>
      <p>${a.summary}</p>
      <p>${a.readingTime} · <time datetime="${BLOG_PUBLISHED_DATE}">${BLOG_PUBLISHED_LABEL}</time></p>
    </article>`
    )
    .join('\n');

  return `
    <main>
      <h1>Send files with clarity and confidence.</h1>
      <p>Useful, straightforward guides for delivering large files, protecting access and giving every project a more professional handoff.</p>
      ${cards}
    </main>`;
}

export function getBlogArticleFilesHtml() {
  return `
    <main>
      <article>
        <p><a href="/blog">Blog</a> / Large file sharing</p>
        <h1>How to Send Files Too Large for Email</h1>
        <p>SendByCloud · <time datetime="${BLOG_PUBLISHED_DATE}">${BLOG_PUBLISHED_LABEL}</time> · 8 min read</p>
        <img src="/assets/blog/light/send-files-too-large-for-email-light-1200.webp" srcset="/assets/blog/light/send-files-too-large-for-email-light-480.webp 480w, /assets/blog/light/send-files-too-large-for-email-light-800.webp 800w, /assets/blog/light/send-files-too-large-for-email-light-1200.webp 1200w, /assets/blog/light/send-files-too-large-for-email-light.webp 1672w" sizes="(max-width: 640px) 100vw, (max-width: 1024px) 90vw, 1160px" width="1672" height="941" class="w-full h-full max-h-full object-contain dark:hidden block" alt="Send large files that are too large for email using a secure SendByCloud link" fetchpriority="high" decoding="async">
        <img src="/assets/blog/dark/send-files-too-large-for-email-dark-1200.webp" srcset="/assets/blog/dark/send-files-too-large-for-email-dark-480.webp 480w, /assets/blog/dark/send-files-too-large-for-email-dark-800.webp 800w, /assets/blog/dark/send-files-too-large-for-email-dark-1200.webp 1200w, /assets/blog/dark/send-files-too-large-for-email-dark.webp 1672w" sizes="(max-width: 640px) 100vw, (max-width: 1024px) 90vw, 1160px" width="1672" height="941" class="w-full h-full max-h-full object-contain hidden dark:block" alt="Send large files that are too large for email using a secure SendByCloud link" fetchpriority="high" decoding="async">
        <p>When an attachment exceeds an email provider's limit, a secure delivery link gives you a simpler and more professional way to send it.</p>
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
        <h2>Frequently asked questions</h2>
        <h3>Can the recipient access the files without creating an account?</h3>
        <p>The delivery link is designed for direct recipient access. Any password or download control selected by the sender still applies.</p>
        <h3>Can recipients preview files before downloading?</h3>
        <p>Supported file types can be previewed in the browser, helping recipients confirm the content before they download it.</p>
        <h3>How long do files remain available?</h3>
        <p>Guest uploads are retained for three days. Registered free-user files are retained for seven days under the current free offering.</p>
        <h3>Should I compress the files first?</h3>
        <p>Compression can keep a multi-file project together, but it is optional. For media, preserving the original file may be more important than reducing its size.</p>
        <p>Send the file, not the friction. <a href="/">Start Sharing Free</a></p>
        <p><a href="/blog">Back to Blog</a></p>
      </article>
    </main>`;
}

export function getBlogArticleVideosHtml() {
  return `
    <main>
      <article>
        <p><a href="/blog">Blog</a> / Video delivery</p>
        <h1>How to Send Large Videos Without Losing Quality</h1>
        <p>SendByCloud · <time datetime="${BLOG_PUBLISHED_DATE}">${BLOG_PUBLISHED_LABEL}</time> · 9 min read</p>
        <img src="/assets/blog/light/send-large-videos-without-losing-quality-light-1200.webp" srcset="/assets/blog/light/send-large-videos-without-losing-quality-light-480.webp 480w, /assets/blog/light/send-large-videos-without-losing-quality-light-800.webp 800w, /assets/blog/light/send-large-videos-without-losing-quality-light-1200.webp 1200w, /assets/blog/light/send-large-videos-without-losing-quality-light.webp 1672w" sizes="(max-width: 640px) 100vw, (max-width: 1024px) 90vw, 1160px" width="1672" height="941" class="w-full h-full max-h-full object-contain dark:hidden block" alt="Send and preview large videos without losing original video quality" fetchpriority="high" decoding="async">
        <img src="/assets/blog/dark/send-large-videos-without-losing-quality-dark-1200.webp" srcset="/assets/blog/dark/send-large-videos-without-losing-quality-dark-480.webp 480w, /assets/blog/dark/send-large-videos-without-losing-quality-dark-800.webp 800w, /assets/blog/dark/send-large-videos-without-losing-quality-dark-1200.webp 1200w, /assets/blog/dark/send-large-videos-without-losing-quality-dark.webp 1672w" sizes="(max-width: 640px) 100vw, (max-width: 1024px) 90vw, 1160px" width="1672" height="941" class="w-full h-full max-h-full object-contain hidden dark:block" alt="Send and preview large videos without losing original video quality" fetchpriority="high" decoding="async">
        <p>Deliver the original video file while giving your client or collaborator a convenient browser preview before downloading.</p>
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
        <p>Deliver the full picture. <a href="/">Start Sharing Free</a></p>
        <p><a href="/blog">Back to Blog</a></p>
      </article>
    </main>`;
}
