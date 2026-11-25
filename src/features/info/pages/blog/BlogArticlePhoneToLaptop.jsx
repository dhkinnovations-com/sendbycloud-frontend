import React from 'react';
import { Link } from 'react-router-dom';
import BlogArticleLayout from './BlogArticleLayout';
import { BlogCallout, BlogStepList, BlogRelatedGuides } from './blogComponents';
import { BLOG_IMAGE_PHONE_TO_LAPTOP } from './blogImages';

const TOC = [
  { id: 'methods', label: 'Common transfer methods' },
  { id: 'alternative', label: 'A link-based alternative' },
  { id: 'steps', label: 'Send with SendByCloud' },
  { id: 'multiple', label: 'One upload, multiple devices' },
  { id: 'choose', label: 'Choosing the right method' },
];

const STEPS = [
  {
    title: 'Open SendByCloud on your phone',
    body: 'Launch SendByCloud in your phone’s browser and start a new transfer for the files you want on your laptop.',
  },
  {
    title: 'Choose the photos, videos or documents',
    body: 'Select the files you need to move. Keep related items together so everything arrives in one package.',
  },
  {
    title: 'Upload and create the shareable link',
    body: 'Upload the files and wait until the delivery is ready. Keep the page open until the upload finishes successfully.',
  },
  {
    title: 'Copy the transfer link',
    body: 'Email the link to yourself, save it in a note, or send it through another channel you can open on your laptop.',
  },
  {
    title: 'Open the link on your laptop and download',
    body: 'Open the delivery page on your Windows laptop or Mac, then download the files into the folder you want.',
  },
];

