// @vitest-environment node
/**
 * SEC-10 — StreamSaver Service Worker behavioral security tests.
 *
 * These tests verify actual runtime behaviour of the validation logic in sw.js,
 * not just the presence of guard strings. They load sw.js into a mock SW context
 * and exercise self.onmessage directly with crafted events.
 *
 * Legend:
 *   "accepted"  → port.postMessage({ download: <url> }) was called
 *   "rejected"  → port.postMessage was NOT called with a download key
 *                 (may receive { error: ... } or nothing)
 */

import { readFileSync } from 'node:fs'
import { describe, it, expect, vi, beforeEach } from 'vitest'

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const swSrc = readFileSync(new URL('./public/sw.js', import.meta.url), 'utf8')

const SW_ORIGIN = 'https://www.sendbycloud.com'
const SW_SCOPE  = 'https://www.sendbycloud.com/'

/**
 * Extract isValidDownloadUrl from sw.js source and return it as a callable.
 * This tests the pure function in isolation without the SW runtime overhead.
 */
function extractIsValidDownloadUrl() {
  // Grab the function body verbatim from the source so there is no drift
  const match = swSrc.match(/function isValidDownloadUrl\b[\s\S]*?\n\}/)
  if (!match) throw new Error('isValidDownloadUrl not found in sw.js')
  // eslint-disable-next-line no-new-func
  return new Function(`${match[0]}; return isValidDownloadUrl`)()
}

/**
 * Load sw.js into a lightweight mock SW context.
 * Returns the mock `self` whose .onmessage has been set by sw.js.
 */
function loadSW() {
  const mockSelf = {
    location: { href: `${SW_ORIGIN}/sw.js` },
    registration: { scope: SW_SCOPE },
    addEventListener: vi.fn(),
    skipWaiting: vi.fn(),
    clients: { claim: vi.fn().mockResolvedValue(undefined) },
    onmessage: null,
    onfetch: null,
  }

  class MockReadableStream {
    constructor(opts) {
      // Invoke start so the port.onmessage is wired up (needed if createStream runs)
      if (opts?.start) opts.start({ enqueue: vi.fn(), close: vi.fn(), error: vi.fn() })
    }
  }

  // Execute sw.js: sets mockSelf.onmessage and mockSelf.onfetch
  // eslint-disable-next-line no-new-func
  const fn = new Function('self', 'ReadableStream', 'Response', 'Headers', swSrc)
  fn(mockSelf, MockReadableStream, class MockResponse {}, globalThis.Headers)

  return mockSelf
}

function makePort() {
  return { postMessage: vi.fn(), onmessage: null }
}

/** Minimal valid StreamSaver v2 message (transferringReadable avoids ReadableStream dep) */
function validEvent(overrides = {}) {
  const url = `${SW_ORIGIN}/www.sendbycloud.com/abc123/document.pdf`
  return {
    data: {
      url,
      pathname: 'abc123/document.pdf',
      headers: { 'Content-Length': '102400', 'Content-Disposition': 'attachment; filename="document.pdf"' },
      transferringReadable: true,
      ...(overrides.data ?? {}),
    },
    origin: SW_ORIGIN,
    ports: [makePort()],
    source: { url: `${SW_ORIGIN}/mitm.html` },
    ...(overrides.event ?? {}),
  }
}

/** Convenience: was a {download:...} message posted on the port? */
function downloadPosted(port) {
  return port.postMessage.mock.calls.some(([msg]) => msg && typeof msg.download === 'string')
}

/** Convenience: was an {error:...} message posted on the port? */
function errorPosted(port) {
  return port.postMessage.mock.calls.some(([msg]) => msg && typeof msg.error === 'string')
}

// ---------------------------------------------------------------------------
// 1. isValidDownloadUrl — unit tests
// ---------------------------------------------------------------------------

