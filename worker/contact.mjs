// Contact/booking request endpoint (M05-11-CT-01, PD-80). POST /api/contact.
// Receives and stores the booking request in D1 COVERAGE_DB. Server re-validates
// every field and recomputes coverage (zone, fee, time) from the database; it
// never trusts client zone/fee/time values, never stores the raw IP, and never
// writes personal data to logs or error bodies.
import {
  COUNTRIES,
  toE164,
  validateField,
} from '../src/assets/js/booking-validation.js';
import { getCoverageByPostalCode } from './coverage.mjs';

const TURNSTILE_SITEVERIFY_URL =
  'https://challenges.cloudflare.com/turnstile/v0/siteverify';
const TURNSTILE_TIMEOUT_MS = 8000;
const MAX_BODY_BYTES = 10 * 1024;
const MAX_TOKEN_CHARS = 2048;
const IP_HEADER = 'CF-Connecting-IP';
// Fixed value used as the HMAC input when the CF-Connecting-IP header is absent,
// so all such requests share one rate-limit bucket.
const FIXED_IP = '0.0.0.0';

const IP_WINDOW_MS = 60 * 60 * 1000;
const IP_LIMIT = 5;
const EMAIL_WINDOW_MS = 24 * 60 * 60 * 1000;
const EMAIL_LIMIT = 3;

const LOG_PREFIX = '[Servicio Munguía Contacto]';

const SERVICE_VALUES = ['lavadora', 'refrigerador', 'mantenimiento'];
const BRAND_VALUES = [
  'LG', 'Samsung', 'Daewoo', 'Whirlpool', 'Maytag', 'Mabe',
  'Acros', 'Easy', 'Hisense', 'Midea', 'Otra',
];
const PREFERRED_TIME_VALUES = ['none', 'morning', 'afternoon'];
const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function json(body, status, extraHeaders = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': 'no-store',
      'X-Robots-Tag': 'noindex, nofollow',
      ...extraHeaders,
    },
  });
}

// WordPress WP_Error JSON shape: { code, message, data: { status, ... } }.
function error(code, message, status, data = {}, extraHeaders = {}) {
  return json({ code, message, data: { status, ...data } }, status, extraHeaders);
}

function received(folio) {
  return json({ status: 'received', folio }, 201);
}

function currentYearMexicoCity() {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Mexico_City',
    year: 'numeric',
  }).formatToParts(new Date());
  const yearPart = parts.find((part) => part.type === 'year');
  // Return the string so SQL concatenation keeps "2026" (a JS number binds as
  // REAL and would render "2026.0").
  return yearPart.value;
}

async function computeIpHash(request, secret) {
  const ip = request.headers.get(IP_HEADER) || FIXED_IP;
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const signature = await crypto.subtle.sign(
    'HMAC',
    key,
    new TextEncoder().encode(ip),
  );
  return Array.from(new Uint8Array(signature), (byte) =>
    byte.toString(16).padStart(2, '0'),
  ).join('');
}

// Returns 'ok' | 'rejected' | 'unavailable'.
async function verifyTurnstile(secret, token, remoteip) {
  const params = new URLSearchParams({ secret, response: token });
  if (remoteip) params.set('remoteip', remoteip);

  let response;
  try {
    response = await fetch(TURNSTILE_SITEVERIFY_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: params.toString(),
      signal: AbortSignal.timeout(TURNSTILE_TIMEOUT_MS),
    });
  } catch {
    return 'unavailable'; // unreachable or no answer in 8 s
  }

  if (!response.ok) return 'unavailable';

  let data;
  try {
    data = await response.json();
  } catch {
    return 'unavailable';
  }

  if (!data || data.success !== true) return 'rejected';
  return 'ok';
}

const REQUIRED_STRINGS = [
  'service',
  'postal_code',
  'state_municipality',
  'colony',
  'street',
  'exterior_number',
  'brand',
  'name',
  'phone_national_digits',
  'email',
  'phone_country',
  'preferred_time',
  'submission_id',
];
const OPTIONAL_STRINGS = [
  'interior_number',
  'references',
  'brand_other',
  'issue',
  'settlement_type',
];

// Shared client/server rules, mapped onto the booking-validation field names.
const VALIDATE_FIELD_MAP = {
  postal_code: 'postal_code',
  state_municipality: 'state_municipality',
  colony: 'colony',
  street: 'street',
  exterior_number: 'exterior_number',
  interior_number: 'interior_number',
  references: 'references',
  brand_other: 'brand_other',
  issue: 'issue',
  name: 'name',
  email: 'email',
};

