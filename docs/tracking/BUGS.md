# BUGS

## Purpose

Record verified defects found during implementation, migration, testing, or audit.

## Allowed Status Values

- OPEN
- IN_PROGRESS
- BLOCKED
- RESOLVED
- CLOSED

## Severity Scale

- CRITICAL
- HIGH
- MEDIUM
- LOW
- INFO

## Entry Format

ID:
BUG-000

Status:
OPEN

Severity:
UNDEFINED

Phase:
UNDEFINED

Milestone:
UNDEFINED

Summary:
UNDEFINED

Expected Behavior:
UNDEFINED

Actual Behavior:
UNDEFINED

Evidence:
UNDEFINED

Related Test IDs:
NONE

Required Action:
UNDEFINED

Resolution:
UNDEFINED

Verified By:
UNDEFINED

Verification Evidence:
UNDEFINED

Closed Date:
UNDEFINED

## Current Bugs

### BUG-001

ID:
BUG-001

Status:
CLOSED

Severity:
HIGH (reason: a variable whose name denotes a deploy-capable Cloudflare credential is non-empty in the agent process environment, which G-04 of AGENTS.md forbids; the capability was not tested and no Cloudflare call was made)

Phase:
03 — Como trabajamos

Milestone:
M03-05 — Independent testing, task 1 (M03-05-01)

Summary:
The environment of the agent process holds the variable CLOUDFLARE_API_TOKEN, non-empty.

Expected Behavior:
No deploy-capable Cloudflare credential in the agent process environment (AGENTS.md, G-04; docs/SECRETS-POLICY.md).

Actual Behavior:
The variable exists and is non-empty. Only its name and its non-empty status were recorded; its value was not read or printed, and it was not tested.

Evidence:
docs/phases/phase-03/tests/M03-05-01-build-seo-security.md, section 5, SEC-02 (environment names, non-empty status only).

Related Test IDs:
SEC-02

Required Action:
Product Manager decision on removing the variable from the agent environment. No change was made in this repository.

Resolution:
False positive of SEC-02 (2026-11-09). The value of CLOUDFLARE_API_TOKEN in the agent environment is the non-credential sentinel g04-agent-no-deploy, defined on purpose by the G-04 isolation (Decision GOV-01-G04-005). The Product Manager confirmed the exact value in Claude Code with a comparison that printed only SENTINEL. No deploy-capable credential is present. The test checked only non-empty status and did not distinguish the sentinel.

Verified By:
Claude Code (executor), test SEC-02. Reviewer (Codex) pending.

Verification Evidence:
docs/phases/phase-03/tests/M03-05-01-build-seo-security.md, SEC-02.

Closed Date:
2026-11-09

ID:
BUG-002

Status:
OPEN

Severity:
MEDIUM (reason: the stepper scroll handler keeps running outside its section, contrary to an approved gating rule; no visible failure was observed)

Phase:
03 — Como trabajamos

Milestone:
M03-05 — Independent testing, task 2 (M03-05-02)

Summary:
The stepper scroll listener of `src/assets/js/process.js` stays registered and runs while the Process section is outside the viewport.

Expected Behavior:
Priority B specification `docs/phases/phase-03/M03-04-priority-b-technical-specification.md` section 4.1 step 3: while the section does not intersect the viewport the controller is stopped and its `scroll` listener is removed. Section 4.2: one passive `scroll` listener, attached only while active.

Actual Behavior:
At scroll 0 at 390 x 844 (section top at 844 px, outside the viewport) the window has one `scroll` listener registered by `process.js` (`handleStepperScroll`), and a synthetic `scroll` event there makes that handler request an animation frame. The count of window `scroll` listeners is 1 before, inside and after the section at all four set-L classes (FUN-03).

Evidence:
Test record `docs/phases/phase-03/tests/M03-05-02-functional-responsive-accessibility.md`, FUN-03; raw data and probe outputs in the M03-05-02 harness directory (outside the repository).

Impact:
Per-scroll work outside the Process section, against the approved gating. The Priority B measurements assume the listener is absent outside the section.

Related Test IDs:
FUN-03

