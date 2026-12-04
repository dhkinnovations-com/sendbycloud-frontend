/* eslint-disable */
/* global self ReadableStream Response */

// SEC-10: allowed headers that callers may pass through to the synthetic response.
// Any other header key is silently dropped to prevent header injection.
const ALLOWED_PASSTHROUGH_HEADERS = new Set(['content-length', 'content-disposition'])

self.addEventListener('install', () => {
  self.skipWaiting()
})

self.addEventListener('activate', event => {
  event.waitUntil(self.clients.claim())
})

const map = new Map()

/**
 * SEC-10: Validates that a proposed synthetic download URL conforms to the
 * expected StreamSaver URL structure and cannot collide with application routes,
 * static assets, authentication paths, or API endpoints.
 *
 * Accepted formats:
 *   Format 1 — mitm.html v2+:  <scope><stripped-origin>/<path>
 *     e.g. https://www.sendbycloud.com/www.sendbycloud.com/abc123/file.pdf
 *   Format 2 — SW fallback (legacy StreamSaver):  <scope>0.<digits>/<filename>
 *     e.g. https://www.sendbycloud.com/0.12345678901/file.pdf
 *
 * Both formats produce paths that cannot collide with any real application route,
 * static asset, authentication path or API endpoint.
 *
 * Rejected: different origin, app route paths (/api/, /my-account/, /transfer/,
 * /assets/, etc.), path traversal (../), null bytes, malformed URLs.
 *
 * @param {string} url       Proposed download URL
 * @param {string} swOrigin  SW's own origin (e.g. 'https://www.sendbycloud.com')
 * @returns {boolean}
 */
