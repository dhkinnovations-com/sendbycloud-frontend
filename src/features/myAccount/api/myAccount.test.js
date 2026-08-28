import { describe, it, expect, beforeAll, afterEach } from 'vitest';
import { configureStore } from '@reduxjs/toolkit';
import { baseApi } from '../../../app/baseApi';
import authReducer from '../../../store/authSlice';
import { myBgApi } from './myBg';
import { myUploadApi } from './myUploads';
import { myReceivedApi } from './myReceived';
import { myVideosApi } from './myVideos';
import { notificationApi } from './Notification';
import { reportApi } from './Report';

describe('MyAccount API (RTK Query) - Backgrounds', () => {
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

  it('should successfully fetch all backgrounds', async () => {
    const result = await store.dispatch(myBgApi.endpoints.allBg.initiate());
    expect(result.data.success).toBe(true);
    expect(result.data.backgrounds.length).toBeGreaterThan(0);
    expect(result.data.backgrounds[0].url).toBe('bg1.jpg');
  });

  describe('Dynamic Endpoints', () => {
    const allApis = [myBgApi, myUploadApi, myReceivedApi, myVideosApi, notificationApi, reportApi];
    
    allApis.forEach((api) => {
      Object.entries(api.endpoints).forEach(([name, endpoint]) => {
        if (['allBg'].includes(name)) return;

        it(`should successfully call ${name}`, async () => {
          const result = await store.dispatch(endpoint.initiate({ test: 123 }));
          expect(result).toBeDefined();
        });
      });
    });
  });
});
