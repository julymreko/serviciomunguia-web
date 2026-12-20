# Coverage lookup backend (Worker + D1)

Tasks M05-01-CV-01 (PD-62) and M05-01-CV-02 (PD-63, PD-64). Backend and data only; the public page is not touched.

## Layout

| Path | Purpose |
|---|---|
| `docs/coverage-migration/source/` | Historical inputs (SHA-256 verified, never edited). The CSV is the data source; the SQL dump is a cross-check only. `sm-coverage-zones.json` holds the pre-PD-63 zone values and is no longer read by the seed. |
| `docs/coverage-migration/zones.json` | Canonical zone configuration (PD-63): same as the source file except average travel time 60 / 75 / 130 / 200 minutes. Read by the seed. |
| `scripts/coverage/extreme-thresholds.json` | PD-63 extreme-case thresholds in km per zone, inclusive (`{"1": 30, "4": 130}`). Zones without an entry have no extreme cases. |
| `migrations/0001_coverage.sql` | D1 schema: `coverage_zones`, `coverage_municipalities`, `coverage_postal_codes`, `coverage_settlements`. |
| `migrations/0002_coverage_quote_required.sql` | Adds `coverage_postal_codes.quote_required` (0/1), set by the seed. |
| `scripts/coverage/dataset.mjs` | RFC 4180 CSV parser and validation (rules A1). Whole file validated before any write. |
| `scripts/coverage/sql.mjs` | Deterministic seed SQL: `INSERT ... ON CONFLICT DO UPDATE ... WHERE <changed>`; no `DELETE`. |
| `scripts/coverage/seed.mjs` | CLI: writes `docs/coverage-migration/generated/coverage-seed.sql`. |
| `scripts/coverage/ordering-report.mjs` | Writes `docs/coverage-migration/generated/ordering-differences.md` (C4). |
| `worker/` | Worker entry (`index.mjs`), lookup (`coverage.mjs`), collation fold (`fold.mjs`). |
| `test/`, `vitest.config.mjs` | Vitest + `@cloudflare/vitest-pool-workers`, local D1. |

## Endpoint

`GET /api/coverage/:postalCode` (same origin, no CORS). The Worker runs first only for `/api/*`; everything else is served from static assets.

A postal code with `quote_required = 1` (PD-63 extreme case) gets the same HTTP 200 `custom_quote` body as a postal code outside coverage.

## Regenerate the seed

```sh
npm run coverage:seed
```

Prints rows read, distinct counts and flagged postal codes (expected: 9,890 rows; 4 zones, 141 municipalities, 3,394 postal codes, 9,890 settlements; 91 `quote_required` postal codes: Zona 1 = 8, Zona 4 = 83). On any validation error it prints the line number and writes nothing.

Ordering report:

```sh
node scripts/coverage/ordering-report.mjs
```

## Apply to LOCAL D1

```sh
npx wrangler d1 migrations apply COVERAGE_DB --local
npx wrangler d1 execute COVERAGE_DB --local --file docs/coverage-migration/generated/coverage-seed.sql
```

The seed is update-only, so it can run again safely. On a database seeded before PD-63, applying migration 0002 and then the seed updates the zone minutes and the `quote_required` flags in place. Rows missing from a newer CSV are not deleted, which matches the original importer. Local state lives in `.wrangler/`, which git ignores.

Local Worker: `npm run build` then `npx wrangler dev --local`.

## Tests

```sh
npm test
```

The tests run inside workerd against a local, in-memory D1. They apply the migrations, seed from the canonical CSV, `zones.json` and the thresholds, and check counts, fixtures, headers, error codes, importer aborts and idempotence.

## Before any remote deployment (PM)

1. Provision the D1 database `serviciomunguia-coverage` and replace `REPLACE_WITH_COVERAGE_DB_DATABASE_ID` in `wrangler.jsonc` with its `database_id`.
2. Apply the migrations (0001, 0002) and the seed to that database (with `--remote` instead of `--local`). Remote execution is not authorized by M05-01-CV-01 or M05-01-CV-02.
3. Do not run `wrangler deploy` (even for static content) until steps 1-2 are done and the deployment is authorized (PD-60 G-1, PD-62).
