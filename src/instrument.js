import * as Sentry from '@sentry/react';
import React from 'react';
import {
  createRoutesFromChildren,
  matchRoutes,
  useLocation,
  useNavigationType,
} from 'react-router-dom';
import { createSentryInitCallbacks } from './shared/monitoring/sentrySanitize.js';

const dsn = import.meta.env.VITE_SENTRY_DSN;
const isProd = import.meta.env.PROD;
const sentryCallbacks = createSentryInitCallbacks();

if (dsn) {
  const isLocalHost =
    typeof window !== 'undefined' &&
    (window.location.hostname === 'localhost' ||
      window.location.hostname === '127.0.0.1');

  Sentry.init({
    dsn,
    environment: import.meta.env.MODE,
    enabled: !isLocalHost || import.meta.env.VITE_SENTRY_DEV === 'true',
    ...sentryCallbacks,
    integrations: [
      Sentry.reactRouterV6BrowserTracingIntegration({
        useEffect: React.useEffect,
        useLocation,
        useNavigationType,
        createRoutesFromChildren,
        matchRoutes,
      }),
      // Session Replay disabled for SEC-03 — cannot verify preview/auth DOM isolation.
      // Re-enable only with explicit block/mask config and regression tests.
    ],
    tracesSampleRate: isProd ? 0.2 : 1.0,
    tracePropagationTargets: [
      'localhost',
      /^https:\/\/transfer\.sendbycloud\.com/,
      /^https:\/\/.*\.sendbycloud\.com/,
    ],
    replaysSessionSampleRate: 0,
    replaysOnErrorSampleRate: 0,
  });

  if (
    isLocalHost &&
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).has('sentry_verify')
  ) {
    setTimeout(() => {
      throw new Error('Sentry Verify Error');
    }, 0);
  }
}

export { Sentry };