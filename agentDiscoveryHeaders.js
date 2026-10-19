/**
 * RFC 8288 Link headers for agent discovery (homepage + public HTML).
 * Targets must exist and Content-Type must match advertised `type` params.
 */

export const AGENT_DISCOVERY_LINK_HEADER = [
  '</.well-known/api-catalog>; rel="api-catalog"; type="application/linkset+json"; title="SendByCloud API catalog"',
  '</.well-known/ai-catalog.json>; rel="service-desc"; type="application/ai-catalog+json"; title="AI resource catalog"',
  '</about>; rel="service-doc"; type="text/html"; title="About SendByCloud"',
  '</llms.txt>; rel="describedby"; type="text/markdown"; title="LLM site summary"',
  '</.well-known/ard.json>; rel="service-meta"; type="application/json"; title="Agent resource discovery manifest"',
  '</sitemap.xml>; rel="describedby"; type="application/xml"; title="Sitemap"',
].join(', ');

/** Attach discovery Link headers onto a Headers object or plain object. */
export function applyAgentDiscoveryHeaders(headers) {
  if (!headers) return headers;
  if (typeof headers.set === 'function') {
    headers.set('Link', AGENT_DISCOVERY_LINK_HEADER);
    const vary = headers.get('Vary');
    if (!vary) headers.set('Vary', 'Accept');
    else if (!/\bAccept\b/i.test(vary)) headers.set('Vary', `${vary}, Accept`);
    return headers;
  }
  headers.Link = AGENT_DISCOVERY_LINK_HEADER;
  if (!headers.Vary) headers.Vary = 'Accept';
  else if (!/\bAccept\b/i.test(headers.Vary)) headers.Vary = `${headers.Vary}, Accept`;
  return headers;
}
