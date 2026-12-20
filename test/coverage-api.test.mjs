// Contract M05-01-CV-01, section 5: seed counts, fixtures, headers, idempotence.
import { env, exports } from 'cloudflare:workers';
import { beforeAll, describe, expect, it } from 'vitest';
import worker from '../worker/index.mjs';
import { buildDataset, buildThresholds, buildZones } from '../scripts/coverage/dataset.mjs';
import { buildSeedStatements } from '../scripts/coverage/sql.mjs';
import { applySeed, clearTables, count, dumpTables, THRESHOLDS_JSON_TEXT, ZONES_JSON_TEXT } from './helpers.mjs';

const ZONES = {
  1: { key: 1, name: 'Zona 1', slug: 'zona-1', visit_fee: 200, travel_time_approx_minutes: 60, short_description: 'Cobertura cercana dentro de las principales áreas de atención de Servicio Munguía.' },
  2: { key: 2, name: 'Zona 2', slug: 'zona-2', visit_fee: 300, travel_time_approx_minutes: 75, short_description: 'Cobertura intermedia con tarifa y desplazamiento definidos según el código postal.' },
  3: { key: 3, name: 'Zona 3', slug: 'zona-3', visit_fee: 350, travel_time_approx_minutes: 130, short_description: 'Cobertura ampliada sujeta a disponibilidad y validación del código postal.' },
  4: { key: 4, name: 'Zona 4', slug: 'zona-4', visit_fee: 400, travel_time_approx_minutes: 200, short_description: 'Cobertura extendida con mayor tiempo aproximado de desplazamiento.' },
};

const EDOMEX = { code: '15', name: 'Estado de México', slug: 'estado-de-mexico' };

const type = (code, name, slug, settlements) => ({
  code,
  name,
  slug,
  settlements: settlements.map(([n, s]) => ({ name: n, slug: s })),
  settlement_count: settlements.length,
  selection_required: settlements.length > 1,
});

const covered = (postal_code, state, municipality, zone, types) => ({
  status: 'standard_coverage',
  covered: true,
  quote_required: false,
  postal_code,
  state,
  municipality: { ...municipality, page_url: null },
  zone,
  settlement_type_count: types.length,
  type_selection_required: types.length > 1,
  settlement_types: types,
});

function customQuote(postal_code) {
  return {
    status: 'custom_quote',
    covered: false,
    quote_required: true,
    postal_code,
    message: 'La ubicación requiere validación y cotización personalizada.',
  };
}

