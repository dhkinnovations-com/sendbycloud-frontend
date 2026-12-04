import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { generateTransferId } from './generateTransferId';
import {
  saveGuestTransferSession,
  readGuestTransferSession,
  clearGuestTransferSession,
} from './guestTransferSession';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');

describe('SEC-25 B1 transfer id', () => {
  it('generates 8-char alphanumeric ids', () => {
    const id = generateTransferId();
    expect(id).toMatch(/^[A-Za-z0-9]{8}$/);
  });
});

describe('SEC-25 B1 guest session storage', () => {
  it('stores grant in sessionStorage keyed by transferId', () => {
    const transferId = 'Test1234';
    const grant = 'grant-id.secret';
    saveGuestTransferSession({ transferId, grant, email: 'a@b.co' });
    const restored = readGuestTransferSession(transferId);
    expect(restored?.grant).toBe(grant);
    clearGuestTransferSession(transferId);
    expect(readGuestTransferSession(transferId)).toBeNull();
  });
});

describe('SEC-25 B1 frontend wiring', () => {
  it('home passes transferId to verify and stores grant', () => {
    const home = readFileSync(join(root, 'features/home/pages/home.jsx'), 'utf8');
    expect(home).toMatch(/ensureGuestTransferId\(\)/);
    expect(home).toMatch(/verifyOTP\(\{ email: senderEmail, otp, transferId \}\)/);
    expect(home).toMatch(/setGuestTransferGrant\(response\.transferUploadGrant/);
  });

  it('useFileTransfer sends grant on finalize for guest email', () => {
    const hook = readFileSync(join(root, 'features/home/hooks/useFileTransfer.js'), 'utf8');
    expect(hook).toMatch(/transferUploadGrant: guestGrant/);
    expect(hook).not.toMatch(/generateShortId/);
  });
});