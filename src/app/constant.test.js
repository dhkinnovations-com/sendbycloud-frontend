import { expect, test, describe } from 'vitest';
import * as constants from './constant';

describe('API Constants', () => {
  test('BASE_URL should be defined', () => {
    expect(constants.BASE_URL).toBeDefined();
  });

  test('Should not use localhost in production deployment', () => {
    // This test ensures that when you run tests (which you can do before deployment or in CI),
    // BASE_URL is not mistakenly set to localhost if it's exported.
    // If BASE_URL is exported, it shouldn't be localhost when meant for prod.
    if ('BASE_URL' in constants) {
      expect(constants.BASE_URL).not.toMatch(/localhost/i);
    }
  });
});
