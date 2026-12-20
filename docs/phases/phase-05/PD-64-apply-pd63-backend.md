# PD-64 — Authorization of task M05-01-CV-02 (apply PD-63 to the coverage backend)

Date: 2026-12-19
Decision owner: Product Manager (Julian Cely)

## Decision

The PM authorizes task M05-01-CV-02: apply PD-63 (zone average travel times 60 / 75 / 130 / 200 minutes and the extreme-case rule) to the coverage backend delivered by M05-01-CV-01 (commit e8915d5). Backend and data only.

## Scope

- New canonical zone values file; the seed reads it. The originals under `docs/coverage-migration/source/` are historical inputs and are NOT edited.
- A new additive D1 migration (`0002`) adding `quote_required` to `coverage_postal_codes`; migration `0001` is NOT edited.
- The seed derives `quote_required` from the approved thresholds (Zona 1 `distancia` >= 30 km, Zona 4 `distancia` >= 130 km).
- The Worker answers `custom_quote` for postal codes with `quote_required = 1`.

## Exceptions carried over from PD-62

Claude Code is the executor for this task (PM exception, as in PD-62). No commit, push, deploy or remote Cloudflare operation by agents. The alert to the administrator is NOT part of this task (it belongs to the Contacto form). The page cards and the validator UI are NOT part of this task (M05-02).

## Unchanged

PD-60 (G-1 before any deployment) and PD-62 constraints.
