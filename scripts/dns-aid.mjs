/**
 * DNS for AI Discovery (DNS-AID) — publish SVCB records under sendbycloud.com.
 *
 * Agents discover the site's HTTPS agent surface (api-catalog, llms.txt, Link
 * headers) via ServiceMode SVCB under `_agents` (draft-mozleywilliams-dnsop-dnsaid,
 * RFC 9460). There is no separate A2A/MCP server — records honestly advertise
 * h2/http/1.1 against www.sendbycloud.com.
 *
 * DNS for sendbycloud.com is on Cloudflare. This script upserts records via API.
 * DNSSEC is a separate Cloudflare/registrar step (printed at the end).
 *
 *   npm run dns:aid -- --dry-run
 *   CLOUDFLARE_API_TOKEN=… npm run dns:aid -- --dry-run
 *   CLOUDFLARE_API_TOKEN=… npm run dns:aid
 *
 * Env: CLOUDFLARE_API_TOKEN (Zone → DNS → Edit), optional CLOUDFLARE_ZONE_ID / ZONE_NAME
 */

const API = 'https://api.cloudflare.com/client/v4';
const ZONE_NAME = process.env.ZONE_NAME ?? 'sendbycloud.com';
const TARGET = process.env.DNS_AID_TARGET ?? 'www.sendbycloud.com';
const TOKEN = process.env.CLOUDFLARE_API_TOKEN;
const DRY_RUN = process.argv.includes('--dry-run');

/** Params required by isitagentready / canagentuse: alpn + public HTTPS endpoint. */
const SVC_PARAMS =
  'alpn="h2,http/1.1" port=443 endpoint="https://www.sendbycloud.com/"';

const RECORDS = [
  // Canonical org index entry point (draft §3.2)
  {
    name: '_index._agents',
    priority: 1,
    target: TARGET,
    value:
      'alpn="h2,http/1.1" port=443 endpoint="https://www.sendbycloud.com/.well-known/api-catalog"',
  },
  // SKILL.md example owner name — cover whichever label the scanner probes first
  {
    name: '_a2a._agents',
    priority: 1,
    target: TARGET,
    value: SVC_PARAMS,
  },
];

const fqdn = (name) => `${name}.${ZONE_NAME}`;

const normalize = (priority, target, value) =>
  [
    String(priority ?? ''),
    String(target ?? '')
      .replace(/\.$/, '')
      .toLowerCase(),
    String(value ?? '')
      .replace(/"/g, '')
      .trim()
      .split(/\s+/)
      .sort()
      .join(' ')
      .toLowerCase(),
  ].join('|');

async function cf(path, init = {}) {
  if (!TOKEN) throw new Error('CLOUDFLARE_API_TOKEN is not set');
  const res = await fetch(`${API}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${TOKEN}`,
      'Content-Type': 'application/json',
      ...init.headers,
    },
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || json.success === false) {
    const detail = (json.errors ?? [])
      .map((e) => `${e.code} ${e.message}`)
      .join('; ');
    throw new Error(
      `Cloudflare API ${res.status} on ${path}${detail ? ` — ${detail}` : ''}`
    );
  }
  return json.result;
}

async function resolveZoneId() {
  if (process.env.CLOUDFLARE_ZONE_ID) return process.env.CLOUDFLARE_ZONE_ID;
  const zones = await cf(`/zones?name=${encodeURIComponent(ZONE_NAME)}`);
  if (!zones?.length) throw new Error(`Zone not found for ${ZONE_NAME}`);
  return zones[0].id;
}

async function upsert(zoneId, record) {
  const name = fqdn(record.name);
  const body = {
    type: 'SVCB',
    name,
    ttl: 3600,
    proxied: false,
    data: {
      priority: record.priority,
      target: record.target,
      value: record.value,
    },
  };

  const existing = (
    await cf(
      `/zones/${zoneId}/dns_records?type=SVCB&name=${encodeURIComponent(name)}`
    )
  )?.[0];

  if (!existing) {
    if (DRY_RUN) return { name, action: 'create' };
    await cf(`/zones/${zoneId}/dns_records`, {
      method: 'POST',
      body: JSON.stringify(body),
    });
    return { name, action: 'created' };
  }

  const before = normalize(
    existing.data?.priority,
    existing.data?.target,
    existing.data?.value
  );
  const after = normalize(record.priority, record.target, record.value);
  if (before === after) return { name, action: 'unchanged' };

  if (DRY_RUN) return { name, action: 'update' };
  await cf(`/zones/${zoneId}/dns_records/${existing.id}`, {
    method: 'PUT',
    body: JSON.stringify(body),
  });
  return { name, action: 'updated' };
}

function printDashboardFallback() {
  console.log(`
Cloudflare dashboard (DNS → Records → Add record), DNS only (grey cloud), TTL 3600:

  Type: SVCB
  Name: _index._agents
  Priority: 1
  Target: ${TARGET}
  Value: alpn="h2,http/1.1" port=443 endpoint="https://www.sendbycloud.com/.well-known/api-catalog"

  Type: SVCB
  Name: _a2a._agents
  Priority: 1
  Target: ${TARGET}
  Value: alpn="h2,http/1.1" port=443 endpoint="https://www.sendbycloud.com/"

DNSSEC (recommended): DNS → Settings → Enable DNSSEC, then add the DS record at your registrar.
`);
}

async function main() {
  console.log(`DNS-AID · zone ${ZONE_NAME} · target ${TARGET}${DRY_RUN ? ' · dry run' : ''}`);
  for (const r of RECORDS) {
    console.log(`  SVCB ${fqdn(r.name)}. → ${r.priority} ${r.target}. ${r.value}`);
  }

  if (!TOKEN) {
    printDashboardFallback();
    console.log(
      DRY_RUN
        ? 'No CLOUDFLARE_API_TOKEN — printed intended records only (no API calls).'
        : 'Set CLOUDFLARE_API_TOKEN (Zone → DNS → Edit) to publish, or add the records in the dashboard above.'
    );
    if (!DRY_RUN) process.exitCode = 1;
    return;
  }

  const zoneId = await resolveZoneId();
  console.log(`\nZone ${ZONE_NAME} → ${zoneId}`);
  for (const record of RECORDS) {
    const { name, action } = await upsert(zoneId, record);
    console.log(`  ${action.padEnd(9)} ${name}`);
  }
  console.log(
    DRY_RUN
      ? '\nDry run complete — no changes made.'
      : '\nDone. Verify:\n  dig +short SVCB _index._agents.sendbycloud.com @1.1.1.1\n  dig +short SVCB _a2a._agents.sendbycloud.com @1.1.1.1'
  );
  console.log(
    'DNSSEC: enable in Cloudflare DNS → Settings, then publish the DS at the registrar.'
  );
}

main().catch((err) => {
  console.error(`\ndns-aid failed: ${err.message}`);
  process.exit(1);
});
