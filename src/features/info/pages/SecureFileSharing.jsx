import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import PrerenderAwareHelmet from '../../../shared/components/PrerenderAwareHelmet';
import Footer from '../../../shared/components/Footer';
import { buildFaqJsonLd } from './product/productPageUi';
import './product/styles/shared.css';
import './product/styles/secureFileSharing.css';

const FAQ_ITEMS = [
  {
    q: 'Is SendByCloud secure for sharing private files?',
    a: "SendByCloud offers password protection, download restrictions and expiring links to help manage access to private files. These controls don't guarantee protection against every security risk or copying method.",
  },
  {
    q: 'Can I combine password protection with Restrict Downloads?',
    a: 'Yes. You can enable both settings on the same transfer. The recipient needs the correct password to access the files, and the normal download option remains disabled.',
  },
  {
    q: 'Can someone still copy a file if downloads are restricted?',
    a: 'Possibly. Restrict Downloads removes the normal download option, but methods such as screen recording may still be possible.',
  },
  {
    q: 'What happens to my files when a transfer expires?',
    a: "The link stops working, and the uploaded files are deleted from SendByCloud. Copies downloaded earlier aren't affected.",
  },
  {
    q: 'Can I remove access before the expiry date?',
    a: 'Yes. You can manually delete a transfer to immediately disable its link and delete the uploaded files.',
  },
  {
    q: 'Can I see whether my files have been downloaded?',
    a: 'Yes. Registered Free users can view the number of completed downloads for their transfers, along with basic dashboard statistics.',
  },
];

