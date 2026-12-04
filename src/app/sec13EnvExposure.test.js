/**
 * SEC-13 — Environment variable exposure tests.
 *
 * Verify that:
 *   1. GOOGLE_ prefixed vars are NOT present in import.meta.env (envPrefix=VITE_ only).
 *   2. VITE_GOOGLE_* vars are still accessible (Google Picker / OAuth still work).
 *   3. SENTRY_AUTH_TOKEN is NOT bundled (no VITE_ prefix).
 *   4. constant.js reads only VITE_GOOGLE_* — no bare GOOGLE_ fallback.
 *   5. Source-code assertions confirm the envPrefix and fallback removals.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import * as constants from './constant';

// ---------------------------------------------------------------------------
// import.meta.env namespace checks
// ---------------------------------------------------------------------------
describe('SEC-13 envPrefix: GOOGLE_ vars not in import.meta.env', () => {
    it('import.meta.env does not contain GOOGLE_API_KEY (bare prefix)', () => {
        // After removing GOOGLE_ from envPrefix, Vite no longer bundles vars
        // with that prefix. The key is undefined (not empty string) if unset.
        expect(import.meta.env.GOOGLE_API_KEY).toBeUndefined();
    });

    it('import.meta.env does not contain GOOGLE_APP_ID (bare prefix)', () => {
        expect(import.meta.env.GOOGLE_APP_ID).toBeUndefined();
    });

    it('import.meta.env does not contain a synthetic confidential GOOGLE_ var', () => {
        // Synthetic: GOOGLE_CLIENT_SECRET, GOOGLE_PRIVATE_KEY etc.
        // These keys will never appear in import.meta.env after the envPrefix change.
        expect(import.meta.env.GOOGLE_CLIENT_SECRET).toBeUndefined();
        expect(import.meta.env.GOOGLE_PRIVATE_KEY).toBeUndefined();
        expect(import.meta.env.GOOGLE_SERVICE_ACCOUNT_KEY).toBeUndefined();
    });

    it('SENTRY_AUTH_TOKEN is not in import.meta.env (build-time only)', () => {
        // SENTRY_AUTH_TOKEN has no VITE_ prefix — must never reach the browser bundle.
        expect(import.meta.env.SENTRY_AUTH_TOKEN).toBeUndefined();
    });
});

describe('SEC-13 VITE_GOOGLE_* vars are still accessible', () => {
    it('import.meta.env.VITE_GOOGLE_API_KEY is defined (Drive Picker key present)', () => {
        // VITE_ prefix is still in envPrefix — these must remain accessible.
        // In CI / test env the value may be empty string but the key must be defined.
        expect(import.meta.env.VITE_GOOGLE_API_KEY).toBeDefined();
    });

    it('import.meta.env.VITE_GOOGLE_APP_ID is defined (Drive Picker appId present)', () => {
        expect(import.meta.env.VITE_GOOGLE_APP_ID).toBeDefined();
    });

    it('import.meta.env.VITE_GOOGLE_OAUTH_CLIENT_ID is defined (social auth)', () => {
        expect(import.meta.env.VITE_GOOGLE_OAUTH_CLIENT_ID).toBeDefined();
    });
});

// ---------------------------------------------------------------------------
// constant.js exports — GOOGLE_API_KEY / GOOGLE_APP_ID resolve to VITE_* values
// ---------------------------------------------------------------------------
describe('SEC-13 constant.js exports read from VITE_GOOGLE_* only', () => {
    it('GOOGLE_API_KEY export matches VITE_GOOGLE_API_KEY env var', () => {
        const expected = (import.meta.env.VITE_GOOGLE_API_KEY || '').trim();
        expect(constants.GOOGLE_API_KEY).toBe(expected);
    });

    it('GOOGLE_APP_ID export matches VITE_GOOGLE_APP_ID env var', () => {
        const expected = (import.meta.env.VITE_GOOGLE_APP_ID || '').trim();
        expect(constants.GOOGLE_APP_ID).toBe(expected);
    });

    it('GOOGLE_OAUTH_CLIENT_ID export is a string', () => {
        expect(typeof constants.GOOGLE_OAUTH_CLIENT_ID).toBe('string');
    });
});

// ---------------------------------------------------------------------------
// Source-code assertions — confirm changes are in place
// ---------------------------------------------------------------------------
// Vitest runs with cwd = sbc-frontend project root
const frontendRoot = process.cwd();

describe('SEC-13 source-code assertions', () => {
    it('vite.config.js does not contain GOOGLE_ in envPrefix', () => {
        const src = readFileSync(resolve(frontendRoot, 'vite.config.js'), 'utf8');
        // The envPrefix array must not include 'GOOGLE_' as a string
        expect(src).not.toMatch(/"GOOGLE_"/);
        expect(src).not.toMatch(/'GOOGLE_'/);
    });

    it('vite.config.js still contains VITE_ in envPrefix', () => {
        const src = readFileSync(resolve(frontendRoot, 'vite.config.js'), 'utf8');
        expect(src).toMatch(/['"]VITE_['"]/);
    });

    it('constant.js does not read import.meta.env.GOOGLE_API_KEY (bare fallback removed)', () => {
        const src = readFileSync(resolve(frontendRoot, 'src/app/constant.js'), 'utf8');
        expect(src).not.toMatch(/import\.meta\.env\.GOOGLE_API_KEY/);
    });

    it('constant.js does not read import.meta.env.GOOGLE_APP_ID (bare fallback removed)', () => {
        const src = readFileSync(resolve(frontendRoot, 'src/app/constant.js'), 'utf8');
        expect(src).not.toMatch(/import\.meta\.env\.GOOGLE_APP_ID/);
    });

    it('constant.js reads VITE_GOOGLE_API_KEY and VITE_GOOGLE_APP_ID', () => {
        const src = readFileSync(resolve(frontendRoot, 'src/app/constant.js'), 'utf8');
        expect(src).toMatch(/VITE_GOOGLE_API_KEY/);
        expect(src).toMatch(/VITE_GOOGLE_APP_ID/);
    });

    it('.env.example does not list bare GOOGLE_API_KEY or GOOGLE_APP_ID as active vars', () => {
        const src = readFileSync(resolve(frontendRoot, '.env.example'), 'utf8');
        // Active (uncommented) lines must not set bare GOOGLE_ vars
        const activeLines = src.split('\n').filter(l => !l.trim().startsWith('#') && l.trim());
        const bareGoogleVars = activeLines.filter(l => /^GOOGLE_(API_KEY|APP_ID)=/.test(l));
        expect(bareGoogleVars).toHaveLength(0);
    });
});
