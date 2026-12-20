# PD-68 — Cobertura: align button, hover and scroll motion with the other sections (amends PD-65)

Date: 2026-12-20
Decision owner: Product Manager (Julian Cely)

## Context

During the visual validation of the Cobertura section (PD-60 step 3, desktop) the PM observed: (1) the arrow icon of the result CTA is not vertically centered; (2) the buttons do not follow the hover/focus patterns of the other sections; (3) the cards have no hover effect; (4) the section has no scroll motion, unlike other sections. The arrow misalignment was reproduced by the reviewer in headless Chrome: the arrow sits 3.6 px above the CTA center because its wrapper span is a block with a 27 px line box.

## Decisions (PM approved 2026-12-20)

1. **CTA buttons** (`.sm-zone-result__cta`, covered and custom-quote): the arrow becomes the same glyph pattern as Servicios (`.sm-service-button::after`: text "→", 18 px, `translateY(-1px)`, nudges `translate(4px, -2px)` on hover, 0.22 s), replacing the inline SVG arrow. Same background hover transition, and the same `:focus-visible` outline as Servicios (`3px solid rgba(26, 42, 211, 0.32)`, offset 3px). Size (54 px height), colors and disabled state stay as approved. The submit button "Consultar cobertura" drops its `translateY(-1px)` lift on hover (the other sections change color only) and keeps its focus outline.
2. **Card hover** (amends PD-65 decision "no hover effect on cards"): zone cards and locality cards get the Servicios card hover (`.sm-service-card:hover`: `translateY(-6px)`, border `rgba(26, 42, 211, 0.18)`, stronger shadow, 0.3 s), inside `@media (hover: hover) and (pointer: fine)`, and disabled under `prefers-reduced-motion: reduce`. The results panel and its tiles get no hover.
3. **Scroll motion**: the same progressive-enhancement pattern as Process (`data-sm-reveal`, `is-enhanced`, `is-revealed`; fade plus 16 px rise, 480 ms ease-out, `IntersectionObserver` with `rootMargin: 0px 0px -10% 0px` and `threshold: 0.15`, observer released after reveal). Targets: the section header block, the validator panel container, the zone subtitle, the four zone cards (delays 0 / 70 / 140 / 210 ms), the locality subtitle and the two locality cards (0 / 70 ms). The dynamic result content is NOT animated by this pattern. Without JavaScript, or with `prefers-reduced-motion: reduce`, or without `IntersectionObserver`, everything is visible with no transition. All content stays in the static HTML.

## Scope

Task M05-02-CV-01, PM-requested change CR-02 (contract-r1 allowed files unchanged: `coverage.njk`, `main.css` append-only with edits allowed only inside the Cobertura block added by this task, `coverage-validator.js`, `frontend-events.md`). Executor OpenCode. Commit, push and deploy: Product Manager only.

## Unchanged

PD-60 gate G-1, PD-62, PD-63, PD-65 (all other points), PD-66, PD-67, the secrets policy.
