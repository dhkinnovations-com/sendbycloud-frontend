import { Link } from 'react-router-dom';
import { useState, useEffect } from 'react';

// ── Card colour constants (match standalone HTML CSS vars) ──────────────────
const C = {
    csh: 'rgba(26,32,86,.45)',
    cbd: 'rgba(20,22,58,.05)',
    ctext: '#1c2147',
    csub: '#7681a3',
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

// ── Google icon ──────────────────────────────────────────────────────────────
export const GoogleIcon = () => (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
        <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
        <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
        <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
        <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
    </svg>
);

// ── Floating file-type cards (right half of screen) ─────────────────────────
const FloatingCards = () => {
    return (
        <div className="sbc-auth-cards" aria-hidden="true" style={{ perspective: 1000, position: 'absolute', inset: 0, overflow: 'visible', pointerEvents: 'none', zIndex: 5 }}>
            
            {/* Wrapper anchored to the left of the form card to maintain a perfect gap */}
            <div style={{ position: 'absolute', right: 'calc(max(60px, 7vw) + 380px)', top: 100, bottom: 0, width: 500 }}>
                
                {/* ── DWG blueprint card ── */}
                <div style={{ position: 'absolute', left: 40, top: 40, transform: 'rotate(-9deg)', zIndex: 3, pointerEvents: 'auto' }}>
                    <div style={{ width: 160, padding: 12, borderRadius: 18, background: '#fff', border: `1px solid ${C.cbd}`, boxShadow: `0 28px 56px -26px ${C.csh}` }}>
                        <div style={{ height: 74, borderRadius: 11, background: '#eef4fb', position: 'relative', overflow: 'hidden', pointerEvents: 'none' }}>
                            <svg viewBox="0 0 180 82" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}>
                                <g fill="none" stroke="#4f6dff" strokeWidth="1.5" opacity=".85">
                                    <rect x="20" y="14" width="56" height="50" />
                                    <path d="M76 26 H114 V64 H76" />
                                    <rect x="114" y="44" width="30" height="20" />
                                    <circle cx="129" cy="54" r="6" />
                                </g>
                            </svg>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 7, marginTop: 12, justifyContent: 'center', pointerEvents: 'none' }}>
                            <span style={{ padding: '3px 6px', borderRadius: 4, background: '#e2e9ff', fontSize: 9, fontWeight: 800, color: '#2f4fd6' }}>DWG</span>
                            <span style={{ fontSize: 11, fontWeight: 700, color: C.ctext }}>floor-plan.dwg</span>
                        </div>
                    </div>
                </div>

                {/* ── ZIP folder card ── */}
                <div style={{ position: 'absolute', left: 300, top: 20, transform: 'rotate(5deg)', zIndex: 4, pointerEvents: 'auto' }}>
                    <div style={{ width: 140, padding: '12px 14px', borderRadius: 16, background: '#fff', border: `1px solid ${C.cbd}`, boxShadow: `0 28px 56px -26px ${C.csh}`, display: 'flex', alignItems: 'center', gap: 10 }}>
                        <span style={{ display: 'flex', flexShrink: 0, width: 36, height: 36, borderRadius: 10, background: 'linear-gradient(135deg,#f26a3d,#ff9166)', alignItems: 'center', justifyContent: 'center', pointerEvents: 'none' }}>
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M4 7a2 2 0 0 1 2-2h5l2 2h5a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2Z" />
                            </svg>
                        </span>
                        <div style={{ pointerEvents: 'none' }}>
                            <div style={{ fontSize: 11, fontWeight: 700, color: C.ctext }}>assets.zip</div>
                            <div style={{ fontSize: 10, fontWeight: 500, color: C.csub }}>248 files</div>
                        </div>
                    </div>
                </div>

                {/* ── XLSX card (No Popover) ── */}
                <div style={{ position: 'absolute', left: 140, top: 250, transform: 'rotate(-5deg)', zIndex: 6, pointerEvents: 'auto' }}>
                    <div style={{ width: 150, padding: 12, borderRadius: 16, background: '#fff', border: `1px solid ${C.cbd}`, boxShadow: `0 28px 56px -26px ${C.csh}`, display: 'flex', alignItems: 'center', gap: 10 }}>
                        <span style={{ display: 'flex', flexShrink: 0, width: 36, height: 40, borderRadius: 7, background: '#16bd92', border: '1px solid #139f7a', flexDirection: 'column', overflow: 'hidden', pointerEvents: 'none' }}>
                            <span style={{ height: 15, background: '#139f7a', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 7, fontWeight: 800, color: '#fff' }}>XLSX</span>
                            <span style={{ flex: 1, display: 'flex', flexWrap: 'wrap', gap: 2, padding: 3 }}>
                                <span style={{ width: 12, height: 6, background: 'rgba(255,255,255,0.4)', borderRadius: 1 }} />
                                <span style={{ width: 12, height: 6, background: 'rgba(255,255,255,0.4)', borderRadius: 1 }} />
                                <span style={{ width: 12, height: 6, background: 'rgba(255,255,255,0.4)', borderRadius: 1 }} />
                                <span style={{ width: 12, height: 6, background: 'rgba(255,255,255,0.4)', borderRadius: 1 }} />
                            </span>
                        </span>
                        <div style={{ pointerEvents: 'none' }}>
                            <div style={{ fontSize: 11, fontWeight: 700, color: C.ctext }}>budget.xlsx</div>
                            <div style={{ fontSize: 10, fontWeight: 500, color: C.csub }}>1.2 MB</div>
                        </div>
                    </div>
                </div>

                {/* ── Audio WAV card ── */}
                <div style={{ position: 'absolute', left: 270, top: 270, transform: 'rotate(12deg)', zIndex: 5, pointerEvents: 'auto' }}>
                    <div style={{ width: 150, padding: 14, borderRadius: 18, background: '#fff', border: `1px solid ${C.cbd}`, boxShadow: `0 28px 56px -26px ${C.csh}` }}>
                        <div style={{ display: 'flex', alignItems: 'flex-end', gap: 4, height: 36, pointerEvents: 'none' }}>
                            {[60, 95, 45, 100, 55, 78].map((h, i) => (
                                <span key={i} style={{ flex: 1, background: i % 2 === 0 ? '#16bd92' : '#3fd6a8', borderRadius: 2, height: `${h}%`, transformOrigin: 'bottom' }} />
                            ))}
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 12, pointerEvents: 'none' }}>
                            <span style={{ padding: '3px 6px', borderRadius: 4, background: '#e1f7f0', fontSize: 9, fontWeight: 800, color: '#0e9974' }}>WAV</span>
                            <span style={{ fontSize: 11, fontWeight: 700, color: C.ctext }}>track.wav</span>
                        </div>
                    </div>
                </div>

                {/* ── Edge-fast delivery chip ── */}
                <div style={{ position: 'absolute', left: 180, top: 380, transform: 'rotate(-2deg)', zIndex: 7, pointerEvents: 'auto' }}>
                    <div style={{ width: 145, padding: '10px 12px', borderRadius: 14, background: '#fff', border: `1px solid ${C.cbd}`, boxShadow: `0 26px 52px -24px ${C.csh}`, display: 'flex', alignItems: 'center', gap: 10 }}>
                        <span style={{ display: 'flex', flexShrink: 0, width: 40, height: 40, borderRadius: 11, background: 'linear-gradient(135deg,#2f4fd6,#4f6dff)', alignItems: 'center', justifyContent: 'center', boxShadow: '0 10px 20px -8px rgba(79,109,255,.7)', pointerEvents: 'none' }}>
                            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"></polygon>
                            </svg>
                        </span>
                        <div style={{ pointerEvents: 'none' }}>
                            <div style={{ fontSize: 11, fontWeight: 800, color: C.ctext, lineHeight: 1.15 }}>Edge-fast</div>
                            <div style={{ fontSize: 9, fontWeight: 700, color: '#4f6dff', letterSpacing: '.04em' }}>GLOBAL DELIVERY</div>
                        </div>
                    </div>
                </div>

                {/* ── End-to-end encrypted chip ── */}
                <div style={{ position: 'absolute', left: 40, top: 450, transform: 'rotate(-5deg)', zIndex: 8, pointerEvents: 'auto' }}>
                    <div style={{ width: 145, padding: '10px 12px', borderRadius: 14, background: '#fff', border: `1px solid ${C.cbd}`, boxShadow: `0 26px 52px -24px ${C.csh}`, display: 'flex', alignItems: 'center', gap: 10 }}>
                        <span style={{ display: 'flex', flexShrink: 0, width: 40, height: 40, borderRadius: 11, background: 'linear-gradient(135deg,#0fa97a,#22d39c)', alignItems: 'center', justifyContent: 'center', boxShadow: '0 10px 20px -8px rgba(15,169,122,.7)', pointerEvents: 'none' }}>
                            <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
                                <path d="M12 2.5 19 5.4v5.1c0 4.7-3 8-7 9.5-4-1.5-7-4.8-7-9.5V5.4L12 2.5Z" fill="rgba(255,255,255,.22)" stroke="#fff" strokeWidth="1.6" strokeLinejoin="round" />
                                <path d="m8.7 12.2 2.3 2.3 4.2-4.6" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                            </svg>
                        </span>
                        <div style={{ pointerEvents: 'none' }}>
                            <div style={{ fontSize: 11, fontWeight: 800, color: C.ctext, lineHeight: 1.15 }}>End-to-end</div>
                            <div style={{ fontSize: 9, fontWeight: 700, color: '#0e9974', letterSpacing: '.04em' }}>AES-256 ENCRYPTED</div>
                        </div>
                    </div>
                </div>

            </div>
        </div>
    );
};

