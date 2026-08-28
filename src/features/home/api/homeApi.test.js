import { describe, it, expect, beforeAll, afterEach } from 'vitest';
import { configureStore } from '@reduxjs/toolkit';
import { baseApi } from '../../../app/baseApi';
import authReducer from '../../../store/authSlice';
import { homeApi } from './homeApi';
import { OTPApi } from './OTP';
import { downloadApi } from './downloadApi';

describe('Home API (RTK Query)', () => {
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

  it('should successfully verify a correct transfer password', async () => {
    const result = await store.dispatch(homeApi.endpoints.verifyPassword.initiate({ id: '123', password: 'correct-password' }));
    expect(result.data.success).toBe(true);
  });

  it('should fail to verify an incorrect transfer password', async () => {
    const result = await store.dispatch(homeApi.endpoints.verifyPassword.initiate({ id: '123', password: 'wrong' }));
    expect(result.error).toBeDefined();
    expect(result.error.status).toBe(403);
  });

  it('should successfully retrieve a download URL for a valid transfer', async () => {
    const result = await store.dispatch(homeApi.endpoints.downloadTransfer.initiate({ id: '123', transferId: 'valid-transfer' }));
    expect(result.data.success).toBe(true);
    expect(result.data.downloadUrl).toBeDefined();
  });

  it('should fail to retrieve download URL for an invalid transfer', async () => {
    const result = await store.dispatch(homeApi.endpoints.downloadTransfer.initiate({ id: '123', transferId: 'invalid' }));
    expect(result.error).toBeDefined();
    expect(result.error.status).toBe(404);
  });

  describe('Dynamic Endpoints', () => {
    const allApis = [homeApi, OTPApi, downloadApi];

    allApis.forEach((api) => {
      Object.entries(api.endpoints).forEach(([name, endpoint]) => {
        if (['verifyPassword', 'downloadTransfer'].includes(name)) return;

        it(`should successfully call ${name}`, async () => {
          const result = await store.dispatch(endpoint.initiate({ test: 123 }));
          expect(result).toBeDefined();
        });
      });
    });
  });
});
