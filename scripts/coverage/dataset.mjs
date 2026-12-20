// CSV parsing, validation and normalization for the coverage seed.
// Ports the validation rules of SM_Coverage_Importer::parse_csv (plugin
// servicio-munguia-cobertura 0.1.0) as fixed by contract M05-01-CV-01 A1.
// Pure functions: no filesystem, no database. Usable from Node and workerd.
import { fold } from '../../worker/fold.mjs';

export const REQUIRED_HEADERS = [
  'codigoPostal',
  'codigoTipoAsentamiento',
  'tipoAsentamiento',
  'slugTipoAsentamiento',
  'asentamiento',
  'slugAsentamiento',
  'codigoMunicipio',
  'municipio',
  'slugMunicipio',
  'codigoEstado',
  'estado',
  'slugEstado',
  'distancia',
  'paginaInternaNormalizada',
  'zonaIdNormalizada',
];

export class CoverageImportError extends Error {
  constructor(message, line) {
    super(line ? `Line ${line}: ${message}` : message);
    this.name = 'CoverageImportError';
    this.line = line ?? null;
  }
}

// RFC 4180 parser: quoted fields, doubled quotes, CRLF or LF record ends.
// Returns [{ line, fields }] where line is the 1-based physical line where
// the record starts.
export function parseCsv(text) {
  const records = [];
  let fields = [];
  let field = '';
  let inQuotes = false;
  let line = 1;
  let recordLine = 1;
  let i = 0;
  const n = text.length;

  const endRecord = () => {
    fields.push(field);
    records.push({ line: recordLine, fields });
    fields = [];
    field = '';
  };

  while (i < n) {
    const c = text[i];
    if (inQuotes) {
      if (c === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i += 2;
          continue;
        }
        inQuotes = false;
        i += 1;
        continue;
      }
      if (c === '\n') line += 1;
      field += c;
      i += 1;
      continue;
    }
    if (c === '"') {
      if (field !== '') {
        throw new CoverageImportError('unexpected quote inside an unquoted field', line);
      }
      inQuotes = true;
      i += 1;
      continue;
    }
    if (c === ',') {
      fields.push(field);
      field = '';
      i += 1;
      continue;
    }
    if (c === '\r' || c === '\n') {
      endRecord();
      i += c === '\r' && text[i + 1] === '\n' ? 2 : 1;
      line += 1;
      recordLine = line;
      continue;
    }
    field += c;
    i += 1;
  }
  if (inQuotes) {
    throw new CoverageImportError('unterminated quoted field', recordLine);
  }
  if (field !== '' || fields.length > 0) {
    endRecord();
  }
  return records;
}

const DISTANCE_RE = /^\+?(\d+(\.\d*)?|\.\d+)([eE][+-]?\d+)?$/;

function assertMatch(value, re, name, line) {
  if (!re.test(value)) {
    throw new CoverageImportError(`${name} has an invalid format (${value})`, line);
  }
}

function addConsistent(map, key, data, label, line) {
  const existing = map.get(key);
  if (!existing) {
    map.set(key, data);
    return;
  }
  for (const k of Object.keys(data)) {
    if (existing[k] !== data[k]) {
      throw new CoverageImportError(`${label} ${key} has contradictory data`, line);
    }
  }
}

