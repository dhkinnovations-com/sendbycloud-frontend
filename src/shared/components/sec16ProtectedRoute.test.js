/**
 * SEC-16 — protected route guard (static).
 */
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');

describe('SEC-16 ProtectedRoute', () => {
  it('redirects unauthenticated users to login and clears stale client session', () => {
    const src = readFileSync(join(root, 'shared/components/ProtectedRoute.jsx'), 'utf8');
    expect(src).toMatch(/to="\/login"/);
    expect(src).toMatch(/logOut/);
    expect(src).toMatch(/invalidateLoginSession/);
    expect(src).toMatch(/hasClientAuthSession/);
  });

  it('my-account route wrapped with ProtectedRoute', () => {
    const app = readFileSync(join(root, 'App.jsx'), 'utf8');
    expect(app).toMatch(/path="\/my-account"[\s\S]*ProtectedRoute/);
  });
});