const BlogArticlePhoneToLaptop = () => (
  <BlogArticleLayout
    category="Device transfers"
    readingTime="7 min read"
    headline="How to Transfer Files From Phone to Laptop"
    dek="Move photos, videos and documents from iPhone or Android to a Windows laptop or Mac — with a cable, nearby sharing tools, or a browser-based transfer link."
    featuredImage={BLOG_IMAGE_PHONE_TO_LAPTOP}
    toc={TOC}
    ctaTitle="Your files, wherever you need them."
    ctaDescription="Upload once from your phone and open the same delivery link on your laptop."
  >
    <p>
      You have some files on your phone you need on your laptop. Maybe it’s photos from a recent trip, a video you want
      to edit, or documents you’ve been meaning to save somewhere else.
    </p>
    <p>
      The usual options are familiar: connect a cable, use AirDrop on Apple devices, or send the files to yourself on
      WhatsApp. But what if you want those same files on more than one computer, don’t have your cable nearby, or simply
      don’t want to keep sending files back and forth?
    </p>
    <p>
      This is where a transfer link helps. With <strong>SendByCloud</strong> you can upload selected files from your
      phone and download them on another device while the link is available. It works whether you use iPhone or Android,
      and a Windows laptop or Mac. The right method still depends on what you’re transferring and where it needs to go.
    </p>

    <h2 id="methods">How to transfer files from phone to laptop by various ways</h2>
    <p>
      There are several ways to move files between devices. Some work best when your phone and laptop are close by;
      others depend on the platforms you use.
    </p>
    <p>Here’s how the usual ways measure up.</p>

    <div className="my-8 overflow-x-auto rounded-2xl border border-slate-200 dark:border-zinc-800">
      <table className="w-full min-w-[640px] text-left text-[15px] md:text-[16px] border-collapse">
        <thead>
          <tr className="border-b border-slate-200 dark:border-zinc-700 bg-slate-100 dark:bg-zinc-900/80">
            <th className="px-4 py-3 font-bold text-slate-900 dark:text-white">Method</th>
            <th className="px-4 py-3 font-bold text-slate-900 dark:text-white">When it&apos;s useful</th>
            <th className="px-4 py-3 font-bold text-slate-900 dark:text-white">What to keep in mind</th>
          </tr>
        </thead>
        <tbody className="text-slate-600 dark:text-zinc-300">
          <tr className="border-b border-slate-200 dark:border-zinc-800 align-top">
            <td className="px-4 py-3 font-semibold text-slate-900 dark:text-white">USB cable</td>
            <td className="px-4 py-3">Transferring large collections of files directly to a computer.</td>
            <td className="px-4 py-3">
              Compatible data cable needed. There may be settings to change or import software to use.
            </td>
          </tr>
          <tr className="border-b border-slate-200 dark:border-zinc-800 align-top">
            <td className="px-4 py-3 font-semibold text-slate-900 dark:text-white">AirDrop</td>
            <td className="px-4 py-3">
              Photos, videos and documents shared with other Apple devices nearby.
            </td>
            <td className="px-4 py-3">Made for Apple, so it is not a general solution for Windows or Android.</td>
          </tr>
          <tr className="border-b border-slate-200 dark:border-zinc-800 align-top">
            <td className="px-4 py-3 font-semibold text-slate-900 dark:text-white">Quick Share</td>
            <td className="px-4 py-3">Wireless sharing between compatible Windows and Android devices.</td>
            <td className="px-4 py-3">Requires supported devices and some setup.</td>
          </tr>
          <tr className="align-top">
            <td className="px-4 py-3 font-semibold text-slate-900 dark:text-white">WhatsApp</td>
            <td className="px-4 py-3">Send a quick picture, video or document via a familiar chat.</td>
            <td className="px-4 py-3">
              Important files can get lost in conversations. Regular media sharing can compress photos or videos;
              sending supported files as documents can help keep original quality.
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <p>
      There’s a place for these methods. If you’re switching between devices, don’t have the right cable, or want an
      easier way to retrieve files later, a browser-based transfer is worth considering.
    </p>

    <h2 id="alternative">An easier alternative: SendByCloud</h2>
    <p>
      You can upload chosen files in your phone’s browser and generate a transfer link, instead of connecting devices or
      sending chat attachments. Open that link on another supported device — a Windows laptop, Mac or another phone.
    </p>
    <p>
      This approach is useful when you need to transfer files without USB, or share with someone in another location,
      because the devices do not have to be physically connected or nearby.
    </p>

    <h2 id="steps">How to send files with SendByCloud</h2>
    <p>
      You have a couple of documents on your phone and want them on your computer. You can create one transfer link
      instead of sending each attachment individually.
    </p>
    <BlogStepList steps={STEPS} />
    <p>
      You will need an internet connection, and you should keep the upload page open until the transfer completes. If you
      are sharing sensitive documents, consider password protection and other access settings — anyone with an
      unrestricted link may be able to open it.
    </p>
    <p>
      For large video deliveries, see our guide on{' '}
      <Link to="/blog/how-to-send-large-videos-without-losing-quality">
        sending large videos without losing quality
      </Link>
      .
    </p>

    <h2 id="multiple">One upload, multiple devices</h2>
    <p>
      Say you took photographs on a family trip. You want copies on your personal laptop, your office computer and maybe
      an external drive. Upload the photos once, save the link, then open it wherever you need another copy — at home, at
      work, or to share with family.
    </p>
    <p>
      Those downloaded copies stay on the devices that saved them, even after the original link expires.
    </p>
    <BlogCallout>
      <strong>Note:</strong> SendByCloud transfers are intended for temporary file delivery rather than permanent backup
      storage. Links may expire and some settings may prevent re-downloading. If you want to use the same link on several
      devices, make sure your transfer allows it and download the files before they expire.
    </BlogCallout>

    <h2 id="choose">Selecting the right method for your files</h2>
    <p>
      If you’re moving a whole phone gallery or hundreds of gigabytes of data, a cable or external storage device may be
      more practical. SendByCloud is another option for moving selected files between devices, sharing remotely, or
      retrieving them with a link — without a direct device connection.
    </p>
    <p>
      For permanent storage or automatic sync, a dedicated backup or cloud-storage service is better suited. If your file
      is too large for email, we have also written about{' '}
      <Link to="/blog/how-to-send-files-too-large-for-email">how to send files too large for email</Link>.
    </p>
    <p>
      Whatever method you choose, confirm the files transferred correctly before you delete the originals from your
      phone.
    </p>

    <BlogRelatedGuides
      links={[
        { label: 'How to send files too large for email', to: '/blog/how-to-send-files-too-large-for-email' },
        { label: 'How to send large videos without losing quality', to: '/blog/how-to-send-large-videos-without-losing-quality' },
        { label: 'Send large files', to: '/send-large-files' },
      ]}
    />
  </BlogArticleLayout>
);

export default BlogArticlePhoneToLaptop;
