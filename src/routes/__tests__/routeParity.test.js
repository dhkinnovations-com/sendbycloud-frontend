import { describe, test, expect } from 'vitest';
import { LANDING_PAGE_PATHS, BLOG_PATHS } from '../routeManifest.js';

describe('routeManifest', () => {
  test('LANDING_PAGE_PATHS has no duplicates', () => {
    const unique = new Set(LANDING_PAGE_PATHS);
    expect(unique.size).toBe(LANDING_PAGE_PATHS.length);
  });

  test('BLOG_PATHS are a strict subset of LANDING_PAGE_PATHS', () => {
    const landingSet = new Set(LANDING_PAGE_PATHS);
    for (const p of BLOG_PATHS) {
      expect(landingSet.has(p), `BLOG_PATHS entry "${p}" missing from LANDING_PAGE_PATHS`).toBe(true);
    }
  });

  test('BLOG_PATHS has no duplicates', () => {
    const unique = new Set(BLOG_PATHS);
    expect(unique.size).toBe(BLOG_PATHS.length);
  });

  test('every path starts with /', () => {
    for (const p of [...LANDING_PAGE_PATHS, ...BLOG_PATHS]) {
      expect(p.startsWith('/'), `Path "${p}" does not start with /`).toBe(true);
    }
  });

  test('no path ends with / (except root)', () => {
    for (const p of [...LANDING_PAGE_PATHS, ...BLOG_PATHS]) {
      if (p !== '/') {
        expect(p.endsWith('/'), `Path "${p}" has a trailing slash`).toBe(false);
      }
    }
  });
});