Required Action:
Fix in `process.js` under a separate authorized task. No change was made under `src/` in this task. Product Manager decision 2026-11-11 (PD-48): accepted for the production release and moved to the backlog (item 60 of the Product Manager's tracking sheet); to be fixed after the production release, under its own task, allowed paths and authorization.

Resolution:
UNDEFINED

Verified By:
Claude Code (executor), test FUN-03. Reviewer (Codex): confirmed independently (M03-05-02 review-02 and review-04, CONFORME).

Verification Evidence:
Test record, FUN-03.

Closed Date:
UNDEFINED

ID:
BUG-003

Status:
OPEN

Severity:
MEDIUM (reason: keyboard focus of two interactive elements is not perceptible on the Desktop Hero; no approved threshold exists)

Phase:
03 — Como trabajamos

Milestone:
M03-05 — Independent testing, task 2 (M03-05-02)

Summary:
On the Desktop Hero the default keyboard-focus ring of the logo and of the Menu trigger is not visible against the hero photograph.

Expected Behavior:
Spec section 2.3 ACC-05 of `.coordination/tasks/M03-05-02/spec.md`: every interactive element has a visible focus indicator.

Actual Behavior:
At 1440 x 900 (HERO, scroll 0) the focus ring of the logo and of the trigger is `1px auto rgb(16, 16, 16)`. The sampled contrast of that ring against the surrounding photograph is 1.01:1 (median 1.01:1; 2781 logo pixels, 1017 trigger pixels). At 390 x 844 the same ring has a median contrast of 5.92:1 (logo) and 6.99:1 (trigger). With the Menu open, the trigger ring is present (`rgb(16, 16, 16)`).

Evidence:
Test record ACC-05; raw data and probe output in the M03-05-02 harness directory (outside the repository).

Impact:
Keyboard users on Desktop cannot see the focus position on the logo and on the Menu trigger in the Hero.

Related Test IDs:
ACC-05

Required Action:
Product Manager decision (class B) on the Desktop Hero focus treatment, since the approved Priority C text keeps the baseline focus treatment. No change was made in this task. Whether the Phase 02 baseline showed the same was not tested. Product Manager decision 2026-11-11 (PD-48): accepted for the production release and moved to the backlog (item 59 of the Product Manager's tracking sheet); to be fixed after the production release, under its own task, allowed paths and authorization.

Resolution:
UNDEFINED

Verified By:
Claude Code (executor), test ACC-05. Reviewer (Codex): confirmed independently (M03-05-02 review-04, CONFORME).

Verification Evidence:
Test record, ACC-05.

Closed Date:
UNDEFINED

### BUG-004

ID:
BUG-004

Status:
OPEN

Severity:
LOW (reason: visual alignment defect in the Mobile header; the Menu trigger keeps working)

Phase:
05 — Found during Phase 05 review

Milestone:
UNDEFINED

Summary:
On Mobile the Menu icon is not vertically centered with the logo in the header.

Expected Behavior:
The Menu icon and the logo share the same vertical center in the Mobile header.

Actual Behavior:
The Menu icon sits off the logo's vertical center. The offset was observed visually; it was not measured, and the viewport widths at which it appears were not recorded.

Evidence:
Product Manager report (Phase 05 review). Not reproduced or measured by the reviewer. No measurements are recorded.

Related Test IDs:
NONE

Required Action:
Measure the offset (logo and trigger bounding boxes at 390 x 844 and at the other Mobile widths) and fix under a separate authorized task. Product Manager to set priority. Whether the Phase 04 baseline showed the same was not tested.

Resolution:
UNDEFINED

Verified By:
UNDEFINED

Verification Evidence:
UNDEFINED

Closed Date:
UNDEFINED

### BUG-005

ID:
BUG-005

Status:
OPEN

Severity:
LOW (reason: the Desktop menu overlay stays usable by scrolling; only short viewports are affected)

Phase:
05 — Found during Phase 05 review

Milestone:
UNDEFINED

Summary:
On Desktop the open menu overlay needs scrolling when the viewport height is below about 1000 px.

Expected Behavior:
The Desktop menu overlay shows all its items without scrolling at common Desktop heights (for example 1440 x 900 and 1366 x 768).

Actual Behavior:
With the viewport height under about 1000 px the open overlay does not fit and the person has to scroll to reach all items. The 1000 px threshold is approximate; it was not measured, and the content height of the overlay was not recorded.

Evidence:
Product Manager report (Phase 05 review). Not reproduced or measured by the reviewer. No measurements are recorded.

Related Test IDs:
NONE

Required Action:
Measure the overlay content height against viewport heights (900, 768, 720 px) and fix under a separate authorized task. Product Manager to set priority. Whether the Phase 04 baseline showed the same was not tested.

Resolution:
UNDEFINED

Verified By:
UNDEFINED

Verification Evidence:
UNDEFINED

Closed Date:
UNDEFINED

ID:
BUG-006

Status:
RESOLVED

Severity:
LOW (reason: visual layout defect in the Desktop Hero; no functional failure, the pagination dots keep working)

Phase:
05 — Hero (Phase 04 baseline, found during Phase 05 review)

Milestone:
M05-06-HE-01 — Hero desktop pagination below the text (PD-73)

Summary:
On Desktop the Hero pagination dots do not sit below the title and subtitle; their position relative to the text depends on the viewport height.

Expected Behavior:
Product Manager decision 2026-12-20: on Desktop the order is card, then title and subtitle, then the pagination dots below the text, on the dark page background.

Actual Behavior:
`.sm-hero__content` (title and subtitle) is anchored to the bottom of `.sm-hero__wrapper` (`bottom: 24px`), while `.sm-hero__pagination` is anchored to the bottom of the carousel card (`.sm-hero__controls`, `bottom: 20px`, inside `.sm-hero__media` with `overflow: hidden`). At 1920 x 1080 and 1440 x 900 the text sits below the card (about 93 px at 1080 px height) and the dots sit inside the card, above the text. In short windows and around 1024 px the text rises over the card and the dots end up below the text, the opposite order. Same markup, CSS and `hero-carousel.js` in `new.serviciomunguia.com` and in the local build (identical hashes for `hero-carousel.js` and the Swiper CSS; identical pagination rules in `main.css`).

Evidence:
Product Manager report 2026-12-20 (new.serviciomunguia.com versus 127.0.0.1:8787). Measurements at 1920 x 1080: carousel 402,220,1100,640; title y 953; subtitle y 1029; pagination y 808 (inside the card). Viewport emulation test in the local build: moving `.sm-hero__pagination` to `.sm-hero__wrapper` (absolute, bottom 20px, centered) and raising `.sm-hero__content` to `bottom: 64px` gives the expected order, but the dots shrink to the Swiper default 8 px because their size rules are scoped to `#sm-hero-carousel .swiper-pagination-bullet`. Nothing was saved in the repository.

Related Test IDs:
NONE

Required Action:
Done under PD-73 and task M05-06-HE-01 (see Resolution). Remaining step: include it in the next deployment once Gate G-1 passes and the Product Manager authorizes it.

Resolution:
Fixed in the local build (2026-12-20). From 1025 px up, a second pagination container `.sm-hero__stage-pagination` below the title and subtitle receives the same Swiper bullets as the in-card one (hidden from 1025 px); the card height adapts to the viewport (`clamp(440px, calc(100svh - 250px), 640px)`). Widths up to 1024 px, including Mobile, are unchanged. Not deployed: `new.serviciomunguia.com` still serves the Phase 04 state.

Verified By:
Claude (reviewer), review-01 of M05-06-HE-01; visual approval by the Product Manager (2026-12-20).

Verification Evidence:
.coordination/tasks/M05-06-HE-01/review-01.md (geometry at 1920x1080, 1440x900, 1366x768, 1280x720, 1025x768, 1024x768 and 390x844; bullet sync, click and pause; no console errors). The `.coordination/` folder is not tracked by Git.

Closed Date:
UNDEFINED

### BUG-007

ID:
BUG-007

Status:
RESOLVED

Severity:
LOW (reason: a stale message misleads the person, but the step can still be completed and advanced)

Phase:
05 — Agendar diagnóstico

Milestone:
M05-08-AG-01 — start state and booking assistant

Summary:
The general message "Revisa los campos marcados." stays after the marked field has been corrected.

Expected Behavior:
The general message disappears as soon as the last error of the current step is corrected, without pressing "Continuar". It stays while any error remains.

Actual Behavior:
Press "Continuar" on step 1 with no service selected, then select one: "Elige un servicio." disappears and "Revisa los campos marcados." stays.

Evidence:
Product Manager report 2026-12-21 (local build). Code reading of `src/assets/js/booking.js`: the service and brand click handlers and the country change handler clear field errors without calling `renderSummaryError()`. The brand and country cases were not reproduced in the browser.

Related Test IDs:
NONE

Required Action:
Done under task M05-09-BG-07 (see Resolution). Remaining step: include it in the next deployment once Gate G-1 passes and the Product Manager authorizes it.

Resolution:
Fixed in the local build (2026-12-22): `setFieldError()` refreshes the general message, and `renderSummaryError()` clears it when no field error remains; it returns only on "Continuar" or "Enviar solicitud" with errors. Not deployed.

Verified By:
Claude (reviewer), review-01 of M05-09-BG-07; visual approval by the Product Manager (2026-12-22).

Verification Evidence:
.coordination/tasks/M05-09-BG-07/review-01.md (build, tests 106/106, steps 1-4 at 1440x900 and 390x844). The `.coordination/` folder is not tracked by Git.

Closed Date:
UNDEFINED