const SecureFileSharing = () => {
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  return (
    <>
      <PrerenderAwareHelmet canonical="https://www.sendbycloud.com/secure-file-sharing">
        <title>Secure File Sharing with Access Controls | SendByCloud</title>
        <meta
          name="description"
          content="Share files with password protection, link expiry, one-time downloads and automatic removal options. Keep delivery activity visible with SendByCloud."
        />
        <link rel="canonical" href="https://www.sendbycloud.com/secure-file-sharing" />
        <meta name="robots" content="index, follow" />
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
                  name: 'Secure File Sharing',
                  item: 'https://www.sendbycloud.com/secure-file-sharing',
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

      <div className="pl-page pl-page--secure">
        <main id="top">
          <section className="hero">
            <div className="wrap hero-grid">
              <div className="copy">
                <div className="eyebrow">SECURE FILE SHARING</div>
                <h1>Secure File Sharing. More Control Over Access.</h1>
                <p>
                  Share files with password protection, download restrictions and expiry settings that help you manage
                  access to every transfer.
                </p>
                <p>
                  Whether it&apos;s a client document, a private recording or work that isn&apos;t ready to be shared
                  widely, SendByCloud lets you choose how people can access your files.
                </p>
                <div className="cta-set">
                  <Link to="/" className="button primary pl-btn-link">
                    Start a Secure Transfer <span aria-hidden="true">↗</span>
                  </Link>
                </div>
              </div>
              <div className="hero-visual" aria-label="Conceptual lock and shield illustration">
                <div className="security-orbit">
                  <span className="orbit-dot a" />
                  <span className="orbit-dot b" />
                  <span className="orbit-dot c" />
                  <div className="main-shield">
                    <svg viewBox="0 0 64 64" aria-hidden="true">
                      <rect x="16" y="28" width="32" height="26" rx="5" />
                      <path d="M22 28V20a10 10 0 0 1 20 0v8" />
                      <path d="M32 38v7" />
                    </svg>
                  </div>
                </div>
                <div className="float-slab top" aria-hidden="true">
                  Password
                </div>
                <div className="float-slab bottom" aria-hidden="true">
                  Restricted access
                </div>
              </div>
            </div>
          </section>

          <section className="intro">
            <div className="wrap copy">
              <h2>Sharing a File Is Easy. Controlling Access Matters Too.</h2>
              <p>
                A file-sharing link is convenient. But sometimes you don&apos;t want everyone who receives that link to
                have unrestricted access to the files.
              </p>
              <p>
                You might be sending a video for client approval, a document intended for a particular person or project
                files that only need to be available for a few days.
              </p>
              <p>
                Rather than treating every transfer the same way, you can choose which access controls make sense for what
                you&apos;re sharing.
              </p>
            </div>
          </section>

          <section id="access" className="sec mist">
            <div className="wrap split">
              <div className="copy copy-slim">
                <h2>Choose Who Can Access Your Files</h2>
                <h3>Add Password Protection to Your Transfer</h3>
                <p>A sharing link can be forwarded to someone else. Adding a password gives you another way to limit access.</p>
                <p>
                  With SendByCloud, recipients must enter the correct password before opening a protected transfer or
                  viewing its supported previews.
                </p>
                <p>You can send the link by email or message and share the password separately.</p>
                <p>
                  It&apos;s a practical option for private documents, client files or unfinished work that isn&apos;t meant
                  for wider distribution.
                </p>
                <p>
                  For more details, see{' '}
                  <Link to="/password-protected-file-sharing">Password-Protected File Sharing</Link>.
                </p>
              </div>
              <div className="visual-box blue">
                <div>
                  <div className="pass-graphic" aria-label="Conceptual password entry visual">
                    <div className="mini-doc">
                      <div className="doc-symbol">▤</div>
                      <div>
                        <strong>Protected delivery</strong>
                        <small>Illustration · not an app screenshot</small>
                      </div>
                    </div>
                    <div className="pass-row">
                      <span className="pass-digit">●</span>
                      <span className="pass-digit">●</span>
                      <span className="pass-digit">●</span>
                      <span className="pass-digit">●</span>
                    </div>
                  </div>
                  <div className="illustration-note">Visual representation only</div>
                </div>
              </div>
            </div>
          </section>

          <section id="downloads" className="sec">
            <div className="wrap split">
              <div className="visual-box teal">
                <div>
                  <div className="no-download" aria-label="Conceptual video player without downloadable original">
                    <div className="media-frame">
                      <div className="play" aria-hidden="true">
                        ▶
                      </div>
                    </div>
                    <div className="control-strip">
                      <span aria-hidden="true">▶ &nbsp; ━━━━━━━━━</span>
                      <span className="disabled-icon" aria-hidden="true">
                        ↓
                      </span>
                    </div>
                  </div>
                  <div className="illustration-note">Conceptual recipient preview · not an app screenshot</div>
                </div>
              </div>
              <div className="copy copy-slim">
                <h2>Decide Whether Recipients Can Download</h2>
                <p>Someone reviewing a file doesn&apos;t always need to download it.</p>
                <p>
                  A client might only need to watch an unfinished video or look through a presentation before sharing
                  feedback. Providing the original file isn&apos;t always necessary at that stage.
                </p>
                <p>SendByCloud&apos;s Restrict Downloads setting removes the normal download option from the transfer.</p>
                <p>
                  You can enable it for any file type. Supported videos, images, audio, PDFs and compatible documents can
                  still be previewed in the browser, depending on format support.
                </p>
                <p>
                  For files without browser-preview support, restricting downloads doesn&apos;t make their contents
                  viewable.
                </p>
                <p>
                  And while removing the download option offers more control over the delivery, it can&apos;t stop every
                  possible way of copying content. Screen recording, for example, may still be possible.
                </p>
              </div>
            </div>
          </section>

          <section id="expiry" className="sec expiry">
            <div className="wrap split">
              <div className="copy copy-slim">
                <h2>Decide When Access Should End</h2>
                <p>
                  Some files are only meant to be available for a short time. Others need to be downloaded once and then
                  removed from access.
                </p>
                <p>SendByCloud provides different ways to manage this.</p>
                <h3>Set an Expiry Period</h3>
                <p>Guest users can choose a transfer expiry of 1 day or 3 days. Registered Free transfers expire after 7 days.</p>
                <p>When the expiry period ends, the link stops working and the uploaded files are deleted from SendByCloud.</p>
                <h3>Allow One Successful Download</h3>
                <p>If someone only needs to retrieve a transfer once, you can enable one-time downloads.</p>
                <p>
                  An interrupted download can be retried while the transfer remains active. Once one download of the
                  transfer finishes successfully, further downloads through that transfer are disabled.
                </p>
                <h3>Delete a Transfer Manually</h3>
                <p>You can also delete a transfer before its expiry date.</p>
                <p>The sharing link is disabled immediately, and the uploaded files are deleted from SendByCloud.</p>
                <p>
                  One thing to keep in mind: ending access to a transfer doesn&apos;t remove copies someone has already
                  downloaded.
                </p>
                <p>
                  Read more about{' '}
                  <Link to="/expire-and-one-time-download">Expiring and One-Time Downloads</Link>.
                </p>
              </div>
              <div className="time-graphic" aria-label="Conceptual timeline illustrating availability and access ending">
                <div className="eyebrow">ACCESS TIMELINE · ILLUSTRATION</div>
                <div className="tiny-time">Available for a limited period</div>
                <div className="timeline-line" />
                <div className="timeline-points">
                  <div className="time-item">
                    <div className="time-point" />
                    <strong>Share</strong>Link created
                  </div>
                  <div className="time-item">
                    <div className="time-point" />
                    <strong>Access</strong>While active
                  </div>
                  <div className="time-item">
                    <div className="time-point" style={{ background: '#e07882' }} />
                    <strong>Ends</strong>On expiry or deletion
                  </div>
                </div>
                <div className="illustration-note" style={{ marginTop: 52 }}>
                  Not a live transfer timer
                </div>
              </div>
            </div>
          </section>

          <section id="tracking" className="sec tracking">
            <div className="wrap split">
              <div className="visual-box blue">
                <div>
                  <div className="dashboard-frame" aria-label="Abstract graphical representation of dashboard statistics">
                    <div className="dash-top">
                      <i />
                      <i />
                      <i />
                      <span>Conceptual dashboard illustration</span>
                    </div>
                    <div className="stat-bars">
                      <span style={{ height: '55%' }} />
                      <span style={{ height: '77%' }} />
                      <span style={{ height: '44%' }} />
                      <span style={{ height: '88%' }} />
                      <span style={{ height: '64%' }} />
                      <span style={{ height: '71%' }} />
                    </div>
                    <div className="dash-rows">
                      <div />
                      <div />
                      <div />
                    </div>
                  </div>
                  <div className="illustration-note">No actual usage figures or UI depicted</div>
                </div>
              </div>
              <div className="copy copy-slim">
                <h2>Keep Track of Your Transfers</h2>
                <p>Your SendByCloud account gives you a place to manage the files you&apos;ve sent and received.</p>
                <p>
                  Registered Free users can access My Uploads, Received Files and dashboard statistics. This includes the
                  number of completed downloads for their transfers, along with basic transfer, video-processing and
                  storage information.
                </p>
                <p>
                  More detailed analytics, such as recipient activity tracking, video watch time and engagement insights,
                  are planned for SendByCloud&apos;s upcoming paid plans, launching soon.
                </p>
              </div>
            </div>
          </section>

          <section className="sec mist recipient-section">
            <div className="wrap split">
              <div className="copy copy-slim">
                <h2>A Straightforward Experience for Recipients</h2>
                <p>Recipients don&apos;t need a SendByCloud account to open a shared delivery link.</p>
                <p>If the transfer is password-protected, they&apos;ll be asked to enter the correct password first.</p>
                <p>
                  Once they have access, they can see the shared files and preview supported formats in their browser. If
                  downloads are enabled, they can also save the original files.
                </p>
                <p>The available actions depend on the settings you&apos;ve chosen for that transfer.</p>
              </div>
              <div className="visual-box teal">
                <div>
                  <div className="recipient-mock" aria-label="Abstract document preview illustration">
                    <div className="doc-preview">
                      <i />
                      <i />
                      <i />
                      <i />
                      <i />
                      <i />
                    </div>
                    <div className="filestrip">
                      <span>Illustrative document</span>
                      <span aria-hidden="true">◯ ▷</span>
                    </div>
                  </div>
                  <div className="illustration-note">Format support depends on the file</div>
                </div>
              </div>
            </div>
          </section>

          <section className="sec faq" id="faq">
            <div className="wrap faq-wrap">
              <div className="eyebrow">COMMON QUESTIONS</div>
              <div className="copy">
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
                  <h2>Ready to Share Your Files?</h2>
                  <p>
                    Choose the access settings that suit your transfer, whether that means adding a password, restricting
                    downloads or limiting how long the link stays active.
                  </p>
                  <div className="cta-set">
                    <Link to="/" className="button pl-btn-link">
                      Start a Secure Transfer <span aria-hidden="true">↗</span>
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

export default SecureFileSharing;