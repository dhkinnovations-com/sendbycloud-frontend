import { Link } from 'react-router-dom';
import { useState, useEffect } from 'react';

// ── Card colour constants (match standalone HTML CSS vars) ──────────────────
const C = {
    csh: 'var(--sbc-csh)',
    cbd: 'var(--sbc-cbd)',
    ctext: 'var(--sbc-ctext)',
    csub: 'var(--sbc-csub)',
};

// ── SendByCloud logo SVG ─────────────────────────────────────────────────────
export const LogoIcon = ({ size = 30 }) => (
    <svg width={size} height={size} viewBox="0 0 100 100"
        style={{ borderRadius: 8, flexShrink: 0, display: 'block' }}>
        <rect width="100" height="100" rx="20" fill="#4f6dff" />
        <path d="M36 62a11 11 0 0 1-1-22 15 15 0 0 1 29-3 10 10 0 0 1 1 25H36Z" fill="#fff" />
        <path d="M50 56v-14M44 48l6-6 6 6" stroke="#4f6dff" strokeWidth="3"
            fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
);


export const GoogleIcon = () => (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
        <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
        <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
        <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
        <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
    </svg>
);

const allCards = [
    // BIG
    {
      id: 'audio',
      band: 'big',
      element: (
        <div style={{ animation: 'swee 6.8s ease-in-out infinite .4s', width: 172, padding: 14, borderRadius: 18, background: 'var(--sbc-cbg)', backdropFilter: 'blur(var(--sbc-cblur))', WebkitBackdropFilter: 'blur(var(--sbc-cblur))', border: `1px solid ${C.cbd}`, boxShadow: `0 28px 56px -26px ${C.csh}` }}>
          <div style={{ display: 'flex', alignItems: 'flex-end', gap: 3, height: 40 }}>
            <span style={{ flex: 1, background: '#16bd92', borderRadius: 2, height: '60%', transformOrigin: 'bottom', animation: 'teq 1.1s ease-in-out infinite' }} />
            <span style={{ flex: 1, background: '#3fd6a8', borderRadius: 2, height: '95%', transformOrigin: 'bottom', animation: 'teq 1.1s ease-in-out infinite .15s' }} />
            <span style={{ flex: 1, background: '#16bd92', borderRadius: 2, height: '45%', transformOrigin: 'bottom', animation: 'teq 1.1s ease-in-out infinite .3s' }} />
            <span style={{ flex: 1, background: '#3fd6a8', borderRadius: 2, height: '100%', transformOrigin: 'bottom', animation: 'teq 1.1s ease-in-out infinite .45s' }} />
            <span style={{ flex: 1, background: '#16bd92', borderRadius: 2, height: '55%', transformOrigin: 'bottom', animation: 'teq 1.1s ease-in-out infinite .6s' }} />
            <span style={{ flex: 1, background: '#3fd6a8', borderRadius: 2, height: '78%', transformOrigin: 'bottom', animation: 'teq 1.1s ease-in-out infinite .75s' }} />
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 7, marginTop: 11 }}>
            <span style={{ padding: '2px 6px', borderRadius: 5, background: 'var(--sbc-wav-bg)', fontSize: 9, fontWeight: 800, color: 'var(--sbc-wav-fg)' }}>WAV</span>
            <span style={{ fontSize: 12, fontWeight: 700, color: C.ctext }}>track.wav</span>
          </div>
        </div>
      )
    },
    {
      id: 'video',
      band: 'big',
      element: (
        <div style={{ animation: 'danceA 6s ease-in-out infinite', width: 184, padding: 12, borderRadius: 18, background: 'var(--sbc-cbg)', backdropFilter: 'blur(var(--sbc-cblur))', WebkitBackdropFilter: 'blur(var(--sbc-cblur))', border: `1px solid ${C.cbd}`, boxShadow: `0 30px 58px -26px ${C.csh}` }}>
          <div style={{ position: 'relative', height: 100, border: '1px solid rgba(20,22,58,.05)', borderRadius: 11, background: 'linear-gradient(135deg,#3a3f8c,#6a5bd0)', overflow: 'hidden' }}>
            <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <span style={{ display: 'flex', width: 38, height: 38, borderRadius: '50%', background: 'rgba(255,255,255,.94)', alignItems: 'center', justifyContent: 'center' }}>
                <svg width="15" height="15" viewBox="0 0 24 24" fill="#3a3f8c"><path d="M8 5v14l11-7Z" /></svg>
              </span>
            </div>
            <span style={{ position: 'absolute', right: 7, bottom: 7, padding: '2px 6px', borderRadius: 6, background: 'rgba(0,0,0,.5)', fontSize: 9.5, fontWeight: 700, color: '#fff' }}>2:14</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 7, marginTop: 10 }}>
            <span style={{ padding: '2px 6px', borderRadius: 5, background: 'var(--sbc-mp4-bg)', fontSize: 9, fontWeight: 800, color: 'var(--sbc-mp4-fg)' }}>MP4</span>
            <span style={{ fontSize: 12, fontWeight: 700, color: C.ctext }}>launch.mp4</span>
          </div>
        </div>
      )
    },
    {
      id: 'dwg',
      band: 'big',
      element: (
        <div style={{ animation: 'danceB 6.4s ease-in-out infinite .2s', width: 190, padding: 13, borderRadius: 18, background: 'var(--sbc-cbg)', backdropFilter: 'blur(var(--sbc-cblur))', WebkitBackdropFilter: 'blur(var(--sbc-cblur))', border: `1px solid ${C.cbd}`, boxShadow: `0 28px 56px -26px ${C.csh}` }}>
          <div style={{ height: 82, borderRadius: 11, background: 'var(--sbc-dwg-thumb)', position: 'relative', overflow: 'hidden' }}>
            <svg viewBox="0 0 180 82" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}>
              <g fill="none" stroke="#4f6dff" strokeWidth="1.3" opacity=".85">
                <rect x="20" y="14" width="56" height="50" />
                <path d="M76 26 H114 V64 H76" />
                <rect x="114" y="44" width="30" height="20" />
                <circle cx="129" cy="54" r="6" />
              </g>
            </svg>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 7, marginTop: 10 }}>
            <span style={{ padding: '2px 6px', borderRadius: 5, background: 'var(--sbc-dwg-bg)', fontSize: 9, fontWeight: 800, color: 'var(--sbc-dwg-fg)' }}>DWG</span>
            <span style={{ fontSize: 12, fontWeight: 700, color: C.ctext }}>floor-plan.dwg</span>
          </div>
        </div>
      )
    },
    {
      id: 'img',
      band: 'big',
      element: (
        <div style={{ animation: 'swee 6.2s ease-in-out infinite .3s', width: 184, padding: 12, borderRadius: 18, background: 'var(--sbc-cbg)', backdropFilter: 'blur(var(--sbc-cblur))', WebkitBackdropFilter: 'blur(var(--sbc-cblur))', border: `1px solid ${C.cbd}`, boxShadow: `0 28px 56px -26px ${C.csh}` }}>
          <div style={{ position: 'relative', height: 104, border: '1px solid rgba(20,22,58,.05)', borderRadius: 11, background: 'linear-gradient(160deg,#ffb27a,#f6794f 55%,#e0653c)', overflow: 'hidden' }}>
            <svg viewBox="0 0 184 104" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}>
              <circle cx="46" cy="32" r="14" fill="rgba(255,255,255,.9)" />
              <path d="M0 104 L54 56 L92 86 L128 48 L184 96 L184 104 Z" fill="rgba(0,0,0,.2)" />
            </svg>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 7, marginTop: 10 }}>
            <span style={{ padding: '2px 6px', borderRadius: 5, background: 'var(--sbc-dwg-bg)', fontSize: 9, fontWeight: 800, color: 'var(--sbc-dwg-fg)' }}>PNG</span>
            <span style={{ fontSize: 12, fontWeight: 700, color: C.ctext }}>hero.png</span>
          </div>
        </div>
      )
    },

    // MED
    {
      id: 'zip',
      band: 'med',
      element: (
        <div style={{ animation: 'bob 5.6s ease-in-out infinite .5s', width: 166, padding: '13px 15px', borderRadius: 16, background: 'var(--sbc-cbg)', backdropFilter: 'blur(var(--sbc-cblur))', WebkitBackdropFilter: 'blur(var(--sbc-cblur))', border: `1px solid ${C.cbd}`, boxShadow: `0 28px 56px -26px ${C.csh}`, display: 'flex', alignItems: 'center', gap: 11 }}>
          <span style={{ display: 'flex', width: 40, height: 40, borderRadius: 11, background: 'linear-gradient(135deg,#f26a3d,#ff9166)', alignItems: 'center', justifyContent: 'center' }}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M4 7a2 2 0 0 1 2-2h5l2 2h5a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2Z" /></svg>
          </span>
          <div>
            <div style={{ fontSize: 12, fontWeight: 700, color: C.ctext }}>assets.zip</div>
            <div style={{ fontSize: 10.5, fontWeight: 500, color: C.csub }}>248 files</div>
          </div>
        </div>
      )
    },
    {
      id: 'pdf',
      band: 'med',
      element: (
        <div style={{ animation: 'danceA 6.6s ease-in-out infinite .8s', width: 170, padding: 12, borderRadius: 16, background: 'var(--sbc-cbg)', backdropFilter: 'blur(var(--sbc-cblur))', WebkitBackdropFilter: 'blur(var(--sbc-cblur))', border: `1px solid ${C.cbd}`, boxShadow: `0 28px 56px -26px ${C.csh}`, display: 'flex', alignItems: 'center', gap: 11 }}>
          <span style={{ display: 'flex', width: 40, height: 48, borderRadius: 7, background: 'var(--sbc-cbg)', border: '1px solid #f3d2d2', flexDirection: 'column', overflow: 'hidden' }}>
            <span style={{ height: 14, background: '#e5484d', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 7, fontWeight: 800, color: '#fff' }}>PDF</span>
            <span style={{ flex: 1, padding: 5 }}>
              <span style={{ display: 'block', height: 2.5, background: '#f0d4d4', borderRadius: 2, marginBottom: 3 }} />
              <span style={{ display: 'block', height: 2.5, width: '65%', background: '#f0d4d4', borderRadius: 2 }} />
            </span>
          </span>
          <div>
            <div style={{ fontSize: 12, fontWeight: 700, color: C.ctext }}>brief.pdf</div>
            <div style={{ fontSize: 10.5, fontWeight: 500, color: C.csub }}>2.4 MB</div>
          </div>
        </div>
      )
    },
    {
      id: 'psd',
      band: 'med',
      element: (
        <div style={{ animation: 'bob 5.8s ease-in-out infinite .4s', width: 172, padding: '13px 15px', borderRadius: 16, background: 'var(--sbc-cbg)', backdropFilter: 'blur(var(--sbc-cblur))', WebkitBackdropFilter: 'blur(var(--sbc-cblur))', border: `1px solid ${C.cbd}`, boxShadow: `0 28px 56px -26px ${C.csh}`, display: 'flex', alignItems: 'center', gap: 11 }}>
          <span style={{ display: 'flex', width: 40, height: 40, borderRadius: 11, background: 'linear-gradient(135deg,#2f80ed,#56ccf2)', alignItems: 'center', justifyContent: 'center' }}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="1.7" strokeLinejoin="round" strokeLinecap="round"><path d="M12 3 3 7.5 12 12l9-4.5Z" /><path d="M3 12l9 4.5L21 12" /><path d="M3 16.5 12 21l9-4.5" /></svg>
          </span>
          <div>
            <div style={{ fontSize: 12, fontWeight: 700, color: C.ctext }}>poster.psd</div>
            <div style={{ fontSize: 10.5, fontWeight: 500, color: C.csub }}>Photoshop · 64 MB</div>
          </div>
        </div>
      )
    },
    {
      id: 'xls',
      band: 'med',
      element: (
        <div style={{ animation: 'danceB 6.2s ease-in-out infinite .6s', width: 168, padding: '13px 15px', borderRadius: 16, background: 'var(--sbc-cbg)', backdropFilter: 'blur(var(--sbc-cblur))', WebkitBackdropFilter: 'blur(var(--sbc-cblur))', border: `1px solid ${C.cbd}`, boxShadow: `0 28px 56px -26px ${C.csh}`, display: 'flex', alignItems: 'center', gap: 11 }}>
          <span style={{ display: 'flex', width: 40, height: 40, borderRadius: 11, background: 'linear-gradient(135deg,#0f9d58,#34c97a)', alignItems: 'center', justifyContent: 'center' }}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="1.7" strokeLinejoin="round"><rect x="4" y="4" width="16" height="16" rx="2" /><path d="M4 10h16M4 15h16M10 4v16" /></svg>
          </span>
          <div>
            <div style={{ fontSize: 12, fontWeight: 700, color: C.ctext }}>budget.xlsx</div>
            <div style={{ fontSize: 10.5, fontWeight: 500, color: C.csub }}>1.2 MB</div>
          </div>
        </div>
      )
    },

    // SMALL
    {
      id: 'enc',
      band: 'small',
      element: (
        <div style={{ animation: 'bob 5.2s ease-in-out infinite .3s', width: 166, padding: '11px 13px', borderRadius: 16, background: 'var(--sbc-cbg)', backdropFilter: 'blur(var(--sbc-cblur))', WebkitBackdropFilter: 'blur(var(--sbc-cblur))', border: `1px solid ${C.cbd}`, boxShadow: `0 26px 52px -24px ${C.csh}`, display: 'flex', alignItems: 'center', gap: 11 }}>
          <span style={{ position: 'relative', display: 'flex', flex: '0 0 46px', width: 46, height: 46, borderRadius: 13, background: 'linear-gradient(135deg,#0fa97a,#22d39c)', alignItems: 'center', justifyContent: 'center', boxShadow: '0 10px 20px -8px rgba(15,169,122,.7)' }}>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none"><path d="M12 2.5 19 5.4v5.1c0 4.7-3 8-7 9.5-4-1.5-7-4.8-7-9.5V5.4L12 2.5Z" fill="rgba(255,255,255,.22)" stroke="#fff" strokeWidth="1.6" strokeLinejoin="round" /><path d="m8.7 12.2 2.3 2.3 4.2-4.6" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
          </span>
          <div>
            <div style={{ fontSize: 12, fontWeight: 800, color: C.ctext, lineHeight: 1.15 }}>End-to-end</div>
            <div style={{ fontSize: 10, fontWeight: 700, color: 'var(--sbc-enc-fg)', letterSpacing: '.04em' }}>AES-256 ENCRYPTED</div>
          </div>
        </div>
      )
    },
    {
      id: 'pass',
      band: 'small',
      element: (
        <div style={{ animation: 'swee 5.8s ease-in-out infinite .5s', width: 170, padding: '11px 13px', borderRadius: 16, background: 'var(--sbc-cbg)', backdropFilter: 'blur(var(--sbc-cblur))', WebkitBackdropFilter: 'blur(var(--sbc-cblur))', border: `1px solid ${C.cbd}`, boxShadow: `0 26px 52px -24px ${C.csh}`, display: 'flex', alignItems: 'center', gap: 11 }}>
          <span style={{ position: 'relative', display: 'flex', flex: '0 0 46px', width: 46, height: 46, borderRadius: 13, background: 'linear-gradient(135deg,#4f6dff,#7d62ff)', alignItems: 'center', justifyContent: 'center', boxShadow: '0 10px 20px -8px rgba(79,109,255,.7)' }}>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none"><rect x="4.5" y="10" width="15" height="10.5" rx="3" fill="rgba(255,255,255,.2)" stroke="#fff" strokeWidth="1.6" /><path d="M7.8 10V7.6a4.2 4.2 0 0 1 8.4 0V10" stroke="#fff" stroke-width="1.6" strokeLinecap="round" /><circle cx="12" cy="14.6" r="1.5" fill="#fff" /><path d="M12 16v1.6" stroke="#fff" stroke-width="1.6" strokeLinecap="round" /></svg>
          </span>
          <div>
            <div style={{ fontSize: 12, fontWeight: 800, color: C.ctext, lineHeight: 1.15 }}>Password</div>
            <div style={{ fontSize: 10, fontWeight: 700, color: 'var(--sbc-pass-fg)', letterSpacing: '.04em' }}>PROTECTED LINK</div>
          </div>
        </div>
      )
    },
    {
      id: 'once',
      band: 'small',
      element: (
        <div style={{ animation: 'bob 6s ease-in-out infinite .7s', width: 170, padding: '11px 13px', borderRadius: 16, background: 'var(--sbc-cbg)', backdropFilter: 'blur(var(--sbc-cblur))', WebkitBackdropFilter: 'blur(var(--sbc-cblur))', border: `1px solid ${C.cbd}`, boxShadow: `0 26px 52px -24px ${C.csh}`, display: 'flex', alignItems: 'center', gap: 11 }}>
          <span style={{ position: 'relative', display: 'flex', flex: '0 0 46px', width: 46, height: 46, borderRadius: 13, background: 'linear-gradient(135deg,#f26a3d,#ff9166)', alignItems: 'center', justifyContent: 'center', boxShadow: '0 10px 20px -8px rgba(242,106,61,.7)' }}>
            <svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><path d="M12 4v9m0 0 3.5-3.5M12 13l-3.5-3.5" /><path d="M5 17.5h14" /></svg>
            <span style={{ position: 'absolute', top: -7, right: -7, height: 19, minWidth: 19, padding: '0 4px', borderRadius: 10, background: '#181b3d', color: '#fff', fontSize: 9.5, fontWeight: 800, display: 'flex', alignItems: 'center', justifyContent: 'center', border: '2px solid #fff' }}>1×</span>
          </span>
          <div>
            <div style={{ fontSize: 12, fontWeight: 800, color: C.ctext, lineHeight: 1.15 }}>One-time</div>
            <div style={{ fontSize: 10, fontWeight: 700, color: 'var(--sbc-once-fg)', letterSpacing: '.04em' }}>DOWNLOAD ONCE</div>
          </div>
        </div>
      )
    },
    {
      id: 'speed',
      band: 'small',
      element: (
        <div style={{ animation: 'swee 5.6s ease-in-out infinite .2s', width: 166, padding: '11px 13px', borderRadius: 16, background: 'var(--sbc-cbg)', backdropFilter: 'blur(var(--sbc-cblur))', WebkitBackdropFilter: 'blur(var(--sbc-cblur))', border: `1px solid ${C.cbd}`, boxShadow: `0 26px 52px -24px ${C.csh}`, display: 'flex', alignItems: 'center', gap: 11 }}>
          <span style={{ display: 'flex', flex: '0 0 46px', width: 46, height: 46, borderRadius: 13, background: 'linear-gradient(135deg,#2f7cf6,#4f6dff)', alignItems: 'center', justifyContent: 'center', boxShadow: '0 10px 20px -8px rgba(47,124,246,.7)' }}><svg width="22" height="22" viewBox="0 0 24 24" fill="#fff"><path d="M13 2 4 14h6l-1 8 9-12h-6l1-8Z" /></svg></span>
          <div>
            <div style={{ fontSize: 12, fontWeight: 800, color: C.ctext, lineHeight: 1.15 }}>Edge-fast</div>
            <div style={{ fontSize: 10, fontWeight: 700, color: 'var(--sbc-pass-fg)', letterSpacing: '.04em' }}>GLOBAL DELIVERY</div>
          </div>
        </div>
      )
    },
    {
      id: 'expiry',
      band: 'small',
      element: (
        <div style={{ animation: 'bob 5.9s ease-in-out infinite .6s', width: 172, padding: '11px 13px', borderRadius: 16, background: 'var(--sbc-cbg)', backdropFilter: 'blur(var(--sbc-cblur))', WebkitBackdropFilter: 'blur(var(--sbc-cblur))', border: `1px solid ${C.cbd}`, boxShadow: `0 26px 52px -24px ${C.csh}`, display: 'flex', alignItems: 'center', gap: 11 }}>
          <span style={{ display: 'flex', flex: '0 0 46px', width: 46, height: 46, borderRadius: 13, background: 'linear-gradient(135deg,#f26a3d,#ff9166)', alignItems: 'center', justifyContent: 'center', boxShadow: '0 10px 20px -8px rgba(242,106,61,.7)' }}><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="13" r="8" /><path d="M12 9v4l2.5 1.5M9 2h6" /></svg></span>
          <div>
            <div style={{ fontSize: 12, fontWeight: 800, color: C.ctext, lineHeight: 1.15 }}>Auto-expiry</div>
            <div style={{ fontSize: 10, fontWeight: 700, color: 'var(--sbc-once-fg)', letterSpacing: '.04em' }}>EXPIRES IN 7 DAYS</div>
          </div>
        </div>
      )
    }
];

