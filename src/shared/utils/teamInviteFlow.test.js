import { describe, expect, test } from 'vitest';
import {
  extractInviteTokenFromNext,
  sanitizeAuthNext,
  teamJoinPath,
} from './teamInviteFlow';

describe('teamInviteFlow', () => {
  test('sanitizeAuthNext rejects external URLs', () => {
    expect(sanitizeAuthNext('https://evil.com')).toBe('');
    expect(sanitizeAuthNext('//evil.com')).toBe('');
    expect(sanitizeAuthNext('/team/join?token=abc')).toBe('/team/join?token=abc');
  });

  test('extractInviteTokenFromNext reads token and legacy invite', () => {
    expect(extractInviteTokenFromNext('/team/join?token=abc123')).toBe('abc123');
    expect(extractInviteTokenFromNext('/my-account/sub-users?invite=legacy')).toBe('legacy');
  });

  test('teamJoinPath encodes token', () => {
    expect(teamJoinPath('a+b/c')).toContain(encodeURIComponent('a+b/c'));
  });
});
