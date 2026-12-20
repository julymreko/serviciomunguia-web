# PD-62 — Coverage lookup backend (Worker + D1) authorized as an exception to PD-60

Date: 2026-12-19
Decision owner: Product Manager (Julian Cely)

## Decision

The PM authorizes task M05-01-CV-01: migrating the WordPress coverage lookup (custom tables + REST endpoint of the plugin `servicio-munguia-cobertura`) to a Cloudflare Worker + D1, backend and data only. The public page (HTML, CSS, JS) is not touched by this task.

## Exceptions to PD-60 (explicit)

1. PD-60 reserved "D1 and automation" for a later phase. This decision lifts that reservation ONLY for the coverage lookup (read endpoint `GET /api/coverage/:postalCode` and its local seed/import). The Contacto form, ZeptoMail, Turnstile and any write endpoint remain NOT authorized.
2. PD-60 assigns implementation to OpenCode. For this task only, the PM designates Claude Code as executor. Claude (specification and review) reviews the report. The auditor/executor separation of the final G-1 gate is unchanged: G-1 is not part of this task.
3. Tooling approved for this task only: a Worker entry point, the `main`, `assets.run_worker_first` and D1 binding entries in `wrangler.jsonc`, a test runner (`vitest` with `@cloudflare/vitest-pool-workers`) as devDependencies, and the `migrations/` folder.

## Unchanged

No commit, push or deploy by agents. No remote Cloudflare operation (no remote D1 creation, no `wrangler deploy`). Production and any deployment of this phase still require G-1 PASS and PM authorization (PD-60).

## Product decisions embedded in the contract

- Route: `GET /api/coverage/:postalCode` (same origin).
- Zone values (fee, minutes, description) live in the D1 table `coverage_zones`, seeded from `sm-coverage-zones.json`.
- Invalid postal code: HTTP 400 with the original error body.
- Data values, fees, times, zone membership and copy are NOT changed. The inconsistency between the page cards (40-60 / 60-90 / 90-180 / more than 180 min) and the data (120 / 120 / 180 / 360 min) stays open as a PM item; the data is migrated as is.

## Consequence to track

After this task, `wrangler.jsonc` contains a Worker entry and a D1 binding with a placeholder `database_id`. A deployment (even of static content) must not be run until the PM provisions the real D1 database and records the deployment decision.