function validateBody(body) {
  const fields = [];
  const values = {};

  if (body.privacy_accepted !== true) fields.push('privacy_accepted');

  for (const name of [...REQUIRED_STRINGS, ...OPTIONAL_STRINGS]) {
    const raw = body[name];
    if (raw === undefined || raw === null) {
      values[name] = '';
      if (REQUIRED_STRINGS.includes(name)) fields.push(name);
    } else if (typeof raw !== 'string') {
      values[name] = '';
      fields.push(name);
    } else {
      values[name] = raw.trim();
    }
  }

  const ctx = { brand: values.brand, phone_country: values.phone_country };

  for (const [name, field] of Object.entries(VALIDATE_FIELD_MAP)) {
    if (validateField(field, values[name], ctx)) fields.push(name);
  }

  if (validateField('service', values.service, ctx)) fields.push('service');
  if (validateField('brand', values.brand, ctx)) fields.push('brand');

  if (!SERVICE_VALUES.includes(values.service)) fields.push('service');
  if (!BRAND_VALUES.includes(values.brand)) fields.push('brand');
  if (!PREFERRED_TIME_VALUES.includes(values.preferred_time)) {
    fields.push('preferred_time');
  }

  const country = COUNTRIES.find((c) => c.iso === values.phone_country);
  if (!country) {
    fields.push('phone_country');
  } else {
    const digits = values.phone_national_digits;
    if (!/^\d+$/.test(digits) || digits.length !== country.digits) {
      fields.push('phone_national_digits');
    }
  }

  if (!UUID_RE.test(values.submission_id)) fields.push('submission_id');

  return { fields: [...new Set(fields)], values, country };
}

async function countInWindow(db, where, params) {
  const row = await db
    .prepare(`SELECT COUNT(*) AS n FROM contact_requests WHERE ${where}`)
    .bind(...params)
    .first();
  return Number(row.n);
}

async function retryAfterSeconds(db, where, params, nowMs, windowMs) {
  const row = await db
    .prepare(
      `SELECT created_at FROM contact_requests WHERE ${where} ORDER BY created_at ASC LIMIT 1`,
    )
    .bind(...params)
    .first();
  if (!row) return 1;
  const oldest = Date.parse(row.created_at);
  if (Number.isNaN(oldest)) return 1;
  return Math.max(1, Math.ceil((oldest + windowMs - nowMs) / 1000));
}

async function checkRateLimit(db, ipHash, email, nowMs) {
  const ipCutoff = new Date(nowMs - IP_WINDOW_MS).toISOString();
  const ipWhere = 'ip_hash = ?1 AND created_at >= ?2';
  if ((await countInWindow(db, ipWhere, [ipHash, ipCutoff])) >= IP_LIMIT) {
    const retryAfter = await retryAfterSeconds(
      db, ipWhere, [ipHash, ipCutoff], nowMs, IP_WINDOW_MS,
    );
    return { limited: true, retryAfter };
  }

  const emailCutoff = new Date(nowMs - EMAIL_WINDOW_MS).toISOString();
  const emailWhere = 'email = ?1 AND created_at >= ?2';
  if ((await countInWindow(db, emailWhere, [email, emailCutoff])) >= EMAIL_LIMIT) {
    const retryAfter = await retryAfterSeconds(
      db, emailWhere, [email, emailCutoff], nowMs, EMAIL_WINDOW_MS,
    );
    return { limited: true, retryAfter };
  }

  return { limited: false, retryAfter: 0 };
}

async function resolveCoverage(
  db,
  postalCode,
  clientMunicipality,
  clientColony,
  clientSettlementType,
) {
  let coverage;
  try {
    coverage = await getCoverageByPostalCode(db, postalCode);
  } catch {
    return {
      coverage_status: 'unavailable',
      state_municipality: clientMunicipality,
      colony: clientColony,
      settlement_type: null,
      zone_key: null,
      visit_fee: null,
      travel_time_minutes: null,
      flag_review_coverage: 1,
    };
  }

  if (coverage.status !== 'standard_coverage') {
    return {
      coverage_status: 'custom_quote',
      state_municipality: clientMunicipality,
      colony: clientColony,
      settlement_type: null,
      zone_key: null,
      visit_fee: null,
      travel_time_minutes: null,
      flag_review_coverage: 1,
    };
  }

  const settlements = [];
  for (const type of coverage.settlement_types || []) {
    for (const settlement of type.settlements || []) {
      settlements.push({ name: settlement.name, type: type.name });
    }
  }
  const names = new Set(settlements.map((s) => s.name));
  const flagReviewCoverage = names.has(clientColony) ? 0 : 1;
  const exact = settlements.find(
    (s) => s.name === clientColony && s.type === clientSettlementType,
  );

  return {
    coverage_status: 'standard_coverage',
    state_municipality: `${coverage.state.name} · ${coverage.municipality.name}`,
    colony: clientColony,
    settlement_type: exact ? clientSettlementType : null,
    zone_key: coverage.zone.key,
    visit_fee: coverage.zone.visit_fee,
    travel_time_minutes: coverage.zone.travel_time_approx_minutes,
    flag_review_coverage: flagReviewCoverage,
  };
}