const EXPECTED = {
  '01000': covered(
    '01000',
    { code: '09', name: 'Ciudad de México', slug: 'ciudad-de-mexico' },
    { code: '010', name: 'Álvaro Obregón', slug: 'alvaro-obregon', has_internal_page: true },
    ZONES[1],
    [type('09', 'Colonia', 'colonia', [['San Ángel', 'san-angel']])],
  ),
  50868: covered(
    '50868',
    EDOMEX,
    { code: '087', name: 'Temoaya', slug: 'temoaya', has_internal_page: false },
    ZONES[2],
    [
      type('09', 'Colonia', 'colonia', [['Centro Ceremonial Otomí', 'centro-ceremonial-otomi']]),
      type('29', 'Ranchería', 'rancheria', [['San Pedro Arriba 6ta. Sección', 'san-pedro-arriba-6ta-seccion']]),
    ],
  ),
  50000: covered(
    '50000',
    EDOMEX,
    { code: '106', name: 'Toluca', slug: 'toluca', has_internal_page: true },
    ZONES[3],
    [type('09', 'Colonia', 'colonia', [['Toluca de Lerdo Centro', 'toluca-de-lerdo-centro']])],
  ),
  50300: covered(
    '50300',
    EDOMEX,
    { code: '001', name: 'Acambay de Ruíz Castañeda', slug: 'acambay-de-ruiz-castaneda', has_internal_page: false },
    ZONES[4],
    [
      type('09', 'Colonia', 'colonia', [
        ['El Triángulo', 'el-triangulo'],
        ['Peñasco de Dios', 'penasco-de-dios'],
        ['Valle de los Espejos', 'valle-de-los-espejos'],
        ['Villa de Acambay de Ruíz Castañeda Centro', 'villa-de-acambay-de-ruiz-castaneda-centro'],
      ]),
    ],
  ),
  // PD-63 standard-coverage samples, one per zone.
  '01049': covered(
    '01049',
    { code: '09', name: 'Ciudad de México', slug: 'ciudad-de-mexico' },
    { code: '010', name: 'Álvaro Obregón', slug: 'alvaro-obregon', has_internal_page: true },
    ZONES[1],
    [type('28', 'Pueblo', 'pueblo', [['Tlacopac', 'tlacopac']])],
  ),
  55614: covered(
    '55614',
    EDOMEX,
    { code: '120', name: 'Zumpango', slug: 'zumpango', has_internal_page: false },
    ZONES[2],
    [
      type('09', 'Colonia', 'colonia', [['Los Romeros', 'los-romeros']]),
      type('21', 'Fraccionamiento', 'fraccionamiento', [
        ['Brisas del Valle', 'brisas-del-valle'],
        ['El Nido', 'el-nido'],
        ['Jardines de Girasoles', 'jardines-de-girasoles'],
        ['Jardines de la Laguna', 'jardines-de-la-laguna'],
        ['La Trinidad', 'la-trinidad'],
        ['Nuevo Zumpango', 'nuevo-zumpango'],
        ['Nuevo Zumpango II', 'nuevo-zumpango-ii'],
        ['Santa María', 'santa-maria'],
        ['Solares', 'solares'],
        ['Valle de los Lirios', 'valle-de-los-lirios'],
        ['Villas de la Laguna', 'villas-de-la-laguna'],
        ['Villas de Zumpango', 'villas-de-zumpango'],
      ]),
      type('31', 'Unidad habitacional', 'unidad-habitacional', [['Rinconada de La Laguna', 'rinconada-de-la-laguna']]),
    ],
  ),
  54256: covered(
    '54256',
    EDOMEX,
    { code: '045', name: 'Jilotepec', slug: 'jilotepec', has_internal_page: false },
    ZONES[3],
    [
      type('28', 'Pueblo', 'pueblo', [
        ['Agua Escondida', 'agua-escondida'],
        ['Las Huertas', 'las-huertas'],
        ['Xhixhata', 'xhixhata'],
      ]),
      type('29', 'Ranchería', 'rancheria', [['Santa Martha de la Cruz', 'santa-martha-de-la-cruz']]),
    ],
  ),
  51208: covered(
    '51208',
    EDOMEX,
    { code: '110', name: 'Valle de Bravo', slug: 'valle-de-bravo', has_internal_page: false },
    ZONES[4],
    [type('28', 'Pueblo', 'pueblo', [['La Candelaria', 'la-candelaria']])],
  ),
  99999: customQuote('99999'),
  // PD-63 extreme cases: same body as an unknown postal code.
  12930: customQuote('12930'),
  12400: customQuote('12400'),
  14900: customQuote('14900'),
  51590: customQuote('51590'),
};

const INVALID_BODY = {
  code: 'sm_invalid_postal_code',
  message: 'El código postal debe contener exactamente cinco números.',
  data: { status: 400 },
};

const get = (path, init) => exports.default.fetch(`https://example.com${path}`, init);

function expectSuccessHeaders(res) {
  expect(res.headers.get('Content-Type')).toBe('application/json');
  expect(res.headers.get('Cache-Control')).toBe('public, max-age=300');
  expect(res.headers.get('X-Robots-Tag')).toBe('noindex, nofollow');
  expect(res.headers.get('Access-Control-Allow-Origin')).toBeNull();
}

beforeAll(async () => {
  await clearTables();
  await applySeed();
});

