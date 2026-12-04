/**
 * SEC-08 Phase B: Content-Security-Policy-Report-Only for the web app.
 *
 * Single source of truth for the policy. Vercel reads vercel.json statically,
 * so `node scripts/sync-csp-headers.mjs` copies the production policy there and
 * securityHeaders.test.js fails if the two drift apart. middleware.js imports the
 * same value for edge-generated responses, and vite.config.js uses the local one
 * for `vite preview`.
 *
 * Report-Only by design: no report-uri / report-to / report-sample, so violation
 * details stay in the browser console and are never sent anywhere.
 */

export const CSP_REPORT_ONLY_HEADER = 'Content-Security-Policy-Report-Only';

/**
 * SHA-256 hashes of the inline scripts that must keep running before first paint.
 * Recompute with `node scripts/sync-csp-headers.mjs --print-hashes` after editing them.
 */
export const INLINE_SCRIPT_HASHES = Object.freeze({
    // index.html (and every prerendered page): early session class for the navbar.
    sessionBoot: "'sha256-olKmm3iIA+IIYv7bnQvrzDU7gWK9zQq0HVoGeqT0rQE='",
    // index.html (and every prerendered page): no-flash theme initialisation.
    themeBoot: "'sha256-H6eckJ8UbImi2lvSs2hBjca2tN2ipV5ESZwcai11tuo='",
    // public/mitm.html: StreamSaver helper that registers /sw.js.
    // SEC-10: hash updated after origin/sender validation hardening.
    streamSaverMitm: "'sha256-+snu36E1rfI+mpnC6hw9cHN/T7ALoITFOmtNuIpPU3c='",
});

/** Fixed third-party sources, grouped by the feature that needs them. */
const GOOGLE_IDENTITY = {
    script: ['https://accounts.google.com/gsi/client'],
    style: ['https://accounts.google.com/gsi/style'],
    frame: ['https://accounts.google.com/gsi/'],
    connect: ['https://accounts.google.com/gsi/'],
};
const FIREBASE_AUTH = {
    // signInWithPopup loads gapi from apis.google.com; the Drive Picker uses it too.
    script: ['https://apis.google.com'],
    connect: ['https://identitytoolkit.googleapis.com', 'https://securetoken.googleapis.com'],
};
const GOOGLE_DRIVE_PICKER = { frame: ['https://docs.google.com'] };
const GOOGLE_PROFILE_PHOTOS = { img: ['https://lh3.googleusercontent.com'] };
// Firebase Analytics only loads after cookie consent (firebase.js).
const CONSENTED_ANALYTICS = {
    script: ['https://www.googletagmanager.com'],
    connect: [
        'https://firebase.googleapis.com',
        'https://firebaseinstallations.googleapis.com',
        'https://www.google-analytics.com',
        'https://region1.google-analytics.com',
        'https://analytics.google.com',
    ],
    img: ['https://www.google-analytics.com', 'https://www.googletagmanager.com'],
};

/** Deployment-specific origins. Every value is validated; nothing is left as a placeholder. */
export const FRONTEND_CSP_ENVIRONMENTS = Object.freeze({
    production: Object.freeze({
        apiOrigins: ['https://transfer.sendbycloud.com'],
        cdnOrigins: ['https://cdn.sendbycloud.com'],
        // Presigned uploads/downloads are path-style on the R2 account endpoint.
        storageOrigins: ['https://bb552a6e1a1a386e53ec4b74c46a9275.r2.cloudflarestorage.com'],
        firebaseAuthOrigin: 'https://auth.sendbycloud.com',
        sentryIngestOrigin: 'https://o4512349396008960.ingest.us.sentry.io',
        desktopBridgeOrigin: 'http://127.0.0.1:19999',
    }),
    local: Object.freeze({
        apiOrigins: ['https://transfer.sendbycloud.com', 'http://localhost:3000'],
        cdnOrigins: ['https://cdn.sendbycloud.com'],
        storageOrigins: ['https://bb552a6e1a1a386e53ec4b74c46a9275.r2.cloudflarestorage.com'],
        firebaseAuthOrigin: 'https://auth.sendbycloud.com',
        sentryIngestOrigin: 'https://o4512349396008960.ingest.us.sentry.io',
        desktopBridgeOrigin: 'http://127.0.0.1:19999',
    }),
});

const LOOPBACK_HOSTS = new Set(['localhost', '127.0.0.1']);

