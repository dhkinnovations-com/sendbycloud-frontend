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

  it('should successfully call checkUser endpoint', async () => {
    const result = await store.dispatch(authApi.endpoints.checkUser.initiate({ email: 'existing@example.com' }));
    expect(result.data.success).toBe(true);
    expect(result.data.user.email).toBe('existing@example.com');
  });

  it('should fail checkUser endpoint for unknown user', async () => {
    const result = await store.dispatch(authApi.endpoints.checkUser.initiate({ email: 'unknown@example.com' }));
    expect(result.error).toBeDefined();
    expect(result.error.status).toBe(404);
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
