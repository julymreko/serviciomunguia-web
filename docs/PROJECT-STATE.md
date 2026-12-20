# PROJECT STATE

## Project

Name: serviciomunguia.com

Repository: serviciomunguia-web

Product Manager: Julián Cely

## Environment Roles

Production domain:
serviciomunguia.com

Legacy/reference staging:
staging.serviciomunguia.com

New architecture staging:
new.serviciomunguia.com

## Current Phase

Phase:
5 — Remaining sections (Zonas de cobertura, Marcas, Contacto, Footer)

Status:
IN PROGRESS

Implementation authorization:
PM APPROVED — Phase 05 decisions are recorded in `docs/phases/phase-05/`: PD-60 (delivery mode: all four remaining sections are built before the production release, one at a time; gate G-1 formal pre-deployment audit before any production cutover), PD-61 (deployment of the Phase 04 state to `new.serviciomunguia.com` only), PD-62 (task M05-01-CV-01, coverage backend, with three exceptions to PD-60), PD-63 (average travel time per zone 60 / 75 / 130 / 200 minutes; extreme postal codes answer `custom_quote`) and PD-64 (task M05-01-CV-02, applies PD-63 to the backend). Production deployment is NOT AUTHORIZED before G-1 PASS and explicit PM authorization.

Previous phase:
4 — SERVICIOS — COMPLETED (PD-56 to PD-59; specification `docs/phases/PHASE-04-servicios.md`; audit R01 PASS, `docs/audits/PHASE-04-AUDIT-RESULT-2026-11-25-R01.md`)

## Confirmed Architecture

Frontend:
Eleventy + Nunjucks

Hosting:
Cloudflare Workers Static Assets

Backend:
Cloudflare Worker API

Database:
Cloudflare D1

Bot protection:
Cloudflare Turnstile

Transactional email:
ZeptoMail

Version control and source of truth:
GitHub

## Current Repository State

Repository created:
YES

Repository cloned locally:
YES

Remote configured:
YES

Governance entry document created:
YES

## Current Working Item

Phase 05 — Zonas de cobertura. Done and committed (not deployed): coverage backend M05-01-CV-01 (commit `e8915d5`; Worker `GET /api/coverage/:cp`, D1 schema, seed, 36 tests) and M05-01-CV-02 (commit `9273e7d`; PD-63 applied: zone minutes 60 / 75 / 130 / 200, 91 extreme postal codes answer `custom_quote`; 49 tests). Both are PM-approved after review. The Phase 04 Servicios state is live on `new.serviciomunguia.com` (PD-61, commit `4077a66`, `noindex` kept). The Phase 03 and Phase 04 history is recorded in their phase documents under `docs/phases/`.

## Approved Runtime Baseline

Node.js runtime line:
24.x LTS

Phase 01 validated Node.js version:
24.19.0

Eleventy version:
@11ty/eleventy@3.1.6

Decision record:
docs/decisions/ADR-006-runtime-version-pinning.md

## Next Item

M05-02: frontend of the Zonas de cobertura section (needs a Bricks extraction first; the page cards still show the old times and must be corrected to 60 / 75 / 130 / 200 minutes). After it: Marcas, Contacto (the form uses the coverage events and the alert to the administrator for extreme postal codes) and Footer; then gate G-1 and the production cutover plan. The coverage backend is not deployed: the remote D1 database does not exist yet and `wrangler.jsonc` still holds a placeholder `database_id`, so `wrangler deploy` fails until it is provisioned with PM authorization. The production site `serviciomunguia.com` is untouched. Pending work is in `docs/tracking/BACKLOG.md`.

## Parallel Initiatives

GOV-01 — AI Workflow Governance: separate governance initiative prioritized by the Product Manager. It does not change approved Phase 03 behavior or scope. GOV-01 progress and authorization details: docs/governance/GOV-01-ai-workflow-governance.md. Stable decisions: docs/decisions/ADR-007-ai-workflow-governance.md.