// Parses and validates the whole CSV. Throws CoverageImportError on the first
// violation. Nothing is written by this function.
export function buildDataset(csvText) {
  const text = csvText.startsWith('﻿') ? csvText.slice(1) : csvText;
  const records = parseCsv(text);
  if (records.length === 0) {
    throw new CoverageImportError('the CSV is empty');
  }
  const headers = records[0].fields.map((h) => h.trim());
  const index = new Map();
  headers.forEach((h, i) => {
    if (!index.has(h)) index.set(h, i);
  });
  for (const required of REQUIRED_HEADERS) {
    if (!index.has(required)) {
      throw new CoverageImportError(`missing required column: ${required}`, 1);
    }
  }

  const municipalities = new Map();
  const postalCodes = new Map();
  const settlements = new Map();
  let rowsRead = 0;

  for (let r = 1; r < records.length; r += 1) {
    const { line, fields } = records[r];
    if (fields.every((f) => f.trim() === '')) continue;
    rowsRead += 1;
    const v = (name) => (fields[index.get(name)] ?? '').trim();

    const postalCode = v('codigoPostal');
    const typeCode = v('codigoTipoAsentamiento');
    const typeName = v('tipoAsentamiento');
    const typeSlug = v('slugTipoAsentamiento');
    const settlementName = v('asentamiento');
    const settlementSlug = v('slugAsentamiento');
    const municipalityCode = v('codigoMunicipio');
    const municipalityName = v('municipio');
    const municipalitySlug = v('slugMunicipio');
    const stateCode = v('codigoEstado');
    let stateName = v('estado');
    let stateSlug = v('slugEstado');
    const zoneKey = v('zonaIdNormalizada');
    const internalPage = v('paginaInternaNormalizada');
    const distanceRaw = v('distancia').replaceAll(',', '.');

    if (stateCode === '15') {
      stateName = 'Estado de México';
      stateSlug = 'estado-de-mexico';
    }

    assertMatch(postalCode, /^\d{5}$/, 'codigoPostal', line);
    assertMatch(typeCode, /^\d{2}$/, 'codigoTipoAsentamiento', line);
    assertMatch(municipalityCode, /^\d{3}$/, 'codigoMunicipio', line);
    assertMatch(stateCode, /^\d{2}$/, 'codigoEstado', line);
    if (!['1', '2', '3', '4'].includes(zoneKey)) {
      throw new CoverageImportError(`zonaIdNormalizada must be 1, 2, 3 or 4 (${zoneKey})`, line);
    }
    if (!['0', '1'].includes(internalPage)) {
      throw new CoverageImportError(`paginaInternaNormalizada must be 0 or 1 (${internalPage})`, line);
    }
    if (!DISTANCE_RE.test(distanceRaw) || Number(distanceRaw) < 0) {
      throw new CoverageImportError(`distancia is not a valid non-negative number (${distanceRaw})`, line);
    }

    const required = {
      tipoAsentamiento: typeName,
      slugTipoAsentamiento: typeSlug,
      asentamiento: settlementName,
      slugAsentamiento: settlementSlug,
      municipio: municipalityName,
      slugMunicipio: municipalitySlug,
      estado: stateName,
      slugEstado: stateSlug,
    };
    for (const [name, value] of Object.entries(required)) {
      if (value === '') throw new CoverageImportError(`${name} is empty`, line);
    }

    addConsistent(
      municipalities,
      `${stateCode}|${municipalityCode}`,
      {
        state_code: stateCode,
        municipality_code: municipalityCode,
        state_name: stateName,
        state_slug: stateSlug,
        municipality_name: municipalityName,
        municipality_slug: municipalitySlug,
        has_internal_page: Number(internalPage),
      },
      'municipality',
      line,
    );

    addConsistent(
      postalCodes,
      postalCode,
      {
        postal_code: postalCode,
        state_code: stateCode,
        municipality_code: municipalityCode,
        zone_key: Number(zoneKey),
        distance_km: Number(distanceRaw).toFixed(2),
      },
      'postal code',
      line,
    );

    addConsistent(
      settlements,
      `${postalCode}|${typeCode}|${settlementName}`,
      {
        postal_code: postalCode,
        settlement_type_code: typeCode,
        settlement_type: typeName,
        settlement_type_slug: typeSlug,
        settlement_name: settlementName,
        settlement_slug: settlementSlug,
        sort_key: fold(settlementName),
      },
      'settlement',
      line,
    );
  }

  if (rowsRead === 0) {
    throw new CoverageImportError('the CSV has no data rows');
  }

  return { rowsRead, municipalities, postalCodes, settlements };
}

// Validates extreme-thresholds.json (PD-63): { "<zone_key>": <km> }, inclusive.
// Zones without an entry have no extreme cases.
export function buildThresholds(thresholdsJsonText) {
  const raw = JSON.parse(thresholdsJsonText);
  if (raw === null || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new CoverageImportError('extreme thresholds JSON must be an object');
  }
  const thresholds = new Map();
  for (const [key, km] of Object.entries(raw)) {
    if (!['1', '2', '3', '4'].includes(key)) {
      throw new CoverageImportError(`extreme threshold zone must be 1-4 (${key})`);
    }
    if (typeof km !== 'number' || !Number.isFinite(km) || km < 0) {
      throw new CoverageImportError(`extreme threshold for zone ${key} must be a non-negative number`);
    }
    thresholds.set(Number(key), km);
  }
  return thresholds;
}

// PD-63: extreme case when the zone has a threshold and distance >= threshold.
export function isExtremeCase(postalCode, thresholds) {
  const threshold = thresholds.get(postalCode.zone_key);
  return threshold !== undefined && Number(postalCode.distance_km) >= threshold;
}

// Validates the zones JSON (docs/coverage-migration/zones.json; exact values,
// active from the JSON).
export function buildZones(zonesJsonText) {
  const zones = JSON.parse(zonesJsonText);
  if (!Array.isArray(zones)) throw new CoverageImportError('zones JSON must be an array');
  return zones.map((z, i) => {
    const where = `zone #${i + 1}`;
    if (![1, 2, 3, 4].includes(z.key)) throw new CoverageImportError(`${where}: key must be 1-4`);
    for (const k of ['name', 'slug', 'short_description']) {
      if (typeof z[k] !== 'string' || z[k] === '') throw new CoverageImportError(`${where}: ${k} is empty`);
    }
    for (const k of ['visit_fee', 'travel_time_approx_minutes']) {
      if (!Number.isInteger(z[k])) throw new CoverageImportError(`${where}: ${k} must be an integer`);
    }
    if (typeof z.active !== 'boolean') throw new CoverageImportError(`${where}: active must be boolean`);
    return {
      zone_key: z.key,
      name: z.name,
      slug: z.slug,
      visit_fee: z.visit_fee,
      travel_time_approx_minutes: z.travel_time_approx_minutes,
      short_description: z.short_description,
      active: z.active ? 1 : 0,
    };
  });
}