async function insertRequest(db, r) {
  const year = currentYearMexicoCity();

  const upsert = db
    .prepare(
      `INSERT INTO contact_folio_counters (year, last) VALUES (?1, 1)
       ON CONFLICT(year) DO UPDATE SET last = last + 1`,
    )
    .bind(year);

  const insert = db
    .prepare(
      `INSERT INTO contact_requests (
         folio, submission_id, status, created_at, service, postal_code,
         state_municipality, colony, settlement_type, street, exterior_number,
         interior_number, reference_notes, brand, brand_other, issue,
         preferred_time, name, phone_country, phone_e164, email,
         privacy_accepted_at, coverage_status, zone_key, visit_fee,
         travel_time_minutes, flag_review_coverage, flag_unlisted_brand, ip_hash
       ) VALUES (
         'SM-' || ?1 || '-' || printf('%06d',
           (SELECT last FROM contact_folio_counters WHERE year = ?1)),
         ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14, ?15, ?16,
         ?17, ?18, ?19, ?20, ?21, ?22, ?23, ?24, ?25, ?26, ?27, ?28, ?29
       )`,
    )
    .bind(
      year,
      r.submission_id,
      r.status,
      r.created_at,
      r.service,
      r.postal_code,
      r.state_municipality,
      r.colony,
      r.settlement_type,
      r.street,
      r.exterior_number,
      r.interior_number,
      r.reference_notes,
      r.brand,
      r.brand_other,
      r.issue,
      r.preferred_time,
      r.name,
      r.phone_country,
      r.phone_e164,
      r.email,
      r.privacy_accepted_at,
      r.coverage_status,
      r.zone_key,
      r.visit_fee,
      r.travel_time_minutes,
      r.flag_review_coverage,
      r.flag_unlisted_brand,
      r.ip_hash,
    );

  // One transaction: increments the year counter and inserts the row reading
  // that counter, so folios are consecutive with no gaps or duplicates under
  // concurrent calls. The folio is then read back by its unique submission_id.
  await db.batch([upsert, insert]);

  const row = await db
    .prepare('SELECT folio FROM contact_requests WHERE submission_id = ?1')
    .bind(r.submission_id)
    .first();
  return row ? row.folio : null;
}

