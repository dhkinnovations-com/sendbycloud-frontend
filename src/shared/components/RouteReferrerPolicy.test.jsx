import { act, render } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { expect, it } from 'vitest';
import RouteReferrerPolicy from './RouteReferrerPolicy';

it('updates a single referrer policy on SPA navigation into and out of sensitive routes', async () => {
    const router = createMemoryRouter([{ path: '*', element: <RouteReferrerPolicy /> }], {
        initialEntries: ['/about'],
    });
    const view = render(<RouterProvider router={router} />);
    const policies = () => Array.from(
        document.head.querySelectorAll('meta[name="referrer"]'),
        (meta) => meta.content
    );

    expect(policies()).toEqual(['strict-origin-when-cross-origin']);
    await act(() => router.navigate('/reset-password?token=fixture'));
    expect(policies()).toEqual(['no-referrer']);
    await act(() => router.navigate('/verify-email'));
    expect(policies()).toEqual(['no-referrer']);
    await act(() => router.navigate('/my-account'));
    expect(policies()).toEqual(['strict-origin-when-cross-origin']);
    await act(() => router.navigate('/my-account?token=fixture'));
    expect(policies()).toEqual(['no-referrer']);
    view.unmount();
    expect(policies()).toEqual([]);
});
