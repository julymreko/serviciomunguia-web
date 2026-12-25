// Contract M05-11-CT-01, section 6: POST /api/contact endpoint tests.
// Siteverify is mocked (no network). Contact tables are cleaned between tests.
import { env } from 'cloudflare:workers';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import worker from '../worker/index.mjs';
import { applySeed, clearTables } from './helpers.mjs';

const TEST_SECRET = '1x0000000000000000000000000000000AA';
const TEST_TOKEN = 'test-token';

const CONTACT_TABLES = ['contact_requests', 'contact_folio_counters'];

function uuid() {
  return crypto.randomUUID();
}

function currentYear() {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Mexico_City',
    year: 'numeric',
  }).formatToParts(new Date());
  return parts.find((p) => p.type === 'year').value;
}

function validPayload(overrides = {}) {
  return {
    service: 'lavadora',
    postal_code: '01000',
    state_municipality: 'Estado · Municipio',
    colony: 'San Ángel',
    settlement_type: 'Colonia',
    street: 'Calle Principal',
    exterior_number: '10',
    interior_number: '',
    references: '',
    brand: 'LG',
    brand_other: '',
    issue: 'No enciende',
    preferred_time: 'none',
    name: 'Ana Pérez',
    phone_country: 'MX',
    phone_national_digits: '5512345678',
    email: 'ana@example.com',
    privacy_accepted: true,
    website: '',
    coverage_status: 'standard_coverage',
    zone_key: '9',
    visit_fee: '999',
    travel_time_minutes: '999',
    turnstile_token: TEST_TOKEN,
    submission_id: uuid(),
    ...overrides,
  };
}

function contactEnv(overrides = {}) {
  return { COVERAGE_DB: env.COVERAGE_DB, TURNSTILE_SECRET_KEY: TEST_SECRET, ...overrides };
}

function callWorker(method, init = {}, envOverride = {}) {
  const url = init.url || 'https://example.com/api/contact';
  return worker.fetch(new Request(url, { method, ...init }), contactEnv(envOverride));
}

function post(body, { headers = {}, env: envOverride = {} } = {}) {
  return callWorker(
    'POST',
    {
      headers: { 'Content-Type': 'application/json', ...headers },
      body: JSON.stringify(body),
    },
    envOverride,
  );
}

async function countContact(sql) {
  const row = await env.COVERAGE_DB.prepare(sql).first();
  return Object.values(row)[0];
}

async function clearContactTables() {
  await env.COVERAGE_DB.batch(
    CONTACT_TABLES.map((t) => env.COVERAGE_DB.prepare(`DELETE FROM ${t}`)),
  );
}

async function insertRow({ folio, submission_id, email = null, ip_hash = null, created_at }) {
  await env.COVERAGE_DB
    .prepare(
      `INSERT INTO contact_requests (folio, submission_id, created_at, email, ip_hash)
       VALUES (?1, ?2, ?3, ?4, ?5)`,
    )
    .bind(folio, submission_id, created_at, email, ip_hash)
    .run();
}

async function hmacIp(secret, ip) {
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(ip));
  return Array.from(new Uint8Array(sig), (b) => b.toString(16).padStart(2, '0')).join('');
}

let turnstileMode = 'ok';

function stubTurnstile() {
  vi.stubGlobal('fetch', async (input) => {
    if (String(input).includes('siteverify')) {
      if (turnstileMode === 'unreachable') throw new Error('network down');
      if (turnstileMode === 'http-error') return new Response('oops', { status: 500 });
      if (turnstileMode === 'bad-json') return new Response('not json', { status: 200 });
      if (turnstileMode === 'rejected') return new Response(JSON.stringify({ success: false }), { status: 200 });
      return new Response(JSON.stringify({ success: true }), { status: 200 });
    }
    throw new Error(`unexpected fetch: ${input}`);
  });
}

beforeAll(async () => {
  await clearTables();
  await applySeed();
});

