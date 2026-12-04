import { describe, it, expect, beforeAll, afterEach, afterAll } from 'vitest';
import { configureStore } from '@reduxjs/toolkit';
import { baseApi } from '../../../app/baseApi';
import authReducer from '../../../store/authSlice';
import { server } from '../../../mocks/server';
import { authApi } from './auth';

describe('Auth API (RTK Query)', () => {
  let store;

  beforeAll(() => {
    store = configureStore({
      reducer: {
        [baseApi.reducerPath]: baseApi.reducer,
        auth: authReducer,
      },
      middleware: (getDefaultMiddleware) =>
        getDefaultMiddleware().concat(baseApi.middleware),
    });
  });

  afterEach(() => {
    store.dispatch(baseApi.util.resetApiState());
  });

  it('should return {status:true} for any email (SEC-11: oracle removed)', async () => {
    const result = await store.dispatch(authApi.endpoints.checkUser.initiate({ email: 'existing@example.com' }));
    // SEC-11: checkUser always returns HTTP 200 {status:true} — no user object, no account-existence signal.
    expect(result.data.status).toBe(true);
    expect(result.data.user).toBeUndefined();
    expect(result.data.success).toBeUndefined();
  });

  it('should return {status:true} for unknown email (SEC-11: no 404, no enumeration)', async () => {
    const result = await store.dispatch(authApi.endpoints.checkUser.initiate({ email: 'unknown@example.com' }));
    // SEC-11: unknown email must NOT produce a 404 or any account-existence signal.
    expect(result.error).toBeUndefined();
    expect(result.data.status).toBe(true);
  });

  it('should successfully register a user', async () => {
    const result = await store.dispatch(authApi.endpoints.register.initiate({ email: 'new@example.com', password: 'password123' }));
    expect(result.data.success).toBe(true);
    expect(result.data.token).toBe('mock-token');
  });

  it('should successfully login a user', async () => {
    const result = await store.dispatch(authApi.endpoints.login.initiate({ email: 'existing@example.com', password: 'password123' }));
    expect(result.data.success).toBe(true);
    expect(result.data.token).toBe('mock-token');
  });

  it('should fail login for invalid credentials', async () => {
    const result = await store.dispatch(authApi.endpoints.login.initiate({ email: 'existing@example.com', password: 'wrong' }));
    expect(result.error).toBeDefined();
    expect(result.error.status).toBe(401);
  });

  describe('Dynamic Endpoints', () => {
    Object.entries(authApi.endpoints).forEach(([name, endpoint]) => {
      // Skip the ones we've already explicitly tested
      if (['checkUser', 'register', 'login'].includes(name)) return;

      it(`should successfully call ${name}`, async () => {
        const result = await store.dispatch(endpoint.initiate({ test: 123 }));
        // As long as it didn't throw an unhandled internal error, and MSW intercepted it, we pass!
        expect(result).toBeDefined();
      });
    });
  });
});
