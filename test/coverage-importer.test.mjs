// Contract M05-01-CV-01, AC5: the importer aborts without writing.
import { env } from 'cloudflare:workers';
import { beforeAll, describe, expect, it } from 'vitest';
import { buildDataset, CoverageImportError, parseCsv } from '../scripts/coverage/dataset.mjs';
import { applySeed, clearTables, count, dumpTables } from './helpers.mjs';
import { buildZones } from '../scripts/coverage/dataset.mjs';
import { buildSeedStatements } from '../scripts/coverage/sql.mjs';

const lines = () => env.TEST_COVERAGE_CSV.split('\r\n');
const header = () => lines()[0].split(',');
const col = (name) => header().indexOf(name);

// Replaces one field of data line `lineIndex` (1-based data row).
function mutate(lineIndex, column, value) {
  const all = lines();
  const fields = all[lineIndex].split(',');
  fields[col(column)] = value;
  all[lineIndex] = fields.join(',');
  return all.join('\r\n');
}

// Import = parse/validate everything, then write one batch. Mirrors the CLI.
async function importCsv(csvText) {
  const statements = buildSeedStatements(buildDataset(csvText), buildZones(env.TEST_COVERAGE_ZONES));
  await applySeed(statements);
}

async function expectAbortWithoutWrites(csvText, messagePattern) {
  const before = await dumpTables();
  await expect(importCsv(csvText)).rejects.toThrow(messagePattern);
  await expect(importCsv(csvText)).rejects.toBeInstanceOf(CoverageImportError);
  expect(await dumpTables()).toEqual(before);
}

beforeAll(async () => {
  await clearTables();
});

describe('CSV parser', () => {
  it('handles quoted fields, doubled quotes, CRLF and LF', () => {
    const records = parseCsv('a,b\r\n"x, y","say ""hi"""\n1,2');
    expect(records.map((r) => r.fields)).toEqual([
      ['a', 'b'],
      ['x, y', 'say "hi"'],
      ['1', '2'],
    ]);
    expect(records.map((r) => r.line)).toEqual([1, 2, 3]);
  });

  it('reads the canonical CSV: 9,890 rows, 24 columns, CRLF, no BOM', () => {
    const csv = env.TEST_COVERAGE_CSV;
    expect(csv.charCodeAt(0)).not.toBe(0xfeff);
    expect(csv.endsWith('\n')).toBe(false);
    const records = parseCsv(csv);
    expect(records.length).toBe(9891);
    expect(records.every((r) => r.fields.length === 24)).toBe(true);
    expect(buildDataset(csv).rowsRead).toBe(9890);
  });
});

describe('importer aborts without writing (AC5)', () => {
  it('on a bad header', async () => {
    const all = lines();
    all[0] = all[0].replace('codigoPostal', 'codigo_postal');
    await expectAbortWithoutWrites(all.join('\r\n'), /Line 1: missing required column: codigoPostal/);
  });

  it('on a missing column', async () => {
    const idx = col('zonaIdNormalizada');
    const csv = lines()
      .map((l) => l.split(',').filter((_, i) => i !== idx).join(','))
      .join('\r\n');
    await expectAbortWithoutWrites(csv, /missing required column: zonaIdNormalizada/);
  });

  it('on a 4-digit postal code', async () => {
    await expectAbortWithoutWrites(mutate(5, 'codigoPostal', '1000'), /Line 6: codigoPostal has an invalid format \(1000\)/);
  });

  it('on zone 5', async () => {
    await expectAbortWithoutWrites(mutate(7, 'zonaIdNormalizada', '5'), /Line 8: zonaIdNormalizada must be 1, 2, 3 or 4/);
  });

  it('on a contradictory duplicate key', async () => {
    // Line 2 is 01000 / Colonia / San Ángel. Append the same settlement key
    // with a different slug.
    const all = lines();
    const dup = all[1].split(',');
    dup[col('slugAsentamiento')] = 'san-angel-otro';
    all.push(dup.join(','));
    await expectAbortWithoutWrites(all.join('\r\n'), /Line 9892: settlement 01000\|09\|San Ángel has contradictory data/);
  });

  it('on a contradictory postal code (different zone)', async () => {
    // 50300 appears on several lines; change the zone on only one of them.
    const all = lines();
    const i = all.findIndex((l) => l.startsWith('50300,'));
    const f = all[i].split(',');
    f[col('zonaIdNormalizada')] = '3';
    all[i] = f.join(',');
    await expectAbortWithoutWrites(all.join('\r\n'), /postal code 50300 has contradictory data/);
  });

  it('wrote nothing across all aborted runs', async () => {
    for (const t of ['coverage_zones', 'coverage_municipalities', 'coverage_postal_codes', 'coverage_settlements']) {
      expect(await count(`SELECT COUNT(*) FROM ${t}`), t).toBe(0);
    }
  });
});

describe('importer semantics (A1)', () => {
  it('accepts a comma decimal separator and skips empty rows', () => {
    const csv = `${mutate(1, 'distancia', '"11,01"')}\r\n,,,,\r\n`;
    const dataset = buildDataset(csv);
    expect(dataset.rowsRead).toBe(9890);
    expect(dataset.postalCodes.get('01000').distance_km).toBe('11.01');
  });

  it('rejects negative distance', () => {
    expect(() => buildDataset(mutate(1, 'distancia', '-1'))).toThrow(/Line 2: distancia/);
  });

  it('is additive: rows absent from a later CSV are not deleted', async () => {
    await clearTables();
    await applySeed();
    const all = lines();
    const reduced = [all[0], ...all.slice(1).filter((l) => !l.startsWith('01000,'))].join('\r\n');
    await importCsv(reduced);
    expect(await count("SELECT COUNT(*) FROM coverage_postal_codes WHERE postal_code = '01000'")).toBe(1);
    expect(await count('SELECT COUNT(*) FROM coverage_settlements')).toBe(9890);
  });

  it('updates changed fields in place', async () => {
    const changed = mutate(1, 'slugAsentamiento', 'san-angel-test');
    await importCsv(changed);
    const row = await env.COVERAGE_DB
      .prepare("SELECT settlement_slug FROM coverage_settlements WHERE postal_code = '01000'")
      .first();
    expect(row.settlement_slug).toBe('san-angel-test');
    await importCsv(env.TEST_COVERAGE_CSV);
    expect(await count('SELECT COUNT(*) FROM coverage_settlements')).toBe(9890);
  });
});
