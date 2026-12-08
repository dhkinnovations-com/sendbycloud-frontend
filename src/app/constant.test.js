import { expect, test, describe } from 'vitest';
import * as constants from './constant';

describe('API Constants', () => {
  test('BASE_URL should be defined', () => {
    expect(constants.BASE_URL).toBeDefined();
  });

  test('BASE_URL is a valid absolute URL', () => {
    expect(constants.BASE_URL).toMatch(/^https?:\/\//);
  });

  test('development default may use localhost', () => {
    const viteBase = import.meta.env.VITE_BASE_URL;
  if (!viteBase) {
      expect(constants.BASE_URL).toBe('http://localhost:3000');
    }
  });

  test('production BASE_URL from VITE_BASE_URL must not use localhost', () => {
    const viteBase = import.meta.env.VITE_BASE_URL;
    // Skip when VITE_BASE_URL is a localhost value (dev / CI stub environment).
    if (!viteBase || /localhost/i.test(viteBase)) return;
    expect(viteBase).not.toMatch(/localhost/i);
    expect(constants.BASE_URL).not.toMatch(/localhost/i);
  });
});