describe('SEC-10 isValidDownloadUrl (unit)', () => {
  const isValid = extractIsValidDownloadUrl()
  const origin  = SW_ORIGIN

  it('accepts Format 1 URL (mitm.html v2+)', () => {
    expect(isValid(`${origin}/www.sendbycloud.com/abc123/file.pdf`, origin)).toBe(true)
  })

  it('accepts Format 1 URL with deep filename path', () => {
    expect(isValid(`${origin}/www.sendbycloud.com/xf9z1/my%20big%20archive.zip`, origin)).toBe(true)
  })

  it('accepts Format 2 URL (SW legacy fallback)', () => {
    expect(isValid(`${origin}/0.123456789/file.pdf`, origin)).toBe(true)
  })

  it('rejects different origin', () => {
    expect(isValid(`https://evil.com/www.sendbycloud.com/abc/file.pdf`, origin)).toBe(false)
  })

  it('rejects application route /my-account/', () => {
    expect(isValid(`${origin}/my-account/settings`, origin)).toBe(false)
  })

  it('rejects application route /api/', () => {
    expect(isValid(`${origin}/api/users`, origin)).toBe(false)
  })

  it('rejects application route /transfer/', () => {
    expect(isValid(`${origin}/transfer/ABC123`, origin)).toBe(false)
  })

  it('rejects static asset /assets/', () => {
    expect(isValid(`${origin}/assets/index.js`, origin)).toBe(false)
  })

  it('rejects root path /', () => {
    expect(isValid(`${origin}/`, origin)).toBe(false)
  })

  it('rejects path traversal with encoded ..', () => {
    expect(isValid(`${origin}/www.sendbycloud.com/../../etc/passwd`, origin)).toBe(false)
  })

  it('rejects path traversal with literal ..', () => {
    expect(isValid(`${origin}/www.sendbycloud.com/../../../etc/shadow`, origin)).toBe(false)
  })

  it('rejects malformed URL string', () => {
    expect(isValid('not-a-url', origin)).toBe(false)
  })

  it('rejects empty string', () => {
    expect(isValid('', origin)).toBe(false)
  })

  it('rejects Format 1 prefix with no filename (trailing slash only)', () => {
    expect(isValid(`${origin}/www.sendbycloud.com/`, origin)).toBe(false)
  })

  it('rejects short random number in Format 2 (< 5 digits)', () => {
    // Math.random() always has many digits; a short one is suspicious
    expect(isValid(`${origin}/0.12/file.pdf`, origin)).toBe(false)
  })
})

// ---------------------------------------------------------------------------
// 2. self.onmessage — behavioral tests via mock SW runtime
// ---------------------------------------------------------------------------

