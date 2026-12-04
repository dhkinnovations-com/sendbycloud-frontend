/**
 * SEC-25 B3.1 — frontend challenge credential handling (static).
 */
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { scrubSensitiveString } from '../monitoring/sentrySanitize.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const read = (rel) => readFileSync(join(root, rel), 'utf8');

describe('SEC-25 B3.2 social login UI', () => {
  it('useGoogleSocialSignIn returns challenge credential on 2FA', () => {
    const src = read('features/auth/hooks/useGoogleSocialSignIn.js');
    expect(src).toMatch(/loginChallengeCredential/);
    expect(src).toMatch(/resendSocialTwoFactorOtp/);
    expect(src).not.toMatch(/twoFactorRequired:\s*true/);
  });
});

describe('SEC-25 B3.1 login UI', () => {
  it('login.jsx keeps challenge credential in React state only', () => {
    const src = read('features/auth/pages/login.jsx');
    expect(src).toMatch(/loginChallengeCredential/);
    expect(src).toMatch(/loginChallengeCredential:\s*loginChallengeCredential/);
    expect(src).toMatch(/clearLoginChallenge/);
    expect(src).not.toMatch(/localStorage.*loginChallengeCredential/);
  });

  it('PasswordTab passes toggle challenge credential to verify', () => {
    const src = read('features/myAccount/components/PasswordTab.jsx');
    expect(src).toMatch(/toggleChallengeCredential/);
    expect(src).toMatch(/toggleChallengeCredential:\s*toggleChallengeCredential/);
  });
});

describe('SEC-25 B3.1 credential redaction', () => {
  it('scrubs challenge credentials from strings', () => {
    const raw =
      'verify failed loginChallengeCredential=abcDEF123_toggleChallengeCredential:alsoSecret';
    const out = scrubSensitiveString(raw);
    expect(out.includes('abcDEF123')).toBe(false);
    expect(out.includes('alsoSecret')).toBe(false);
    expect(out).toMatch(/loginChallengeCredential:\[redacted\]/);
  });
});