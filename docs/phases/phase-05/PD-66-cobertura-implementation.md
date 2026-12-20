# PD-66 — Authorization of task M05-02-CV-01 (Zonas de cobertura section, frontend)

Date: 2026-12-20
Decision owner: Product Manager (Julian Cely)

## Decision

The PM authorizes task M05-02-CV-01: build the "Zonas de cobertura" section (`#cobertura`) of the OnePage on the approved architecture, from the reference extraction (`docs/reference-extraction/COBERTURA-EXTRACTION.md`) and the decisions frozen in PD-65, with the results panel of the PM-approved mockup (Design artifact "Cobertura: boceto del validador por código postal", approved 2026-12-20) and the coverage API of M05-01-CV-01 / M05-01-CV-02 (`GET /api/coverage/:cp`).

Executor: OpenCode (PD-60). Reviewer: Claude (specification and review only). Commit, push and deploy: Product Manager only.

## Scope

New component, CSS and JavaScript for the section; include in `src/index.njk`; script tag in `src/_includes/base.njk`. The 15 map images are already in `src/assets/images/coverage/` (transferred by the PM on 2026-12-20, integrity record in the contract); the executor does not modify them.

## Limits

- Local verification only (`wrangler dev --local`, local D1). No remote Cloudflare operation, no deployment (PD-60: no deployment before G-1).
- The Contacto form, ZeptoMail, Turnstile, the administrator alert and any write to D1 are NOT part of this task. The section only dispatches the `sm:coverage-*` events that Contacto will consume later.
- The D1 reserve of PD-60 stays lifted only for the read-only lookup (PD-62).

## Unchanged

PD-60 gate G-1, PD-62, PD-63, PD-65 and the secrets policy.