describe('SEC-10 SW onmessage behavioral', () => {
  let sw

  beforeEach(() => {
    sw = loadSW()
    vi.spyOn(console, 'warn').mockImplementation(() => {})
  })

  // --- ACCEPTED (legitimate traffic) ---

  it('accepts a valid Format 1 StreamSaver v2 download message', () => {
    const evt = validEvent()
    sw.onmessage(evt)
    expect(downloadPosted(evt.ports[0])).toBe(true)
    // The registered URL is echoed back in the download message
    expect(evt.ports[0].postMessage).toHaveBeenCalledWith(
      expect.objectContaining({ download: expect.stringContaining('/www.sendbycloud.com/') })
    )
  })

  it('accepts a valid Format 2 (SW fallback / legacy) download message', () => {
    const url = `${SW_ORIGIN}/0.98765432109/archive.zip`
    const evt = validEvent({ data: { url, transferringReadable: true }, event: {} })
    sw.onmessage(evt)
    expect(downloadPosted(evt.ports[0])).toBe(true)
  })

  it('passes through ping messages without registering anything', () => {
    const port = makePort()
    sw.onmessage({ data: 'ping', origin: SW_ORIGIN, ports: [port], source: { url: `${SW_ORIGIN}/mitm.html` } })
    expect(port.postMessage).not.toHaveBeenCalled()
  })

  // --- REJECTED: origin ---

  it('rejects a message from a cross-origin sender (event.origin)', () => {
    const evt = validEvent({ event: { origin: 'https://evil.com' } })
    sw.onmessage(evt)
    expect(downloadPosted(evt.ports[0])).toBe(false)
    expect(console.warn).toHaveBeenCalledWith(expect.stringContaining('Rejected message from untrusted origin'), 'https://evil.com')
  })

  it('rejects a message with an empty origin', () => {
    const evt = validEvent({ event: { origin: '' } })
    sw.onmessage(evt)
    expect(downloadPosted(evt.ports[0])).toBe(false)
  })

  it('rejects a message with an opaque origin (null string)', () => {
    const evt = validEvent({ event: { origin: 'null' } })
    sw.onmessage(evt)
    expect(downloadPosted(evt.ports[0])).toBe(false)
  })

  // --- REJECTED: source ---

  it('rejects a message whose client source URL is cross-origin', () => {
    const evt = validEvent({ event: { source: { url: 'https://attacker.com/page' } } })
    sw.onmessage(evt)
    expect(downloadPosted(evt.ports[0])).toBe(false)
    expect(console.warn).toHaveBeenCalledWith(expect.stringContaining('non-same-origin client source'))
  })

  it('rejects a message with a null event.source', () => {
    const evt = validEvent({ event: { source: null } })
    sw.onmessage(evt)
    expect(downloadPosted(evt.ports[0])).toBe(false)
  })

  it('rejects a message whose source has no URL property', () => {
    const evt = validEvent({ event: { source: {} } })
    sw.onmessage(evt)
    expect(downloadPosted(evt.ports[0])).toBe(false)
  })

  // --- REJECTED: payload ---

  it('rejects a string payload (not a download object)', () => {
    const port = makePort()
    sw.onmessage({ data: 'download-me.zip', origin: SW_ORIGIN, ports: [port], source: { url: `${SW_ORIGIN}/mitm.html` } })
    expect(downloadPosted(port)).toBe(false)
  })

  it('rejects a null payload', () => {
    const port = makePort()
    sw.onmessage({ data: null, origin: SW_ORIGIN, ports: [port], source: { url: `${SW_ORIGIN}/mitm.html` } })
    expect(downloadPosted(port)).toBe(false)
  })

  it('rejects an array payload', () => {
    const port = makePort()
    sw.onmessage({ data: ['file.pdf'], origin: SW_ORIGIN, ports: [port], source: { url: `${SW_ORIGIN}/mitm.html` } })
    expect(downloadPosted(port)).toBe(false)
  })

  // --- REJECTED: missing port ---

  it('rejects a message with no MessageChannel port', () => {
    const evt = validEvent({ event: { ports: [] } })
    sw.onmessage(evt)
    // No port to call postMessage on; just verify no throw and warning issued
    expect(console.warn).toHaveBeenCalledWith(expect.stringContaining('without a MessageChannel port'))
  })

  // --- REJECTED: malicious download URLs ---

  it('rejects a download URL targeting an application route (/my-account/)', () => {
    const evt = validEvent({ data: { url: `${SW_ORIGIN}/my-account/settings`, transferringReadable: true } })
    sw.onmessage(evt)
    expect(downloadPosted(evt.ports[0])).toBe(false)
    expect(errorPosted(evt.ports[0])).toBe(true)
  })

  it('rejects a download URL targeting an API route (/api/)', () => {
    const evt = validEvent({ data: { url: `${SW_ORIGIN}/api/files`, transferringReadable: true } })
    sw.onmessage(evt)
    expect(downloadPosted(evt.ports[0])).toBe(false)
    expect(errorPosted(evt.ports[0])).toBe(true)
  })

  it('rejects a download URL targeting a static asset (/assets/)', () => {
    const evt = validEvent({ data: { url: `${SW_ORIGIN}/assets/index.js`, transferringReadable: true } })
    sw.onmessage(evt)
    expect(downloadPosted(evt.ports[0])).toBe(false)
    expect(errorPosted(evt.ports[0])).toBe(true)
  })

  it('rejects a cross-origin download URL', () => {
    const evt = validEvent({ data: { url: 'https://evil.com/file.pdf', transferringReadable: true } })
    sw.onmessage(evt)
    expect(downloadPosted(evt.ports[0])).toBe(false)
    expect(errorPosted(evt.ports[0])).toBe(true)
  })

  it('rejects a path-traversal download URL', () => {
    const evt = validEvent({ data: { url: `${SW_ORIGIN}/www.sendbycloud.com/../../etc/passwd`, transferringReadable: true } })
    sw.onmessage(evt)
    expect(downloadPosted(evt.ports[0])).toBe(false)
    expect(errorPosted(evt.ports[0])).toBe(true)
  })

  it('rejects a malformed download URL string', () => {
    const evt = validEvent({ data: { url: 'javascript:alert(1)', transferringReadable: true } })
    sw.onmessage(evt)
    expect(downloadPosted(evt.ports[0])).toBe(false)
    expect(errorPosted(evt.ports[0])).toBe(true)
  })

  // --- Verify the registered URL is exactly what was supplied ---

  it('registers the exact supplied URL in the download confirmation', () => {
    const url = `${SW_ORIGIN}/www.sendbycloud.com/xf9z1/report.xlsx`
    const evt = validEvent({ data: { url, transferringReadable: true } })
    sw.onmessage(evt)
    expect(evt.ports[0].postMessage).toHaveBeenCalledWith({ download: url })
  })
})
