# Coverage lookup backend (Worker + D1)

Task M05-01-CV-01, decision PD-62. Backend and data only; the public page is not touched.

## Layout

| Path | Purpose |
|---|---|
| `docs/coverage-migration/source/` | Canonical inputs (SHA-256 verified, never edited). The CSV is the data source; the SQL dump is a cross-check only. |
| `migrations/0001_coverage.sql` | D1 schema: `coverage_zones`, `coverage_municipalities`, `coverage_postal_codes`, `coverage_settlements`. |
| `scripts/coverage/dataset.mjs` | RFC 4180 CSV parser and validation (rules A1). Whole file validated before any write. |
| `scripts/coverage/sql.mjs` | Deterministic seed SQL: `INSERT ... ON CONFLICT DO UPDATE ... WHERE <changed>`; no `DELETE`. |
| `scripts/coverage/seed.mjs` | CLI: writes `docs/coverage-migration/generated/coverage-seed.sql`. |
| `scripts/coverage/ordering-report.mjs` | Writes `docs/coverage-migration/generated/ordering-differences.md` (C4). |
| `worker/` | Worker entry (`index.mjs`), lookup (`coverage.mjs`), collation fold (`fold.mjs`). |
| `test/`, `vitest.config.mjs` | Vitest + `@cloudflare/vitest-pool-workers`, local D1. |

## Endpoint

`GET /api/coverage/:postalCode` (same origin, no CORS). The Worker runs first only for `/api/*`; everything else is served from static assets.

## Regenerate the seed

```sh
npm run coverage:seed
```

Prints rows read and distinct counts (expected: 9,890 rows; 4 zones, 141 municipalities, 3,394 postal codes, 9,890 settlements). On any validation error it prints the line number and writes nothing.

Ordering report:

```sh
node scripts/coverage/ordering-report.mjs
```

## Apply to LOCAL D1

```sh
npx wrangler d1 migrations apply COVERAGE_DB --local
npx wrangler d1 execute COVERAGE_DB --local --file docs/coverage-migration/generated/coverage-seed.sql
```

The seed is update-only, so it can run again safely. Rows missing from a newer CSV are not deleted, which matches the original importer. Local state lives in `.wrangler/`, which git ignores.

Local Worker: `npm run build` then `npx wrangler dev --local`.

## Tests

```sh
npm test
```

The tests run inside workerd against a local, in-memory D1. They apply the migration, seed from the canonical CSV and zones JSON, and check counts, fixtures, headers, error codes, importer aborts and idempotence.

## Before any remote deployment (PM)

1. Provision the D1 database `serviciomunguia-coverage` and replace `REPLACE_WITH_COVERAGE_DB_DATABASE_ID` in `wrangler.jsonc` with its `database_id`.
2. Apply the migration and the seed to that database (with `--remote` instead of `--local`). Remote execution is not authorized by M05-01-CV-01.
3. Do not run `wrangler deploy` (even for static content) until steps 1-2 are done and the deployment is authorized (PD-60 G-1, PD-62).
