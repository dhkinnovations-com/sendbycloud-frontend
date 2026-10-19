import { describe, it, expect } from 'vitest';
import {
  AGENT_DISCOVERY_LINK_HEADER,
  applyAgentDiscoveryHeaders,
} from './agentDiscoveryHeaders.js';

describe('agentDiscoveryHeaders', () => {
  it('includes required RFC 8288 / RFC 9727 relation types', () => {
    expect(AGENT_DISCOVERY_LINK_HEADER).toMatch(/rel="api-catalog"/);
    expect(AGENT_DISCOVERY_LINK_HEADER).toMatch(/rel="service-desc"/);
    expect(AGENT_DISCOVERY_LINK_HEADER).toMatch(/rel="service-doc"/);
    expect(AGENT_DISCOVERY_LINK_HEADER).toMatch(/rel="describedby"/);
    expect(AGENT_DISCOVERY_LINK_HEADER).toContain('/.well-known/api-catalog');
    expect(AGENT_DISCOVERY_LINK_HEADER).toContain('/.well-known/ai-catalog.json');
    expect(AGENT_DISCOVERY_LINK_HEADER).toContain('/llms.txt');
    expect(AGENT_DISCOVERY_LINK_HEADER).toContain('/about');
  });

  it('applyAgentDiscoveryHeaders sets Link on Headers', () => {
    const headers = new Headers();
    applyAgentDiscoveryHeaders(headers);
    expect(headers.get('Link')).toBe(AGENT_DISCOVERY_LINK_HEADER);
    expect(headers.get('Vary')).toMatch(/Accept/i);
  });

  it('applyAgentDiscoveryHeaders sets Link on plain objects', () => {
    const headers = {};
    applyAgentDiscoveryHeaders(headers);
    expect(headers.Link).toBe(AGENT_DISCOVERY_LINK_HEADER);
  });
});
