export function isPrerenderSsr() {
  return globalThis.__SEND_BY_CLOUD_SSR__ === true;
}
