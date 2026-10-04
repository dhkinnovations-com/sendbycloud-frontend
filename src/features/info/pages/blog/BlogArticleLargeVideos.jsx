import React from 'react';
import { Link } from 'react-router-dom';
import BlogArticleLayout from './BlogArticleLayout';
import { BlogCallout, BlogStepList } from './blogComponents';
import { BLOG_IMAGE_LARGE_VIDEOS } from './blogImages';

const CANONICAL = 'https://www.sendbycloud.com/blog/how-to-send-large-videos-without-losing-quality';

const TOC = [
  { id: 'quality', label: 'Where quality is lost' },
  { id: 'workflow', label: 'The right workflow' },
  { id: 'steps', label: 'Send with SendByCloud' },
  { id: 'creative', label: 'For creative teams' },
  { id: 'protect', label: 'Protect the delivery' },
  { id: 'faq', label: 'Questions' },
];

const STEPS = [
  {
    title: 'Export the correct master',
    body: 'Confirm the required resolution, codec, audio layout and filename before uploading. A clear filename prevents the final master from being confused with an earlier review copy.',
  },
  {
    title: 'Upload the original video',
    body: 'Select the exported file in SendByCloud. Guests can upload up to 7 GB with three-day retention, while registered free users receive 30 GB of usable account storage with seven-day retention.',
  },
  {
    title: 'Allow the preview to prepare',
    body: 'SendByCloud creates a streaming-friendly preview for supported video. The preview is for convenient browser viewing; it does not replace the original file provided for download.',
  },
  {
    title: 'Choose access controls',
    body: 'Add password protection, an expiry date or one-time download when the project calls for controlled access. Confirm the review window with your recipient before setting a short expiry.',
  },
  {
    title: 'Share the delivery link',
    body: 'Send the link with the project name, version, requested action and deadline. Tell the recipient whether they should review the preview or download the original master.',
  },
  {
    title: 'Monitor the handoff',
    body: 'Use available delivery activity to follow the handoff and time your follow-up appropriately.',
  },
];

const faqs = [
  {
    question: 'Does the browser preview reduce the original video quality?',
    answer:
      'The preview may use a streaming-friendly version for browser playback. The recipient downloads the original file you uploaded, preserving that source for the final handoff.',
  },
  {
    question: 'Should I compress the video before uploading?',
    answer:
      'If the recipient needs the master, upload the approved original export. Create a smaller version only when it is genuinely part of your review or delivery plan.',
  },
  {
    question: 'Can I protect a video delivery with a password?',
    answer: 'Yes. SendByCloud supports password protection along with expiry and one-time download controls.',
  },
  {
    question: 'What should I include in the delivery message?',
    answer:
      'Include the project name, version, file size, the action you need, the deadline and any expiry or password instructions.',
  },
];

const BlogArticleLargeVideos = () => (
  <BlogArticleLayout
    seoTitle="How to Send Large Videos Without Losing Quality | SendByCloud"
    metaDescription="Learn how to share large video files while preserving the original quality and giving recipients a convenient browser preview."
    ogTitle="How to Send Large Videos Without Losing Quality"
    ogDescription="Deliver the original video file with a convenient browser preview."
    canonical={CANONICAL}
    category="Video delivery"
    readingTime="9 min read"
    headline="How to Send Large Videos Without Losing Quality"
    dek="Deliver the original video file while giving your client or collaborator a convenient browser preview before downloading."
    featuredImage={BLOG_IMAGE_LARGE_VIDEOS}
    toc={TOC}
    faqs={faqs}
    ctaTitle="Deliver the full picture."
    ctaDescription="Give recipients a convenient preview and the original video file in one professional delivery."
  >
    <p>
      A polished video can be several gigabytes—or far more—once it is exported at full resolution. Sending it through a
      channel designed for casual messaging may produce a smaller, more convenient copy, but that copy may not preserve
      the detail, bitrate or format your project requires.
    </p>

    <p>
      The simplest principle is this: upload the original file to a delivery platform, let the recipient preview it in the
      browser and provide the original file as the download. This keeps convenience and quality in the same workflow.
    </p>

    <h2 id="quality">Where video quality can be lost</h2>
    <p>
      Many communication platforms optimise video for quick viewing. They may reduce resolution, lower bitrate, change the
      codec or strip part of the original metadata. That can be useful for casual sharing, but it is a poor fit for final
      masters, client approvals, broadcast assets and footage intended for further editing.
    </p>
    <p>
      Email brings a different limitation: the original video often exceeds attachment limits. Splitting an export into
      several pieces also creates friction for the recipient.
    </p>
    <BlogCallout>
      <strong>Preview and download serve different jobs.</strong> A streaming-friendly browser preview helps someone review
      the video quickly. The original uploaded file remains the version they should download when full quality matters.
    </BlogCallout>

    <h2 id="workflow">A better large-video workflow</h2>
    <p>
      Use one delivery page that clearly identifies the project and file. Your recipient should be able to open the link,
      confirm the content through a preview and download the original upload when ready.
    </p>
    <p>This workflow is especially useful for:</p>
    <ul>
      <li>Client review and final delivery</li>
      <li>Video editors sending masters or proxies</li>
      <li>Production teams handing off footage</li>
      <li>Agencies delivering campaign assets</li>
      <li>Creators sharing long-form or high-resolution work</li>
    </ul>

    <h2 id="steps">How to send a large video with SendByCloud</h2>
    <BlogStepList steps={STEPS} />
    <p>
      Explore the dedicated <Link to="/send-large-video-files">Send Large Video Files</Link> workflow for more details.
    </p>

    <h2 id="creative">A practical workflow for video editors and agencies</h2>
    <h3>Separate review versions from final masters</h3>
    <p>
      Label review exports and final-delivery files distinctly. Include the date or version number, and reserve “final
      master” for the approved file. This makes the delivery easier to understand months later.
    </p>
    <h3>Include supporting assets</h3>
    <p>
      If the handoff includes captions, thumbnails, audio stems, project notes or usage instructions, group them with the
      video in the same delivery. Use a simple folder structure and avoid unexplained abbreviations.
    </p>
    <h3>Set expectations in the message</h3>
    <p>
      Tell the recipient the approximate download size and whether the browser preview represents the intended colour,
      audio and resolution accurately enough for their review. Critical technical approval should refer to the downloaded
      original.
    </p>
    <p>
      For profession-specific guidance, visit{' '}
      <Link to="/file-sharing-for-video-editors">File Sharing for Video Editors</Link>.
    </p>

    <h2 id="protect">Protecting unreleased video</h2>
    <p>
      Unreleased campaigns, films, client footage and internal recordings benefit from deliberate access settings. A password
      limits casual access if the link is forwarded. Expiry closes a delivery after the intended review period. One-time
      download can support a tightly controlled handoff.
    </p>
    <p>
      Controls work best when paired with a clear process. Share passwords separately when appropriate, confirm the intended
      recipient and choose a retention window that leaves enough time for their schedule. Review the available options on{' '}
      <Link to="/secure-file-sharing">Secure File Sharing</Link>.
    </p>
  </BlogArticleLayout>
);

export default BlogArticleLargeVideos;
