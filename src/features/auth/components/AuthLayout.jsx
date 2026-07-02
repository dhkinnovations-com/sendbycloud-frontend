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
            <div style={{ position: 'absolute', right: 'calc(max(60px, 7vw) + 400px)', top: 180, bottom: 0, width: 500 }}>

                {/* ── SECURE · one-time download (labeled chip) ── */}
                <div style={{ position: 'absolute', left: 40, top: 40, transform: 'rotate(-7deg)', zIndex: 6, pointerEvents: 'auto' }}>
                    <div style={{ width: 170, padding: '11px 13px', borderRadius: 16, background: '#fff', border: `1px solid ${C.cbd}`, boxShadow: `0 26px 52px -24px ${C.csh}`, display: 'flex', alignItems: 'center', gap: 11 }}>
                        <span style={{ position: 'relative', display: 'flex', flex: '0 0 46px', width: 46, height: 46, borderRadius: 13, background: 'linear-gradient(135deg,#f26a3d,#ff9166)', alignItems: 'center', justifyContent: 'center', boxShadow: '0 10px 20px -8px rgba(242,106,61,.7)' }}>
                            <svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M12 4v9m0 0 3.5-3.5M12 13l-3.5-3.5" />
                                <path d="M5 17.5h14" />
                            </svg>
                            <span style={{ position: 'absolute', top: -7, right: -7, height: 19, minWidth: 19, padding: '0 4px', borderRadius: 10, background: '#181b3d', color: '#fff', fontSize: 9.5, fontWeight: 800, display: 'flex', alignItems: 'center', justifyContent: 'center', border: '2px solid #fff' }}>1×</span>
                        </span>
                        <div>
                            <div style={{ fontSize: 12, fontWeight: 800, color: C.ctext, lineHeight: 1.15 }}>One-time</div>
                            <div style={{ fontSize: 10, fontWeight: 700, color: '#e0653c', letterSpacing: '.04em' }}>DOWNLOAD ONCE</div>
                        </div>
                    </div>
                </div>

                {/* ── SECURE · password-protected link (labeled chip) ── */}
                <div style={{ position: 'absolute', left: 300, top: 60, transform: 'rotate(8deg)', zIndex: 6, pointerEvents: 'auto' }}>
                    <div style={{ width: 170, padding: '11px 13px', borderRadius: 16, background: '#fff', border: `1px solid ${C.cbd}`, boxShadow: `0 26px 52px -24px ${C.csh}`, display: 'flex', alignItems: 'center', gap: 11 }}>
                        <span style={{ position: 'relative', display: 'flex', flex: '0 0 46px', width: 46, height: 46, borderRadius: 13, background: 'linear-gradient(135deg,#4f6dff,#7d62ff)', alignItems: 'center', justifyContent: 'center', boxShadow: '0 10px 20px -8px rgba(79,109,255,.7)' }}>
                            <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                                <rect x="4.5" y="10" width="15" height="10.5" rx="3" fill="rgba(255,255,255,.2)" stroke="#fff" strokeWidth="1.6" />
                                <path d="M7.8 10V7.6a4.2 4.2 0 0 1 8.4 0V10" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" />
                                <circle cx="12" cy="14.6" r="1.5" fill="#fff" />
                                <path d="M12 16v1.6" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" />
                            </svg>
                        </span>
                        <div>
                            <div style={{ fontSize: 12, fontWeight: 800, color: C.ctext, lineHeight: 1.15 }}>Password</div>
                            <div style={{ fontSize: 10, fontWeight: 700, color: '#4f6dff', letterSpacing: '.04em' }}>PROTECTED LINK</div>
                        </div>
                    </div>
                </div>

                {/* ── AUDIO (track.wav) ── */}
                <div style={{ position: 'absolute', left: 160, top: 110, transform: 'rotate(-3deg)', zIndex: 4, pointerEvents: 'auto' }}>
                    <div style={{ width: 172, padding: 14, borderRadius: 18, background: '#fff', border: `1px solid ${C.cbd}`, boxShadow: `0 28px 56px -26px ${C.csh}` }}>
                        <div style={{ display: 'flex', alignItems: 'flex-end', gap: 3, height: 40 }}>
                            <span style={{ flex: 1, background: '#16bd92', borderRadius: 2, height: '60%', transformOrigin: 'bottom' }} />
                            <span style={{ flex: 1, background: '#3fd6a8', borderRadius: 2, height: '95%', transformOrigin: 'bottom' }} />
                            <span style={{ flex: 1, background: '#16bd92', borderRadius: 2, height: '45%', transformOrigin: 'bottom' }} />
                            <span style={{ flex: 1, background: '#3fd6a8', borderRadius: 2, height: '100%', transformOrigin: 'bottom' }} />
                            <span style={{ flex: 1, background: '#16bd92', borderRadius: 2, height: '55%', transformOrigin: 'bottom' }} />
                            <span style={{ flex: 1, background: '#3fd6a8', borderRadius: 2, height: '78%', transformOrigin: 'bottom' }} />
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 7, marginTop: 11 }}>
                            <span style={{ padding: '2px 6px', borderRadius: 5, background: '#e1f7f0', fontSize: 9, fontWeight: 800, color: '#0e9974' }}>WAV</span>
                            <span style={{ fontSize: 12, fontWeight: 700, color: C.ctext }}>track.wav</span>
                        </div>
                    </div>
                </div>

                {/* ── PSD (poster.psd) ── */}
                <div style={{ position: 'absolute', left: 80, top: 190, transform: 'rotate(-6deg)', zIndex: 5, pointerEvents: 'auto' }}>
                    <div style={{ width: 172, padding: '13px 15px', borderRadius: 16, background: '#fff', border: `1px solid ${C.cbd}`, boxShadow: `0 28px 56px -26px ${C.csh}`, display: 'flex', alignItems: 'center', gap: 11 }}>
                        <span style={{ display: 'flex', width: 40, height: 40, borderRadius: 11, background: 'linear-gradient(135deg,#2f80ed,#56ccf2)', alignItems: 'center', justifyContent: 'center' }}>
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="1.7" strokeLinejoin="round" strokeLinecap="round">
                                <path d="M12 3 3 7.5 12 12l9-4.5Z" />
                                <path d="M3 12l9 4.5L21 12" />
                                <path d="M3 16.5 12 21l9-4.5" />
                            </svg>
                        </span>
                        <div>
                            <div style={{ fontSize: 12, fontWeight: 700, color: C.ctext }}>poster.psd</div>
                            <div style={{ fontSize: 10.5, fontWeight: 500, color: C.csub }}>Photoshop · 64 MB</div>
                        </div>
                    </div>
                </div>

                {/* ── DWG (floor-plan.dwg) ── */}
                <div style={{ position: 'absolute', left: 130, top: 280, transform: 'rotate(-12deg)', zIndex: 3, pointerEvents: 'auto' }}>
                    <div style={{ width: 190, padding: 13, borderRadius: 18, background: '#fff', border: `1px solid ${C.cbd}`, boxShadow: `0 28px 56px -26px ${C.csh}` }}>
                        <div style={{ height: 82, borderRadius: 11, background: '#eef4fb', position: 'relative', overflow: 'hidden' }}>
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
                            <span style={{ padding: '2px 6px', borderRadius: 5, background: '#e2e9ff', fontSize: 9, fontWeight: 800, color: '#2f4fd6' }}>DWG</span>
                            <span style={{ fontSize: 12, fontWeight: 700, color: C.ctext }}>floor-plan.dwg</span>
                        </div>
                    </div>
                </div>

                {/* ── XLS (budget.xlsx) ── */}
                <div style={{ position: 'absolute', left: 320, top: 400, transform: 'rotate(9deg)', zIndex: 5, pointerEvents: 'auto' }}>
                    <div style={{ width: 168, padding: '13px 15px', borderRadius: 16, background: '#fff', border: `1px solid ${C.cbd}`, boxShadow: `0 28px 56px -26px ${C.csh}`, display: 'flex', alignItems: 'center', gap: 11 }}>
                        <span style={{ display: 'flex', width: 40, height: 40, borderRadius: 11, background: 'linear-gradient(135deg,#0f9d58,#34c97a)', alignItems: 'center', justifyContent: 'center' }}>
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="1.7" strokeLinejoin="round">
                                <rect x="4" y="4" width="16" height="16" rx="2" />
                                <path d="M4 10h16M4 15h16M10 4v16" />
                            </svg>
                        </span>
                        <div>
                            <div style={{ fontSize: 12, fontWeight: 700, color: C.ctext }}>budget.xlsx</div>
                            <div style={{ fontSize: 10.5, fontWeight: 500, color: C.csub }}>1.2 MB</div>
                        </div>
                    </div>
                </div>

                {/* sparkle accents (fixed) */}
                <svg width="28" height="28" viewBox="0 0 24 24" style={{ position: 'absolute', left: 0, top: 130, zIndex: 2 }}>
                    <path d="M12 2l1.6 6.4L20 10l-6.4 1.6L12 18l-1.6-6.4L4 10l6.4-1.6Z" fill="#f6a079" />
                </svg>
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
                <LogoIcon size={42} />
                <span style={{ fontSize: 21, fontWeight: 700, color: '#181b3d', letterSpacing: '-.02em' }}>SendByCloud</span>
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
            <div style={{ fontSize: 12, fontWeight: 700, letterSpacing: '.2em', color: '#4f6dff', marginBottom: 14 }}>TRUSTED WORLDWIDE</div>
            <h2 style={{ fontSize: 48, lineHeight: 1.05, fontWeight: 700, color: '#181b3d', margin: '0 0 16px', letterSpacing: '-.03em' }}>Files that arrive, every time.</h2>
            <p style={{ fontSize: 16, lineHeight: 1.6, color: '#6d7591', fontWeight: 400, margin: 0, maxWidth: 380 }}>A global delivery network moves your transfers fast, wherever they need to land.</p>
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
