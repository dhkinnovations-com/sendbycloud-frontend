import { describe, expect, test } from 'vitest';
import {
  TransferAccessFailureKind,
  classifyTransferAccessMessage,
  shouldReopenTransferPasswordPrompt,
} from './transferAccessSession';

describe('transferAccessSession', () => {
  test('classifies expired transfer access session', () => {
    const kind = classifyTransferAccessMessage(401, 'Invalid password for this transfer');
    expect(kind).toBe(TransferAccessFailureKind.SESSION_EXPIRED);
    expect(shouldReopenTransferPasswordPrompt(kind)).toBe(true);
  });

  test('does not treat view-only as session expiration', () => {
    const kind = classifyTransferAccessMessage(403, 'Insufficient transfer access for this operation');
    expect(kind).toBe(TransferAccessFailureKind.VIEW_ONLY);
    expect(shouldReopenTransferPasswordPrompt(kind)).toBe(false);
  });

  test('classifies destroyed transfer as gone', () => {
    const kind = classifyTransferAccessMessage(410, 'This file has expired and is no longer available');
    expect(kind).toBe(TransferAccessFailureKind.TRANSFER_GONE);
  });
});