export async function handleContact(request, env) {
  // 1. Method.
  if (request.method !== 'POST') {
    return error('sm_method_not_allowed', 'Method Not Allowed', 405, {}, { Allow: 'POST' });
  }

  // 2. Same-origin: a present Origin whose host differs from the request host.
  const origin = request.headers.get('Origin');
  if (origin) {
    try {
      const originHost = new URL(origin).host;
      const requestHost = new URL(request.url).host;
      if (originHost !== requestHost) {
        return error('sm_forbidden', 'Forbidden', 403);
      }
    } catch {
      return error('sm_forbidden', 'Forbidden', 403);
    }
  }

  // 3. Content-Type, real body size, JSON parse.
  const contentType = request.headers.get('Content-Type') || '';
  if (!contentType.toLowerCase().startsWith('application/json')) {
    return error('sm_unsupported_media_type', 'Unsupported Media Type', 415);
  }

  let raw;
  try {
    raw = await request.text();
  } catch {
    return error('sm_payload_too_large', 'Payload Too Large', 413);
  }
  if (new TextEncoder().encode(raw).byteLength > MAX_BODY_BYTES) {
    return error('sm_payload_too_large', 'Payload Too Large', 413);
  }

  let body;
  try {
    body = JSON.parse(raw);
  } catch {
    return error('sm_invalid_json', 'Invalid JSON body', 400);
  }
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return error('sm_invalid_json', 'Invalid JSON body', 400);
  }

  // 4. Honeypot: respond successfully, store nothing, no Turnstile call.
  if (body.website != null && String(body.website).trim() !== '') {
    return received('SM-AAAA-000000');
  }

  // 5. Turnstile.
  const secret = env.TURNSTILE_SECRET_KEY;
  if (!secret) {
    console.error(`${LOG_PREFIX} TURNSTILE_SECRET_KEY is not configured`);
    return error('sm_contact_unavailable', 'Contact form unavailable', 503);
  }

  const token = body.turnstile_token;
  if (typeof token !== 'string' || token.length === 0 || token.length > MAX_TOKEN_CHARS) {
    return error('sm_turnstile_failed', 'Turnstile verification failed', 403);
  }

  const remoteip = request.headers.get(IP_HEADER) || undefined;
  const verdict = await verifyTurnstile(secret, token, remoteip);
  if (verdict === 'rejected') {
    return error('sm_turnstile_failed', 'Turnstile verification failed', 403);
  }
  if (verdict === 'unavailable') {
    return error('sm_turnstile_unavailable', 'Turnstile verification unavailable', 503);
  }

  // 6. Server validation.
  const validation = validateBody(body);
  if (validation.fields.length > 0) {
    return error('sm_invalid_request', 'Invalid request', 400, {
      fields: validation.fields,
    });
  }

  const db = env.COVERAGE_DB;
  const email = validation.values.email.toLowerCase();
  const submissionId = validation.values.submission_id;

  // 7. Idempotency (before the rate limit).
  let existing;
  try {
    existing = await db
      .prepare('SELECT folio, email FROM contact_requests WHERE submission_id = ?1')
      .bind(submissionId)
      .first();
  } catch (err) {
    console.error(`${LOG_PREFIX} ${err?.message ?? err}`);
    return error('sm_contact_unavailable', 'Contact form unavailable', 503);
  }
  if (existing) {
    if (existing.email === email) {
      return received(existing.folio);
    }
    return error('sm_submission_conflict', 'Submission conflict', 400);
  }

  // 8. Rate limit: rolling window, 5 in 60 min per ip_hash, 3 in 24 h per email.
  let ipHash;
  try {
    ipHash = await computeIpHash(request, secret);
  } catch (err) {
    console.error(`${LOG_PREFIX} ${err?.message ?? err}`);
    return error('sm_contact_unavailable', 'Contact form unavailable', 503);
  }
  const now = Date.now();
  let rate;
  try {
    rate = await checkRateLimit(db, ipHash, email, now);
  } catch (err) {
    console.error(`${LOG_PREFIX} ${err?.message ?? err}`);
    return error('sm_contact_unavailable', 'Contact form unavailable', 503);
  }
  if (rate.limited) {
    return error(
      'sm_rate_limited',
      'Too Many Requests',
      429,
      {},
      { 'Retry-After': String(rate.retryAfter) },
    );
  }

  // 9. Coverage, recomputed from the database; client zone/fee/time ignored.
  let coverage;
  try {
    coverage = await resolveCoverage(
      db,
      validation.values.postal_code,
      validation.values.state_municipality,
      validation.values.colony,
      validation.values.settlement_type,
    );
  } catch (err) {
    console.error(`${LOG_PREFIX} ${err?.message ?? err}`);
    return error('sm_contact_unavailable', 'Contact form unavailable', 503);
  }

  // 10. flag_unlisted_brand.
  const flagUnlistedBrand = validation.values.brand === 'Otra' ? 1 : 0;

  // 11. Folio + insert.
  const created_at = new Date().toISOString();
  const privacy_accepted_at = created_at;
  try {
    const folio = await insertRequest(db, {
      submission_id: submissionId,
      status: 'recibida',
      created_at,
      service: validation.values.service,
      postal_code: validation.values.postal_code,
      state_municipality: coverage.state_municipality,
      colony: coverage.colony,
      settlement_type: coverage.settlement_type,
      street: validation.values.street,
      exterior_number: validation.values.exterior_number,
      interior_number: validation.values.interior_number,
      reference_notes: validation.values.references,
      brand: validation.values.brand,
      brand_other: validation.values.brand === 'Otra' ? validation.values.brand_other : '',
      issue: validation.values.issue,
      preferred_time: validation.values.preferred_time,
      name: validation.values.name,
      phone_country: validation.values.phone_country,
      phone_e164: toE164(validation.values.phone_country, validation.values.phone_national_digits),
      email,
      privacy_accepted_at,
      coverage_status: coverage.coverage_status,
      zone_key: coverage.zone_key,
      visit_fee: coverage.visit_fee,
      travel_time_minutes: coverage.travel_time_minutes,
      flag_review_coverage: coverage.flag_review_coverage,
      flag_unlisted_brand: flagUnlistedBrand,
      ip_hash: ipHash,
    });
    if (!folio) {
      console.error(`${LOG_PREFIX} Folio was not returned after insert`);
      return error('sm_contact_unavailable', 'Contact form unavailable', 503);
    }
    return received(folio);
  } catch (err) {
    console.error(`${LOG_PREFIX} ${err?.message ?? err}`);
    return error('sm_contact_unavailable', 'Contact form unavailable', 503);
  }
}