// ── Hover tooltip metadata per card id ──────────────────────────────────────
const cardHover = {
    audio:  { type: 'WAV',   name: 'track.wav',      meta: 'WAV · Lossless audio',       desc: 'Studio master delivered without a single sample lost.' },
    video:  { type: 'MP4',   name: 'launch.mp4',     meta: 'MP4 · 2:14 · H.264',         desc: 'Streams in the browser the moment the link opens.' },
    dwg:    { type: 'DWG',   name: 'floor-plan.dwg', meta: 'AutoCAD · 56 MB',             desc: 'Full-fidelity CAD file, layers and all.' },
    img:    { type: 'IMAGE', name: 'hero.png',        meta: 'PNG · 4000×2500 · 8.4 MB',   desc: 'Full-resolution export, color profile intact, ready for print or web.' },
    zip:    { type: 'ZIP',   name: 'assets.zip',      meta: '248 files',                   desc: 'All assets bundled in one link — ready to unzip.' },
    pdf:    { type: 'PDF',   name: 'brief.pdf',       meta: '2.4 MB',                      desc: 'Opens instantly in any browser, no app needed.' },
    psd:    { type: 'PSD',   name: 'poster.psd',      meta: 'Photoshop · 64 MB',           desc: 'Layers and smart objects intact, ready to open.' },
    xls:    { type: 'XLSX',  name: 'budget.xlsx',     meta: '1.2 MB',                      desc: 'Formulas and charts come through perfectly.' },
    enc:    { type: 'AES',   name: 'End-to-end',      meta: 'AES-256 Encrypted',           desc: 'Every byte is encrypted in transit and at rest.' },
    pass:   { type: 'LOCK',  name: 'Password',        meta: 'Protected Link',              desc: 'Only people with the password can open your link.' },
    once:   { type: '1×',    name: 'One-time',        meta: 'Download Once',               desc: 'The link self-destructs after a single download.' },
    speed:  { type: '⚡',    name: 'Edge-fast',       meta: 'Global Delivery',             desc: 'Routed through the nearest edge node the instant you hit send.' },
    expiry: { type: '⏱',    name: 'Auto-expiry',     meta: 'Expires in 7 days',           desc: 'Links vanish automatically — zero cleanup on your end.' },
};

