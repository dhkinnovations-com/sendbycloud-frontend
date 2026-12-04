import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import PrerenderAwareHelmet from '../../../shared/components/PrerenderAwareHelmet';
import Footer from '../../../shared/components/Footer';
import { buildFaqJsonLd } from './product/productPageUi';
import './product/styles/shared.css';
import './product/styles/sendLargeFiles.css';

const FAQ_ITEMS = [
  {
    q: 'Can I send large files without creating an account?',
    a: 'Yes. Guest transfers support up to 7 GB without registration. You can choose whether the transfer expires after 1 day or 3 days.',
  },
  {
    q: 'Can I send a 30 GB file for free?',
    a: 'A registered Free account provides 30 GB of total storage. You can use that allowance for a single 30 GB file if the required storage is available, or for multiple smaller files.',
  },
  {
    q: 'Does someone need a SendByCloud account to receive my files?',
    a: "No. Recipients can open the transfer link without registering. If you've added password protection, they'll need the correct password to access the delivery.",
  },
  {
    q: 'Can I share multiple files in one transfer?',
    a: 'Yes. You can group several files into one transfer, subject to the applicable size and storage allowances.',
  },
  {
    q: 'Can I restrict recipients from downloading shared files?',
    a: "Yes. Restrict Downloads removes the normal download option from the delivery page. However, it doesn't guarantee that files cannot be captured or copied through other methods.",
  },
  {
    q: 'What happens when my transfer expires?',
    a: 'The sharing link becomes unavailable, and the uploaded files are deleted from SendByCloud. Copies already downloaded by recipients remain on their devices.',
  },
];

