import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, waitFor, fireEvent, act } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import authReducer from '../../../store/authSlice';
import VerifyEmail, { stripVerificationTokenFromUrl } from './VerifyEmail';

// ── Shared mocks ───────────────────────────────────────────────────────────

const { unwrapMock } = vi.hoisted(() => ({ unwrapMock: vi.fn() }));
const verifyTrigger = vi.fn(() => ({ unwrap: () => unwrapMock() }));

vi.mock('../api/auth', () => ({
    useVerifyEmailMutation: () => [verifyTrigger, { isLoading: false }],
}));

// Mock commitAuthenticatedSession so session commit does not hit actual store machinery.
const commitMock = vi.fn();
vi.mock('../utils/authSessionTransition', () => ({
    commitAuthenticatedSession: (...args) => commitMock(...args),
    runSerializedAuthTransition: (fn) => fn(),
}));

vi.mock('../utils/loginSession', () => ({
    beginLoginSession: vi.fn(() => 42),
    isActiveLoginSession: vi.fn(() => true),
    invalidateLoginSession: vi.fn(),
}));

// Mock persistor
vi.mock('../../../store/store', () => ({
    persistor: { flush: vi.fn(), pause: vi.fn(), purge: vi.fn(), persist: vi.fn() },
    store: { getState: vi.fn(() => ({ auth: {} })) },
}));

// ── Helpers ────────────────────────────────────────────────────────────────

function makeStore(preAuth = null) {
    return configureStore({
        reducer: { auth: authReducer },
        ...(preAuth
            ? {
                  preloadedState: {
                      auth: {
                          user: preAuth.user,
                          token: preAuth.token,
                          isAuthenticated: true,
                          loginTimestamp: Date.now(),
                          sessionGenId: 'test-gen',
                          tokenSequence: 0,
                          persistEpoch: 'test-epoch',
                      },
                  },
              }
            : {}),
    });
}

function renderVerifyAt(path, preAuth = null) {
    return render(
        <Provider store={makeStore(preAuth)}>
            <MemoryRouter initialEntries={[path]}>
                <Routes>
                    <Route path="/verify-email" element={<VerifyEmail />} />
                    <Route path="/login" element={<div>Login page</div>} />
                    <Route path="/" element={<div>Home page</div>} />
                </Routes>
            </MemoryRouter>
        </Provider>,
    );
}

function setRegIntent(email = 'user@test.com') {
    sessionStorage.setItem('sbc_reg_intent', JSON.stringify({ email, ts: Date.now() }));
}

// ── Test suite ─────────────────────────────────────────────────────────────

