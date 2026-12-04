import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import PrerenderAwareHelmet from '../../../shared/components/PrerenderAwareHelmet';
import Footer from '../../../shared/components/Footer';
import { buildFaqJsonLd } from './product/productPageUi';
import './product/styles/shared.css';
import './product/styles/filePreview.css';

const FAQ_ITEMS = [
  {
    q: 'Which types of files can I preview with SendByCloud?',
    a: 'SendByCloud supports browser previews for compatible videos, images, audio, PDFs and documents. Availability depends on the file format.',
  },
  {
    q: "What happens if my file doesn't support browser preview?",
    a: "The file won't have a browser preview. Whether the recipient can download it depends on the transfer's download settings.",
  },
  {
    q: 'Do recipients need to install an application?',
    a: 'No separate application is required to preview supported files. Recipients can open the delivery link in their browser, subject to any access restrictions.',
  },
  {
    q: 'Why might a video preview take time to appear?',
    a: 'Some videos need processing before browser playback becomes available. Supported videos can be watched once their previews are ready.',
  },
];

const audioWaveHeights = [14, 29, 40, 18, 45, 23, 36, 17, 39, 24, 11, 28, 44, 19, 32, 15];
const cardAudioHeights = [12, 26, 44, 31, 55, 19, 36, 48, 21, 33, 51, 17];

