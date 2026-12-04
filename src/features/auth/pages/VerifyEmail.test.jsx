import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import authReducer from '../../../store/authSlice';
import VerifyEmail, { stripVerificationTokenFromUrl } from './VerifyEmail';

const { unwrapMock } = vi.hoisted(() => ({
    unwrapMock: vi.fn(),
}));

const verifyTrigger = vi.fn(() => ({
    unwrap: () => unwrapMock(),
}));

vi.mock('../api/auth', () => ({
    useVerifyEmailMutation: () => [verifyTrigger, { isLoading: false }],
}));

function renderVerifyAt(path, preAuth = null) {
    const store = configureStore({
        reducer: { auth: authReducer },
        preloadedState: preAuth
            ? {
                  auth: {
                      user: preAuth.user,
                      token: preAuth.token,
                      isAuthenticated: true,
                      loginTimestamp: Date.now(),
                  },
              }
            : undefined,
    });
    return render(
        <Provider store={store}>
            <MemoryRouter initialEntries={[path]}>
                <Routes>
                    <Route path="/verify-email" element={<VerifyEmail />} />
                </Routes>
            </MemoryRouter>
        </Provider>,
    );
}

function fillVerifyForm(password) {
    fireEvent.change(screen.getByLabelText('Password'), {
        target: { value: password },
    });
    fireEvent.change(screen.getByLabelText('Confirm password'), {
        target: { value: password },
    });
}

describe('VerifyEmail (SEC-06)', () => {
    beforeEach(() => {
        verifyTrigger.mockClear();
        unwrapMock.mockReset();
        localStorage.clear();
    });

    afterEach(() => {
        vi.restoreAllMocks();
    });

    it('submits password with token and shows sign-in without persisting auth', async () => {
        unwrapMock.mockResolvedValue({
            status: true,
            msg: 'Email verified successfully. Please sign in.',
            isEmailVerified: true,
        });

        renderVerifyAt('/verify-email?token=synthetic-verify-token');
        fillVerifyForm('VictimPass1!');
        fireEvent.click(screen.getByRole('button', { name: 'Verify email' }));

        await waitFor(() => {
            expect(screen.getByText('Email verified successfully')).toBeInTheDocument();
        });
        expect(verifyTrigger).toHaveBeenCalledWith(
            expect.objectContaining({
                token: 'synthetic-verify-token',
                password: 'VictimPass1!',
                confirmPassword: 'VictimPass1!',
            }),
        );
        expect(localStorage.getItem('token')).toBeNull();
        expect(screen.getByRole('link', { name: 'Sign in' })).toHaveAttribute('href', '/login');
    });

    it('ignores unexpected token fields in API response', async () => {
        unwrapMock.mockResolvedValue({
            status: true,
            isEmailVerified: true,
            token: 'evil-access-jwt',
        });

        renderVerifyAt('/verify-email?token=synthetic');
        fillVerifyForm('SecurePass1!');
        fireEvent.click(screen.getByRole('button', { name: 'Verify email' }));

        await waitFor(() => {
            expect(screen.getByText(/Please sign in to continue/i)).toBeInTheDocument();
        });
        expect(localStorage.getItem('token')).toBeNull();
    });

    it('does not overwrite an existing authenticated session', async () => {
        unwrapMock.mockResolvedValue({ status: true, isEmailVerified: true });

        localStorage.setItem('token', 'legitimate-user-jwt');
        renderVerifyAt('/verify-email?token=synthetic', {
            user: { name: 'Victim', email: 'victim@test.com' },
            token: 'legitimate-user-jwt',
        });

        fillVerifyForm('SecurePass1!');
        fireEvent.click(screen.getByRole('button', { name: 'Verify email' }));

        await waitFor(() => {
            expect(screen.getByText('Email verified successfully')).toBeInTheDocument();
        });
        expect(localStorage.getItem('token')).toBe('legitimate-user-jwt');
    });

    it('strips verification token from the visible URL', () => {
        window.history.replaceState({}, '', '/verify-email?token=visible-once');
        stripVerificationTokenFromUrl();
        expect(window.location.pathname).toBe('/verify-email');
        expect(window.location.search).toBe('');
    });

    it('shows error for missing token', async () => {
        renderVerifyAt('/verify-email');

        await waitFor(() => {
            expect(screen.getByText(/Invalid or missing verification token/i)).toBeInTheDocument();
        });
    });
});