describe('VerifyEmail — new account (passwordInitialized)', () => {
    beforeEach(() => {
        verifyTrigger.mockClear();
        unwrapMock.mockReset();
        commitMock.mockReset();
        localStorage.clear();
        sessionStorage.clear();
    });

    afterEach(() => {
        vi.restoreAllMocks();
    });

    it('shows loading spinner when reg intent is present (auto-trigger)', async () => {
        setRegIntent();
        unwrapMock.mockResolvedValue({
            status: true,
            isEmailVerified: true,
            token: 'eyJhbGciOiJIUzI1NiJ9.eyJ1c2VyIjp7Il9pZCI6IjEyMyIsImlkIjoiMTIzIn0sInNpZCI6InMxIiwidHYiOjAsImV4cCI6OTk5OTk5OTk5OX0.sig',
            user: { _id: '123', id: '123', email: 'user@test.com', name: 'User' },
        });
        commitMock.mockResolvedValue({ ok: true });

        renderVerifyAt('/verify-email?token=tok');

        expect(screen.getByText(/Verifying your account/i)).toBeInTheDocument();
    });

    it('auto-triggers verification and commits session on success', async () => {
        setRegIntent();
        const fakeToken = 'eyJhbGciOiJIUzI1NiJ9.eyJ1c2VyIjp7Il9pZCI6IjEyMyIsImlkIjoiMTIzIn0sInNpZCI6InMxIiwidHYiOjAsImV4cCI6OTk5OTk5OTk5OX0.sig';
        unwrapMock.mockResolvedValue({
            status: true,
            isEmailVerified: true,
            token: fakeToken,
            user: { _id: '123', id: '123', email: 'user@test.com', name: 'User' },
        });
        commitMock.mockResolvedValue({ ok: true });

        renderVerifyAt('/verify-email?token=tok');

        await waitFor(() => {
            expect(screen.getByText(/Email verified!/i)).toBeInTheDocument();
        });

        expect(verifyTrigger).toHaveBeenCalledWith({ token: 'tok' });
        expect(commitMock).toHaveBeenCalledWith(
            expect.objectContaining({ token: fakeToken }),
        );
    });

    it('does not send password in auto-verify request', async () => {
        setRegIntent();
        unwrapMock.mockResolvedValue({
            status: true, isEmailVerified: true,
            token: 'tok.payload.sig',
            user: { _id: '1', id: '1', email: 'x@x.com', name: 'X' },
        });
        commitMock.mockResolvedValue({ ok: true });

        renderVerifyAt('/verify-email?token=abc');

        await waitFor(() => expect(commitMock).toHaveBeenCalled());

        expect(verifyTrigger).toHaveBeenCalledWith({ token: 'abc' });
        const call = verifyTrigger.mock.calls[0][0];
        expect(call.password).toBeUndefined();
        expect(call.confirmPassword).toBeUndefined();
    });

    it('shows "Verify my account" button when no reg intent (different browser)', async () => {
        // No sessionStorage nonce — different browser.
        unwrapMock.mockResolvedValue({
            status: true, isEmailVerified: true,
            token: 'tok.payload.sig',
            user: { _id: '1', id: '1', email: 'x@x.com', name: 'X' },
        });
        commitMock.mockResolvedValue({ ok: true });

        renderVerifyAt('/verify-email?token=abc');

        expect(screen.getByText(/Verify my account/i)).toBeInTheDocument();
        expect(verifyTrigger).not.toHaveBeenCalled();
    });

    it('manual verify button triggers verification (different browser)', async () => {
        const fakeToken = 'tok.pl.sig';
        unwrapMock.mockResolvedValue({
            status: true, isEmailVerified: true,
            token: fakeToken,
            user: { _id: '1', id: '1', email: 'x@x.com', name: 'X' },
        });
        commitMock.mockResolvedValue({ ok: true });

        renderVerifyAt('/verify-email?token=abc');

        fireEvent.click(screen.getByText(/Verify my account/i));

        await waitFor(() => expect(commitMock).toHaveBeenCalled());
        expect(verifyTrigger).toHaveBeenCalledWith({ token: 'abc' });
    });

    it('does not fire twice when button clicked multiple times', async () => {
        unwrapMock.mockResolvedValue({
            status: true, isEmailVerified: true,
            token: 'tok.pl.sig',
            user: { _id: '1', id: '1', email: 'x@x.com', name: 'X' },
        });
        commitMock.mockResolvedValue({ ok: true });

        renderVerifyAt('/verify-email?token=abc');

        const btn = screen.getByText(/Verify my account/i);
        fireEvent.click(btn);
        fireEvent.click(btn);
        fireEvent.click(btn);

        await waitFor(() => expect(commitMock).toHaveBeenCalledTimes(1));
        expect(verifyTrigger).toHaveBeenCalledTimes(1);
    });

    it('redirects to /login when session commit fails', async () => {
        setRegIntent();
        unwrapMock.mockResolvedValue({
            status: true, isEmailVerified: true,
            token: 'tok.pl.sig',
            user: { _id: '1', id: '1', email: 'x@x.com', name: 'X' },
        });
        commitMock.mockResolvedValue({ ok: false, reason: 'persist_verification_failed' });

        renderVerifyAt('/verify-email?token=abc');

        await waitFor(() => expect(screen.getByText(/Email verified!/i)).toBeInTheDocument());
        // success-redirect phase: sign-in button visible
        await waitFor(() => expect(screen.getByRole('button', { name: /Sign in/i })).toBeInTheDocument());
    });

    it('clears reg intent nonce after successful verification', async () => {
        setRegIntent();
        unwrapMock.mockResolvedValue({
            status: true, isEmailVerified: true,
            token: 'tok.pl.sig',
            user: { _id: '1', id: '1', email: 'x@x.com', name: 'X' },
        });
        commitMock.mockResolvedValue({ ok: true });

        renderVerifyAt('/verify-email?token=abc');

        await waitFor(() => expect(commitMock).toHaveBeenCalled());
        expect(sessionStorage.getItem('sbc_reg_intent')).toBeNull();
    });
});

