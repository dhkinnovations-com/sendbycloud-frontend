import { describe, it, expect } from 'vitest';
import * as Sentry from '@sentry/react';
import { configureStore, createReducer } from '@reduxjs/toolkit';
import {
  createSafeReduxEnhancerOptions,
  createSentryInitCallbacks,
  sanitizeSentryBreadcrumb,
  sanitizeSentryEvent,
  sanitizeUrlString,
  scrubSensitiveString,
} from './sentrySanitize';

const CANARY_JWT = 'eyJhbG.canary.jwt-SYNTH_SECRET';
const CANARY_PASSWORD = 'CanaryPlainPassword!99';
const CANARY_DRIVE = 'synthetic-drive-refresh-SEC03';

describe('sentrySanitize utilities', () => {
  it('redacts transfer upload grant credentials', () => {
    const raw =
      'transferUploadGrant=550e8400-e29b-41d4-a716-446655440000.dGhpcy1pcy1hLXNlY3JldC1saWtlLXN0cmluZw';
    const out = scrubSensitiveString(raw);
    expect(out).not.toContain('dGhpcy1pcy1hLXNlY3JldC1saWtlLXN0cmluZw');
    expect(out).toMatch(/redacted-transfer-grant|transferUploadGrant:\[redacted\]/);
  });

  it('redacts transfer access cookies and TransferAccess headers', () => {
    const raw = 'Cookie: sbc_xfer_abc123=eyJgrant.secret; TransferAccess eyJgrant.secret';
    const out = scrubSensitiveString(raw);
    expect(out).not.toContain('eyJgrant');
    expect(out).toContain('sbc_xfer_[redacted]');
  });

  it('redacts nested url in legacy Google gview links', () => {
    const nested =
      'https://transfer.example.com/api/transfer/stream/x?key=secret%2Ffile.pptx';
    const raw = `https://docs.google.com/gview?url=${encodeURIComponent(nested)}&embedded=true`;
    const out = sanitizeUrlString(raw);
    expect(out).not.toContain('secret%2Ffile');
    expect(decodeURIComponent(out)).toContain('[redacted-nested-document-url]');
  });

  it('strips sensitive query params from URLs', () => {
    const url = sanitizeUrlString('https://www.sendbycloud.com/reset-password?token=SECRET&ok=1');
    expect(url).not.toContain('SECRET');
    expect(url).toContain('ok=1');
  });

  it('scrubs JWT from message and drops if JWT remains in contexts', () => {
    const scrubbed = sanitizeSentryEvent(
      { message: `failed auth ${CANARY_JWT}`, contexts: {} },
      {},
    );
    expect(scrubbed?.message).not.toContain(CANARY_JWT);

    const leaked = sanitizeSentryEvent(
      {
        contexts: { drive: { googleDriveTokens: { access_token: 'x' } } },
      },
      {},
    );
    expect(leaked).toBeNull();
  });

  it('sanitizes navigation breadcrumbs', () => {
    const bc = sanitizeSentryBreadcrumb({
      category: 'navigation',
      data: { to: '/verify-email?token=ABC123' },
    });
    expect(bc.data.to).not.toContain('ABC123');
  });
});

describe('Sentry outgoing envelopes (mock transport)', () => {
  const callbacks = createSentryInitCallbacks();
  const captured = { events: [], breadcrumbs: [] };

  it('never sends JWT, passwords, drive tokens, or redux_state attachment', async () => {
    Sentry.init({
      dsn: 'https://00000000000000000000000000000000@o0000000.ingest.sentry.io/0000000',
      enabled: true,
      defaultIntegrations: false,
      ...callbacks,
      beforeSend(event, hint) {
        const safe = callbacks.beforeSend(event, hint);
        captured.events.push({ event: safe, hint: hint ? { ...hint, attachments: hint.attachments } : hint });
        return safe;
      },
      beforeBreadcrumb(bc) {
        const out = callbacks.beforeBreadcrumb(bc);
        captured.breadcrumbs.push(out);
        return out;
      },
    });

    const authReducer = createReducer(
      {
        user: {
          email: 'victim@example.com',
          password: '$2b$10$hash',
          googleDriveTokens: { refresh_token: CANARY_DRIVE },
        },
        token: CANARY_JWT,
      },
      () => {},
    );
    const apiReducer = createReducer(
      { queries: { x: { data: { url: `https://signed?sig=${CANARY_JWT}` } } } },
      () => {},
    );
    const rootReducer = (state, action) => ({
      auth: authReducer(state?.auth, action),
      api: apiReducer(state?.api, action),
    });

    const store = configureStore({
      reducer: rootReducer,
      enhancers: (d) => d().concat(Sentry.createReduxEnhancer(createSafeReduxEnhancerOptions(Sentry))),
    });

    store.dispatch({
      type: 'api/executeMutation/fulfilled',
      payload: { token: CANARY_JWT },
      meta: {
        arg: {
          endpointName: 'login',
          originalArgs: { email: 'a@b.com', password: CANARY_PASSWORD },
        },
        requestStatus: 'fulfilled',
      },
    });

    Sentry.addBreadcrumb({
      category: 'navigation',
      data: { to: `/reset-password?token=${CANARY_JWT}` },
    });

    Sentry.captureException(new Error('SEC-03 envelope probe'));

    const payload = captured.events[0];
    expect(payload?.event).not.toBeNull();
    const serialized = JSON.stringify({
      event: payload.event,
      breadcrumbs: captured.breadcrumbs,
      attachments: payload.hint?.attachments,
    });

    expect(serialized).not.toContain(CANARY_JWT);
    expect(serialized).not.toContain(CANARY_PASSWORD);
    expect(serialized).not.toContain(CANARY_DRIVE);
    expect(serialized).not.toContain('googleDriveTokens');
    expect(serialized).not.toContain('originalArgs');
    expect(serialized).not.toContain('redux_state.json');
    expect(serialized).not.toContain('queries');
    captured.breadcrumbs.forEach((b) => {
      if (b?.data) expect(JSON.stringify(b.data)).not.toContain(CANARY_PASSWORD);
    });

    await Sentry.close();
  });
});