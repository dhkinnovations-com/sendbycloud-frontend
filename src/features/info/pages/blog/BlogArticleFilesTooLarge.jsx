import React from 'react';
import { Link } from 'react-router-dom';
import BlogArticleLayout from './BlogArticleLayout';
import { BlogCallout, BlogStepList } from './blogComponents';
import { BLOG_IMAGE_FILES_TOO_LARGE } from './blogImages';

const CANONICAL = 'https://www.sendbycloud.com/blog/how-to-send-files-too-large-for-email';

const TOC = [
  { id: 'why', label: 'Why email struggles' },
  { id: 'better-way', label: 'A better approach' },
  { id: 'steps', label: 'Send with SendByCloud' },
  { id: 'controls', label: 'Choose access controls' },
  { id: 'tips', label: 'Delivery tips' },
  { id: 'faq', label: 'Questions' },
];

const STEPS = [
  {
    title: 'Choose the files',
    body: 'Open SendByCloud and select the documents, videos, images, audio or project archives you want to deliver. Keep related files together so the recipient receives one coherent package.',
  },
  {
    title: 'Review the selection',
    body: 'Check filenames and sizes before starting the upload. Clear filenames make the delivery easier to understand and reduce follow-up questions.',
  },
  {
    title: 'Set the delivery controls',
    body: 'Choose a password, expiry date or one-time download when the delivery requires tighter access. Use only the controls that match the project.',
  },
  {
    title: 'Upload and create the link',
    body: 'Let the upload complete and copy the generated delivery link. Keep the page open until SendByCloud confirms the delivery is ready.',
  },
  {
    title: 'Share the link',
    body: 'Add the link to your email or message with a short explanation of what the package contains. If you set a password, share it through a separate channel when appropriate.',
  },
  {
    title: 'Follow the delivery',
    body: 'Use the available activity information to see how the delivery is progressing. This gives you useful confirmation without repeatedly asking the recipient.',
  },
];

const faqs = [
  {
    question: 'Can the recipient access the files without creating an account?',
    answer:
      'The delivery link is designed for direct recipient access. Any password or download control selected by the sender still applies.',
  },
  {
    question: 'Can recipients preview files before downloading?',
    answer:
      'Supported file types can be previewed in the browser, helping recipients confirm the content before they download it.',
  },
  {
    question: 'How long do files remain available?',
    answer:
      'Guest uploads are retained for three days. Registered free-user files are retained for seven days under the current free offering.',
  },
  {
    question: 'Should I compress the files first?',
    answer:
      'Compression can keep a multi-file project together, but it is optional. For media, preserving the original file may be more important than reducing its size.',
  },
];

const BlogArticleFilesTooLarge = () => (
  <BlogArticleLayout
    seoTitle="How to Send Files Too Large for Email | SendByCloud"
    metaDescription="Learn how to send files too large for email using a secure delivery link with previews, password protection, expiry and activity tracking."
    ogTitle="How to Send Files Too Large for Email"
    ogDescription="A practical guide to sharing large files through a secure delivery link."
    canonical={CANONICAL}
    category="Large file sharing"
    readingTime="8 min read"
    headline="How to Send Files Too Large for Email"
    dek="When an attachment exceeds an email provider's limit, a secure delivery link gives you a simpler and more professional way to send it."
    featuredImage={BLOG_IMAGE_FILES_TOO_LARGE}
    toc={TOC}
    faqs={faqs}
    ctaTitle="Send the file, not the friction."
    ctaDescription="Create a clear delivery link with previews and practical access controls."
  >
    <p>
      Large files are part of everyday work: a video export, a high-resolution photo collection, a presentation, a design
      package or a project archive. Email is excellent for conversation, but attachments were built for smaller documents.
      Once a file crosses the provider&apos;s limit, the message may be rejected or the sender may be pushed towards an
      awkward workaround.
    </p>

    <p>
      A file-delivery link separates the message from the file itself. You upload the original files once, create a
      shareable link and send that link through email, messaging or your project-management tool. The recipient opens a
      clean delivery page, previews supported content and downloads the files.
    </p>

    <h2 id="why">Why large email attachments become difficult</h2>
    <p>
      Email systems apply attachment limits to keep mailboxes and delivery infrastructure manageable. Encoding can also
      make an attachment larger while it travels through email. Even when your own provider accepts the message, the
      recipient&apos;s provider may use a different limit.
    </p>
    <p>
      Breaking a project into several emails creates a second problem: files lose their context. Recipients have to collect
      different attachments, work out which version is current and confirm whether every part arrived.
    </p>
    <BlogCallout>
      <strong>The practical shift:</strong> send the conversation by email and deliver the files through one organised
      link.
    </BlogCallout>

    <h2 id="better-way">What makes a file-delivery link better?</h2>
    <p>
      A well-designed delivery link gives the recipient one destination for the complete package. It can also add controls
      that ordinary attachments do not provide:
    </p>
    <ul>
      <li>Browser previews for supported file types</li>
      <li>Password protection for sensitive deliveries</li>
      <li>An expiry date for time-limited access</li>
      <li>A one-time download option for a controlled handoff</li>
      <li>Delivery activity that helps the sender understand what happened</li>
    </ul>
    <p>
      SendByCloud is built around this delivery workflow. Guests can upload up to 7 GB with three-day retention.
      Registered free users receive 30 GB of usable account storage, with files retained for seven days.
    </p>

    <h2 id="steps">How to send large files with SendByCloud</h2>
    <BlogStepList steps={STEPS} />
    <p>
      Ready to deliver a large project? Visit <Link to="/send-large-files">Send Large Files</Link> for the complete
      SendByCloud workflow.
    </p>

    <h2 id="controls">Choose the right access controls</h2>
    <h3>Password protection</h3>
    <p>
      A password adds a layer between the link and the files. It is useful for client work, internal documents and
      unreleased material. Choose a strong, unique password and avoid placing it beside the link in a public message.
    </p>
    <h3>Link expiry</h3>
    <p>
      Expiry is helpful when a link is intended for a specific review window or handoff period. It limits how long the
      delivery remains available and helps keep old links from circulating indefinitely.
    </p>
    <h3>One-time download</h3>
    <p>
      A one-time download can support a tightly controlled delivery. Explain the setting to the recipient in advance so
      they download from the device where they want to keep the file.
    </p>
    <p>
      Learn more about these options on the <Link to="/secure-file-sharing">Secure File Sharing</Link> page.
    </p>

    <h2 id="tips">Tips for a professional delivery</h2>
    <ul>
      <li>
        Use descriptive filenames such as <em>Client_Project_Final_2026-10-03.mov</em>.
      </li>
      <li>Remove outdated drafts before uploading.</li>
      <li>Group supporting material into clearly named folders before creating an archive.</li>
      <li>Tell the recipient the total package size so they can choose a suitable connection.</li>
      <li>State the expiry date in the delivery message.</li>
      <li>Keep your message short and tell the recipient what action you need from them.</li>
    </ul>
  </BlogArticleLayout>
);

export default BlogArticleFilesTooLarge;