// ── Shared auth page layout ──────────────────────────────────────────────────
/**
 * @param {{ navLink: string, navLinkLabel: string, children: React.ReactNode }} props
 */
const AuthLayout = ({ navLink, navLinkLabel, children }) => (
    <div className="sbc-auth-root">

        {/* Top navigation */}
        <nav className="sbc-auth-nav">
            <Link to="/" style={{ display: 'flex', alignItems: 'center', gap: 10, textDecoration: 'none' }}>

            </Link>

            <Link
                to={navLink}
                id="sbc-auth-nav-link"
                style={{ padding: '9px 20px', borderRadius: 999, background: '#4f6dff', color: '#fff', fontSize: 13, fontWeight: 700, textDecoration: 'none', lineHeight: 1, letterSpacing: '-.01em', boxShadow: '0 4px 14px -4px rgba(79,109,255,.5)', transition: 'opacity .15s' }}
                onMouseEnter={e => e.currentTarget.style.opacity = '.85'}
                onMouseLeave={e => e.currentTarget.style.opacity = '1'}
            >
                {navLinkLabel}
            </Link>
        </nav>

        {/* Marketing Copy */}
        <div className="sbc-auth-marketing" style={{ position: 'absolute', top: '50%', transform: 'translateY(-50%)', left: 74, width: 480, textAlign: 'left', zIndex: 7 }}>
            <div style={{ fontSize: 12, fontWeight: 700, letterSpacing: '.2em', color: '#4f6dff', marginBottom: 14 }}>ONE LINK, DONE</div>
            <h2 style={{ fontSize: 48, lineHeight: 1.05, fontWeight: 700, color: '#181b3d', margin: '0 0 16px', letterSpacing: '-.03em' }}>Share it once. That's it.</h2>
            <p style={{ fontSize: 16, lineHeight: 1.6, color: '#6d7591', fontWeight: 400, margin: 0, maxWidth: 380 }}>Bundle any mix of files into a single secure link and send it on its way.</p>
        </div>

        {/* Form card */}
        <div className="sbc-auth-card">
            {children}
        </div>

        {/* Decorative floating file-type cards */}
        <FloatingCards />

    </div>
);

export default AuthLayout;