function isValidDownloadUrl(url, swOrigin) {
  let parsed
  try { parsed = new URL(url) } catch (e) { return false }

  // Must be same origin as the SW
  if (parsed.origin !== swOrigin) return false

  // Decode for traversal/null-byte check; a decode failure is itself a rejection
  let decoded
  try { decoded = decodeURIComponent(parsed.pathname) } catch (e) { return false }

  // Reject path traversal and null bytes
  if (decoded.includes('..') || decoded.includes('\0')) return false

  const strippedOrigin = swOrigin.replace(/^https?:\/\//, '') // e.g. 'www.sendbycloud.com'

  // Format 1: /<stripped-origin>/<nonempty-path>
  // This is the URL format produced by mitm.html v2.0+ after origin hardening:
  //   data.url = new URL(`${scope + org}/${data.pathname}`)
  //   where org = origin.replace(/(^\w+:|^)\/\//, '')
  const f1Prefix = '/' + strippedOrigin + '/'
  if (parsed.pathname.startsWith(f1Prefix) && parsed.pathname.length > f1Prefix.length) {
    return true
  }

  // Format 2: /0.<5+digits>/<nonempty-filename>
  // This is the URL produced by the SW's own fallback when data.url is absent
  // (legacy StreamSaver compat): self.registration.scope + Math.random() + '/' + filename
  // Math.random() always produces '0.' followed by digits.
  if (/^\/0\.\d{5,}\/\S+/.test(parsed.pathname)) {
    return true
  }

  return false
}

// This should be called once per download
// Each event has a dataChannel that the data will be piped through
self.onmessage = event => {
  // We send a heartbeat every x second to keep the
  // service worker alive if a transferable stream is not sent
  if (event.data === 'ping') {
    return
  }

  // SEC-10: validate sender origin. The SW only accepts messages from its own
  // origin (the application origin). event.origin is '' for opaque origins; we
  // treat those as untrusted too.
  const swOrigin = new URL(self.location.href).origin
  if (!event.origin || event.origin !== swOrigin) {
    console.warn('[SW SEC-10] Rejected message from untrusted origin:', event.origin)
    return
  }

  // SEC-10: validate that the message sender is a same-origin client (WindowClient).
  // In a SW, event.source is a Client set by the browser for messages sent via
  // navigator.serviceWorker — it must be non-null and have a same-origin URL.
  // This is an independent check from event.origin, covering cases where a SW
  // message is relayed via a MessagePort whose origin is spoofed.
  if (!event.source || typeof event.source.url !== 'string' ||
      !event.source.url.startsWith(swOrigin + '/')) {
    console.warn('[SW SEC-10] Rejected message from non-same-origin client source')
    return
  }

  // SEC-10: payload must be a non-null object (or the 'ping' string already
  // handled above). Reject strings, numbers, arrays, null, and other primitives.
  const data = event.data
  if (typeof data !== 'object' || data === null || Array.isArray(data)) {
    console.warn('[SW SEC-10] Rejected non-object message payload')
    return
  }

  const port = event.ports[0]

  // SEC-10: a MessageChannel port is required for all non-ping messages.
  if (!port) {
    console.warn('[SW SEC-10] Rejected message without a MessageChannel port')
    return
  }

  const downloadUrl = data.url || self.registration.scope + Math.random() + '/' + (typeof data === 'string' ? data : data.filename)

  // SEC-10: validate the synthetic download URL structure. A simple scope-prefix
  // check is insufficient because it would allow registering any application path
  // (e.g. /my-account/settings, /api/users, /assets/index.js) as a fake download
  // response. isValidDownloadUrl enforces the exact URL shapes that StreamSaver
  // produces and rejects everything else.
  if (!isValidDownloadUrl(downloadUrl, swOrigin)) {
    console.warn('[SW SEC-10] Rejected invalid download URL:', downloadUrl)
    port.postMessage({ error: 'Download URL does not match the expected StreamSaver format' })
    return
  }

  const metadata = new Array(3) // [stream, data, port]

  metadata[1] = data
  metadata[2] = port

  // Note to self:
  // old streamsaver v1.2.0 might still use `readableStream`...
  // but v2.0.0 will always transfer the stream through MessageChannel #94
  if (event.data.readableStream) {
    metadata[0] = event.data.readableStream
  } else if (event.data.transferringReadable) {
    port.onmessage = evt => {
      port.onmessage = null
      metadata[0] = evt.data.readableStream
    }
  } else {
    metadata[0] = createStream(port)
  }

  map.set(downloadUrl, metadata)
  port.postMessage({ download: downloadUrl })
}

function createStream (port) {
  // ReadableStream is only supported by chrome 52
  return new ReadableStream({
    start (controller) {
      // When we receive data on the messageChannel, we write
      port.onmessage = ({ data }) => {
        if (data === 'end') {
          return controller.close()
        }

        if (data === 'abort') {
          controller.error('Aborted the download')
          return
        }

        controller.enqueue(data)
      }
    },
    cancel (reason) {
      console.log('user aborted', reason)
      port.postMessage({ abort: true })
    }
  })
}

self.onfetch = event => {
  const url = event.request.url

  // this only works for Firefox
  if (url.endsWith('/ping')) {
    return event.respondWith(new Response('pong'))
  }

  const hijacke = map.get(url)

  if (!hijacke) return null

  const [ stream, data, port ] = hijacke

  map.delete(url)

  // SEC-10: only copy the explicitly allowed headers from caller-supplied data.
  // All other header keys are dropped to prevent injection of arbitrary response
  // headers. Content-Type, CSP and XSS headers are always set from constants.
  const responseHeaders = new Headers({
    'Content-Type': 'application/octet-stream; charset=utf-8',

    // To be on the safe side, The link can be opened in a iframe.
    // but octet-stream should stop it.
    'Content-Security-Policy': "default-src 'none'",
    'X-Content-Security-Policy': "default-src 'none'",
    'X-WebKit-CSP': "default-src 'none'",
    'X-XSS-Protection': '1; mode=block'
  })

  let headers = new Headers(data.headers || {})

  for (const name of ALLOWED_PASSTHROUGH_HEADERS) {
    if (headers.has(name)) {
      responseHeaders.set(name, headers.get(name))
    }
  }

  // data.size and data.filename are deprecated but still supported for
  // backwards compatibility with older StreamSaver callers.
  if (data.size) {
    console.warn('Depricated')
    responseHeaders.set('Content-Length', data.size)
  }

  let fileName = typeof data === 'string' ? data : data.filename
  if (fileName) {
    console.warn('Depricated')
    // Make filename RFC5987 compatible
    fileName = encodeURIComponent(fileName).replace(/['()]/g, escape).replace(/\*/g, '%2A')
    responseHeaders.set('Content-Disposition', "attachment; filename*=UTF-8''" + fileName)
  }

  event.respondWith(new Response(stream, { headers: responseHeaders }))

  port.postMessage({ debug: 'Download started' })
}
