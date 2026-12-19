# PD-61 — Deployment of the Phase 04 state to the preview domain

Date: 2026-12-19
Decision owner: Product Manager

## Decision

The PM authorizes deploying the current `main` (Phase 04 Servicios, including the Services section) to `new.serviciomunguia.com` only, using `npx wrangler deploy`, run by the PM.

## Scope and conditions

- Target: `new.serviciomunguia.com` (the preview domain; `serviciomunguia.com` is not touched).
- The `noindex` meta robots tag stays in place; no indexing policy change.
- Pre-deploy checks run by the PM on 2026-12-19: `npm run build` OK; `dist/index.html` contains the Services section (1 match); `noindex` present; secret scan of `dist` found 0 matches; working tree clean at HEAD `5d870de` equal to `origin/main`.
- This decision does NOT replace G-1 (PD-60). G-1 is still required before any production cutover of `serviciomunguia.com`.

## Rollback

Redeploy the previous commit, or use the Cloudflare dashboard to roll back to the previous Worker version.

## Resolves

BACKLOG item 68 (decide deployment of the Phase 04 state to `new.serviciomunguia.com`).