describe('seed (AC1, AC2)', () => {
  it('produces 4 / 141 / 3,394 / 9,890 rows', async () => {
    expect(await count('SELECT COUNT(*) FROM coverage_zones')).toBe(4);
    expect(await count('SELECT COUNT(*) FROM coverage_municipalities')).toBe(141);
    expect(await count('SELECT COUNT(*) FROM coverage_postal_codes')).toBe(3394);
    expect(await count('SELECT COUNT(*) FROM coverage_settlements')).toBe(9890);
  });

  it('has the expected distinct counts', async () => {
    expect(await count("SELECT COUNT(DISTINCT state_code || '|' || municipality_code) FROM coverage_municipalities")).toBe(141);
    expect(await count('SELECT COUNT(DISTINCT postal_code) FROM coverage_postal_codes')).toBe(3394);
    expect(await count('SELECT COUNT(DISTINCT postal_code) FROM coverage_settlements')).toBe(3394);
    expect(
      await count("SELECT COUNT(DISTINCT postal_code || '|' || settlement_type_code || '|' || settlement_name) FROM coverage_settlements"),
    ).toBe(9890);
    expect(await count("SELECT COUNT(*) FROM coverage_municipalities WHERE state_code = '09'")).toBe(16);
    expect(await count("SELECT COUNT(*) FROM coverage_municipalities WHERE state_code = '15'")).toBe(125);
    expect(await count('SELECT COUNT(*) FROM coverage_municipalities WHERE has_internal_page = 1')).toBe(29);
  });

  it('has the expected zone distribution and state/zone mapping', async () => {
    const { results } = await env.COVERAGE_DB
      .prepare('SELECT zone_key, COUNT(*) AS n FROM coverage_postal_codes GROUP BY zone_key ORDER BY zone_key')
      .all();
    expect(results).toEqual([
      { zone_key: 1, n: 1110 },
      { zone_key: 2, n: 1165 },
      { zone_key: 3, n: 515 },
      { zone_key: 4, n: 604 },
    ]);
    expect(await count("SELECT COUNT(*) FROM coverage_postal_codes WHERE (zone_key = 1) <> (state_code = '09')")).toBe(0);
    expect(await count("SELECT COUNT(*) FROM coverage_municipalities WHERE state_code = '15' AND (state_name <> 'Estado de México' OR state_slug <> 'estado-de-mexico')")).toBe(0);
  });

  it('has full referential integrity', async () => {
    expect(
      await count(`SELECT COUNT(*) FROM coverage_postal_codes p LEFT JOIN coverage_municipalities m
        ON m.state_code = p.state_code AND m.municipality_code = p.municipality_code WHERE m.state_code IS NULL`),
    ).toBe(0);
    expect(
      await count(`SELECT COUNT(*) FROM coverage_postal_codes p LEFT JOIN coverage_zones z
        ON z.zone_key = p.zone_key AND z.active = 1 WHERE z.zone_key IS NULL`),
    ).toBe(0);
    expect(
      await count(`SELECT COUNT(*) FROM coverage_postal_codes p
        WHERE NOT EXISTS (SELECT 1 FROM coverage_settlements s WHERE s.postal_code = p.postal_code)`),
    ).toBe(0);
    expect(
      await count(`SELECT COUNT(*) FROM coverage_settlements s
        WHERE NOT EXISTS (SELECT 1 FROM coverage_postal_codes p WHERE p.postal_code = s.postal_code)`),
    ).toBe(0);
  });

  it('keeps leading zeros and stores distance with 2 decimals', async () => {
    const row = await env.COVERAGE_DB
      .prepare("SELECT postal_code, state_code, municipality_code, distance_km FROM coverage_postal_codes WHERE postal_code = '01000'")
      .first();
    expect(row).toEqual({ postal_code: '01000', state_code: '09', municipality_code: '010', distance_km: 11.01 });
  });
});

describe('GET /api/coverage/:postalCode fixtures (AC3, AC4)', () => {
  for (const [postalCode, expected] of Object.entries(EXPECTED)) {
    it(`${postalCode} matches byte-for-byte with A5 headers`, async () => {
      const res = await get(`/api/coverage/${postalCode}`);
      expect(res.status).toBe(200);
      expectSuccessHeaders(res);
      const text = await res.text();
      expect(text).toBe(JSON.stringify(expected));
      expect(text).not.toContain('distance_km');
    });
  }

  it('trims surrounding whitespace before validating', async () => {
    const res = await get('/api/coverage/%2001000%20');
    expect(res.status).toBe(200);
    expect(await res.text()).toBe(JSON.stringify(EXPECTED['01000']));
  });

  for (const bad of ['1000', 'ABCDE', '123456', '%2F']) {
    it(`rejects "${bad}" with 400`, async () => {
      const res = await get(`/api/coverage/${bad}`);
      expect(res.status).toBe(400);
      expect(res.headers.get('Content-Type')).toBe('application/json');
      const text = await res.text();
      expect(text).toBe(JSON.stringify(INVALID_BODY));
      expect(text).not.toContain('distance_km');
    });
  }

  it('returns 404 JSON for the empty postal code path', async () => {
    const res = await get('/api/coverage/');
    expect(res.status).toBe(404);
    expect(res.headers.get('Content-Type')).toBe('application/json');
  });

  it('returns 404 JSON for unknown /api paths', async () => {
    for (const path of ['/api/unknown', '/api/coverage', '/api/coverage/01000/extra']) {
      const res = await get(path);
      expect(res.status, path).toBe(404);
      expect(res.headers.get('Content-Type')).toBe('application/json');
    }
  });

  it('returns 405 with Allow: GET for non-GET methods', async () => {
    for (const method of ['POST', 'PUT', 'DELETE', 'PATCH']) {
      const res = await get('/api/coverage/01000', { method });
      expect(res.status, method).toBe(405);
      expect(res.headers.get('Allow')).toBe('GET');
    }
  });
});

