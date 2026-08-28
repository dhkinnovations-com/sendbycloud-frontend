import { http, HttpResponse } from 'msw';
import { BASE_URL, auth_url, home_url, bg_url } from '../app/constant';

export const handlers = [
  // Mock Check User API
  http.post(`${BASE_URL}${auth_url}/checkUser`, async ({ request }) => {
    const body = await request.json();
    if (body.email === 'existing@example.com') {
      return HttpResponse.json({ success: true, user: { email: body.email } });
    }
    return HttpResponse.json({ success: false, message: 'User not found' }, { status: 404 });
  }),

  // Mock Register API
  http.post(`${BASE_URL}${auth_url}/register`, async ({ request }) => {
    const body = await request.json();
    return HttpResponse.json({ success: true, token: 'mock-token', user: { email: body.email } });
  }),

  // Mock Login API
  http.post(`${BASE_URL}${auth_url}/login`, async ({ request }) => {
    const body = await request.json();
    if (body.email === 'existing@example.com' && body.password === 'password123') {
      return HttpResponse.json({ success: true, token: 'mock-token', user: { email: body.email } });
    }
    return HttpResponse.json({ success: false, message: 'Invalid credentials' }, { status: 401 });
  }),

  // Mock Verify Password API
  http.post(`${BASE_URL}${home_url}/verify-password/:id`, async ({ request }) => {
    const body = await request.json();
    if (body.password === 'correct-password') {
      return HttpResponse.json({ success: true, message: 'Password verified' });
    }
    return HttpResponse.json({ success: false, message: 'Incorrect password' }, { status: 403 });
  }),

  // Mock Download API
  http.get(`${BASE_URL}${home_url}/download/:id`, ({ request }) => {
    const url = new URL(request.url);
    if (url.searchParams.get('transferId') === 'valid-transfer') {
      return HttpResponse.json({ success: true, downloadUrl: 'https://example.com/download.zip' });
    }
    return HttpResponse.json({ success: false, message: 'Transfer not found' }, { status: 404 });
  }),

  // Mock Fetch Backgrounds API
  http.get(`${BASE_URL}${bg_url}/all`, async () => {
    return HttpResponse.json({
      success: true,
      backgrounds: [{ id: 1, url: 'bg1.jpg' }],
    });
  }),

  // Wildcard Mock for all other APIs (covers the remaining 50+ endpoints)
  http.all(`${BASE_URL}/api/*`, ({ request }) => {
    // Return a generic success response so RTK Query resolves successfully
    return HttpResponse.json({
      success: true,
      message: 'Wildcard mocked response',
      data: [],
    });
  }),
];
