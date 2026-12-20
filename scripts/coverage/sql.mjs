// Deterministic seed SQL for the coverage tables (contract M05-01-CV-01 C2).
// Additive/update-only: INSERT ... ON CONFLICT DO UPDATE ... WHERE <changed>.
// No DELETE, no INSERT OR REPLACE. One statement per line (D1 exec/execute
// friendly). No BEGIN/COMMIT: D1 rejects explicit transaction statements; the
// caller applies the statements as one batch.

import { isExtremeCase } from './dataset.mjs';

const CHUNK = 100;

export function sqlLiteral(value) {
  if (value === null || value === undefined) return 'NULL';
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) throw new Error(`non-finite number: ${value}`);
    return String(value);
  }
  return `'${String(value).replaceAll("'", "''")}'`;
}

function chunked(rows, size) {
  const out = [];
  for (let i = 0; i < rows.length; i += size) out.push(rows.slice(i, i + size));
  return out;
}

function upserts(table, columns, conflict, updateColumns, changedWhere, rows) {
  return chunked(rows, CHUNK).map((chunk) => {
    const values = chunk
      .map((row) => `(${columns.map((c) => sqlLiteral(row[c])).join(', ')})`)
      .join(', ');
    const set = updateColumns.map((c) => `${c} = excluded.${c}`).join(', ');
    return (
      `INSERT INTO ${table} (${columns.join(', ')}) VALUES ${values} ` +
      `ON CONFLICT (${conflict.join(', ')}) DO UPDATE SET ${set} WHERE ${changedWhere};`
    );
  });
}

const byKey = (keyFn) => (a, b) => {
  const ka = keyFn(a);
  const kb = keyFn(b);
  return ka < kb ? -1 : ka > kb ? 1 : 0;
};

const isDistinct = (cols, table) =>
  cols.map((c) => `${table}.${c} IS NOT excluded.${c}`).join(' OR ');

// Returns an array of single-line SQL statements, in deterministic order.
// thresholds: Map<zone_key, km> from buildThresholds (PD-63 extreme cases).
export function buildSeedStatements(dataset, zones, thresholds) {
  if (!(thresholds instanceof Map)) throw new Error('thresholds (Map) is required');
  const zoneRows = [...zones].sort(byKey((z) => z.zone_key));
  const municipalityRows = [...dataset.municipalities.values()].sort(
    byKey((m) => `${m.state_code}|${m.municipality_code}`),
  );
  const postalRows = [...dataset.postalCodes.values()]
    .map((p) => ({
      ...p,
      distance_km: Number(p.distance_km),
      quote_required: isExtremeCase(p, thresholds) ? 1 : 0,
    }))
    .sort(byKey((p) => p.postal_code));
  const settlementRows = [...dataset.settlements.values()].sort(
    byKey((s) => `${s.postal_code}|${s.settlement_type_code}|${s.settlement_name}`),
  );

  const zoneCols = ['name', 'slug', 'visit_fee', 'travel_time_approx_minutes', 'short_description', 'active'];
  const muniCols = ['state_name', 'state_slug', 'municipality_name', 'municipality_slug', 'has_internal_page'];
  const postalCols = ['state_code', 'municipality_code', 'zone_key', 'quote_required'];
  const settlementCols = ['settlement_type', 'settlement_type_slug', 'settlement_slug', 'sort_key'];

  return [
    ...upserts(
      'coverage_zones',
      ['zone_key', ...zoneCols],
      ['zone_key'],
      zoneCols,
      isDistinct(zoneCols, 'coverage_zones'),
      zoneRows,
    ),
    ...upserts(
      'coverage_municipalities',
      ['state_code', 'municipality_code', ...muniCols],
      ['state_code', 'municipality_code'],
      muniCols,
      isDistinct(muniCols, 'coverage_municipalities'),
      municipalityRows,
    ),
    ...upserts(
      'coverage_postal_codes',
      ['postal_code', ...postalCols, 'distance_km'],
      ['postal_code'],
      [...postalCols, 'distance_km'],
      `${isDistinct(postalCols, 'coverage_postal_codes')} OR ` +
        '(coverage_postal_codes.distance_km IS NULL) <> (excluded.distance_km IS NULL) OR ' +
        'abs(coverage_postal_codes.distance_km - excluded.distance_km) > 0.001',
      postalRows,
    ),
    ...upserts(
      'coverage_settlements',
      ['postal_code', 'settlement_type_code', 'settlement_name', ...settlementCols],
      ['postal_code', 'settlement_type_code', 'settlement_name'],
      settlementCols,
      isDistinct(settlementCols, 'coverage_settlements'),
      settlementRows,
    ),
  ];
}