beforeEach(async () => {
  turnstileMode = 'ok';
  stubTurnstile();
  await clearContactTables();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('method and origin', () => {
  it('rejects a non-POST method with 405 and Allow: POST', async () => {
    const res = await callWorker('GET');
    expect(res.status).toBe(405);
    expect(res.headers.get('Allow')).toBe('POST');
    const body = await res.json();
    expect(body.code).toBe('sm_method_not_allowed');
    expect(body.data.status).toBe(405);
  });

  it('rejects a cross-origin Origin with 403', async () => {
    const res = await post(validPayload(), { headers: { Origin: 'https://evil.example.com' } });
    expect(res.status).toBe(403);
    expect((await res.json()).code).toBe('sm_forbidden');
  });

  it('accepts a same-origin Origin', async () => {
    const res = await post(validPayload(), { headers: { Origin: 'https://example.com' } });
    expect(res.status).toBe(201);
  });
});

describe('request parsing', () => {
  it('rejects a non-JSON Content-Type with 415', async () => {
    const res = await callWorker('POST', {
      headers: { 'Content-Type': 'text/plain' },
      body: 'x',
    });
    expect(res.status).toBe(415);
    expect((await res.json()).code).toBe('sm_unsupported_media_type');
  });

  it('rejects a body over 10 KB with 413', async () => {
    const res = await post(validPayload({ issue: 'x'.repeat(11 * 1024) }));
    expect(res.status).toBe(413);
    expect((await res.json()).code).toBe('sm_payload_too_large');
  });

  it('rejects invalid JSON with 400', async () => {
    const res = await callWorker('POST', {
      headers: { 'Content-Type': 'application/json' },
      body: '{not json',
    });
    expect(res.status).toBe(400);
    expect((await res.json()).code).toBe('sm_invalid_json');
  });
});

describe('honeypot', () => {
  it('returns 201 and stores nothing when the honeypot is filled', async () => {
    const res = await post(validPayload({ website: 'spam' }));
    expect(res.status).toBe(201);
    expect(await res.json()).toEqual({ status: 'received', folio: 'SM-AAAA-000000' });
    expect(await countContact('SELECT COUNT(*) FROM contact_requests')).toBe(0);
  });
});

describe('Turnstile', () => {
  it('fails closed with 503 when TURNSTILE_SECRET_KEY is missing', async () => {
    const res = await post(validPayload(), { env: { TURNSTILE_SECRET_KEY: undefined } });
    expect(res.status).toBe(503);
    expect((await res.json()).code).toBe('sm_contact_unavailable');
  });

  it('rejects a missing token with 403', async () => {
    const res = await post(validPayload({ turnstile_token: '' }));
    expect(res.status).toBe(403);
    expect((await res.json()).code).toBe('sm_turnstile_failed');
  });

  it('rejects a token over 2048 chars with 403', async () => {
    const res = await post(validPayload({ turnstile_token: 'a'.repeat(2049) }));
    expect(res.status).toBe(403);
    expect((await res.json()).code).toBe('sm_turnstile_failed');
  });

  it('rejects when siteverify returns success:false (403)', async () => {
    turnstileMode = 'rejected';
    const res = await post(validPayload());
    expect(res.status).toBe(403);
    expect((await res.json()).code).toBe('sm_turnstile_failed');
  });

  it.each(['unreachable', 'http-error', 'bad-json'])(
    'returns 503 when siteverify is %s',
    async (mode) => {
      turnstileMode = mode;
      const res = await post(validPayload());
      expect(res.status).toBe(503);
      expect((await res.json()).code).toBe('sm_turnstile_unavailable');
    },
  );
});

describe('validation', () => {
  it('rejects invalid fields with 400 and a field list (no values)', async () => {
    const res = await post(
      validPayload({ name: '1Ana', email: 'not-an-email', privacy_accepted: false }),
    );
    expect(res.status).toBe(400);
    const body = await res.json();
    expect(body.code).toBe('sm_invalid_request');
    expect(body.data.status).toBe(400);
    expect(body.data.fields).toEqual(
      expect.arrayContaining(['name', 'email', 'privacy_accepted']),
    );
    expect(JSON.stringify(body)).not.toContain('1Ana');
  });
});

describe('successful storage', () => {
  it('stores the request with recomputed coverage, lowercase email, no raw IP', async () => {
    const res = await post(validPayload());
    expect(res.status).toBe(201);
    expect(res.headers.get('Cache-Control')).toBe('no-store');
    expect(res.headers.get('X-Robots-Tag')).toBe('noindex, nofollow');
    const body = await res.json();
    expect(body.status).toBe('received');
    expect(body.folio).toMatch(/^SM-\d{4}-000001$/);

    const row = await env.COVERAGE_DB
      .prepare('SELECT * FROM contact_requests WHERE folio = ?1')
      .bind(body.folio)
      .first();
    expect(row.zone_key).toBe(1);
    expect(row.visit_fee).toBe(200);
    expect(row.travel_time_minutes).toBe(60);
    expect(row.coverage_status).toBe('standard_coverage');
    expect(row.state_municipality).toBe('Ciudad de México · Álvaro Obregón');
    expect(row.settlement_type).toBe('Colonia');
    expect(row.flag_review_coverage).toBe(0);
    expect(row.flag_unlisted_brand).toBe(0);
    expect(row.email).toBe('ana@example.com');
    expect(row.phone_e164).toBe('+525512345678');
    expect(row.status).toBe('recibida');
    expect(row.created_at).toMatch(/^\d{4}-\d{2}-\d{2}T/);
    expect(row.ip_hash).toMatch(/^[0-9a-f]{64}$/);
    expect(JSON.stringify(row)).not.toContain('distance_km');
    expect(JSON.stringify(row)).not.toContain('127.0.0.1');
  });

  it('sets flag_unlisted_brand when the brand is Otra', async () => {
    const res = await post(validPayload({ brand: 'Otra', brand_other: 'Frigidaire' }));
    expect(res.status).toBe(201);
    const row = await env.COVERAGE_DB
      .prepare('SELECT flag_unlisted_brand, brand_other FROM contact_requests')
      .first();
    expect(row.flag_unlisted_brand).toBe(1);
    expect(row.brand_other).toBe('Frigidaire');
  });

  it('stores brand_other as empty unless the brand is Otra', async () => {
    const res = await post(validPayload({ brand: 'LG', brand_other: 'HackedBrand' }));
    expect(res.status).toBe(201);
    const row = await env.COVERAGE_DB
      .prepare('SELECT brand_other FROM contact_requests')
      .first();
    expect(row.brand_other).toBe('');
  });

  it('sets flag_review_coverage when the colony is not a CP settlement', async () => {
    const res = await post(
      validPayload({ colony: 'Colonia Inexistente', settlement_type: 'Colonia' }),
    );
    expect(res.status).toBe(201);
    const row = await env.COVERAGE_DB
      .prepare('SELECT flag_review_coverage, settlement_type FROM contact_requests')
      .first();
    expect(row.flag_review_coverage).toBe(1);
    expect(row.settlement_type).toBeNull();
  });

  it('stores a custom quote with client municipality, null zone, flag review', async () => {
    const res = await post(
      validPayload({
        postal_code: '99999',
        state_municipality: 'Mi Estado · Mi Municipio',
        colony: 'Mi Colonia',
        settlement_type: '',
      }),
    );
    expect(res.status).toBe(201);
    const row = await env.COVERAGE_DB.prepare('SELECT * FROM contact_requests').first();
    expect(row.coverage_status).toBe('custom_quote');
    expect(row.zone_key).toBeNull();
    expect(row.visit_fee).toBeNull();
    expect(row.travel_time_minutes).toBeNull();
    expect(row.state_municipality).toBe('Mi Estado · Mi Municipio');
    expect(row.colony).toBe('Mi Colonia');
    expect(row.flag_review_coverage).toBe(1);
  });

  it('stores coverage_status unavailable when the coverage lookup fails', async () => {
    await env.COVERAGE_DB
      .prepare(
        "INSERT INTO coverage_postal_codes (postal_code, state_code, municipality_code, zone_key, distance_km) VALUES ('00001', '09', '010', 1, 1.0)",
      )
      .run();
    try {
      const res = await post(
        validPayload({
          postal_code: '00001',
          state_municipality: 'Mi Estado',
          colony: 'Mi Colonia',
          settlement_type: '',
        }),
      );
      expect(res.status).toBe(201);
      const row = await env.COVERAGE_DB
        .prepare('SELECT coverage_status, zone_key, flag_review_coverage FROM contact_requests')
        .first();
      expect(row.coverage_status).toBe('unavailable');
      expect(row.zone_key).toBeNull();
      expect(row.flag_review_coverage).toBe(1);
    } finally {
      await env.COVERAGE_DB.prepare("DELETE FROM coverage_postal_codes WHERE postal_code = '00001'").run();
    }
  });
});

describe('idempotency', () => {
  it('returns the stored folio on an idempotent retry (same submission_id + email)', async () => {
    const subId = uuid();
    const res1 = await post(validPayload({ submission_id: subId }));
    expect(res1.status).toBe(201);
    const folio = (await res1.json()).folio;
    const countBefore = await countContact('SELECT COUNT(*) FROM contact_requests');

    const res2 = await post(validPayload({ submission_id: subId }));
    expect(res2.status).toBe(201);
    expect((await res2.json()).folio).toBe(folio);
    expect(await countContact('SELECT COUNT(*) FROM contact_requests')).toBe(countBefore);
  });

  it('rejects the same submission_id with another email (400)', async () => {
    const subId = uuid();
    await post(validPayload({ submission_id: subId }));
    const res = await post(validPayload({ submission_id: subId, email: 'otro@example.com' }));
    expect(res.status).toBe(400);
    expect((await res.json()).code).toBe('sm_submission_conflict');
  });
});

describe('rate limiting', () => {
  it('limits to 5 per 60 min per ip_hash', async () => {
    const ip = '203.0.113.5';
    const hash = await hmacIp(TEST_SECRET, ip);
    const now = new Date().toISOString();
    for (let i = 0; i < 5; i += 1) {
      await insertRow({ folio: `Y-${i}`, submission_id: uuid(), ip_hash: hash, created_at: now });
    }
    const res = await post(validPayload(), { headers: { 'CF-Connecting-IP': ip } });
    expect(res.status).toBe(429);
    expect((await res.json()).code).toBe('sm_rate_limited');
    expect(Number(res.headers.get('Retry-After'))).toBeGreaterThan(0);
  });

  it('limits to 3 per 24 h per email', async () => {
    const email = 'limit@example.com';
    const now = new Date().toISOString();
    for (let i = 0; i < 3; i += 1) {
      await insertRow({ folio: `X-${i}`, submission_id: uuid(), email, created_at: now });
    }
    const res = await post(validPayload({ email }));
    expect(res.status).toBe(429);
    expect((await res.json()).code).toBe('sm_rate_limited');
  });

  it('does not count ip requests outside the 60 min window', async () => {
    const ip = '203.0.113.9';
    const hash = await hmacIp(TEST_SECRET, ip);
    const old = new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString();
    for (let i = 0; i < 5; i += 1) {
      await insertRow({ folio: `Z-${i}`, submission_id: uuid(), ip_hash: hash, created_at: old });
    }
    const res = await post(validPayload(), { headers: { 'CF-Connecting-IP': ip } });
    expect(res.status).toBe(201);
  });

  it('does not count email requests outside the 24 h window', async () => {
    const email = 'old@example.com';
    const old = new Date(Date.now() - 25 * 60 * 60 * 1000).toISOString();
    for (let i = 0; i < 3; i += 1) {
      await insertRow({ folio: `W-${i}`, submission_id: uuid(), email, created_at: old });
    }
    const res = await post(validPayload({ email }));
    expect(res.status).toBe(201);
  });
});

describe('folios', () => {
  it('issues consecutive folios', async () => {
    const year = currentYear();
    const folios = [];
    for (let i = 0; i < 3; i += 1) {
      const res = await post(validPayload({ email: `c${i}@example.com` }));
      folios.push((await res.json()).folio);
    }
    expect(folios).toEqual([
      `SM-${year}-000001`,
      `SM-${year}-000002`,
      `SM-${year}-000003`,
    ]);
  });

  it('issues unique consecutive folios under concurrency', async () => {
    const year = currentYear();
    const results = await Promise.all(
      Array.from({ length: 10 }, (_, i) =>
        post(validPayload({ email: `u${i}@example.com` }), {
          headers: { 'CF-Connecting-IP': `203.0.113.${i + 20}` },
        }),
      ),
    );
    const folios = await Promise.all(results.map((r) => r.json().then((b) => b.folio)));
    const expected = Array.from({ length: 10 }, (_, i) =>
      `SM-${year}-${String(i + 1).padStart(6, '0')}`,
    );
    expect([...folios].sort()).toEqual(expected);
    expect(new Set(folios).size).toBe(10);
  });
});

describe('database failure', () => {
  it('returns 503 when the database throws', async () => {
    const brokenDb = {
      prepare() {
        throw new Error('simulated failure');
      },
    };
    const res = await post(validPayload(), { env: { COVERAGE_DB: brokenDb } });
    expect(res.status).toBe(503);
    expect((await res.json()).code).toBe('sm_contact_unavailable');
  });
});
