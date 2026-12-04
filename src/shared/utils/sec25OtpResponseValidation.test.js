import { describe, expect, it } from 'vitest';
import { isStrictApiSuccess, apiFailureMessage } from './strictApiStatus';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');

describe('SEC-25 strict API status', () => {
  it('accepts only status === true', () => {
    expect(isStrictApiSuccess({ status: true, msg: 'ok' })).toBe(true);
  });

  it('rejects status:false on HTTP 200-shaped payloads', () => {
    expect(isStrictApiSuccess({ status: false, msg: 'Invalid code' })).toBe(false);
  });

  it('rejects missing status', () => {
    expect(isStrictApiSuccess({ msg: 'ok' })).toBe(false);
    expect(isStrictApiSuccess(null)).toBe(false);
    expect(isStrictApiSuccess(undefined)).toBe(false);
  });

  it('rejects malformed status types', () => {
    expect(isStrictApiSuccess({ status: 'true' })).toBe(false);
    expect(isStrictApiSuccess({ status: 1 })).toBe(false);
  });

  it('extracts failure messages safely', () => {
    expect(apiFailureMessage({ status: false, msg: 'Invalid code' })).toBe('Invalid code');
    expect(apiFailureMessage({ status: false })).toBe('Request failed. Please try again.');
  });
});

describe('SEC-25 frontend verify gates', () => {
  it('home.jsx gates transfer on isStrictApiSuccess', () => {
    const src = readFileSync(join(root, 'features/home/pages/home.jsx'), 'utf8');
    expect(src).toMatch(/isStrictApiSuccess\(response\)/);
    expect(src).not.toMatch(/verifyOTP\([^)]+\)\.unwrap\(\);\s*\n\s*setIsOTPModalOpen\(false\)/);
  });

  it('login.jsx requires status true before completeSession on 2FA', () => {
    const src = readFileSync(join(root, 'features/auth/pages/login.jsx'), 'utf8');
    expect(src).toMatch(/isStrictApiSuccess\(userData\)/);
    expect(src).toMatch(/completeSession\(userData, null, loginNonce\)/);
  });

  it('login.jsx strict-validates 2FA resend (login mutation)', () => {
    const src = readFileSync(join(root, 'features/auth/pages/login.jsx'), 'utf8');
    const resendBlock = src.slice(src.indexOf('handleResendOTP'), src.indexOf('handleGoogleSignIn'));
    expect(resendBlock).toMatch(/isStrictApiSuccess\(response\)/);
  });

  it('PasswordTab.jsx uses strict status for toggle verify', () => {
    const src = readFileSync(join(root, 'features/myAccount/components/PasswordTab.jsx'), 'utf8');
    expect(src).toMatch(/isStrictApiSuccess\(response\)/);
  });
});