import React, { useEffect } from 'react';
import Footer from '../../../shared/components/Footer';
import { Link } from 'react-router-dom';
import './About.css';

const About = () => {
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  return (
    <div className="about-page-wrapper">
      <section className="hero">
        <div className="wrap">
          <div className="hero-badge">About SendByCloud</div>
          <h1>Deliver files.<br /><em>Deliver work.</em></h1>
          <p className="hero-sub">
            SendByCloud is a cloud delivery platform built for creators, freelancers, agencies, and teams — where every file is delivered with the same care that went into the work.
          </p>
          <div className="hero-actions">
            <a href="/signup" className="btn-primary">
              Get started free
              <svg className="ico" width="14" height="14" viewBox="0 0 24 24"><line x1="5" y1="12" x2="19" y2="12" /><polyline points="12 5 19 12 12 19" /></svg>
            </a>
            <a href="/features" className="btn-ghost">Explore features</a>
          </div>
        </div>
      </section>


      <section className="section">
        <div className="wrap">
          <div className="story-intro">
            <span className="eyebrow">Our story</span>
            <h2 className="sec-h2">Built around a <em>single belief.</em></h2>
          </div>
          <div className="story-grid">
            <div>
              <p className="story-para">
                Founded in 2025, we were built on a single belief: file delivery could be so much more than moving files from one place to another. We set out to create an experience where sending your work feels as considered and intentional as the work itself.
              </p>
              <p className="story-para">
                From the very first version to where we are today, our guiding principle has stayed constant: make powerful cloud infrastructure feel human, accessible, and professional — for anyone who relies on us to move their work forward.
              </p>
            </div>
            <div>
              <div className="story-pull">
                The delivery should be as strong<br />
                <em>as the work it carries.</em>
              </div>
              <div className="story-facts">
                <div className="story-fact">
                  <span className="fact-year">2025</span>
                  <span className="fact-text">Built by a small team who believed file delivery deserved its own dedicated platform, created with one purpose — to make file delivery better.</span>
                </div>
                <div className="story-fact">
                  <span className="fact-year">Now</span>
                  <span className="fact-text">Every day, professionals use SendByCloud to send work they care about — from a single file to an entire project.</span>
                </div>
                <div className="story-fact">
                  <span className="fact-year">Next</span>
                  <span className="fact-text">A complete platform where delivery, collaboration, and commerce all live in one place — for every professional, everywhere.</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>


      <section className="section">
        <div className="wrap">
          <span className="eyebrow">What drives us</span>
          <div className="mv-grid" style={{ marginTop: '3rem' }}>
            <div>
              <span className="mv-label">Mission</span>
              <p className="mv-heading">Every piece of work has a story. Our mission is to make sure the <em>delivery tells the right one.</em></p>
              <p className="mv-body">We handle the entire delivery experience — from how a file is shared to how it is received, so the work always arrives the way it deserves.</p>
            </div>
            <div className="mv-divider"></div>
            <div>
              <span className="mv-label">Vision</span>
              <p className="mv-heading">A platform every professional in the world <em>can rely on.</em></p>
              <p className="mv-body">To grow into a platform that every professional in the world can depend on — from a solo creator in one city to an enterprise team spanning continents — making file delivery accessible to all.</p>
            </div>
          </div>
        </div>
      </section>


      <section className="section">
        <div className="wrap">
          <div className="pillars-head">
            <span className="eyebrow">What we built</span>
            <h2 className="sec-h2">Five pillars. <em>One platform.</em></h2>
            <p className="sec-sub">Each built to make the delivery as strong as the work.</p>
          </div>
          <div className="pillars-row" style={{ marginTop: '2.5rem' }}>

            <div className="pillar">
              <div className="pillar-icon pi-blue">
                <svg className="ico" width="16" height="16" viewBox="0 0 24 24"><polyline points="16 16 12 12 8 16" /><line x1="12" y1="12" x2="12" y2="21" /><path d="M20.39 18.39A5 5 0 0018 9h-1.26A8 8 0 103 16.3" /></svg>
              </div>
              <p className="pillar-name">Transfer</p>
              <p className="pillar-desc">Upload large files, folders, and links from anywhere and send them on their way.</p>
            </div>

            <div className="pillar">
              <div className="pillar-icon pi-blue">
                <svg className="ico" width="16" height="16" viewBox="0 0 24 24"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" /><circle cx="12" cy="12" r="3" /></svg>
              </div>
              <p className="pillar-name">Preview &amp; Stream</p>
              <p className="pillar-desc">Preview files before downloading. Watch videos directly in the browser.</p>
            </div>

            <div className="pillar">
              <div className="pillar-icon pi-blue">
                <svg className="ico" width="16" height="16" viewBox="0 0 24 24"><path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z" /></svg>
              </div>
              <p className="pillar-name">Collaborate</p>
              <p className="pillar-desc">Timestamped video comments and feedback in one thread.</p>
            </div>

            <div className="pillar">
              <div className="pillar-icon pi-blue">
                <svg className="ico" width="16" height="16" viewBox="0 0 24 24"><line x1="18" y1="20" x2="18" y2="10" /><line x1="12" y1="20" x2="12" y2="4" /><line x1="6" y1="20" x2="6" y2="14" /></svg>
              </div>
              <p className="pillar-name">Track</p>
              <p className="pillar-desc">Know when your files are viewed, downloaded, and commented on, the moment it happens.</p>
            </div>

            <div className="pillar">
              <div className="pillar-icon pi-orange">
                <svg className="ico" width="16" height="16" viewBox="0 0 24 24"><line x1="12" y1="1" x2="12" y2="23" /><path d="M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6" /></svg>
              </div>
              <p className="pillar-name">Monetise</p>
              <p className="pillar-desc">Turn your files into income with pay-to-download.</p>
              <span className="pillar-soon">Coming soon</span>
            </div>

          </div>
        </div>
      </section>


      <section className="section">
        <div className="wrap">
          <div className="pr-head">
            <span className="eyebrow"></span>
            <h2 className="sec-h2">What we believe in.</h2>
            <p className="sec-sub">Every decision we make, every feature we build, starts with these.</p>
          </div>
          <div className="pr-list">

            <div className="pr-item">
              <div className="pr-top">
                <span className="pr-num">01</span>
                <span className="pr-title">Always Visible</span>
              </div>
              <p className="pr-desc">Recipients always know what is coming. Every delivery is visible, understood, and expected.</p>
            </div>

            <div className="pr-item">
              <div className="pr-top">
                <span className="pr-num">02</span>
                <span className="pr-title">Built Around You</span>
              </div>
              <p className="pr-desc">Password protection, expiry dates, one-time access — every share works exactly the way you set it up.</p>
            </div>

            <div className="pr-item">
              <div className="pr-top">
                <span className="pr-num">03</span>
                <span className="pr-title">Secure From the Start</span>
              </div>
              <p className="pr-desc">Every upload, every link, and every delivery is protected.</p>
            </div>

            <div className="pr-item">
              <div className="pr-top">
                <span className="pr-num">04</span>
                <span className="pr-title">Delivered with Care</span>
              </div>
              <p className="pr-desc">From the link to the landing, every delivery looks and feels professional.</p>
            </div>

          </div>
        </div>
      </section>


      <section className="closing">
        <div className="wrap">
          <p className="closing-q">Every delivery,<br /><em>done right.</em></p>
          <p className="closing-sub">Try it today and deliver your work better.</p>
          <div className="closing-actions">
            <a href="/signup" className="btn-primary">
              Get started free
              <svg className="ico" width="14" height="14" viewBox="0 0 24 24"><line x1="5" y1="12" x2="19" y2="12" /><polyline points="12 5 19 12 12 19" /></svg>
            </a>
            <a href="mailto:support@sendbycloud.com" className="btn-outline">Contact us</a>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
};

export default About;