describe('ordering (C4)', () => {
  it('orders accent-insensitively where binary order differs (01790, 50210)', async () => {
    for (const postalCode of ['01790', '50210']) {
      const body = await (await get(`/api/coverage/${postalCode}`)).json();
      for (const t of body.settlement_types) {
        const names = t.settlements.map((s) => s.name);
        const folded = names.map((n) => n.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase());
        expect(folded, postalCode).toEqual([...folded].sort());
      }
    }
  });
});

describe('error handling (A4)', () => {
  it('returns 503 when the zone is inactive, without exposing the reason', async () => {
    await env.COVERAGE_DB.prepare('UPDATE coverage_zones SET active = 0 WHERE zone_key = 4').run();
    try {
      const res = await get('/api/coverage/50300');
      expect(res.status).toBe(503);
      expect(await res.text()).toBe(
        JSON.stringify({
          code: 'sm_coverage_configuration_error',
          message: 'No fue posible consultar la cobertura en este momento.',
          data: { status: 503 },
        }),
      );
    } finally {
      await env.COVERAGE_DB.prepare('UPDATE coverage_zones SET active = 1 WHERE zone_key = 4').run();
    }
  });

  it('returns 503 when a covered postal code has no settlements', async () => {
    await env.COVERAGE_DB
      .prepare("INSERT INTO coverage_postal_codes (postal_code, state_code, municipality_code, zone_key, distance_km) VALUES ('00001', '09', '010', 1, 1.0)")
      .run();
    try {
      const res = await get('/api/coverage/00001');
      expect(res.status).toBe(503);
    } finally {
      await env.COVERAGE_DB.prepare("DELETE FROM coverage_postal_codes WHERE postal_code = '00001'").run();
    }
  });
});

describe('unexpected errors (A4)', () => {
  it('returns 500 when the database throws', async () => {
    const brokenDb = {
      prepare() {
        throw new Error('simulated failure');
      },
    };
    const res = await worker.fetch(new Request('https://example.com/api/coverage/01000'), { COVERAGE_DB: brokenDb });
    expect(res.status).toBe(500);
    expect(await res.text()).toBe(
      JSON.stringify({
        code: 'sm_coverage_internal_error',
        message: 'Ocurrió un error inesperado al consultar la cobertura.',
        data: { status: 500 },
      }),
    );
  });
});

