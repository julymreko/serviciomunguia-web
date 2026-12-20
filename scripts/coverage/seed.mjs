#!/usr/bin/env node
// Generates the coverage seed SQL from the canonical CSV and zones JSON.
// Usage: npm run coverage:seed [-- --out <file>]
// Default output: docs/coverage-migration/generated/coverage-seed.sql
// Apply to LOCAL D1 only (see docs/coverage-migration/README.md).
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDataset, buildZones, CoverageImportError } from './dataset.mjs';
import { buildSeedStatements } from './sql.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const sourceDir = resolve(root, 'docs/coverage-migration/source');

function argValue(name, fallback) {
  const i = process.argv.indexOf(name);
  return i >= 0 && process.argv[i + 1] ? process.argv[i + 1] : fallback;
}

const csvPath = argValue('--csv', resolve(sourceDir, 'zonas-cobertura-sm-normalizado.csv'));
const zonesPath = argValue('--zones', resolve(sourceDir, 'sm-coverage-zones.json'));
const outPath = resolve(root, argValue('--out', 'docs/coverage-migration/generated/coverage-seed.sql'));

try {
  // Whole file parsed and validated before anything is written.
  const dataset = buildDataset(readFileSync(csvPath, 'utf8'));
  const zones = buildZones(readFileSync(zonesPath, 'utf8'));
  const statements = buildSeedStatements(dataset, zones);

  mkdirSync(dirname(outPath), { recursive: true });
  writeFileSync(outPath, `${statements.join('\n')}\n`, 'utf8');

  const summary = {
    rows_read: dataset.rowsRead,
    zones: zones.length,
    municipalities: dataset.municipalities.size,
    postal_codes: dataset.postalCodes.size,
    settlements: dataset.settlements.size,
    statements: statements.length,
    output: outPath,
  };
  console.log(JSON.stringify(summary, null, 2));
} catch (error) {
  if (error instanceof CoverageImportError) {
    console.error(`Import aborted, nothing written: ${error.message}`);
    process.exit(1);
  }
  throw error;
}
