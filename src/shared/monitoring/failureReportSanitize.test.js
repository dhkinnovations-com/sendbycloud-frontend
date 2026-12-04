import { describe, it, expect } from 'vitest';
import {
  sanitizeFailureClientMessage,
  sanitizeFailureClientMeta,
} from './failureReportSanitize';

describe('failureReportSanitize', () => {
  it('strips tokens from client messages', () => {
    const msg = sanitizeFailureClientMessage(
      'error at https://x?token=SECRET&X-Amz-Signature=abc',
    );
    expect(msg).not.toContain('SECRET');
    expect(msg).not.toContain('abc');
  });

  it('allowlists meta keys only', () => {
    expect(
      sanitizeFailureClientMeta({
        endpoint: 'api.login',
        token: 'drop-me',
        authorization: 'drop-me',
      }),
    ).toEqual({ endpoint: 'api.login' });
  });
});