# BACKLOG

All items below are NOT AUTHORIZED unless an item states an authorization. Item numbers refer to the Product Manager's tracking sheet. Sections follow the Product Manager's decision of 2026-11-11 (PD-48, PD-51): fixes come after the production release.

## NOW

- Priority HIGH — BUG-007: the message "Revisa los campos marcados." stays after the errors are corrected in the booking assistant (M05-08-AG-01). Reported by the Product Manager on 2026-12-21. Not authorized.

## NEXT

Sections to build before the production release, one per phase, in the approved order (PD-55): Servicios (COMPLETED, Phase 04), Zonas de cobertura, Marcas, Contacto, then the Footer. The remaining sections are not defined or authorized yet.

- Item 68 — decide the deployment of the Phase 04 state to `new.serviciomunguia.com` (needs explicit Product Manager authorization, PD-59).
- Item 69 — define the Zonas de cobertura phase (PD-55 order).
- Item (number pending in the Product Manager's tracking sheet) — BUG-006: Hero pagination dots below the title and subtitle on Desktop. DONE locally (PD-73, M05-06-HE-01, 2026-12-20); pending deployment after Gate G-1 and Product Manager authorization.
- Item (number pending in the Product Manager's tracking sheet) — Hero: the slide titles (for example "SERVICIOS") should be clickable and lead to their section; today they are not links. Reported by the Product Manager on 2026-12-21. Needs analysis first: confirm the target section of each slide against the approved reference and decide whether it is a defect (BUG entry) or a new behavior (PD). Not authorized.

After the production release (PD-48):

- Item 59 — BUG-003: give the logo and the Menu trigger a visible focus indicator on light and dark backgrounds (CSS in the Smart Header block of `main.css`).
- Item 60 — BUG-002: remove the stepper scroll listener of `process.js` when the section is left, then re-measure the stepper cost and rerun the B1-B11 regression.
- Item 61 — FIND-023: decide whether to accept the behavior without `menu-overlay.js` or add a no-JavaScript navigation alternative.
- Item 62 — FIND-024: confirm that the new-tab rule of PI-05(c) does not apply to the Bottom Navigation WhatsApp link and close the finding.
- Item 63 — FIND-025: decide whether the Hero autoplay must stop under `prefers-reduced-motion`.

Smart Header and navigation follow-ups (PD-41, PD-42):

- Item 49 — add the target ids when the sections are built, or change the links: `#servicios` now exists (Phase 04); `#cobertura`, `#marcas`, `#contacto` and `#agendar-diagnostico` are still missing (FIND-019).
- Item 50 — decide whether the Menu trigger circle needs a visible border, outline or shadow over dark backgrounds (measured contrast 1.0 to 1.13:1).
- Item 51 — decide whether to avoid the Hero-state first frame on reload when the page is already scrolled (accepted limitation today).
- Item 67 — decide whether the CTA focus ring of the Services cards (measured 1.85:1 against the white card, copied from the reference) must reach 3:1 for focus indicators before the production release (PD-58, M04-04 ACC-02).

## LATER

- Nice to have (not a defect) — booking assistant, step 3: group the brand chips as in the Marcas section (Coreanas, Americanas, Nacionales, Chinas; labels from PD-69), with "Otra (especificar)" apart at the end. M05-08-AG-01 shows one flat group, as its spec defines. Requested by the Product Manager on 2026-12-22. Not authorized.
- Item 54 — FIND-022: review the 7 high `npm audit` advisories in development dependencies and decide whether to update any dependency (changes `package.json` and the lockfile; ADR-006 pins Eleventy 3.1.6).
- Item 55 — remove `src/assets/pipeline-proof.txt` so it stops being published (own task, single allowed path; `/assets/pipeline-proof.txt` will return 404 after the next deploy).
- After the production release (decision of 2026-11-13, PD-55) — Item 13: repeat the check that the agent sentinel token still blocks a deploy now that a Wrangler login session is stored (PD-54): in an agent environment `npx wrangler whoami` must fail without opening a browser; if it does not, run `wrangler logout` or isolate the Wrangler configuration directory for agents.
- After the production release (decision of 2026-11-13, PD-55) — Item 66: remove the Worker `serviciomunguia-web` that was created by mistake in the Cloudflare account `prooagency` on 2026-11-12 (PD-54); it has no route and serves nothing. Manual action in the Cloudflare dashboard by the Product Manager.
- Item 10 — examine and configure `.remember/` and `.playwright-mcp/` (deferred, no date).
- Before the production release: decide the indexing, canonical, robots and sitemap policy (ADR-003 leaves it open) and make sure the staging `noindex` of M03-07 is not carried to production.
- Footer: PM decision recorded in `docs/PROJECT-STATE.md` — implemented as the final global component after the main page is completed; phase UNDEFINED.

## BLOCKED

- NONE

## Rules

- Items must be concise and actionable.
- Undefined work must remain undefined.
- A blocked item must state its blocker.
- Completed items must be removed from active sections and recorded in the relevant phase or milestone specification and, when required, in the corresponding handoff artifact.