const cardSizes = {
    audio: { w: 172, h: 84 },
    video: { w: 184, h: 142 },
    dwg:   { w: 190, h: 122 },
    img:   { w: 184, h: 144 },
    zip:   { w: 166, h: 70 },
    pdf:   { w: 170, h: 76 },
    psd:   { w: 172, h: 70 },
    xls:   { w: 168, h: 70 },
    enc:   { w: 166, h: 72 },
    pass:  { w: 170, h: 72 },
    once:  { w: 170, h: 72 },
    speed: { w: 166, h: 72 },
    expiry: { w: 172, h: 72 }
};

const FloatingCards = () => {
    const [hoveredId, setHoveredId] = useState(null);
    const [dimensions, setDimensions] = useState({ width: window.innerWidth, height: window.innerHeight });
    const [layout, setLayout] = useState([]);
    const [animate, setAnimate] = useState(false);
    const [entryDone, setEntryDone] = useState(false);

    useEffect(() => {
        const timer = setTimeout(() => {
            setAnimate(true);
        }, 50);
        const doneTimer = setTimeout(() => {
            setEntryDone(true);
        }, 1200);
        return () => {
            clearTimeout(timer);
            clearTimeout(doneTimer);
        };
    }, []);

    useEffect(() => {
        const handleResize = () => {
            setDimensions({ width: window.innerWidth, height: window.innerHeight });
        };
        window.addEventListener('resize', handleResize);

        const big = allCards.filter(c => c.band === 'big');
        const med = allCards.filter(c => c.band === 'med');
        const small = allCards.filter(c => c.band === 'small');

        const shuffle = (arr) => {
            const a = [...arr];
            for (let i = a.length - 1; i > 0; i--) {
                const j = Math.floor(Math.random() * (i + 1));
                [a[i], a[j]] = [a[j], a[i]];
            }
            return a;
        };

        const chosen = [
            ...shuffle(big).slice(0, 2),
            ...shuffle(med).slice(0, 2),
            ...shuffle(small).slice(0, 2)
        ];
        
        const shuffledChosen = shuffle(chosen);

        const W = window.innerWidth;
        const H = window.innerHeight;

        const loginRight = 480;
        const textLeft = W - 74 - 380;
        const gapL = loginRight + 30;
        const panelL = textLeft - 22;
        
        const topLimit = 96 + H * 0.03;
        const botLimit = H - H * 0.04;
        
        const gapW = panelL - gapL;
        const gapH = botLimit - topLimit;
        const spanX = Math.max(200, Math.min(gapW, 1100));
        const spanY = Math.max(160, Math.min(gapH, 440));
        const ox0 = gapL + (gapW - spanX) / 2;
        const oy0 = topLimit + (gapH - spanY) / 2;

        const rnd = (a, b) => a + Math.random() * (b - a);
        const maxOverlap = Math.random() * Math.random() * 0.12;
        
        const placed = [];
        const meta = [];
        
        const sorted = [...shuffledChosen].sort((a, b) => {
            const rank = { big: 0, med: 1, small: 2 };
            return (rank[a.band] ?? 2) - (rank[b.band] ?? 2);
        });

        sorted.forEach((card) => {
            const size = cardSizes[card.id] || { w: 170, h: 72 };
            const w = size.w;
            const h = size.h;
            let pick = null, best = null, bestWorst = Infinity;
            
            for (let t = 0; t < 400; t++) {
                let x = rnd(ox0, ox0 + spanX - w);
                let y = rnd(oy0, oy0 + spanY - h);
                x = Math.max(gapL, Math.min(x, panelL - w));
                y = Math.max(topLimit, Math.min(y, botLimit - h));
                
                let worst = 0;
                for (const p of placed) {
                    const ox = Math.max(0, Math.min(x + w, p.x + p.w) - Math.max(x, p.x));
                    const oy = Math.max(0, Math.min(y + h, p.y + p.h) - Math.max(y, p.y));
                    const f = (ox * oy) / Math.min(w * h, p.w * p.h);
                    if (f > worst) worst = f;
                }
                if (worst <= maxOverlap) { pick = { x, y }; break; }
                if (worst < bestWorst) { bestWorst = worst; best = { x, y }; }
            }
            
            if (!pick) pick = best || { x: (gapL + panelL) / 2 - w / 2, y: H * 0.5 - h / 2 };
            placed.push({ x: pick.x, y: pick.y, w, h });
            meta.push({ card, rot: rnd(-11, 11) });
        });

        let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
        placed.forEach((p) => {
            minX = Math.min(minX, p.x);
            minY = Math.min(minY, p.y);
            maxX = Math.max(maxX, p.x + p.w);
            maxY = Math.max(maxY, p.y + p.h);
        });
        const dx = (ox0 + spanX / 2) - (minX + maxX) / 2;
        const dy = (oy0 + spanY / 2) - (minY + maxY) / 2;

        const calculatedLayout = meta.map((m, i) => {
            const p = placed[i];
            return {
                card: m.card,
                rot: m.rot,
                fx: (p.x + dx + p.w / 2 - ox0) / spanX,
                fy: (p.y + dy + p.h / 2 - oy0) / spanY,
            };
        });

        setLayout(calculatedLayout);

        return () => window.removeEventListener('resize', handleResize);
    }, []);

    const W = dimensions.width;
    const H = dimensions.height;

    if (W <= 1023 || layout.length === 0) return null;

    const loginRight = 480;
    const textLeft = W - 74 - 380;
    const gapL = loginRight + 30;
    const panelL = textLeft - 22;
    
    const topLimit = 96 + H * 0.03;
    const botLimit = H - H * 0.04;
    
    const gapW = panelL - gapL;
    const gapH = botLimit - topLimit;
    const spanX = Math.max(200, Math.min(gapW, 1100));
    const spanY = Math.max(160, Math.min(gapH, 440));
    const ox0 = gapL + (gapW - spanX) / 2;
    const oy0 = topLimit + (gapH - spanY) / 2;

    const cx = (gapL + panelL) / 2;
    const cy = H * 0.5;

    const handleMouseDown = (e) => {
        e.preventDefault();
        setHoveredId(null);
        const cardEl = e.currentTarget;
        const inner = cardEl.firstElementChild;
        
        let sx = e.clientX;
        let sy = e.clientY;
        
        const rect = cardEl.getBoundingClientRect();
        const parentRect = cardEl.parentElement.getBoundingClientRect();
        let ox = rect.left - parentRect.left;
        let oy = rect.top - parentRect.top;
        
        cardEl.style.transition = 'none';
        cardEl.style.cursor = 'grabbing';
        cardEl.style.zIndex = '50';
        if (inner) inner.style.animationPlayState = 'paused';

        let moved = false;

        const handleMouseMove = (moveEvent) => {
            const dx = moveEvent.clientX - sx;
            const dy = moveEvent.clientY - sy;
            if (!moved && (Math.abs(dx) > 4 || Math.abs(dy) > 4)) {
                moved = true;
            }
            if (moved) {
                cardEl.style.left = `${ox + dx}px`;
                cardEl.style.top = `${oy + dy}px`;
            }
        };

        const handleMouseUp = () => {
            window.removeEventListener('mousemove', handleMouseMove);
            window.removeEventListener('mouseup', handleMouseUp);
            
            cardEl.style.cursor = 'grab';
            cardEl.style.zIndex = '6';
            if (inner) inner.style.animationPlayState = 'running';
            cardEl.style.transition = 'left .35s ease, top .35s ease';
        };

        window.addEventListener('mousemove', handleMouseMove);
        window.addEventListener('mouseup', handleMouseUp);
    };

    return (
        <div className="sbc-auth-cards" aria-hidden="true" style={{ perspective: 1000, position: 'absolute', inset: 0, overflow: 'visible', pointerEvents: 'none', zIndex: 5 }}>
            {layout.map((item, idx) => {
                const card = item.card;
                const size = cardSizes[card.id] || { w: 170, h: 72 };
                const w = size.w;
                const h = size.h;
                
                let x = ox0 + item.fx * spanX - w / 2;
                let y = oy0 + item.fy * spanY - h / 2;
                
                x = Math.max(gapL, Math.min(x, panelL - w));
                y = Math.max(topLimit, Math.min(y, botLimit - h));

                const isHovered = hoveredId === card.id;
                const tip = cardHover[card.id];

                const delay = idx * 75;

                const opacity = entryDone ? 1 : (animate ? 1 : 0);
                const transform = entryDone 
                    ? `rotate(${item.rot}deg) scale(1)` 
                    : (animate ? `rotate(${item.rot}deg) scale(1)` : `rotate(${item.rot}deg) scale(0.4)`);

                const transition = entryDone
                    ? 'left .35s ease, top .35s ease'
                    : (animate ? 'transform .6s cubic-bezier(.34,1.56,.64,1), opacity .45s ease' : 'none');

                const transitionDelay = entryDone ? '0ms' : (animate ? `${delay}ms` : '0ms');

                return (
                    <div
                        key={card.id}
                        onMouseDown={handleMouseDown}
                        onMouseEnter={() => setHoveredId(card.id)}
                        onMouseLeave={() => setHoveredId(null)}
                        style={{
                            position: 'absolute',
                            left: Math.round(x),
                            top: Math.round(y),
                            opacity,
                            transform,
                            transition,
                            transitionDelay,
                            zIndex: isHovered ? 30 : 6,
                            pointerEvents: 'auto',
                            cursor: 'grab',
                            userSelect: 'none'
                        }}
                    >
                        {card.element}

                        {/* ── Hover tooltip ── */}
                        {tip && (
                            <div style={{
                                position: 'absolute',
                                bottom: `calc(100% + 10px)`,
                                left: '50%',
                                transform: `translateX(-50%) rotate(${-item.rot}deg)`,
                                width: 220,
                                background: 'var(--sbc-card-bg)',
                                border: '1px solid var(--sbc-card-border)',
                                borderRadius: 14,
                                padding: '12px 14px',
                                boxShadow: '0 16px 40px -12px rgba(0,0,0,.18)',
                                pointerEvents: 'none',
                                opacity: isHovered ? 1 : 0,
                                transform: isHovered
                                    ? `translateX(-50%) rotate(${-item.rot}deg) translateY(0px)`
                                    : `translateX(-50%) rotate(${-item.rot}deg) translateY(6px)`,
                                transition: 'opacity .18s ease, transform .18s ease',
                                zIndex: 40,
                            }}>
                                {/* Type badge + filename */}
                                <div style={{ display: 'flex', alignItems: 'center', gap: 7, marginBottom: 5 }}>
                                    <span style={{
                                        padding: '2px 6px',
                                        borderRadius: 5,
                                        background: 'var(--sbc-fbg)',
                                        border: '1px solid var(--sbc-fborder)',
                                        fontSize: 9,
                                        fontWeight: 800,
                                        color: 'var(--sbc-label)',
                                        letterSpacing: '.04em',
                                        textTransform: 'uppercase',
                                        flexShrink: 0
                                    }}>{tip.type}</span>
                                    <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--sbc-strong)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{tip.name}</span>
                                </div>
                                {/* Meta line */}
                                <div style={{ fontSize: 11, color: 'var(--sbc-muted)', fontWeight: 500, marginBottom: 6 }}>{tip.meta}</div>
                                {/* Description */}
                                <div style={{ fontSize: 11.5, color: 'var(--sbc-body)', lineHeight: 1.5, marginBottom: 10 }}>{tip.desc}</div>
                                {/* Drag hint */}
                                <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 10.5, color: 'var(--sbc-or)', fontWeight: 500 }}>
                                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                        <path d="M5 9l-3 3 3 3M9 5l3-3 3 3M15 19l-3 3-3-3M19 9l3 3-3 3M2 12h20M12 2v20" />
                                    </svg>
                                    Drag to reposition
                                </div>
                                {/* Tooltip arrow */}
                                <div style={{
                                    position: 'absolute',
                                    bottom: -6,
                                    left: '50%',
                                    transform: 'translateX(-50%) rotate(45deg)',
                                    width: 10,
                                    height: 10,
                                    background: 'var(--sbc-card-bg)',
                                    border: '1px solid var(--sbc-card-border)',
                                    borderTop: 'none',
                                    borderLeft: 'none',
                                }} />
                            </div>
                        )}
                    </div>
                );
            })}

            {/* sparkle A */}
            <svg width="28" height="28" viewBox="0 0 24 24" style={{ position: 'absolute', left: cx - 370, top: cy - 120, zIndex: 2, animation: 'twk 3.4s ease-in-out infinite' }}>
                <path d="M12 2l1.6 6.4L20 10l-6.4 1.6L12 18l-1.6-6.4L4 10l6.4-1.6Z" fill="#f6a079" />
            </svg>

            {/* sparkle B */}
            <svg width="20" height="20" viewBox="0 0 24 24" style={{ position: 'absolute', left: cx - 100, top: cy - 20, zIndex: 2, animation: 'twk 4.2s ease-in-out infinite' }}>
                <path d="M12 2l1.6 6.4L20 10l-6.4 1.6L12 18l-1.6-6.4L4 10l6.4-1.6Z" fill="#6f86ff" />
            </svg>
        </div>
    );
};