/**
 * Accepts a bare origin (scheme://host[:port]) only. Rejects wildcards, paths,
 * credentials, query strings and unresolved template placeholders.
 */
export function assertOrigin(value, name) {
    if (typeof value !== 'string' || !value.trim()) {
        throw new Error(`CSP config "${name}" is missing`);
    }
    if (/[*{}$<>\s]/.test(value) || /undefined|null/i.test(value)) {
        throw new Error(`CSP config "${name}" is not a concrete origin`);
    }
    let url;
    try {
        url = new URL(value);
    } catch {
        throw new Error(`CSP config "${name}" is not a valid URL`);
    }
    if (url.origin !== value) {
        throw new Error(`CSP config "${name}" must be a bare origin`);
    }
    const loopback = LOOPBACK_HOSTS.has(url.hostname);
    const allowed = ['https:', 'wss:'].includes(url.protocol) ||
        (loopback && ['http:', 'ws:'].includes(url.protocol));
    if (!allowed) {
        throw new Error(`CSP config "${name}" must use https (http only for loopback)`);
    }
    return value;
}

function origins(list, name) {
    if (!Array.isArray(list) || list.length === 0) {
        throw new Error(`CSP config "${name}" is missing`);
    }
    return list.map((value, i) => assertOrigin(value, `${name}[${i}]`));
}

export function serializeCsp(directives) {
    return Object.entries(directives)
        .map(([name, sources]) => [name, ...new Set(sources)].join(' '))
        .join('; ');
}

export function buildFrontendCspDirectives(config) {
    if (!config || typeof config !== 'object') throw new Error('CSP config is missing');
    const api = origins(config.apiOrigins, 'apiOrigins');
    const cdn = origins(config.cdnOrigins, 'cdnOrigins');
    const storage = origins(config.storageOrigins, 'storageOrigins');
    const firebaseAuth = assertOrigin(config.firebaseAuthOrigin, 'firebaseAuthOrigin');
    const sentry = assertOrigin(config.sentryIngestOrigin, 'sentryIngestOrigin');
    const desktopBridge = assertOrigin(config.desktopBridgeOrigin, 'desktopBridgeOrigin');
    const files = [...api, ...cdn, ...storage];

    return {
        'default-src': ["'self'"],
        'script-src': [
            "'self'",
            ...Object.values(INLINE_SCRIPT_HASHES),
            ...GOOGLE_IDENTITY.script,
            ...FIREBASE_AUTH.script,
            ...CONSENTED_ANALYTICS.script,
        ],
        // React style props, framer-motion and Tailwind runtime styles are inline (Phase D).
        'style-src': ["'self'", "'unsafe-inline'", ...GOOGLE_IDENTITY.style],
        'img-src': [
            "'self'", 'data:', 'blob:', ...files,
            ...GOOGLE_PROFILE_PHOTOS.img, ...CONSENTED_ANALYTICS.img,
        ],
        'media-src': ["'self'", 'blob:', ...files],
        'font-src': ["'self'", 'data:'],
        'connect-src': [
            "'self'", ...files,
            ...FIREBASE_AUTH.connect, ...GOOGLE_IDENTITY.connect,
            ...CONSENTED_ANALYTICS.connect, sentry, desktopBridge,
        ],
        // blob: PDF previews, hidden-iframe native downloads, StreamSaver /mitm.html,
        // Firebase auth helper iframe, Google sign-in and Drive Picker.
        'frame-src': [
            "'self'", 'blob:', ...files, firebaseAuth,
            ...GOOGLE_IDENTITY.frame, ...GOOGLE_DRIVE_PICKER.frame,
        ],
        // Spreadsheet + PDF workers are same-origin; hls.js uses a blob: worker; /sw.js.
        'worker-src': ["'self'", 'blob:'],
        'child-src': ["'self'", 'blob:'],
        'manifest-src': ["'self'"],
        'object-src': ["'none'"],
        'base-uri': ["'self'"],
        'form-action': ["'self'"],
        'frame-ancestors': ["'self'"],
    };
}

export function buildFrontendCsp(config) {
    return serializeCsp(buildFrontendCspDirectives(config));
}

export function frontendCspFor(environment) {
    const config = FRONTEND_CSP_ENVIRONMENTS[environment];
    if (!config) throw new Error(`Unknown CSP environment "${environment}"`);
    return buildFrontendCsp(config);
}

export const FRONTEND_CSP_REPORT_ONLY = frontendCspFor('production');
