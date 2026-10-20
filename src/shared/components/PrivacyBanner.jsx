/* eslint-disable */
import React, { useState, useEffect } from 'react';
import { ShieldCheck } from 'lucide-react';

const getCookie = (name) => {
    if (typeof document === 'undefined') return null;
    const value = `; ${document.cookie}`;
    const parts = value.split(`; ${name}=`);
    if (parts.length === 2) return parts.pop().split(';').shift();
    return null;
};

const setCookie = (name, value, days) => {
    const date = new Date();
    date.setTime(date.getTime() + (days * 24 * 60 * 60 * 1000));
    document.cookie = `${name}=${value}; expires=${date.toUTCString()}; path=/; SameSite=Lax`;
};

/**
 * Cookie banner is deferred until after first paint / idle so it does not
 * dominate LCP / Speed Index on cold Lighthouse runs (no consent cookie).
 */
const PrivacyBanner = () => {
    const needsConsent = () => {
        if (typeof document === 'undefined') return false;
        return !getCookie('sbc_cookie_consent');
    };

    const [isVisible, setIsVisible] = useState(false);
    const [showPolicy, setShowPolicy] = useState(false);
    const [cookieData, setCookieData] = useState(null);

    useEffect(() => {
        if (!needsConsent()) return undefined;

        let cancelled = false;
        let idleId;
        let timeoutId;
        let raf1;
        let raf2;

        const reveal = () => {
            if (!cancelled) setIsVisible(true);
        };

        const schedule = () => {
            if (typeof window.requestIdleCallback === 'function') {
                idleId = window.requestIdleCallback(reveal, { timeout: 3500 });
            } else {
                timeoutId = window.setTimeout(reveal, 1800);
            }
        };

        // Wait for load (or next frames) so LCP can settle on the main card first.
        if (document.readyState === 'complete') {
            raf1 = requestAnimationFrame(() => {
                raf2 = requestAnimationFrame(schedule);
            });
        } else {
            window.addEventListener('load', schedule, { once: true });
            // Safety if load already fired oddly
            timeoutId = window.setTimeout(schedule, 2500);
        }

        return () => {
            cancelled = true;
            if (idleId != null && typeof window.cancelIdleCallback === 'function') {
                window.cancelIdleCallback(idleId);
            }
            if (timeoutId != null) window.clearTimeout(timeoutId);
            if (raf1 != null) cancelAnimationFrame(raf1);
            if (raf2 != null) cancelAnimationFrame(raf2);
            window.removeEventListener('load', schedule);
        };
    }, []);

    useEffect(() => {
        if (!showPolicy || cookieData) return;
        let cancelled = false;
        import('../../features/info/pages/siteCookiesData')
            .then((m) => {
                if (!cancelled) setCookieData(m.cookieData);
            })
            .catch(() => {});
        return () => {
            cancelled = true;
        };
    }, [showPolicy, cookieData]);

    const handleAccept = () => {
        setCookie('sbc_cookie_consent', 'accepted', 365);
        setIsVisible(false);
    };

    const handleReject = () => {
        setCookie('sbc_cookie_consent', 'rejected', 14);
        setIsVisible(false);
    };

    if (!isVisible) return null;

    return (
        <>
            <div className="fixed inset-0 z-[999] bg-black/20 dark:bg-black/50 backdrop-blur-[6px] pointer-events-auto" />

            <div className="fixed bottom-0 left-0 right-0 z-[1000] p-4 sm:p-6 md:p-8 flex justify-center pointer-events-none">
                <div className="bg-white/95 dark:bg-[#121217]/95 backdrop-blur-xl w-full max-w-[1240px] rounded-[24px] sm:rounded-[32px] shadow-[0_12px_45px_rgba(0,0,0,0.08)] dark:shadow-[0_20px_60px_rgba(0,0,0,0.4)] p-4 sm:p-5 md:p-6 flex flex-col items-center justify-between gap-6 pointer-events-auto border border-gray-150/40 dark:border-white/5">
                    <div className="flex flex-col lg:flex-row items-center justify-between w-full gap-6">
                        <div className="flex items-center gap-4 flex-1 w-full lg:w-auto">
                            <div className="w-12 h-12 rounded-full bg-white dark:bg-zinc-900 border border-gray-100 dark:border-white/10 shadow-[0_4px_12px_rgba(0,0,0,0.04)] flex items-center justify-center shrink-0">
                                <ShieldCheck className="w-6 h-6 text-blue-600 dark:text-blue-500" />
                            </div>

                            <div className="flex flex-col gap-0.5 text-left min-w-0">
                                <h3 className="text-[15px] sm:text-[16px] font-black text-gray-900 dark:text-white tracking-tight leading-tight">
                                    We value your privacy
                                </h3>
                                <p className="text-[12px] sm:text-[13px] text-gray-500 dark:text-zinc-400 font-bold leading-relaxed">
                                    We use cookies and similar technologies to enhance your experience, analyse site traffic, and support our services. Learn more in our{' '}
                                    <span onClick={() => setShowPolicy(!showPolicy)} className="text-blue-600 dark:text-blue-400 hover:underline font-extrabold cursor-pointer">
                                        Cookie Policy.
                                    </span>
                                </p>
                            </div>
                        </div>

                        <div className="flex flex-wrap items-center justify-start lg:justify-end gap-3 sm:gap-4 shrink-0 w-full lg:w-auto border-t lg:border-t-0 pt-4 lg:pt-0 border-gray-100 dark:border-white/5">
                            <button
                                type="button"
                                onClick={handleAccept}
                                className="px-6 h-11 bg-blue-600 hover:bg-[var(--sbc-primary-700)] dark:bg-[var(--sbc-primary-600)] dark:hover:bg-[var(--sbc-primary-700)] text-white text-[13px] font-bold rounded-xl transition-all shadow-md shadow-blue-500/10 hover:scale-[1.02] active:scale-95"
                            >
                                Accept All
                            </button>
                            <button
                                type="button"
                                onClick={handleReject}
                                className="px-6 h-11 border border-blue-500/25 hover:border-blue-500 text-blue-600 dark:text-blue-450 text-[13px] font-bold rounded-xl hover:bg-blue-50/50 dark:hover:bg-blue-950/15 transition-all active:scale-95"
                            >
                                Reject All
                            </button>
                        </div>
                    </div>

                    {showPolicy && (
                        <div className="w-full text-left overflow-hidden">
                            <div className="w-full max-h-[50vh] overflow-y-auto scrollbar-thin scrollbar-thumb-gray-200 dark:scrollbar-thumb-zinc-800 pr-4 mt-2 pb-2 space-y-6 text-[13px] sm:text-[14px]">
                                <div className="h-px w-full bg-gray-100 dark:bg-white/5 mb-6" />
                                {(cookieData || []).map((section, index) => (
                                    <section key={index} className="space-y-2 text-gray-600 dark:text-zinc-400">
                                        <h4 className="text-gray-900 dark:text-white font-bold">{section.title}</h4>
                                        <div className="space-y-2">
                                            {section.content.map((p, i) => (
                                                <p key={i}>{p}</p>
                                            ))}
                                        </div>
                                    </section>
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </>
    );
};

export default PrivacyBanner;