// ── Shared auth page layout ──────────────────────────────────────────────────
/**
 * @param {{ navLink: string, navLinkLabel: string, children: React.ReactNode }} props
 */
const getRandomItemWithHistory = (list, storageKey, identityAccessor = (item) => item) => {
    if (!list || list.length === 0) return null;
    if (list.length === 1) return list[0];

    const N = list.length;
    const excludeCount = Math.max(1, Math.min(Math.floor(N / 2) - 1, N - 1));

    let history = [];
    try {
        const stored = localStorage.getItem(storageKey);
        if (stored) {
            history = JSON.parse(stored);
            if (!Array.isArray(history)) history = [];
        }
    } catch (e) {
        history = [];
    }

    const recentIdentities = history.slice(-excludeCount);
    let pool = list.filter(item => {
        const id = identityAccessor(item);
        return !recentIdentities.includes(id);
    });

    if (pool.length === 0) {
        pool = list;
    }

    const selectedItem = pool[Math.floor(Math.random() * pool.length)];
    const selectedId = identityAccessor(selectedItem);

    history.push(selectedId);
    if (history.length > N) {
        history = history.slice(-N);
    }

    try {
        localStorage.setItem(storageKey, JSON.stringify(history));
    } catch (e) {
        // ignore
    }

    return selectedItem;
};