const FilePreview = () => {
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  return (
    <>
      <PrerenderAwareHelmet canonical="https://www.sendbycloud.com/file-preview">
        <title>Preview Files Online Before You Share | SendByCloud</title>
        <meta
          name="description"
          content="Preview supported videos, images, audio, PDFs and documents in your browser before sharing or downloading."
        />
        <link rel="canonical" href="https://www.sendbycloud.com/file-preview" />
        <meta name="robots" content="noindex, nofollow" />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(buildFaqJsonLd(FAQ_ITEMS)) }}
        />
      </PrerenderAwareHelmet>

      <div className="pl-page pl-page--preview">
        <main id="top">
          <section className="hero">
            <div className="wrap hero-layout">
              <div>
                <div className="eyebrow">FILE PREVIEWS</div>
                <h1>
                  Preview Files Online <span>Before You Share or Download</span>
                </h1>
                <p className="hero-intro">
                  A video, a photograph, a presentation or an important document. Whatever you&apos;re sharing, being able
                  to see the content first makes the experience easier for everyone.
                </p>
                <p>
                  SendByCloud brings supported file previews directly into your browser. Check what you&apos;ve uploaded
                  before sharing the link, or let recipients explore videos, images, audio, PDFs and compatible documents
                  before downloading the originals.
                </p>
                <Link to="/" className="btn primary pl-btn-link">
                  Start Sharing Files ↗
                </Link>
              </div>
              <div className="artboard">
                <div className="floatmark">Four preview experiences</div>
                <div className="folder-shell" aria-label="Conceptual preview collage, not actual product UI">
                  <div className="shell-top">
                    <span>Shared files</span>
                    <span className="windowdots">
                      <i />
                      <i />
                      <i />
                    </span>
                  </div>
                  <div className="files-mini">
                    <div className="mini video">
                      <div className="mount" />
                      <span className="play">▶</span>
                      <span className="minilabel">Video</span>
                    </div>
                    <div className="mini image">
                      <div className="sun" />
                      <div className="mount" />
                      <span className="minilabel">Images</span>
                    </div>
                    <div className="mini audio">
                      <div className="wave">
                        {audioWaveHeights.map((h, idx) => (
                          <i key={idx} style={{ '--h': `${h}px` }} />
                        ))}
                      </div>
                      <span className="minilabel">Audio</span>
                    </div>
                    <div className="mini document">
                      <div className="sheet">
                        <i />
                        <i />
                        <i />
                        <i />
                      </div>
                      <span className="minilabel">PDF / Docs</span>
                    </div>
                  </div>
                </div>
                <div className="visualfoot">Illustrative concept · final visuals and UI to be approved</div>
              </div>
            </div>
          </section>

          <section className="band" id="senders">
            <div className="wrap two">
              <div className="copy">
                <div className="eyebrow">BEFORE SHARING</div>
                <h2>Check Your Files Before Sending the Link</h2>
                <p>You&apos;ve uploaded several files and want to make sure everything is ready to share.</p>
                <p>
                  SendByCloud lets you open supported files for a quick review after uploading. You can check a presentation,
                  look at a photograph or watch a supported video to make sure you&apos;ve selected the right content.
                </p>
                <p>
                  It&apos;s a useful final check, especially when you&apos;re putting several different files into one
                  delivery.
                </p>
              </div>
              <div className="scene sender">
                <div className="stack" aria-label="Conceptual uploaded file check">
                  <div className="sheet-card" />
                  <div className="sheet-card two">
                    <div className="line" />
                    <div className="line" style={{ width: '80%' }} />
                    <div className="line" style={{ width: '58%' }} />
                  </div>
                  <span className="checkmark">✓</span>
                </div>
              </div>
            </div>
          </section>

          <section className="band soft" id="recipients">
            <div className="wrap two">
              <div className="scene recipient">
                <div className="recipient-box" aria-label="Conceptual recipient browser preview">
                  <div className="preview-image" />
                  <div className="bars">
                    <i />
                    <i style={{ width: '75%' }} />
                  </div>
                </div>
              </div>
              <div className="copy">
                <div className="eyebrow">BEFORE DOWNLOADING</div>
                <h2>Let Recipients Explore What&apos;s Been Shared</h2>
                <p>For someone receiving a collection of files, a preview can help them find what they need.</p>
                <p>
                  A client might open a PDF to check a particular page. Someone receiving event photographs may want to look
                  through the images, while a friend might prefer to listen to a recording directly.
                </p>
                <p>
                  SendByCloud&apos;s delivery page brings these supported previews together in the browser. Recipients can
                  access compatible files without opening them in separate applications.
                </p>
                <p>Original files remain available to download when you&apos;ve enabled that option.</p>
              </div>
            </div>
          </section>

          <section className="band" id="types">
            <div className="wrap">
              <div className="type-heading">
                <div className="eyebrow">SUPPORTED PREVIEW CATEGORIES</div>
                <h2>Different Files, Different Ways to Preview</h2>
                <p>
                  SendByCloud supports browser previews across several file categories. How each preview works depends on the
                  format.
                </p>
              </div>
              <div className="typegrid">
                <article className="typecard">
                  <div className="typevisual">
                    <div className="feature-art vid-art">
                      <span className="play-ring">▶</span>
                    </div>
                  </div>
                  <div className="typecopy">
                    <h3>Watch Videos</h3>
                    <p>
                      Play supported videos directly in your browser once processing is complete. Recipients can check a
                      recording or watch a shared video without first downloading the original file.
                    </p>
                  </div>
                </article>
                <article className="typecard">
                  <div className="typevisual">
                    <div className="feature-art img-art">
                      <span className="sun" />
                    </div>
                  </div>
                  <div className="typecopy">
                    <h3>View Images</h3>
                    <p>
                      Open supported photographs and graphics to see what&apos;s been shared. It&apos;s useful for checking
                      individual images or browsing through a collection.
                    </p>
                  </div>
                </article>
                <article className="typecard">
                  <div className="typevisual">
                    <div className="feature-art audio-art">
                      <div className="bars">
                        {cardAudioHeights.map((h, idx) => (
                          <i key={idx} style={{ '--h': `${h}px` }} />
                        ))}
                      </div>
                    </div>
                  </div>
                  <div className="typecopy">
                    <h3>Listen to Audio</h3>
                    <p>
                      Use the browser audio player to listen to supported recordings and audio files. Recipients can hear the
                      content before deciding whether to download it.
                    </p>
                  </div>
                </article>
                <article className="typecard">
                  <div className="typevisual">
                    <div className="pdf-art">
                      <strong>PDF</strong>
                      <i />
                      <i />
                      <i />
                      <i style={{ width: '55%' }} />
                    </div>
                  </div>
                  <div className="typecopy">
                    <h3>Read PDFs and Documents</h3>
                    <p>
                      Open supported PDFs and compatible documents in your browser. This makes it convenient to check a
                      report, presentation or shared document without needing to open the original in another application.
                    </p>
                  </div>
                </article>
              </div>
              <p className="shortnote" style={{ marginTop: 24 }}>
                Preview support varies by file format. Some files need processing, and formats that aren&apos;t supported may
                not be available for browser viewing.
              </p>
            </div>
          </section>

          <section className="band">
            <div className="wrap">
              <div className="comparison">
                <div>
                  <div className="eyebrow" style={{ color: '#b9c8ff' }}>
                    A USEFUL DISTINCTION
                  </div>
                  <h2>Understanding Previews and Original Files</h2>
                  <p>Browser previews and original files serve different purposes.</p>
                  <p>
                    A preview is prepared for convenient viewing. For example, a video may be streamed at a different
                    resolution or bitrate, while a document&apos;s appearance may differ from how it looks in its original
                    application.
                  </p>
                  <p>When downloading is enabled, recipients can retrieve the original uploaded file separately.</p>
                  <p>
                    If you&apos;re delivering a large original video, you can find more information on our{' '}
                    <Link className="linktext" to="/send-large-video-files">
                      Send Large Video Files
                    </Link>{' '}
                    page.
                  </p>
                </div>
                <div className="versus" aria-label="Conceptual preview versus original illustration">
                  <div className="tile">
                    <span className="big" aria-hidden="true">
                      ▣
                    </span>
                    <strong>Preview</strong>
                    <br />
                    <small>Browser viewing</small>
                  </div>
                  <div className="tile">
                    <span className="big" aria-hidden="true">
                      ⇩
                    </span>
                    <strong>Original file</strong>
                    <br />
                    <small>Download when allowed</small>
                  </div>
                </div>
              </div>
            </div>
          </section>

          <section className="band soft">
            <div className="wrap two">
              <div className="copy">
                <div className="eyebrow">OPTIONAL SHARING CONTROLS</div>
                <h2>Share for Viewing When That&apos;s All They Need</h2>
                <p>Sometimes you want someone to review a file without offering the usual download option.</p>
                <p>
                  SendByCloud&apos;s Restrict Downloads setting is available for every file type. Recipients can still preview
                  supported formats according to the transfer&apos;s access settings.
                </p>
                <p>
                  Restricting downloads doesn&apos;t make unsupported formats previewable, and it cannot prevent every form of
                  copying, including screenshots or screen recordings.
                </p>
                <p>
                  For additional sharing controls, explore{' '}
                  <Link className="linktext" to="/secure-file-sharing">
                    Secure File Sharing
                  </Link>
                  .
                </p>
              </div>
              <div className="scene" aria-label="Conceptual controlled preview illustration">
                <svg width="235" height="210" viewBox="0 0 235 210" aria-hidden="true">
                  <rect x="8" y="13" width="219" height="179" rx="19" fill="#fff" stroke="#dbe2f5" strokeWidth="2" />
                  <rect x="28" y="32" width="179" height="108" rx="12" fill="#e2eaff" />
                  <path d="M29 136 L78 62 L114 119 L148 75 L207 137Z" fill="#99aed7" />
                  <circle cx="115" cy="81" r="22" fill="#fff" />
                  <path d="M110 69 L127 81 L110 93Z" fill="#4a5bd9" />
                  <rect x="36" y="155" width="76" height="9" rx="5" fill="#d9e0f1" />
                  <circle cx="186" cy="161" r="18" fill="#f6e7e7" />
                  <path
                    d="M176 151L195 170M195 151L176 170"
                    stroke="#bb6b72"
                    strokeWidth="3"
                    strokeLinecap="round"
                  />
                </svg>
              </div>
            </div>
          </section>

          <section className="band" id="faq">
            <div className="wrap faq">
              <div className="type-heading">
                <div className="eyebrow">HELPFUL ANSWERS</div>
                <h2>Frequently Asked Questions</h2>
              </div>
              {FAQ_ITEMS.map((item) => (
                <details key={item.q}>
                  <summary>{item.q}</summary>
                  <p>{item.a}</p>
                </details>
              ))}
            </div>
          </section>

          <section className="last">
            <div className="wrap">
              <div className="end-box">
                <div className="copy">
                  <div className="eyebrow">FILE PREVIEWS</div>
                  <h2>Ready to Take a Closer Look?</h2>
                  <p>
                    From checking an uploaded document to watching a shared video, SendByCloud makes it convenient to explore
                    supported files through your browser.
                  </p>
                  <div className="cta-set">
                    <Link to="/" className="button pl-btn-link">
                      Start Sharing Files <span aria-hidden="true">↗</span>
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </section>
        </main>
      </div>

      <Footer />
    </>
  );
};

export default FilePreview;