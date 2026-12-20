import { env } from 'cloudflare:workers';
import { buildDataset, buildThresholds, buildZones } from '../scripts/coverage/dataset.mjs';
import { buildSeedStatements } from '../scripts/coverage/sql.mjs';
// Canonical zone values (PD-63) and extreme thresholds, as read by the seed CLI.
import ZONES_JSON_TEXT from '../docs/coverage-migration/zones.json?raw';
import THRESHOLDS_JSON_TEXT from '../scripts/coverage/extreme-thresholds.json?raw';

export { ZONES_JSON_TEXT, THRESHOLDS_JSON_TEXT };

export function seedStatementsFor(csvText) {
  return buildSeedStatements(
    buildDataset(csvText),
    buildZones(ZONES_JSON_TEXT),
    buildThresholds(THRESHOLDS_JSON_TEXT),
  );
}

export const TABLES = [
  'coverage_zones',
  'coverage_municipalities',
  'coverage_postal_codes',
  'coverage_settlements',
];

export function seedStatementsFromSource() {
  return seedStatementsFor(env.TEST_COVERAGE_CSV);
}

// Applies the generated seed as one D1 batch (single implicit transaction).
export async function applySeed(statements = seedStatementsFromSource()) {
  await env.COVERAGE_DB.batch(statements.map((s) => env.COVERAGE_DB.prepare(s)));
}

export async function count(sql) {
  const row = await env.COVERAGE_DB.prepare(sql).first();
  return Object.values(row)[0];
}

export async function dumpTables() {
  const out = {};
  const order = {
    coverage_zones: 'zone_key',
    coverage_municipalities: 'state_code, municipality_code',
    coverage_postal_codes: 'postal_code',
    coverage_settlements: 'id',
  };
  for (const t of TABLES) {
    const { results } = await env.COVERAGE_DB.prepare(`SELECT * FROM ${t} ORDER BY ${order[t]}`).all();
    out[t] = results;
  }
  return out;
}

export async function clearTables() {
  await env.COVERAGE_DB.batch(TABLES.map((t) => env.COVERAGE_DB.prepare(`DELETE FROM ${t}`)));
}