const SendLargeFiles = () => {
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  return (
    <>
      <PrerenderAwareHelmet canonical="https://www.sendbycloud.com/send-large-files">
        <title>Send Large Files Online Free – Up to 30 GB | SendByCloud</title>
        <meta
          name="description"
          content="Send large files online for free. Share up to 7 GB without signing up or up to 30 GB with a registered free account. Create a secure link for easy sharing."
        />
        <link rel="canonical" href="https://www.sendbycloud.com/send-large-files" />
        <meta name="robots" content="index, follow" />
        <meta property="og:url" content="https://www.sendbycloud.com/send-large-files" />
        <meta property="og:image" content="https://www.sendbycloud.com/assets/social/sendbycloud-blog-social-1200x630-light.png" />
        <meta name="twitter:card" content="summary_large_image" />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              '@context': 'https://schema.org',
              '@type': 'BreadcrumbList',
              itemListElement: [
                { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://www.sendbycloud.com/' },
                {
                  '@type': 'ListItem',
                  position: 2,
                  name: 'Send Large Files',
                  item: 'https://www.sendbycloud.com/send-large-files',
                },
              ],
            }),
          }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(buildFaqJsonLd(FAQ_ITEMS)) }}
        />
      </PrerenderAwareHelmet>

      <div className="pl-page pl-page--send-large">
        <main id="top">
          <section className="hero">
            <div className="wrap hero-grid">
              <div>
                <div className="eyebrow">LARGE FILE TRANSFERS, SIMPLIFIED</div>
                <h1>
                  Send Large Files.
                  <br />
                  <span>Keep Delivery Simple.</span>
                </h1>
                <p className="lead">
                  Upload large files, share one link and give recipients a convenient way to access them. No need to
                  split files into smaller attachments or ask recipients to create an account.
                </p>
                <p className="lead">
                  Send up to 7 GB as a Guest, or register for 30 GB of total free storage. Preview supported content,
                  add password protection and choose how your files can be accessed.
                </p>
                <div className="hero-actions">
                  <Link to="/" className="btn primary pl-btn-link">
                    Start Sending Files <span aria-hidden="true">↗</span>
                  </Link>
                  <Link to="/register" className="btn outline pl-btn-link">
                    Create a Free Account
                  </Link>
                </div>
              </div>
              <div className="visual">
                <div aria-label="Illustrative conceptual file delivery card" className="preview">
                  <div className="preview-head">
                    <span className="dots">
                      <i />
                      <i />
                      <i />
                    </span>
                    <small>Illustrative file collection</small>
                  </div>
                  <div className="preview-body">
                    <div className="pre-title">
                      <span>Project delivery</span>
                      <span className="badge">Link ready</span>
                    </div>
                    <div className="file">
                      <span className="file-icon">🎬</span>
                      <span>
                        <b>final-video.mp4</b>
                        <small>Video file</small>
                      </span>
                      <span className="more">↗</span>
                    </div>
                    <div className="file">
                      <span className="file-icon">🖼️</span>
                      <span>
                        <b>brand-photos.zip</b>
                        <small>Project assets</small>
                      </span>
                      <span className="more">↗</span>
                    </div>
                    <div className="file">
                      <span className="file-icon">📄</span>
                      <span>
                        <b>project-notes.pdf</b>
                        <small>Document</small>
                      </span>
                      <span className="more">↗</span>
                    </div>
                    <div className="preview-foot">
                      <span aria-label="Visual controls" className="preview-actions">
                        <span aria-hidden="true" className="tiny-circle">
                          ◉
                        </span>
                        <span aria-hidden="true" className="tiny-circle">
                          ⌁
                        </span>
                        <span aria-hidden="true" className="tiny-circle">
                          ⇩
                        </span>
                      </span>
                      <span className="art-only-note">Concept visual · not actual interface</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>

          <section id="handoff">
            <div className="wrap split">
              <div className="split-text">
                <div className="eyebrow">FILE DELIVERY</div>
                <h2>Large Files, One Easy Handoff</h2>
                <p>
                  Videos, high-resolution photos, presentations and project folders can quickly become too large for an
                  email attachment.
                </p>
                <p>
                  SendByCloud lets you put those files into a transfer and share them through a single link. Recipients can
                  open the delivery in their browser, preview supported content and download the originals when downloads
                  are enabled.
                </p>
                <p>
                  Whether you&apos;re sharing personal files or delivering completed work to a client, everything stays
                  together in one place.
                </p>
              </div>
              <div className="recipient">
                <div
                  aria-label="Illustration showing several different file types collected into one digital bundle"
                  className="illustration-art art-bundle"
                  role="img"
                >
                  <div className="art-sheet art-sheet-back">
                    <span className="art-glyph">▤</span>
                    <span className="art-lines">
                      <i />
                      <i />
                      <i />
                    </span>
                  </div>
                  <div className="art-sheet art-sheet-middle">
                    <span className="art-glyph">▧</span>
                    <div className="art-photo">
                      <i />
                    </div>
                  </div>
                  <div className="art-sheet art-sheet-front">
                    <span className="art-glyph">▶</span>
                    <span className="art-wave" />
                  </div>
                  <span className="art-linkline" />
                  <span className="art-linkcircle">↗</span>
                </div>
              </div>
            </div>
          </section>

          <section id="how">
            <div className="wrap">
              <div className="sectionhead center">
                <div className="eyebrow">HOW IT WORKS</div>
                <h2>How to Send Large Files</h2>
              </div>
              <div className="steps">
                <article className="step">
                  <div className="step-num">01</div>
                  <h3>Upload Your Files</h3>
                  <p>Choose a single large file or add multiple files to the same transfer.</p>
                </article>
                <article className="step">
                  <div className="step-num">02</div>
                  <h3>Choose How to Share</h3>
                  <p>
                    Generate a transfer link or use the available email-sharing option. Apply password protection, expiry
                    and download settings as needed.
                  </p>
                </article>
                <article className="step">
                  <div className="step-num">03</div>
                  <h3>Click Create Transfer</h3>
                  <p>Start the upload. Once completed, your files are ready to share through the delivery link.</p>
                </article>
                <article className="step">
                  <div className="step-num">04</div>
                  <h3>Share with Your Recipient</h3>
                  <p>
                    Send the link to whoever needs the files. Recipients can access the delivery without registering,
                    subject to any restrictions you&apos;ve enabled.
                  </p>
                </article>
              </div>
              <div className="center" style={{ marginTop: 27 }}>
                <Link to="/" className="btn primary pl-btn-link">
                  Start a Transfer
                </Link>
              </div>
            </div>
          </section>

          <section className="soft" id="limits">
            <div className="wrap limit-grid">
              <div className="limits-head">
                <div className="eyebrow">FREE FILE TRANSFERS</div>
                <h2>Start Free. Know Your Limits.</h2>
                <p>You don&apos;t need a paid subscription to send files with SendByCloud.</p>
              </div>
              <article className="plan">
                <div className="type">Guest Transfer</div>
                <h3>Up to 7 GB</h3>
                <p>Send files without creating an account.</p>
                <ul>
                  <li>No registration required.</li>
                  <li>Choose a 1-day or 3-day expiry.</li>
                  <li>Share through a transfer link.</li>
                </ul>
                <Link to="/" className="btn outline pl-btn-link">
                  Send as Guest
                </Link>
              </article>
              <article className="plan featured">
                <div className="type">Registered Free</div>
                <h3>
                  30 GB <span>Total Storage</span>
                </h3>
                <p>Create a free account for more room to manage your transfers.</p>
                <ul>
                  <li>30 GB of total account storage.</li>
                  <li>Use the available space for one large file or several smaller files.</li>
                  <li>Transfers expire after 7 days.</li>
                </ul>
                <Link to="/register" className="btn primary pl-btn-link">
                  Create a Free Account
                </Link>
              </article>
              <p style={{ gridColumn: '1 / -1', color: '#5c6880', fontSize: 14, margin: 0 }}>
                SendByCloud is intended for temporary file delivery rather than permanent cloud backup. When a transfer
                expires, its link becomes unavailable and the uploaded files are deleted.
              </p>
            </div>
          </section>

          <section id="features">
            <div className="wrap">
              <div className="sectionhead center">
                <div className="eyebrow">DELIVERY CONTROLS</div>
                <h2>More Control Over Every Transfer</h2>
                <p>
                  Different files call for different sharing settings. SendByCloud gives you practical ways to manage
                  access without complicating the delivery process.
                </p>
              </div>
              <div className="features">
                {[
                  {
                    sym: '▶',
                    title: 'Preview Before Downloading',
                    text: "Let recipients check supported videos, images, audio, PDFs and compatible documents directly in their browser. They can download the original files when you've enabled downloads.",
                  },
                  {
                    sym: '🔑',
                    title: 'Password Protection',
                    text: "Add a password so recipients must enter the generated password before accessing the transfer. Useful when you're sharing personal documents, client work or files intended for a limited group.",
                  },
                  {
                    sym: '⇩',
                    title: 'Restrict Downloads',
                    text: 'Disable the normal download option when you want to limit how recipients save shared files. The setting is available for every file type, although browser previews depend on format compatibility. Download restrictions cannot prevent every form of copying or screen recording.',
                  },
                  {
                    sym: '①',
                    title: 'One-Time Downloads',
                    text: 'Allow one successfully completed download of a transfer. If a download is interrupted, the recipient can retry while the transfer remains active. After the permitted download completes, further downloads through that transfer are disabled.',
                  },
                  {
                    sym: '◷',
                    title: 'Link Expiry and Manual Deletion',
                    text: "Choose from the expiry options available for your transfer, or manually delete it when it's no longer needed. Once expired or deleted, the delivery link stops working and the uploaded files are removed from SendByCloud. Previously downloaded copies aren't affected.",
                  },
                ].map((f) => (
                  <article className="feature" key={f.title}>
                    <div className="feature-symbol">{f.sym}</div>
                    <h3>{f.title}</h3>
                    <p>{f.text}</p>
                  </article>
                ))}
              </div>
              <p style={{ marginTop: 18, fontSize: 14 }}>
                <Link to="/secure-file-sharing" style={{ color: '#4151d8', fontWeight: 700 }}>
                  Learn more about Secure File Sharing →
                </Link>
              </p>
            </div>
          </section>

          <section className="soft">
            <div className="wrap split">
              <div className="recipient">
                <div
                  aria-label="Concept illustration of a recipient viewing a video and a few related files within a delivery interface"
                  className="illustration-art art-recipient"
                  role="img"
                >
                  <div className="art-player">
                    <div className="art-sun" />
                    <div className="art-mountains">
                      <i />
                      <i />
                    </div>
                    <div className="art-play">▶</div>
                    <div className="art-progress">
                      <i />
                    </div>
                  </div>
                  <div className="art-document">
                    <span>▤</span>
                    <i />
                    <i />
                  </div>
                  <div className="art-image">
                    <span>▧</span>
                    <i />
                  </div>
                  <div aria-hidden="true" className="art-viewmark">
                    ✓
                  </div>
                </div>
              </div>
              <div className="split-text">
                <div className="eyebrow">RECIPIENT EXPERIENCE</div>
                <h2>One Link. A Better Way to Deliver.</h2>
                <p>A large-file transfer should be straightforward for the person receiving it, too.</p>
                <p>
                  Instead of searching through multiple attachments, recipients get a delivery page where they can see the
                  shared files, preview supported formats and download the originals when allowed.
                </p>
                <p>
                  You can include a finished video with its supporting documents, share a collection of photographs or
                  deliver several project files together.
                </p>
                <Link to="/send-large-video-files">
                  For video-specific transfers, explore Send Large Video Files.
                </Link>
              </div>
            </div>
          </section>

          <section id="faq">
            <div className="wrap">
              <div className="sectionhead center">
                <div className="eyebrow">COMMON QUESTIONS</div>
                <h2>Frequently Asked Questions</h2>
              </div>
              <div className="faqs">
                {FAQ_ITEMS.map((item) => (
                  <details key={item.q}>
                    <summary>{item.q}</summary>
                    <p>{item.a}</p>
                  </details>
                ))}
              </div>
            </div>
          </section>

          <section style={{ paddingTop: 20 }}>
            <div className="wrap">
              <div className="endcap">
                <div className="prototype-note">SENDBYCLOUD · SEND LARGE FILES</div>
                <h2>Ready to Send Your Files?</h2>
                <p>
                  Upload your files, choose the sharing settings that suit your delivery and send everything through one
                  link.
                </p>
                <div className="hero-actions">
                  <Link to="/" className="btn pl-btn-link">
                    Start Sending Files
                  </Link>
                  <Link to="/register" className="btn secondary pl-btn-link">
                    Create a Free Account
                  </Link>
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

export default SendLargeFiles;