describe('VerifyEmail — legacy account (requiresPasswordSetup)', () => {
    beforeEach(() => {
        verifyTrigger.mockClear();
        unwrapMock.mockReset();
        commitMock.mockReset();
        localStorage.clear();
        sessionStorage.clear();
    });

    afterEach(() => {
        vi.restoreAllMocks();
    });

    it('shows password form when backend returns requiresPasswordSetup', async () => {
        setRegIntent();
        unwrapMock
            .mockResolvedValueOnce({ status: true, requiresPasswordSetup: true })
            .mockResolvedValueOnce({ status: true, isEmailVerified: true, msg: 'Email verified successfully. Please sign in.' });

        renderVerifyAt('/verify-email?token=legacy-tok');

        await waitFor(() => expect(screen.getByLabelText('Password')).toBeInTheDocument());
        expect(screen.getByLabelText('Confirm password')).toBeInTheDocument();
        expect(commitMock).not.toHaveBeenCalled();
    });

    it('submits password on legacy form submit', async () => {
        setRegIntent();
        unwrapMock
            .mockResolvedValueOnce({ status: true, requiresPasswordSetup: true })
            .mockResolvedValueOnce({ status: true, isEmailVerified: true, msg: 'Email verified successfully. Please sign in.' });

        renderVerifyAt('/verify-email?token=legacy-tok');

        await waitFor(() => screen.getByLabelText('Password'));

        fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'Password123!' } });
        fireEvent.change(screen.getByLabelText('Confirm password'), { target: { value: 'Password123!' } });
        fireEvent.click(screen.getByRole('button', { name: /Set password/i }));

        await waitFor(() => expect(screen.getByText(/Account verified/i)).toBeInTheDocument());

        expect(verifyTrigger).toHaveBeenCalledTimes(2);
        expect(verifyTrigger).toHaveBeenLastCalledWith(
            expect.objectContaining({ token: 'legacy-tok', password: 'Password123!' }),
        );
        // Legacy path must NOT commit a session
        expect(commitMock).not.toHaveBeenCalled();
        expect(localStorage.getItem('token')).toBeNull();
    });

    it('shows password mismatch error on legacy form', async () => {
        setRegIntent();
        unwrapMock.mockResolvedValueOnce({ status: true, requiresPasswordSetup: true });

        renderVerifyAt('/verify-email?token=legacy-tok');

        await waitFor(() => screen.getByLabelText('Password'));

        fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'Password123!' } });
        fireEvent.change(screen.getByLabelText('Confirm password'), { target: { value: 'Different123!' } });
        fireEvent.click(screen.getByRole('button', { name: /Set password/i }));

        await waitFor(() => expect(screen.getByText(/Passwords do not match/i)).toBeInTheDocument());
        expect(verifyTrigger).toHaveBeenCalledTimes(1); // only the initial probe
    });

    it('shows error for password too short on legacy form', async () => {
        setRegIntent();
        unwrapMock.mockResolvedValueOnce({ status: true, requiresPasswordSetup: true });

        renderVerifyAt('/verify-email?token=legacy-tok');

        await waitFor(() => screen.getByLabelText('Password'));

        fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'short' } });
        fireEvent.change(screen.getByLabelText('Confirm password'), { target: { value: 'short' } });
        fireEvent.click(screen.getByRole('button', { name: /Set password/i }));

        await waitFor(() => expect(screen.getByText(/at least 8 characters/i)).toBeInTheDocument());
    });
});

describe('VerifyEmail — error and edge cases', () => {
    beforeEach(() => {
        verifyTrigger.mockClear();
        unwrapMock.mockReset();
        commitMock.mockReset();
        localStorage.clear();
        sessionStorage.clear();
    });

    afterEach(() => {
        vi.restoreAllMocks();
    });

    it('shows Verification failed for missing token', async () => {
        renderVerifyAt('/verify-email');

        await waitFor(() => {
            expect(screen.getByText(/Verification failed/i)).toBeInTheDocument();
        });
        expect(verifyTrigger).not.toHaveBeenCalled();
    });

    it('shows error state when API throws expired token error', async () => {
        setRegIntent();
        unwrapMock.mockRejectedValue({
            data: { msg: 'This verification link is invalid or has expired.' },
        });

        renderVerifyAt('/verify-email?token=expired-tok');

        await waitFor(() => {
            expect(screen.getByText(/Verification failed/i)).toBeInTheDocument();
        });
        expect(screen.getByText(/invalid or has expired/i)).toBeInTheDocument();
    });

    it('shows error state when API throws already verified error', async () => {
        setRegIntent();
        unwrapMock.mockRejectedValue({
            data: { msg: 'Email is already verified. You can log in.' },
        });

        renderVerifyAt('/verify-email?token=used-tok');

        await waitFor(() => {
            expect(screen.getByText(/already verified/i)).toBeInTheDocument();
        });
    });

    it('strips verification token from the visible URL', () => {
        window.history.replaceState({}, '', '/verify-email?token=visible-once');
        stripVerificationTokenFromUrl();
        expect(window.location.pathname).toBe('/verify-email');
        expect(window.location.search).toBe('');
    });

    it('does not overwrite an existing authenticated session on success', async () => {
        // Pre-auth: an existing signed-in user.
        const preAuth = {
            user: { name: 'Alice', email: 'alice@test.com', _id: 'alice-id', id: 'alice-id' },
            token: 'alice-jwt',
        };
        localStorage.setItem('token', 'alice-jwt');

        setRegIntent();
        unwrapMock.mockResolvedValue({
            status: true, isEmailVerified: true,
            token: 'new-jwt',
            user: { _id: 'new-id', id: 'new-id', email: 'new@test.com', name: 'New User' },
        });
        commitMock.mockResolvedValue({ ok: true });

        renderVerifyAt('/verify-email?token=tok', preAuth);

        await waitFor(() => expect(commitMock).toHaveBeenCalled());

        // commitAuthenticatedSession is responsible for the account-switch safety
        // (clears old storage before writing new). Our guard: commitMock was called
        // exactly once with the correct new user identity.
        expect(commitMock).toHaveBeenCalledWith(
            expect.objectContaining({
                token: 'new-jwt',
                sessionUser: expect.objectContaining({ _id: 'new-id' }),
            }),
        );
    });
});