const AuthLayout = ({ navLink, navLinkLabel, children }) => {
    const [quote, setQuote] = useState({ e: 'DELIVER WITH CONFIDENCE', h: 'Share files the professional way.', s: 'Secure delivery, instant previews, and activity tracking—all in one place.' });

    useEffect(() => {
        const quotes = [
            { e: 'DELIVER WITH CONFIDENCE', h: 'Share files the professional way.', s: 'Secure delivery, instant previews, and activity tracking—all in one place.' },
            { e: 'PREVIEW BEFORE DOWNLOAD', h: 'Instant previews for every delivery.', s: 'A faster way to review files before downloading.' },
            { e: 'READY FOR MORE', h: 'Get 30 GB. Free.', s: 'More space for your work, without worrying about storage limits.' },
            { e: 'BUILT FOR TRUST', h: 'Every file stays protected.', s: "Your content stays private from the moment it's shared." },
            { e: 'TRACK EVERY DELIVERY', h: 'Stay informed every step of the way.', s: 'See when your files are viewed, downloaded, and accessed with complete visibility.' },
            { e: 'SMART ACCESS', h: 'Every link, tailored to your needs.', s: 'Choose who can access your files, for how long, and how many times.' },
            { e: 'IMPORT FROM LINKS', h: 'from Drive link to SendByCloud.', s: 'Bring content directly from supported cloud links—no download required.' },
        ];
        const selected = getRandomItemWithHistory(quotes, 'sbc_auth_quote_history', (q) => q.h);
        if (selected) {
            setQuote(selected);
        }
    }, []);

    return (
        <div className="sbc-auth-root">

          

            {/* Marketing Copy */}
            <div className="sbc-auth-marketing" style={{ position: 'absolute', top: '44%', transform: 'translateY(-50%)', right: 74, width: 480, textAlign: 'right', zIndex: 7 }}>
                <div style={{ fontSize: 12, fontWeight: 700, letterSpacing: '.2em', color: '#4f6dff', marginBottom: 14 }}>{quote.e}</div>
                <h2 style={{ fontSize: 48, lineHeight: 1.05, fontWeight: 700, color: 'var(--sbc-strong)', margin: '0 0 16px', letterSpacing: '-.03em' }}>{quote.h}</h2>
                <p style={{ fontSize: 16, lineHeight: 1.6, color: 'var(--sbc-body)', fontWeight: 400, margin: '0 0 0 auto', maxWidth: 380 }}>{quote.s}</p>
            </div>

            {/* Form card */}
            <div className="sbc-auth-card">
                {children}
            </div>

            {/* Decorative floating file-type cards */}
            <FloatingCards />



        </div>
    );
};

export default AuthLayout;