describe('PD-63 zone values and extreme cases', () => {
  const THRESHOLDS = { 1: 30, 4: 130 };

  it('flags exactly 91 postal codes (8 in Zona 1, 83 in Zona 4)', async () => {
    expect(await count('SELECT COUNT(*) FROM coverage_postal_codes WHERE quote_required = 1')).toBe(91);
    const { results } = await env.COVERAGE_DB
      .prepare('SELECT zone_key, SUM(quote_required) AS n FROM coverage_postal_codes GROUP BY zone_key ORDER BY zone_key')
      .all();
    expect(results).toEqual([
      { zone_key: 1, n: 8 },
      { zone_key: 2, n: 0 },
      { zone_key: 3, n: 0 },
      { zone_key: 4, n: 83 },
    ]);
    const { results: z1 } = await env.COVERAGE_DB
      .prepare(`SELECT m.municipality_name AS name, COUNT(*) AS n FROM coverage_postal_codes p
        JOIN coverage_municipalities m ON m.state_code = p.state_code AND m.municipality_code = p.municipality_code
        WHERE p.quote_required = 1 AND p.zone_key = 1 GROUP BY m.municipality_name ORDER BY m.municipality_name`)
      .all();
    expect(z1).toEqual([
      { name: 'Milpa Alta', n: 7 },
      { name: 'Tlalpan', n: 1 },
    ]);
  });

  it('flags a postal code if and only if distance >= its zone threshold', async () => {
    expect(JSON.parse(THRESHOLDS_JSON_TEXT)).toEqual({ 1: 30, 4: 130 });
    for (const [zone, km] of Object.entries(THRESHOLDS)) {
      expect(
        await count(`SELECT COUNT(*) FROM coverage_postal_codes WHERE zone_key = ${zone} AND quote_required = 1 AND distance_km < ${km}`),
      ).toBe(0);
      expect(
        await count(`SELECT COUNT(*) FROM coverage_postal_codes WHERE zone_key = ${zone} AND quote_required = 0 AND distance_km >= ${km}`),
      ).toBe(0);
    }
    expect(await count('SELECT COUNT(*) FROM coverage_postal_codes WHERE zone_key IN (2, 3) AND quote_required = 1')).toBe(0);
  });

  it('zone table equals zones.json (fees unchanged, minutes 60 / 75 / 130 / 200)', async () => {
    const { results } = await env.COVERAGE_DB.prepare('SELECT * FROM coverage_zones ORDER BY zone_key').all();
    expect(results).toEqual(buildZones(ZONES_JSON_TEXT));
    expect(results.map((z) => z.visit_fee)).toEqual([200, 300, 350, 400]);
    expect(results.map((z) => z.travel_time_approx_minutes)).toEqual([60, 75, 130, 200]);
  });

  it('adds no response field: top-level keys unchanged, distance_km never present', async () => {
    const STANDARD_KEYS = ['status', 'covered', 'quote_required', 'postal_code', 'state', 'municipality', 'zone', 'settlement_type_count', 'type_selection_required', 'settlement_types'];
    const QUOTE_KEYS = ['status', 'covered', 'quote_required', 'postal_code', 'message'];
    for (const postalCode of Object.keys(EXPECTED)) {
      const text = await (await get(`/api/coverage/${postalCode}`)).text();
      expect(text).not.toContain('distance_km');
      const body = JSON.parse(text);
      if (body.status === 'standard_coverage') {
        expect(Object.keys(body), postalCode).toEqual(STANDARD_KEYS);
        expect(body.quote_required).toBe(false);
      } else {
        expect(Object.keys(body), postalCode).toEqual(QUOTE_KEYS);
      }
    }
  });

  it('re-seeding a database seeded with the pre-PD-63 values updates minutes and flags without deletes', async () => {
    await clearTables();
    const dataset = buildDataset(env.TEST_COVERAGE_CSV);
    // M05-01-CV-01 state: historical zone values, no extreme thresholds.
    await applySeed(buildSeedStatements(dataset, buildZones(env.TEST_COVERAGE_ZONES), new Map()));
    expect(await count('SELECT COUNT(*) FROM coverage_postal_codes WHERE quote_required = 1')).toBe(0);
    expect(await count('SELECT travel_time_approx_minutes FROM coverage_zones WHERE zone_key = 1')).toBe(120);

    await applySeed(buildSeedStatements(dataset, buildZones(ZONES_JSON_TEXT), buildThresholds(THRESHOLDS_JSON_TEXT)));
    expect(await count('SELECT COUNT(*) FROM coverage_postal_codes WHERE quote_required = 1')).toBe(91);
    expect(await count('SELECT group_concat(travel_time_approx_minutes) FROM (SELECT * FROM coverage_zones ORDER BY zone_key)')).toBe('60,75,130,200');
    expect(await count('SELECT COUNT(*) FROM coverage_postal_codes')).toBe(3394);
    expect(await count('SELECT COUNT(*) FROM coverage_settlements')).toBe(9890);
  });
});

describe('seed idempotence (AC6)', () => {
  it('running the seed twice yields identical table contents', async () => {
    const before = await dumpTables();
    await applySeed();
    const after = await dumpTables();
    expect(after).toEqual(before);
  });
});
