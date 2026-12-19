# PHASE 05 - ENTREGA (delivery mode)

## Identification

Phase:
05 - ENTREGA (remaining OnePage sections and production release)

Status:
AUTHORIZED (PD-60, 2026-12-18)

Owner:
Julián Cely

Executing Agent:
OpenCode (implementation). Claude: specification and review only; no commit, push or deploy. Audit: Claude Code (one gate at the end).

## Decision Record

### PD-60 - Delivery mode for the remaining sections (PM APPROVED - 2026-12-18)

The client requires the finished site. The Product Manager changes the method of PD-55 for the remaining sections: the four sections become one phase and are built one at a time, in the order of PD-55: Zonas de cobertura, Marcas, Contacto, Footer. The production release requires all four (PM decision of 2026-12-18).

Per section, four steps:

1. Extraction from the Bricks reference into `docs/reference-extraction/<SECTION>-EXTRACTION.md` (same template, state of each value OBSERVED / PM APPROVED / UNKNOWN / NOT APPLICABLE; PM questions answered once).
2. One implementation task for OpenCode (spec, contract, approval with SHA-256), reviewed by Claude until CONFORME.
3. Visual validation by the Product Manager against the reference at the five viewports of Phase 04.
4. Commit and push by the Product Manager.

Not required per section: an independent test record, a formal audit, a separate scope-freeze milestone. Verified defects are recorded in `docs/tracking/BUGS.md` and `FINDINGS.md`; non-blocking ones are fixed after the production release (backlog).

One gate before any deployment: G-1, a formal audit under `docs/PRE-DEPLOYMENT-AUDIT.md` covering build, secret scan, regression of all sections, link targets (backlog item 49), the indexing policy decision and the removal of the staging `noindex` for production, and the cutover and rollback plan. No deployment of this phase (staging or production) happens before G-1 returns PASS and the Product Manager authorizes it, unless the Product Manager records an exception.

Unchanged: the architecture (Eleventy + Nunjucks, static HTML, minimum JavaScript, Cloudflare), the secrets policy, the rule that a task needs an approval with its SHA-256, and "no commit, push or deploy by agents".

Deferred after the production release (backlog): the exhaustive test records and reviews of all sections, items 55, 66 and the other post-release items, FIND-026, FIND-027 and item 67.

Not authorized by this decision: any deployment, the production release, the Contacto form, D1 and automation (a later phase unless the Product Manager says otherwise in the Contacto extraction).
