/**
 * SEC-14: Module-level login session counter.
 *
 * Tracks the most recent login attempt. Each new attempt increments the
 * counter; completeSession checks the counter before dispatching
 * setCredentials so older in-flight responses are discarded.
 *
 * Also called on logout to invalidate any pending login attempt that may
 * still be in flight.
 *
 * Module-scope (not Redux state) so it survives Redux resets and cannot
 * be serialized or persisted accidentally.
 */

let _counter = 0;
let _active = 0;

/** Start a new login attempt. Returns a nonce to pass to completeSession. */
export function beginLoginSession() {
  _active = ++_counter;
  return _active;
}

/**
 * Advance the counter without returning a nonce.
 * Call on logout so any in-flight login responses see a stale nonce.
 */
export function invalidateLoginSession() {
  _active = ++_counter;
}

/** Returns true only if nonce matches the most recent beginLoginSession call. */
export function isActiveLoginSession(nonce) {
  return nonce !== null && nonce === _active;
}
