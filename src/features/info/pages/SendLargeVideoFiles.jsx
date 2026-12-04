import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import PrerenderAwareHelmet from '../../../shared/components/PrerenderAwareHelmet';
import Footer from '../../../shared/components/Footer';
import { buildFaqJsonLd } from './product/productPageUi';
import './product/styles/shared.css';
import './product/styles/sendLargeVideo.css';

const FAQ_ITEMS = [
  {
    q: 'Do I need to compress my video before uploading it?',
    a: 'No. You can upload the original file, provided it fits within your available transfer or account storage allowance.',
  },
  {
    q: "What if the video preview isn't ready yet?",
    a: 'Browser previews for supported videos become available once processing is complete. Recipients can then watch the video without downloading the original file first.',
  },
  {
    q: 'What if I have subtitles or additional video exports to send?',
    a: 'You can include them with the main video in a single transfer, provided the combined files fit within your available allowance.',
  },
  {
    q: 'Does the recipient have to register to receive the video?',
    a: "No. Recipients can access the delivery link without creating an account, subject to the transfer's access settings.",
  },
];

const SendLargeVideoFiles = () => {
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  return (
    <>
      <PrerenderAwareHelmet canonical="https://www.sendbycloud.com/send-large-video-files">
        <title>Send Large Video Files Online | SendByCloud</title>
        <meta
          name="description"
          content="Send large video files online with secure links and browser previews. Recipients can preview supported videos before downloading the original file."
        />
        <link rel="canonical" href="https://www.sendbycloud.com/send-large-video-files" />
        <meta name="robots" content="index, follow" />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(buildFaqJsonLd(FAQ_ITEMS)) }}
        />
      </PrerenderAwareHelmet>

      <div className="pl-page pl-page--video">
        <main id="top">
        <section className="hero">
          <div className="wrap">
            <div className="eyebrow">LARGE VIDEO DELIVERY</div>
            <div className="copy">
              <h1>A Better Way to Deliver Large Video Files</h1>
              <p>
                Your video is finished. The next step is getting that file to the person who needs it, without making a
                smaller version just to send it.
              </p>
              <p>
                Send large video files through a SendByCloud transfer link. Recipients can preview supported videos in their
                browser before downloading the original, and you can include related project files in the same delivery.
              </p>
              <p className="action">
                <Link to="/" className="action-button pl-btn-link">
                  Send a Video
                </Link>
              </p>
              <hr />
            </div>
            <div className="film-art" role="img" aria-label="Abstract film still representing a video preview">
              <div className="mountain m1" />
              <div className="mountain m2" />
              <div className="mountain m3" />
              <span className="play-glyph">▶</span>
              <span className="scrubber" />
            </div>
            <div className="note">Illustrative video artwork · Not an application screenshot</div>
          </div>
        </section>

        <section className="scene-intro wrap" id="why">
          <h2>Made for the Files That Are Too Large to Attach</h2>
          <p>
            A high-resolution export can run into several gigabytes, especially when you&apos;re working with longer
            recordings or professional video formats.
          </p>
          <p>
            Email attachments aren&apos;t designed for files that large. And sending a compressed copy isn&apos;t always
            suitable when the recipient needs the original for editing, delivery or archiving.
          </p>
          <p>
            With SendByCloud, the uploaded video remains available as the original file for download, subject to the
            transfer&apos;s settings and availability period.
          </p>
        </section>

        <section className="scene" id="preview">
          <div className="wrap scene-grid">
            <div className="section-copy">
              <h2>The Original File and the Preview Have Different Jobs</h2>
              <p>A client receiving a large video may want to check its contents before downloading several gigabytes.</p>
              <p>
                For supported formats, SendByCloud prepares a browser preview that can be watched from the delivery page
                once processing is complete.
              </p>
              <p>
                The preview is intended for convenient viewing. Its resolution or bitrate may differ from the original
                video.
              </p>
              <p>When downloads are allowed, the recipient can download the actual file you uploaded.</p>
              <p>
                For a closer look at browser playback, see <Link to="/video-file-sharing">Video File Sharing</Link>.
              </p>
              <hr />
            </div>
            <div className="art">
              <div className="two-forms" aria-label="Conceptual preview and original file illustration">
                <div className="form-preview">
                  <span className="overline">BROWSER PREVIEW</span>
                  <div className="mini-play">▶</div>
                </div>
                <div className="form-original">
                  <span className="overline">ORIGINAL FILE</span>
                  <div className="file-fold">MP4</div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="scene" id="files">
          <div className="wrap scene-grid">
            <div className="section-copy">
              <h2>One Project. Not a Collection of Separate Links.</h2>
              <p>A final video delivery might include more than an MP4 file.</p>
              <p>
                Subtitles, alternative exports, reference photographs or a PDF with project notes may all belong to the same
                handoff.
              </p>
              <p>
                SendByCloud allows multiple files to be grouped into one transfer, so the recipient has one place to access
                the complete delivery.
              </p>
              <hr />
            </div>
            <div className="art">
              <div className="asset-stack" aria-label="Illustration of a video project and accompanying files">
                <div className="asset-main">
                  <span>▶</span>
                </div>
                <div className="asset-small a1">.SRT</div>
                <div className="asset-small a2">.PDF</div>
                <div className="asset-small a3">.JPG</div>
              </div>
            </div>
          </div>
        </section>

        <section className="timeline" id="limits">
          <div className="wrap">
            <div className="section-copy">
              <h2>Check the Available Space Before Sending</h2>
              <p>The size of your video determines which free transfer option will work.</p>
              <h3>Sending as a Guest</h3>
              <p>
                <strong>Up to 7 GB per transfer</strong>
              </p>
              <p>No registration is needed. You can choose a transfer expiry of 1 day or 3 days.</p>
              <h3>Sending with a Registered Free Account</h3>
              <p>
                <strong>30 GB of total account storage</strong>
              </p>
              <p>
                Use the available space for one large video or multiple files. Registered Free transfers expire after 7 days.
                The 30 GB allowance is shared across your account, not provided separately for every transfer.
              </p>
              <p className="action">
                <Link to="/" className="action-button pl-btn-link">
                  Start Sending Your Video
                </Link>
              </p>
              <hr />
            </div>
            <div className="art">
              <div className="limit-art" aria-label="Guest and registered Free transfer allowances">
                <div>
                  <small>GUEST</small>
                  <strong>7 GB</strong>
                  <span>per transfer</span>
                </div>
                <div>
                  <small>REGISTERED FREE</small>
                  <strong>30 GB</strong>
                  <span>total account storage</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="security">
          <div className="wrap scene-grid">
            <div className="section-copy">
              <h2>When the Video Isn&apos;t Ready for Everyone to Download</h2>
              <p>Sometimes the file is ready for final delivery. Sometimes it&apos;s only ready for review.</p>
              <p>
                You can apply password protection, Restrict Downloads, link expiry or a one-time download setting
                depending on the purpose of the transfer.
              </p>
              <p>
                These options help manage access through SendByCloud, though disabling downloads cannot prevent every form of
                copying.
              </p>
              <p>
                The individual controls are explained on our <Link to="/secure-file-sharing">Secure File Sharing</Link> page.
              </p>
              <hr />
            </div>
            <div className="art">
              <div className="security-art" aria-label="Illustration of sharing access controls">
                <span aria-hidden="true">⌁</span>
                <div className="orb">◈</div>
                <div className="orbit o1" />
                <div className="orbit o2" />
              </div>
            </div>
          </div>
        </section>

        <section className="faq">
          <div className="wrap">
            <h2>Frequently Asked Questions</h2>
            <div className="faq-list">
              {FAQ_ITEMS.map((item) => (
                <details key={item.q}>
                  <summary>{item.q}</summary>
                  <p>{item.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        <section className="end">
          <div className="wrap">
            <div className="section-copy">
              <h2>The Final File, Ready for Handoff</h2>
              <p>
                Whether it&apos;s an event recording, a completed edit or a high-resolution export, SendByCloud gives you a
                way to deliver the original video and its related files together.
              </p>
              <p className="action">
                <Link to="/" className="action-button pl-btn-link">
                  Send a Video
                </Link>
              </p>
            </div>
          </div>
        </section>
        </main>
      </div>

      <Footer />
    </>
  );
};

export default SendLargeVideoFiles;